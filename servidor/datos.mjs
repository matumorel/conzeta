import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const carpeta=join(process.cwd(),'privado');
const fuente=JSON.parse(readFileSync(join(carpeta,'proyecto.json'),'utf8'));
const {files,...inicial}=fuente;
export const catalogo=files.map(({path,...f})=>f);
export const archivos=new Map(files.map(f=>[f.id,{...f,dir:'archivos'}]));
for(const f of files.filter(f=>['DXF','PDF'].includes(f.category))){
 const name=f.category==='PDF'?'P14-pdf.png':f.id.slice(-3).toUpperCase()+'.svg';
 archivos.set('vista-'+f.id,{path:name,name,dir:'vistas',mime:f.category==='PDF'?'image/png':'image/svg+xml'});
}
inicial.items.forEach(r=>{r.status=r.id==='CR'?'Comprado':r.id==='V1'?'En espera':'Pendiente';r.date=''});
inicial.messages.forEach(r=>{r.status=r.id==='M07'?'En espera':'Borrador';r.notes=''});
inicial.suppliers=[
 ['Metalúrgica Mraz','Corte láser. Consultar plegado. Referencia de la lista cerca de Galicia.'],
 ['Metalúrgica del Puerto','Cotizar chapa y corte láser. Consultar si también hacen el plegado.'],
 ['Vladimirsky','Corte láser sin plegado y venta de caños fraccionados según la planilla. Confirmar disponibilidad, precios y plazos.'],
 ['Mraz Gabriel','Plegado de P14 cerca de la cancha de Unión. Confirmar que acepta piezas de otro taller.'],
 ['Sidercon','Caño cuadrado de 50 × 50 × 3,2 mm en barra de 6 m.'],
 ['Fisa Metal','Caño cuadrado de 50 × 50 × 3,2 mm en barra de 6 m.'],
 ['Mercado Libre · varilla','El vendedor aceptó evaluar el torneado. Falta el plano y definir la cantidad de husillos.','M07'],
 ['Mercado Libre · rodillos','Pedir ficha técnica y precio por el par.','M08']
].map(([name,notes,id],i)=>({name,id:'S0'+(i+1),notes,contact:'',channel:id?'Mercado Libre':'',url:inicial.messages.find(m=>m.id===id)?.url||''}));

export class Aviso extends Error {constructor(code,text){super(text);this.code=code}}
const invalido=()=>{throw new Aviso(422,'Revisá los campos, cantidades y fechas. Hay un valor inválido o incompleto.')};
const schema={
 tasks:'id title owner contact detail status date notes',
 items:'id name qty unit spec supplier detail received status date notes',
 quotes:'id category supplier scope base extra freight date status notes',
 messages:'id title instructions text files url status notes',
 alerts:'id title detail status notes',
 suppliers:'id name contact channel url notes'
};
const opciones={
 tasks:['Pendiente','En curso','En espera','Hecha','No aplica'],
 items:['Pendiente','En espera','Cotizando','Pedido','Comprado','Recibido','No aplica'],
 quotes:['A consultar','En espera','Pedido','Recibido','Elegido','Descartado'],
 messages:['Borrador','En espera','Enviado','Respondido'],
 alerts:['Pendiente','Consultado','Resuelto']
};
export function validar(obj){
 const out={};
 for(const [k,attrs] of Object.entries(schema)){
  const ids=new Set();
  if(!Array.isArray(obj?.[k])||obj[k].length>500)invalido();
  out[k]=obj[k].map(item=>{
   const row={};
   for(const a of attrs.split(' ')){
    const v=item?.[a];
    if(['qty','received','base','extra','freight'].includes(a)){
     if(v===null&&a!=='qty'){row[a]=null;continue}
     if(!Number.isFinite(v)||v<0||v>1e12||(['qty','received'].includes(a)&&!Number.isInteger(v))||(a==='qty'&&v===0))invalido();
     row[a]=v;continue;
    }
    if(a==='files'){
     if(!Array.isArray(v)||v.length>files.length||v.some(z=>!files.some(f=>f.id===z)))invalido();
     row[a]=Array.from(new Set(v));continue;
    }
    if(typeof v!=='string'||v.length>(a==='text'?20000:5000))invalido();
    if(a==='date'&&v&&(!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))invalido();
    if(a==='url'&&v&&(!URL.canParse(v)||new URL(v).protocol!=='https:'))invalido();
    if(a==='id'){
     if(!/^[a-z0-9][a-z0-9._-]{0,40}$/i.test(v)||ids.has(v.toLowerCase()))invalido();
     ids.add(v.toLowerCase());
    }
    if(['title','name','category'].includes(a)&&!v.trim())invalido();
    if(a==='status'&&!opciones[k].includes(v))invalido();
    row[a]=v;
   }
   return row;
  });
 }
 if(Buffer.byteLength(JSON.stringify(out))>700000)throw new Aviso(413,'La gestión superó el espacio previsto. Acortá el contenido de las notas.');
 return out;
}
export const base={revision:0,updatedAt:null,data:validar(inicial)};
