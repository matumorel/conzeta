(()=>{
'use strict';
const $=s=>document.getElementById(s), api='/api/gestion', storeKey='a00.gestion.v2';
const paths={
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 tasks:'M3 6l2 2 4-5 M12 6h9 M3 14l2 2 4-5 M12 14h9 M12 20h9',
 items:'m3 7 9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7 4.5l9 5',
 quotes:'M5 3h14v18l-3-2-4 2-4-2-3 2z M9 8h6 M9 12h6 M9 16h3',
 messages:'M4 4h16a1 1 0 0 1 1 1v12H9l-6 4V5a1 1 0 0 1 1-1z M7 9h10 M7 13h6',
 files:'M2 6a2 2 0 0 1 2-2h6l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M2 10h20',
 alerts:'M12 3 2 21h20z M12 10v4 M12 17v.2',
 suppliers:'M5 20v-1a6 5 0 0 1 12 0v1 M11 3a4 4 0 1 1-.1 0z M18 5a3 3 0 0 1 0 6 M19 15q3 .5 3 5',
 open:'M14 3h7v7 M21 3 11 13 M9 5H4a1 1 0 0 0-1 1v14h14a1 1 0 0 0 1-1v-5',
 logout:'M10 3H4v18h6 M9 12h12m-5-5 5 5-5 5',
 close:'M6 6l12 12M6 18 18 6',plus:'M12 5v14M5 12h14',
 copy:'M9 8h12v13H9z M5 16H3V3h12v2',edit:'m4 16 12-12 4 4L8 20H4z M14 6l4 4',
 download:'M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5',sync:'M3 10a9 9 0 0 1 16-4l2 3 M21 3v6h-6 M21 14a9 9 0 0 1-16 4l-2-3 M3 21v-6h6',
 backup:'M4 3h14l3 3v15H3V3z M8 3v6h8V3 M7 21v-7h10v7',device:'M2 4h20v13H2z M12 17v4m-5 0h10',
 cloud:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9z',
 excel:'M4 2h11l5 5v15H4z M14 3v5h5 M9 11l6 7m-6 0 6-7',
 file:'M5 3h10l5 5v13H5z M14 3v6h6 M9 14h7 M9 17h5',
 right:'m9 5 7 7-7 7'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const money=x=>x==null?'—':x.toLocaleString('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2});
const total=r=>[r.base,r.extra,r.freight].every(Number.isFinite)?Math.round((r.base+r.extra+r.freight)*100)/100:null;
const dif=r=>r.received==null?'Sin contar':r.received>r.qty?'Revisar':r.qty-r.received;
const datestr=s=>s?esc(s.split('-').reverse().join('/')):'—';
const url=id=>api+'?file='+encodeURIComponent(id);
const external=(s,label)=>s?'<a class="action" target="_blank" rel="noopener noreferrer" href="'+esc(s)+'">'+icon('open')+esc(label)+'</a>':'';
const opt=(x,chosen)=>'<option '+(x===chosen?'selected':'')+'>'+esc(x)+'</option>';
const sub=s=>s?'<span class="sub">'+esc(s)+'</span>':'';
const status=s=>{
 const c=['Hecha','Elegido','Recibido','Resuelto','Respondido'].includes(s)?'done':['En espera','Revisar'].includes(s)?'wait':['En curso','Pedido','Comprado','Enviado','Consultado','Cotizando'].includes(s)?'going':'';
 return '<span class="status '+c+'">'+esc(s)+'</span>';
};
const sections={home:'Resumen',tasks:'Tareas',items:'Materiales',quotes:'Presupuestos',files:'Planos y archivos',messages:'Mensajes',suppliers:'Proveedores',alerts:'Consultas técnicas'};
const singles={tasks:'tarea',items:'material',quotes:'presupuesto',messages:'mensaje',suppliers:'proveedor',alerts:'consulta'};
const opts={
 tasks:['Pendiente','En curso','En espera','Hecha','No aplica'],
 items:['Pendiente','En espera','Cotizando','Pedido','Comprado','Recibido','No aplica'],
 quotes:['A consultar','En espera','Pedido','Recibido','Elegido','Descartado'],
 messages:['Borrador','En espera','Enviado','Respondido'],
 alerts:['Pendiente','Consultado','Resuelto']
};
const names={id:'Código',name:'Nombre',title:'Asunto',owner:'Responsable',contact:'Contacto',status:'Estado',date:'Fecha prevista',detail:'Detalle',notes:'Notas y seguimiento',unit:'Unidad',spec:'Trabajo o largo',qty:'Cantidad requerida',received:'Recibido conforme',supplier:'Proveedor',category:'Rubro',scope:'Alcance',base:'Base con IVA',extra:'Adicional con IVA',freight:'Traslados con IVA',channel:'Canal',url:'Enlace HTTPS',text:'Texto para copiar',instructions:'Indicaciones de envío',files:'Archivos para adjuntar'};
const fields={tasks:'id status title owner contact date detail notes',items:'id status name qty unit received spec supplier date detail notes',quotes:'id status category supplier scope base extra freight date notes',messages:'id status title instructions text url files notes',suppliers:'id name contact channel url notes',alerts:'id status title detail notes'};
const numeric=['qty','received','base','extra','freight'];
const isOpen=r=>!['Hecha','No aplica'].includes(r.status);
let page='home',data,files=[],revision=0,mode='',updatedAt=null,vault=null,messageId='',q='',filter='',extraFilter='',busy=false,notifyTimer,expiry;
const modal=$('modal');
function notify(text){clearTimeout(notifyTimer);$('notice').textContent=text;$('notice').hidden=false;notifyTimer=setTimeout(()=>$('notice').hidden=true,3500)}
function report(err){
 if(modal.open)$('dialogError').textContent=err.message;
 else if(!$('app').hidden)notify(err.message);
 else $('loginError').textContent=err.message;
}
function show(title,html){
 $('modalTitle').textContent=title;$('body').innerHTML=html;$('dialogError').textContent='';
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function lock(reason=''){
 data=null;files=[];vault=null;clearTimeout(expiry);
 document.title='Gestión · Elevador de tijera';
 modal.close();$('app').hidden=true;$('login').hidden=false;$('notice').hidden=true;
 for(const k of ['results','summary','body','filters','tools','storage','nav','persist'])$(k).replaceChildren();
 $('access').reset();$('loginError').textContent=reason;
}
async function request(action,payload={}){
 let res;
 try{res=await fetch(api,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Gestion':'a00'},body:JSON.stringify({action,...payload})})}
 catch{throw Error('No hay conexión con el servidor. Volvé a intentar.')}
 if(res.ok&&action==='xlsx')return res.blob();
 let obj;
 try{obj=await res.json()}catch{throw Error('El servidor no devolvió una respuesta válida.')}
 if(!res.ok){
  if(res.status===401&&action!=='login')lock('Ingresá para continuar.');
  if(action==='open'&&payload.vault&&res.status===422)$('recover').hidden=false;
  throw Error(obj.error||'No se pudo completar la operación.');
 }
 return obj;
}
function stored(){
 try{return localStorage.getItem(storeKey)}catch{return null}
}
function badge(){
 const at=updatedAt?' · '+new Date(updatedAt).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
 $('storage').innerHTML=icon(mode==='compartido'?'cloud':'device')+esc((mode==='compartido'?'Guardado compartido':'Este navegador')+at);
 $('persist').innerHTML=mode==='dispositivo'?'<p class="warning">Los cambios se guardan cifrados solo en este navegador. Descargá un respaldo antes de cambiar de equipo o borrar datos.</p>':'';
}
async function load(){
 const current=stored(),ret=await request('open',{vault:current});
 data=ret.data;files=ret.files;revision=ret.revision;updatedAt=ret.updatedAt;mode=ret.mode;vault=current;
 $('access').reset();$('recover').hidden=true;$('app').hidden=false;$('login').hidden=true;
 clearTimeout(expiry);expiry=setTimeout(()=>lock('Tu sesión venció. Volvé a ingresar.'),Math.max(0,ret.until-Date.now()));
 badge();route();
}
async function save(next){
 if(busy||!data)return;
 busy=true;const btn=$('body').querySelector('button[type=submit]');if(btn)btn.disabled=true;
 try{
  const commit=async()=>{
   if(mode==='dispositivo'&&stored()!==vault)throw Error('Otra pestaña guardó cambios. Cerrá este cuadro y actualizá los datos antes de editar.');
   const ret=await request('save',{data:next,revision});
   if(!data)return;
   if(mode==='dispositivo'){
    if(!ret.vault)throw Error('El modo de guardado cambió. Actualizá la página.');
    try{localStorage.setItem(storeKey,ret.vault);vault=ret.vault}
    catch{throw Error('El navegador no permite guardar los cambios. Revisá el espacio disponible o el modo privado.')}
   }
   data=next;revision=ret.revision;updatedAt=ret.updatedAt;
   modal.close();badge();render();notify('Cambios guardados');
  };
  if(mode==='dispositivo'&&navigator.locks)await navigator.locks.request(storeKey,commit);else await commit();
 }catch(e){report(e)}
 finally{busy=false;if(btn)btn.disabled=false}
}
const link=(f,title)=>'<a href="'+url(f.id)+'" download class="action" title="'+esc(f.name)+'">'+icon('download')+esc(title||f.name)+'</a>';
const attach=ids=>'<div class="row">'+ids.map(x=>files.find(f=>f.id===x)).filter(Boolean).map(f=>link(f,f.id==='step-a00'?'STEP rev. 2':f.id==='zip-corte'?'ZIP de corte':f.id==='zip-plegado'?'ZIP de plegado':f.id.startsWith('dxf-')?f.id.slice(-3).toUpperCase()+' DXF':f.name)).join('')+'</div>';
function nav(){
 $('nav').innerHTML=Object.entries(sections).map(([k,v])=>{
  const count=k==='tasks'?data.tasks.filter(isOpen).length:k==='alerts'?data.alerts.filter(x=>x.status!=='Resuelto').length:'';
  return '<button data-tab="'+k+'" class="navbtn '+(page===k?'active':'')+'" '+(page===k?'aria-current="page"':'')+'>'+icon(k)+v+(count!==''?'<b>'+count+'</b>':'')+'</button>';
 }).join('');
 if(innerWidth<=920)$('nav').querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function jump(k){if(page===k)route();else location.hash=k}
function route(){
 if(!data)return;
 const hash=location.hash.slice(1);page=Object.hasOwn(sections,hash)?hash:'home';
 q=filter=extraFilter='';modal.close();render();window.scrollTo(0,0);
}
function metric(k,title,value,caption){
 return '<button class="metric paper" data-tab="'+k+'"><span>'+icon(k)+esc(title)+'</span><strong class="'+(String(value).length>9?'smallval':'')+'">'+esc(value)+'</strong><small>'+esc(caption)+'</small></button>';
}
function mini(k,r){
 return '<button class="mini" data-row="'+k+'" data-id="'+esc(r.id)+'"><span class="id">'+esc(r.id)+'</span><div><strong>'+esc(r.title)+'</strong><small>'+esc(k==='tasks'?r.contact+(r.date?' · '+datestr(r.date):''):r.notes||'Consultar con el ingeniero')+'</small></div>'+status(r.status)+'</button>';
}
const head=(k,title)=>'<div class="head"><h2>'+title+'</h2><button class="transparent" data-tab="'+k+'">Ver todo '+icon('right')+'</button></div>';
const empty=(s='No hay resultados con este filtro.')=>'<p class="empty paper">'+esc(s)+'</p>';
function home(){
 const open=data.tasks.filter(isOpen),alerts=data.alerts.filter(x=>x.status!=='Resuelto');
 const completed=data.tasks.filter(x=>x.status==='Hecha').length;
 const waiting=open.filter(x=>x.status==='En espera');
 const offers=data.quotes.filter(x=>['Recibido','Elegido'].includes(x.status)).length;
 const left=data.items.filter(x=>x.status!=='No aplica'&&dif(x)!==0);
 $('summary').innerHTML='<div class="metrics">'+metric('tasks','Tareas abiertas',open.length,completed+' completadas')+metric('items','Por controlar',left.length,'Renglones de materiales')+metric('quotes','Ofertas recibidas',offers+' / '+data.quotes.length,'Presupuestos registrados')+metric('alerts','Por confirmar',alerts.length,'Consultas técnicas')+'</div>';
 const prio=open.filter(r=>r.status!=='En espera').sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')).slice(0,6);
 $('results').innerHTML='<div class="grid"><div class="stack"><section class="paper">'+head('tasks','Próximas tareas')+(prio.map(r=>mini('tasks',r)).join('')||empty('Sin tareas activas.'))+'</section>'+
 (waiting.length?'<section class="paper"><div class="head"><h2>En espera</h2></div>'+waiting.map(r=>mini('tasks',r)).join('')+'</section>':'')+
 '</div><div class="stack"><section class="paper">'+head('alerts','Revisión con el ingeniero')+(alerts.slice(0,4).map(r=>mini('alerts',r)).join('')||empty('Consultas resueltas.'))+
 '<div class="section"><button data-message="M01">'+icon('messages')+'Ver mensaje al ingeniero</button></div></section>'+
 '<section class="paper">'+head('files','Planos para cotizar')+[['zip-corte','Corte láser'],['zip-plegado','Plegado']].map(([id,title])=>'<div class="section"><h3>'+title+'</h3><p class="muted">'+esc(files.find(f=>f.id===id)?.detail)+'</p>'+attach([id])+'</div>').join('')+'</section></div></div>';
}
function render(){
 nav();$('heading').textContent=sections[page];document.title=sections[page]+' · Elevador A00';
 $('tools').innerHTML=singles[page]?'<button class="primary" id="add">'+icon('plus')+'Agregar '+singles[page]+'</button>':'';
 $('filters').innerHTML='';$('summary').innerHTML='';
 if(page==='home'){home();return}
 if(page==='quotes'){
  const choices=data.quotes.filter(r=>r.status==='Elegido'),totals=choices.map(total),valid=choices.length&&totals.every(Number.isFinite);
  $('summary').innerHTML='<p class="hint"><b>'+(!choices.length?'Sin presupuestos elegidos':valid?'Total elegido con IVA '+money(totals.reduce((a,b)=>a+b,0)):'Total pendiente de completar')+'</b>. Compará por rubro. El total de una oferta requiere base, adicional y traslados. Usá cero para conceptos incluidos.</p>';
 }
 if(page==='items')$('summary').innerHTML='<p class="hint">Las cantidades parten de la planilla de compras. '+(data.items.find(r=>r.id==='C3')?'Largo actualizado de C3 · '+esc(data.items.find(r=>r.id==='C3').spec)+'. ':'')+'Revisá las diferencias con el STEP en <a href="#alerts">Consultas técnicas</a> antes de encargar.</p>';
 if(page==='files')$('summary').innerHTML='<p class="hint">Para los talleres usá los ZIP de corte o plegado. El ZIP original contiene la lista interna. Para ver las correcciones y los cambios de gestión, usá Exportar Excel.</p>';
 if(page==='messages')$('summary').innerHTML='<p class="hint">Estos textos son borradores. Podés editarlos y copiarlos. Los adjuntos se descargan por separado.</p>';
 const group=page==='files'?files:data[page];
 const tags=page==='files'?['category','Tipo de archivo']:page==='suppliers'?null:['status','Estado'];
 const extra=page==='quotes'?['category','Rubro']:page==='tasks'?['owner','Responsable']:null;
 if(filter&&!group.some(r=>r[tags[0]]===filter))filter='';
 if(extraFilter&&!group.some(r=>r[extra[0]]===extraFilter))extraFilter='';
 const select=(cfg,id,val)=>cfg?'<select id="'+id+'" aria-label="'+cfg[1]+'"><option value="">'+cfg[1]+' · Todos</option>'+[...new Set(group.map(r=>r[cfg[0]]).filter(Boolean))].map(x=>opt(x,val)).join('')+'</select>':'';
 $('filters').innerHTML='<input type="search" placeholder="Buscar en '+sections[page].toLowerCase()+'…" id="search" aria-label="Buscar" value="'+esc(q)+'">'+select(tags,'statusFilter',filter)+select(extra,'groupFilter',extraFilter)+'<small id="resultCount"></small>';
 $('search').oninput=e=>{q=e.target.value;list()};
 if(tags)$('statusFilter').onchange=e=>{filter=e.target.value;list()};
 if(extra)$('groupFilter').onchange=e=>{extraFilter=e.target.value;list()};
 list();
}
function list(){
 const rows=(page==='files'?files:data[page]).filter(r=>(!filter||filter===(page==='files'?r.category:r.status))&&(!extraFilter||extraFilter===(page==='tasks'?r.owner:r.category))&&norm(Object.values(r).join(' ')).includes(norm(q.trim())));
 $('resultCount').textContent=rows.length+(rows.length===1?' registro':' registros');
 if(!rows.length){$('results').innerHTML=empty();return}
 if(page==='files'){docs(rows);return}
 if(page==='messages'){messages(rows);return}
 const col={
  tasks:['Tarea','Responsable','Con quién','Estado','Fecha'],
  items:['Pieza o material','Proveedor','Cantidad','Recibido','Falta','Estado'],
  quotes:['Rubro y proveedor','Base','Adicional','Traslados','Total ARS','Entrega','Estado'],
  alerts:['Asunto','Consulta','Estado'],
  suppliers:['Proveedor','Contacto','Canal','Referencia']
 }[page];
 const cells=r=>{
  const main=(v,s)=>'<strong>'+esc(v)+'</strong>'+sub(s);
  switch(page){
   case 'tasks':return [main(r.id+'  '+r.title,r.notes),esc(r.owner),esc(r.contact),status(r.status),datestr(r.date)];
   case 'items':return [main(r.id+'  '+r.name,r.spec),esc(r.supplier),esc(r.qty+' '+r.unit),r.received??'—',dif(r),status(r.status)];
   case 'quotes':return [main(r.supplier,r.category),money(r.base),money(r.extra),money(r.freight),'<strong>'+money(total(r))+'</strong>',datestr(r.date),status(r.status)];
   case 'alerts':return [main(r.title,r.notes),esc(r.detail),status(r.status)];
   case 'suppliers':return [main(r.name,r.notes),esc(r.contact||'—'),esc(r.channel||'—'),external(r.url,'Ver enlace')||'—'];
  }
 };
 $('results').innerHTML='<div class="paper sheet"><table><thead><tr>'+col.map(c=>'<th>'+c+'</th>').join('')+'<th aria-label="Editar"></th></tr></thead><tbody>'+rows.map(r=>'<tr data-row="'+page+'" data-id="'+esc(r.id)+'">'+cells(r).map((c,i)=>'<td data-label="'+col[i]+'" class="'+(page==='quotes'&&i>0&&i<5?'num':'')+'">'+c+'</td>').join('')+'<td><button aria-label="Editar '+esc(r.id)+'" class="transparent">'+icon('edit')+'</button></td></tr>').join('')+'</tbody></table></div>';
}
const hasPreview=f=>['DXF','PDF'].includes(f.category);
function docs(rows){
 $('results').innerHTML='<div class="docs">'+rows.map(f=>'<article class="paper"><div class="docImage">'+(hasPreview(f)?'<img loading="lazy" alt="'+esc(f.name)+'" src="'+url('vista-'+f.id)+'">':icon(f.category==='Excel'?'excel':f.category==='STEP'?'items':'file'))+'</div><div class="between"><span class="tag">'+esc(f.category)+'</span><small>'+(f.bytes>1e6?(f.bytes/1e6).toFixed(1)+' MB':Math.ceil(f.bytes/1024)+' KB')+'</small></div><h3>'+esc(f.name)+'</h3><p>'+esc(f.detail)+'</p><div class="row">'+(hasPreview(f)?'<button data-preview="'+f.id+'">Ampliar</button>':f.id==='step-a00'?external('/elevador/','Ver 3D'):'')+link(f,'Descargar')+'</div></article>').join('')+'</div>';
}
function messages(rows){
 const m=rows.find(r=>r.id===messageId)||rows[0];messageId=m.id;
 $('results').innerHTML='<div class="correspondence"><div class="paper">'+rows.map(r=>'<button data-choose="'+esc(r.id)+'" class="mini '+(r===m?'selected':'')+'"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.status)+'</small></div>'+icon('right')+'</button>').join('')+'</div><article class="paper"><div class="between"><h2>'+esc(m.title)+'</h2>'+status(m.status)+'</div><p class="muted separate">'+esc(m.instructions)+'</p><div class="row"><button class="primary" id="copy">'+icon('copy')+'Copiar texto</button><button data-row="messages" data-id="'+esc(m.id)+'">'+icon('edit')+'Editar</button>'+external(m.url,'Publicación')+'</div><div class="copy" id="messageText">'+esc(m.text)+'</div>'+attach(m.files)+(m.notes?'<p class="muted separate">'+esc(m.notes)+'</p>':'')+'</article></div>';
 const selected=document.querySelector('.correspondence .selected');if(selected&&selected.parentElement.scrollHeight>selected.parentElement.clientHeight)selected.parentElement.scrollTop=selected.offsetTop-selected.parentElement.offsetTop;
}
function form(k,id){
 const current=data[k].find(x=>x.id===id),prefix={items:'PZ',tasks:'T',quotes:'Q',messages:'M',alerts:'A',suppliers:'S'}[k];
 let i=data[k].length+1;
 while(data[k].some(r=>r.id===prefix+i))i++;
 const r=current||{id:prefix+i,status:opts[k]?.[0],files:[],unit:'unidad',qty:1};
 const input=a=>{
  let label=names[a];
  if(a==='title')label={tasks:'Tarea',messages:'Destinatario y asunto',alerts:'Consulta'}[k];
  if(a==='contact'&&k==='tasks')label='Con quién';
  if(a==='detail')label={tasks:'Qué hay que resolver',items:'Control de recepción',alerts:'Detalle de la consulta'}[k];
  const full=['title','detail','notes','scope','url','instructions','text','supplier'].includes(a);
  let control;
  const v=esc(r[a]);
  if(a==='files')return '<div class="wide"><details><summary>Elegir adjuntos</summary>'+files.map(f=>'<label class="check"><input type="checkbox" name="files" value="'+f.id+'" '+(r.files.includes(f.id)?'checked':'')+'>'+esc(f.name)+'</label>').join('')+'</details></div>';
  if(a==='status')control='<select name="status">'+opts[k].map(z=>opt(z,r.status)).join('')+'</select>';
  else if(['text','detail','notes','scope','instructions'].includes(a)){
   control='<textarea name="'+a+'" rows="'+(a==='text'?8:a==='detail'?4:3)+'" maxlength="'+(a==='text'?20000:5000)+'">'+v+'</textarea>';
  }else{
   let type=a==='date'?'date':a==='url'?'url':numeric.includes(a)?'number':'text';
   const attr=(a==='id'?'pattern="[A-Za-z0-9][A-Za-z0-9._\\x2d]{0,40}" maxlength="41" '+(current?'readonly ':''):'maxlength="5000" ')+
    (['id','name','title','qty','unit','category','supplier'].includes(a)?'required ':'')+
    (type==='number'?'min="'+(a==='qty'?1:0)+'" step="'+(['qty','received'].includes(a)?1:'0.01')+'" max="1000000000000" ':'')+
    (type==='url'?'pattern="https://.*" placeholder="https://…" ':'')+
    (a==='supplier'?'list="contacts" ':'');
   control='<input name="'+a+'" type="'+type+'" value="'+v+'" '+attr+'>';
  }
  return '<label class="'+(full?'wide':'')+'">'+esc(label)+control+'</label>';
 };
 const extra= k==='quotes'?'<p class="hint wide" id="liveTotal"></p>':
 k==='items'?'<p class="hint wide" id="liveMissing"></p>':'';
 const connected=k==='items'&&files.some(f=>f.id==='dxf-'+r.id.toLowerCase())?attach(['dxf-'+r.id.toLowerCase(),...(r.id==='P14'?['pdf-p14']:[])]):'';
 const title=(current?'Editar ':'Agregar ')+singles[k];
 show(title,'<form id="edit"><div class="fields">'+fields[k].split(' ').map(input).join('')+extra+'</div><datalist id="contacts">'+data.suppliers.map(s=>opt(s.name)).join('')+'</datalist><div class="separate">'+connected+'</div><div class="foot"><button type="button" data-close>Cancelar</button><button class="primary" type="submit">Guardar cambios</button></div></form>');
 const el=$('edit');
 if(!current)el.querySelector('[name="name"],[name="title"],[name="category"]')?.focus();
 function read(){
  const f=new FormData(el),row={};
  for(const a of fields[k].split(' ')){
   const v=(f.get(a)||'').trim();
   row[a]=numeric.includes(a)?(v===''?null:Number(v)):a==='files'?f.getAll('files'):v;
  }
  return row;
 }
 function update(){
  const val=read();
  if(k==='quotes')$('liveTotal').textContent='Total '+money(total(val))+'. Cargá cero para conceptos incluidos o que no correspondan.';
  if(k==='items')$('liveMissing').textContent='Falta recibir · '+dif(val)+'. Dejá la recepción en blanco si todavía no contaste el material.';
 }
 update();el.oninput=update;
 el.onsubmit=async e=>{
  e.preventDefault();const row=read();
  if(!current&&data[k].some(x=>norm(x.id)===norm(row.id))){report(Error('El código ya está en uso.'));return}
  const next=structuredClone(data);
  if(current)next[k][data[k].indexOf(current)]=row;else next[k].push(row);
  if(k==='messages')messageId=row.id;
  if(!current){filter=extraFilter=q=''}
  await save(next);
 };
}
function download(blob,name){
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function snapshot(){
 download(new Blob([JSON.stringify({project:'A00',version:1,at:new Date().toISOString(),data},null,2)],{type:'application/json'}),'Respaldo A00 '+new Date().toISOString().slice(0,10)+'.json');
}
function backups(){
 show('Copias de seguridad','<section class="stack"><h3>Datos del proyecto</h3><p>El respaldo incluye los registros que estás viendo. Los planos y la contraseña quedan fuera de la copia. Guardá el archivo JSON en un lugar privado.</p><button id="takeSnapshot">'+icon('download')+'Descargar respaldo</button><label>Restaurar un respaldo A00<input type="file" accept=".json,application/json" id="import"></label><div id="confirmRestore"></div></section>');
 $('takeSnapshot').onclick=snapshot;
 $('import').onchange=async e=>{
  $('confirmRestore').replaceChildren();$('dialogError').textContent='';
  try{
   const file=e.target.files[0];if(!file)return;
   if(file.size>2500000)throw Error('Archivo demasiado grande.');
   const inp=JSON.parse(await file.text());
   if(inp?.project!=='A00'||inp.version!==1||!Object.keys(fields).every(k=>Array.isArray(inp.data?.[k])))throw Error('Seleccioná un respaldo JSON de este proyecto.');
   $('confirmRestore').innerHTML='<p class="warning">Vas a reemplazar los registros actuales por los del respaldo ('+inp.data.tasks.length+' tareas y '+inp.data.items.length+' materiales). Descargá primero una copia de los datos actuales.</p><div class="foot"><button data-close>Cancelar</button><button id="restore" class="primary">Reemplazar registros</button></div>';
   $('restore').onclick=()=>save(inp.data);
  }catch(err){report(Error('No se pudo leer el respaldo. Revisá el archivo elegido.'))}
 };
}
async function copy(){
 const msg=data.messages.find(r=>r.id===messageId);
 try{await navigator.clipboard.writeText(msg.text);notify('Texto copiado. Adjuntá los archivos por separado.')}
 catch{const range=document.createRange();range.selectNodeContents($('messageText'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);notify('Copiá el texto seleccionado.')}
}
document.addEventListener('click',e=>{
 if(!data||e.target.closest('a'))return;
 const b=e.target.closest('button,[data-row]');if(!b)return;
 if(b.hasAttribute('data-close')){modal.close();return}
 const target=b.dataset;
 if(target.tab)jump(target.tab);
 else if(target.choose){messageId=target.choose;list()}
 else if(target.message){messageId=target.message;jump('messages')}
 else if(target.preview){
  const f=files.find(f=>f.id===target.preview);
  show(f.name,'<img class="docLarge" alt="'+esc(f.name)+'" src="'+url('vista-'+f.id)+'"><p class="separate">'+esc(f.detail)+'</p><div class="foot">'+link(f,'Descargar original')+'</div>');
 }
 else if(b.id==='add')form(page,null);
 else if(b.id==='copy')copy();
 else if(b.closest('[data-row]')){const {row,id}=b.closest('[data-row]').dataset;form(row,id)}
});
function initBtn(id,name,label){
 const b=$(id);b.innerHTML=icon(name)+(label?'<span>'+esc(label)+'</span>':'');if(label)b.setAttribute('aria-label',label);
}
initBtn('export','excel','Exportar Excel');initBtn('backup','backup');initBtn('sync','sync');initBtn('close','close');
initBtn('logout','logout','Cerrar sesión');initBtn('go3d','open','Visor 3D');
$('close').onclick=()=>modal.close();
$('export').onclick=async()=>{
 const b=$('export');b.disabled=true;
 try{download(await request('xlsx',{data}),'Gestion del elevador '+new Date().toISOString().slice(0,10)+'.xlsx')}
 catch(e){report(e)}finally{b.disabled=false}
};
$('backup').onclick=backups;
$('recover').onclick=async()=>{
 if(!confirm('El navegador archivará la copia cifrada, sin borrarla. Volverás a los datos iniciales y podrás importar un respaldo JSON desde Copias de seguridad. ¿Continuar?'))return;
 try{
  const old=stored();
  if(old){
   localStorage.setItem(storeKey+'.archivado.'+Date.now(),old);
   localStorage.removeItem(storeKey);
  }
  $('recover').hidden=true;
  await load();
 }catch(e){report(e)}
};
$('sync').onclick=()=>load().then(()=>notify('Datos actualizados')).catch(report);
$('access').onsubmit=async e=>{
 e.preventDefault();const form=e.target,b=form.querySelector('button');
 b.disabled=true;$('loginError').textContent='';
 try{
  await request('login',{user:form.username.value,password:form.password.value});form.password.value='';await load();
 }catch(err){report(err)}
 finally{b.disabled=false}
};
const bc='BroadcastChannel' in window?new BroadcastChannel('gestion-a00'):null;
if(bc)bc.onmessage=e=>{if(e.data==='logout')lock()};
$('logout').onclick=async()=>{
 try{await request('logout');bc?.postMessage('logout');lock();history.replaceState(null,'',location.pathname)}
 catch(e){lock('No se pudo confirmar el cierre de sesión. Volvé a intentarlo con conexión.')}
};
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>lock());
window.addEventListener('pageshow',e=>{if(e.persisted)load().catch(err=>lock(err.message))});
load().catch(err=>lock(err.message==='Ingresá con tu usuario y contraseña.'?'':err.message));
})();
