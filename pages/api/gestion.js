import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {Aviso,carpeta,archivos,catalogo,validar} from '../../servidor/datos.mjs';
import {verificar,modo,entrar,autenticar,salir,abrir,guardar} from '../../servidor/almacen.mjs';
import {exportar} from '../../servidor/exportar.mjs';
export const config = { api: { bodyParser: { sizeLimit: '1200kb' }, responseLimit: false } };
const json=(res,obj,status=200)=>{
 res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(obj));
};
async function body(req){
 let b=req.body;
 if(b==null){
  const chunks=[];let len=0;
  for await (const block of req){len+=block.length;if(len>1200000)throw new Aviso(413,'Solicitud demasiado grande.');chunks.push(block)}
  b=Buffer.concat(chunks);
 }
 if(Buffer.isBuffer(b))b=b.toString('utf8');
 if(typeof b==='string'){try{b=JSON.parse(b)}catch{throw new Aviso(400,'Formato inválido.')}}
 if(!b||typeof b!=='object'||Array.isArray(b)||Buffer.byteLength(JSON.stringify(b))>1200000)throw new Aviso(400,'Solicitud inválida.');
 return b;
}
const sendFile=async(req,res,name,buf,mime,inline=false)=>{
 res.setHeader('Content-Type',mime||'application/octet-stream');
 res.setHeader('Content-Disposition',(inline?'inline':'attachment')+'; filename="'+name.replace(/[^a-zA-Z0-9 ._-]/g,'_')+'"; filename*=UTF-8\'\''+encodeURIComponent(name));
 if(buf.length>4000000){
  if(/\bgzip\b/i.test(req.headers['accept-encoding']||'')){
   buf=gzipSync(buf,{level:5});res.setHeader('Content-Encoding','gzip');
  }else{
   const stream=Readable.from((function*(){for(let i=0;i<buf.length;i+=65536)yield buf.subarray(i,i+65536)})());
   return pipeline(stream,res);
  }
 }
 res.end(buf);
};
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0, no-transform');
 res.setHeader('Vercel-CDN-Cache-Control','no-store');
 res.setHeader('X-Robots-Tag','noindex, noarchive, nofollow');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; sandbox");
 res.setHeader('X-Content-Type-Options','nosniff');
 try{
  verificar();
  if(req.headers['sec-fetch-site']==='cross-site')throw new Aviso(403,'Acceso no permitido.');
  if(req.method==='GET'){
   await autenticar(req);
   const id=new URL(req.url,'http://localhost').searchParams.get('file'),f=archivos.get(id);
   if(!f)throw new Aviso(404,'El archivo no está en el catálogo.');
   const buf=await readFile(join(carpeta,f.dir,f.path));
   return await sendFile(req,res,f.name,buf,f.mime,f.dir==='vistas');
  }
  if(req.method!=='POST')throw new Aviso(405,'Método no disponible.');
  const {origin,host}=req.headers;
  if(!origin||!(origin==='https://'+host||(!process.env.VERCEL&&origin==='http://'+host))||req.headers['x-gestion']!=='a00'||!/^application\/json(?:[; ]|$)/i.test(req.headers['content-type']||''))throw new Aviso(403,'Origen no permitido.');
  const b=await body(req);
  if(b.action==='login')return json(res,await entrar(req,res,b));
  const session=await autenticar(req);
  if(b.action==='logout'){await salir(res,session);return json(res,{ok:true})}
  if(b.action==='open'){
   const state=await abrir(b.vault);
   return json(res,{...state,files:catalogo,mode:modo,until:session.until});
  }
  if(b.action==='save')return json(res,await guardar(b));
  if(b.action==='xlsx'){
   const file=await exportar({...validar(b.data),files:catalogo});
   return await sendFile(req,res,'Gestion A00.xlsx',file,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  throw new Aviso(400,'Operación desconocida.');
 }catch(e){
  if(res.headersSent){res.end();return}
  if(e instanceof Aviso)return json(res,{error:e.message},e.code);
  return json(res,{error:'No se pudo completar la operación. Revisá la conexión y volvé a intentar.'},500);
 }
}
