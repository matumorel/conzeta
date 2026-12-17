import {randomBytes,createCipheriv,createDecipheriv,createHmac,createHash,timingSafeEqual,scryptSync} from 'node:crypto';
import {base,Aviso,validar} from './datos.mjs';
const env=process.env;
const user=env.ELEVADOR_USUARIO||'',pass=env.ELEVADOR_CLAVE||'';
const redis=env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL||'',token=env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN||'';
export const modo=(redis||token)?'compartido':'dispositivo';
const ttl=8*3600,local=!env.VERCEL&&env.ELEVADOR_LOCAL==='1';
const ns='elevador:a00:'+(env.ELEVADOR_ESPACIO||env.VERCEL_ENV||'principal');
const digest=text=>createHash('sha256').update(text).digest();
const key=scryptSync(env.ELEVADOR_SECRETO||pass,'elevador-a00/'+ns,32);
const mac=(k,str)=>createHmac('sha256',k).update(str).digest('base64url');
const firma=mac(key,JSON.stringify(['sesion',user,pass,modo]));
const cookie=local?'panel_local':'__Host-elevador';
const iguales=(a,b)=>timingSafeEqual(digest(a),digest(b));
const localMap=new Map();
function perdido(){throw new Aviso(401,'Ingresá con tu usuario y contraseña.')}
function falta(){throw new Aviso(503,'La conexión al almacenamiento no está disponible. No se guardaron cambios.')}
export function verificar(){
 if(!user.trim()||!pass.trim())throw new Aviso(503,'Falta configurar el acceso privado en el servidor.');
 if(modo==='compartido'&&(!token||!URL.canParse(redis)||!(redis.startsWith('https://')||local&&redis.startsWith('http://127.0.0.1:'))))falta();
}
async function comando(...cmd){
 let json;
 try{
  const r=await fetch(redis,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(cmd),redirect:'error',signal:AbortSignal.timeout(6000)});
  if(r.ok)json=await r.json();
 }catch{falta()}
 if(!json||json.error||!Object.hasOwn(json,'result'))falta();
 return json.result;
}
function registro(k){
 if(localMap.size>10000)for(const [id,e] of localMap)if(e.exp<=Date.now())localMap.delete(id);
 const e=localMap.get(k);return e&&e.exp>Date.now()?e:null;
}
async function intentos(ip){
 const k=ns+':intentos:'+mac(key,ip);
 if(modo==='compartido'){
  return await comando('EVAL','--RATE\nlocal c=redis.call("INCR",KEYS[1]) if c==1 then redis.call("EXPIRE",KEYS[1],ARGV[1]) end return c','1',k,600);
 }
 const counter=registro(k)||{exp:Date.now()+600000,n:0};localMap.set(k,counter);
 return ++counter.n;
}
const cabeceras='; Path=/; HttpOnly; SameSite=Strict'+(local?'':'; Secure');
export async function entrar(req,res,body){
 const ip=String((env.VERCEL&&req.headers['x-vercel-forwarded-for'])||req.socket?.remoteAddress||'local').split(',')[0].trim();
 if(await intentos(ip)>15)throw new Aviso(429,'Demasiados intentos. Volvé a probar en diez minutos.');
 const validUser=iguales(String(body.user||''),user),validPass=iguales(String(body.password||''),pass);
 if(!validUser||!validPass||typeof body.user!=='string'||typeof body.password!=='string')throw new Aviso(401,'Usuario o contraseña incorrectos.');
 const end=Date.now()+ttl*1000,tag=end+'.'+randomBytes(24).toString('base64url');
 res.setHeader('Set-Cookie',cookie+'='+tag+'.'+mac(firma,req.headers.host+'|'+tag)+cabeceras+'; Max-Age='+ttl);
 return {until:end};
}
export async function autenticar(req){
 const val=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
 const [exp,sid,sig]=val.split('.');
 if(!/^\d{13}$/.test(exp)||!sid||!sig||Number(exp)<=Date.now()||!iguales(sig,mac(firma,req.headers.host+'|'+exp+'.'+sid)))perdido();
 const k=ns+':salida:'+sid;
 if(modo==='compartido'?await comando('GET',k):registro(k))perdido();
 return {k,until:Number(exp)};
}
export async function salir(res,session){
 res.setHeader('Set-Cookie',cookie+'='+cabeceras+'; Max-Age=0');
 if(modo==='compartido')await comando('SET',session.k,'1','EX',ttl);
 else localMap.set(session.k,{exp:session.until});
}
// Solo se conserva un sobre cifrado por navegador cuando el proyecto no tiene base remota.
function cifrar(obj){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const buf=Buffer.concat([cipher.update(JSON.stringify(obj),'utf8'),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),buf]).toString('base64url');
}
function recuperar(s){
 try{
  const v=Buffer.from(s,'base64url'),d=createDecipheriv('aes-256-gcm',key,v.subarray(0,12));
  d.setAuthTag(v.subarray(12,28));
  return JSON.parse(Buffer.concat([d.update(v.subarray(28)),d.final()]).toString('utf8'));
 }catch{throw new Aviso(422,'No se pudo abrir la copia de este navegador. Revisá las variables del proyecto o restaurá un respaldo.')}
}
const id=ns+':estado';
export async function abrir(vault){
 const raw=modo==='compartido'?await comando('GET',id):vault;
 if(!raw)return base;
 const st=modo==='compartido'?JSON.parse(raw):recuperar(raw);
 return {...st,data:validar(st.data)};
}
export async function guardar(body){
 const revision=body.revision;
 if(!Number.isSafeInteger(revision)||revision<0)throw new Aviso(400,'Revisión inválida.');
 const st={revision:revision+1,updatedAt:new Date().toISOString(),data:validar(body.data)};
 const meta={revision:st.revision,updatedAt:st.updatedAt};
 if(modo==='dispositivo')return {...meta,vault:cifrar(st)};
 const ok=await comando('EVAL',`--SAVE
local previous=redis.call("GET",KEYS[1])
local rev=0
if previous then rev=cjson.decode(previous).revision end
if tonumber(rev)~=tonumber(ARGV[1]) then return 0 end
redis.call("SET",KEYS[1],ARGV[2])
return 1`,'1',id,revision,JSON.stringify(st));
 if(ok!==1)throw new Aviso(409,'Hay cambios de otra sesión. Actualizá los datos antes de volver a editar.');
 return meta;
}
