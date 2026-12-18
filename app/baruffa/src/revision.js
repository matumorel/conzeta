'use strict'
const $ = id => document.getElementById(id)
const projects = JSON.parse($('catalogue').textContent)
const images = JSON.parse($('images').textContent)
$('images').remove()
const byId = new Map(projects.map(p => [p.id,p]))
const categories={calculo:'Cálculo estructural',diseno:'Diseño mecánico',simulacion:'Simulación'}
const marks = {calculo:'beam',diseno:'box',simulacion:'waves'}
const types = [['all','Todos',''],['pending','Pendientes','clock'],['ok','Aprobados','circle'],['nda','Con NDA','lock']]
const icons={
  layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  star:'<path d="m12 2.6 2.93 5.92 6.54.95-4.75 4.62 1.12 6.52L12 17.53l-5.84 3.08 1.12-6.52-4.75-4.62 6.54-.95z"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.3c-1 .7-2 .9-2 2.5M12 17h.01"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"/>',
  upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"/>',
  sheet:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  down:'<path d="m6 9 6 6 6-6"/>',left:'<path d="m15 6-6 6 6 6"/>', right:'<path d="m9 6 6 6-6 6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  box:'<path d="m12 2 9 5v10l-9 5-9-5V7zm0 20V12m9-5-9 5-9-5m4.5-2.5 9 5"/>',
  beam:'<path d="M4 3h16v4h-6v10h6v4H4v-4h6V7H4z"/>',
  waves:'<path d="M2 6q2.5-4 5 0t5 0t5 0t5 0M2 12q2.5-4 5 0t5 0t5 0t5 0M2 18q2.5-4 5 0t5 0t5 0t5 0"/>',
  sliders:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  sort:'<path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/>',
  check:'<path d="m4.8 12 4.6 4.8L20 6.5"/>',
  circle:'<circle cx="12" cy="12" r="9.4"/><path d="m8 12 2.6 2.6L16 9"/>',
  clock:'<circle cx="12" cy="12" r="9.4"/><path d="M12 6.5v6l3.5 2"/>',
  expand:'<path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6m0 6 6.5-6.5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  alert:'<path d="m10.4 4-8.2 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.8-3L13.6 4a1.9 1.9 0 0 0-3.2 0zM12 9v4M12 17v.1"/>',
  file:'<path d="M5 2h9l5 5v15H5zM14 2v5h5M9 12h6m-6 4h5"/>'
}
function icon(name){return name?`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`:''}
function esc(v){return String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function norm(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
document.querySelectorAll('[data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon)})
const STORE='gpro.portfolio.v1'
const newReview = () => ({status:'pending',star:false,note:'',scores:null})
const initial = ['021','085','030','122','053','109','052','100','134','011','064','083','025','113','145','094','123','055','137','086']
const rank = p => initial.includes(p.id)?initial.indexOf(p.id):initial.length
const tag = id => id.startsWith('C')?id:'P-'+id
const score = r => r.scores?.reduce((x,y)=>x+y,0)??-1
const index=new Map(projects.map(p=>[p.id,norm([p.title,p.id,tag(p.id),categories[p.category],p.folder,p.source].join(' '))]))
let reviews = {}, tab='all', starred=false, list=false, shown=[], queue=[], active='', timer, lastTrigger=null
function review(id){return reviews[id]||newReview()}
function validate(data){
  if(data.format!==STORE||!Array.isArray(data.items)||data.items.length!==projects.length)throw Error()
  const next={}
  for(const row of data.items){
    const {id,version,status,star,note,scores}=row
    if(!byId.has(id)||next[id]||version!==byId.get(id).version)throw Error()
    if(!['pending','ok','nda'].includes(status)||typeof star!=='boolean'||typeof note!=='string'||note.length>1200)throw Error()
    if(scores!==null&&(!Array.isArray(scores)||scores.length!==4||scores.some(v=>![0,1,2].includes(v))))throw Error()
    if(status!=='ok'&&(star||scores))throw Error()
    next[id]={status,star,note,scores}
  }
  return next
}
function pack(){
  return {format:STORE,date:new Date().toISOString(),items:projects.map(p=>({id:p.id,version:p.version,...review(p.id)}))}
}
function storageOk(ok){
  $('storageWarning').hidden=ok
  $('saved').hidden=!ok
}
function save(){
  try{localStorage.setItem(STORE,JSON.stringify(pack()));storageOk(true)}
  catch{storageOk(false)}
}
try{
  const stored=localStorage.getItem(STORE)
  if(stored)reviews=validate(JSON.parse(stored))
  else{localStorage.setItem(STORE+'.test','1');localStorage.removeItem(STORE+'.test')}
}catch{storageOk(false)}
function notify(msg,undo=null){
  clearTimeout(timer)
  $('message').textContent=msg
  $('undo').hidden=!undo
  $('undo').onclick=()=>{undo?.();$('feedback').hidden=true}
  $('feedback').hidden=false
  timer=setTimeout(()=>$('feedback').hidden=true,5000)
}
function media(p){
  return images[p.id]?`<img loading="lazy" decoding="async" src="data:image/webp;base64,${images[p.id]}" alt="${esc(p.title)}">`:`<span>${icon('file')} Sin captura</span>`
}
function buttons(p){
  const r=review(p.id), approved=r.status==='ok', nda=r.status==='nda'
  return `<button class="ndaChoice" data-act="nda" role="checkbox" aria-checked="${nda}" aria-label="Con NDA, ${esc(p.title)}"><span class="check">${nda?icon('check'):''}</span>Con NDA</button>
    <button class="approve" data-act="ok" aria-pressed="${approved}" aria-label="${approved?'Quitar aprobación de':'Aprobar'} ${esc(p.title)}" ${nda?'disabled':''}>${icon('check')}${approved?'Aprobado':'Aprobar'}</button>`
}
function favorite(p,long=false){
  const yes=review(p.id).star
  const label=yes?'Quitar de destacados':'Destacar proyecto'
  return `<button class="fav" aria-pressed="${yes}" title="${label}" aria-label="${label}" data-act="star">${icon('star')}${long?label:''}</button>`
}
function desc(p){
  const n=score(review(p.id))
  return `<div class="specialty">${icon(marks[p.category])}${categories[p.category]}${n>=0?' · '+n+'/8':''}</div>`
}
function label(p){
  const status=review(p.id).status
  if(status==='nda')return `<span class="tag nda">${icon('lock')}Con NDA</span>`
  if(status==='ok')return `<span class="tag ok">${icon('circle')}Aprobado</span>`
  if(p.warning)return `<span class="tag flag">${icon('alert')}Revisar</span>`
  if(p.reference)return '<span class="tag">Referencia</span>'
  return `<span class="enlarge">${icon('expand')}</span>`
}
function card(p){
  const r=review(p.id), title=esc(p.title)
  return `<article class="card" data-id="${p.id}" data-status="${r.status}">
    <button class="art paper ${p.warning||p.reference?'fit':''}" data-act="open" aria-label="Ver ${title}, ${tag(p.id)}">${media(p)}
      <span class="code">${tag(p.id)}</span>${label(p)}
    </button>
    <div class="cardBody"><div class="cardTitle"><button data-act="open">${title}</button>${r.status==='ok'?favorite(p):''}</div>
      ${desc(p)}<div class="actions">${buttons(p)}</div>
    </div>
  </article>`
}
function filterProjects(){
  const q=norm($('search').value), cat=$('cat').value,order=$('order').value,collection=$('collection').value,kind=$('kind').value
  let filtered=projects.filter(p=>{
    const r=review(p.id)
    return (starred?r.star&&r.status==='ok':tab==='all'||r.status===tab)
      &&(!q||index.get(p.id).includes(q))&&(!cat||cat===p.category)&&(!kind||p.kind===kind)
      &&(!collection||(collection==='shared')===p.id.startsWith('C'))
      &&(!$('risk').checked||p.warning)&&(!$('ref').checked||p.reference)
  })
  if(order==='title')filtered.sort((a,b)=>a.title.localeCompare(b.title,'es'))
  if(order==='rank')filtered.sort((a,b)=>score(review(b.id))-score(review(a.id)))
  if(order==='default')filtered.sort((a,b)=>rank(a)-rank(b))
  return filtered
}
function summary(){
  const counts={all:projects.length,ok:0,nda:0,pending:0}
  let stars=0
  for(const p of projects){const r=review(p.id);counts[r.status]++;if(r.star)stars++}
  $('tabs').innerHTML=types.map(([key,name,ic])=>`<button class="${tab===key?'current':''}" aria-pressed="${tab===key}" data-tab="${key}">${icon(ic)}${name}<span class="badge">${counts[key]}</span></button>`).join('')
  $('starCount').textContent=stars||''
  $('counter').innerHTML=`<b>${counts.ok+counts.nda}</b> de ${counts.all} revisados`
  const progress=document.querySelector('progress')
  progress.value=counts.ok+counts.nda
  progress.max=counts.all
  $('csv').disabled=counts.ok===0
  $('catText').textContent=$('cat').selectedOptions[0].textContent
  $('orderText').textContent=$('order').selectedOptions[0].textContent
  const extra=[$('collection').value,$('kind').value,$('risk').checked,$('ref').checked].filter(Boolean).length
  $('filterCount').textContent=extra
  $('filterCount').hidden=!extra
  const filtering=!!(extra||$('cat').value||$('search').value)
  $('results').hidden=!filtering
  $('count').textContent=shown.length===1?'1 proyecto':shown.length+' proyectos'
  $('foot').textContent=shown.length+' de '+projects.length+' proyectos'
  $('empty').hidden=!!shown.length
  if(!shown.length){
    let [head,body,action]=filtering?['Sin coincidencias','Probá con otro nombre o cambiá los filtros.','Limpiar filtros']:
      starred?['Todavía no hay destacados','Aprobá un proyecto y tocá la estrella para incluirlo en esta selección.','Ver proyectos']:
      tab==='pending'?['Revisión completa','Podés guardar las decisiones desde «Exportar revisión».','Ver todos']:
      tab==='nda'?['Sin proyectos marcados con NDA','Al marcar la casilla «Con NDA», el proyecto queda excluido de la selección.','Ver todos']:
      ['Todavía no hay aprobados','Usá «Aprobar» en cada trabajo que pueda pasar a la selección.','Ver todos']
    $('empty').innerHTML=`${icon(filtering?'search':starred?'star':'layers')}<h2>${head}</h2><p>${body}</p><button class="outline">${action}</button>`
    $('empty').querySelector('button').onclick=()=>filtering?resetFilters():nav(false)
  }
}
function draw(){
  const next=filterProjects(),container=$('projects')
  const current=new Map([...container.children].map(item=>[item.dataset.id,item]))
  const desired=[]
  for(const p of next){
    const old=current.get(p.id),state=JSON.stringify([review(p.id).status,review(p.id).star,score(review(p.id))])
    if(old){
      if(old.dataset.state!==state){
        const template=document.createElement('template')
        template.innerHTML=card(p)
        const updated=template.content.firstElementChild
        old.innerHTML=updated.innerHTML
        old.dataset.state=state
        old.dataset.status=review(p.id).status
      }
      desired.push(old)
      continue
    }
    const template=document.createElement('template')
    template.innerHTML=card(p)
    const item=template.content.firstElementChild
    item.dataset.state=state
    desired.push(item)
  }
  let cursor=container.firstElementChild
  for(const item of desired){
    if(item===cursor){cursor=cursor.nextElementSibling;continue}
    container.insertBefore(item,cursor)
  }
  const keep=new Set(desired)
  for(const item of [...container.children])if(!keep.has(item))item.remove()
  shown=next
  summary()
}
function nav(stars){
  starred=stars;tab='all'
  for(const key of ['allNav','starNav']){
    const on=stars===(key==='starNav')
    $(key).classList.toggle('current',on)
    if(on)$(key).setAttribute('aria-current','page')
    else $(key).removeAttribute('aria-current')
  }
  document.querySelector('h1').textContent=stars?'Proyectos destacados':'Revisión de proyectos'
  $('introText').textContent=stars?'Compará los proyectos aprobados y puntuá cada uno desde su ficha.':'Marcá los proyectos con NDA y aprobá los que puedan formar parte del portfolio.'
  document.querySelector('.summary').hidden=stars
  $('order').value=stars?'rank':'default'
  resetFilters()
}
function resetFilters(onlyExtra=false){
  $('kind').value='';$('collection').value='';$('risk').checked=false;$('ref').checked=false
  if(!onlyExtra){$('cat').value='';$('search').value=''}
  draw()
}
function change(id,action){
  const scrollX=window.scrollX,scrollY=window.scrollY
  const p=byId.get(id),before=review(id),next={...before}
  if(action==='star'){
    if(before.status!=='ok')return
    next.star=!before.star
  }else{
    if(action==='ok'&&before.status==='nda')return
    next.status=action===before.status?'pending':action
    if(next.status!=='ok'){next.star=false;next.scores=null}
  }
  function commit(){
    reviews[id]=next;save();draw()
    if($('detail').open){details();return}
    const msg=action==='star'?(next.star?'Agregado a destacados':'Quitado de destacados'):
      ({pending:'Pendiente de revisión',ok:'Aprobado para la selección',nda:'Con NDA · Excluido de la selección'})[next.status]
    notify(tag(id)+' · '+msg,()=>{reviews[id]=before;save();draw()})
    const trigger=document.querySelector(`article[data-id="${id}"] [data-act="${action}"]`)
    trigger?.focus({preventScroll:true})
    window.scrollTo({left:scrollX,top:scrollY,behavior:'instant'})
  }
  if(next.status==='ok'&&action==='ok'&&(p.warning||p.reference||!images[id])){
    confirmAction('Verificá los permisos',`<p><b>${esc(p.title)}</b></p><p>${esc(p.warning||p.note)}</p><p>Confirmá que verificaste que el proyecto puede pasar a la selección. Las capturas siguen siendo privadas.</p>`,'Confirmar aprobación',commit)
  }else commit()
}
const scoreLabels=['Tipo de encargo buscado','Aporte del ingeniero','Resultado comprobable','Imagen publicable']
function details(){
  const p=byId.get(active),r=review(p.id),i=queue.indexOf(active)
  const src=p.source?`${p.folder} / ${p.source}`:p.folder
  const source=`<div class="source">${icon('file')}<div><b>${p.kind}${p.page?' · Página '+p.page:''}</b>${esc(src)}</div></div>`
  const flags=(p.warning?`<p class="warning">${icon('alert')}${esc(p.warning)}</p>`:'')+(p.note?`<p class="warning gray">${esc(p.note)}</p>`:'')
  const rate=`<details class="rating"><summary>Puntuar para el portfolio · <span id="total">${r.scores?score(r)+'/8':'Sin puntaje'}</span></summary>
      <small>0 = sin evidencia, 1 = parcial, 2 = claro. Elegí los cuatro valores para obtener el total.</small>
      ${scoreLabels.map((label,k)=>`<label class="spread">${label}<select aria-label="${label}" data-k="${k}">${['','0','1','2'].map(v=>`<option value="${v}" ${v===String(r.scores?.[k]??'')?'selected':''}>${v||'–'}</option>`).join('')}</select></label>`).join('')}
    </details>`
  $('detail').innerHTML=`<div class="detailBar"><div class="row"><button class="iconOnly" aria-label="Proyecto anterior" data-act="prev" ${i===0?'disabled':''}>${icon('left')}</button>
    <span>${i+1} de ${queue.length}</span><button class="iconOnly" aria-label="Proyecto siguiente" data-act="next" ${i===queue.length-1?'disabled':''}>${icon('right')}</button></div>
    <span>${tag(p.id)} · ${types.find(t=>t[0]===r.status)[1].replace(/s$/,'').replace('Con NDA','Con NDA')}</span>
    <button class="iconOnly" aria-label="Cerrar ficha" data-act="close">${icon('close')}</button></div>
    <div class="detailLayout">
      <button class="paper large" data-act="zoom" aria-label="Ampliar captura" ${!images[p.id]?'disabled':''}>${media(p)}${images[p.id]?`<span class="enlarge">${icon('expand')}</span>`:''}</button>
      <div class="details"><h2>${esc(p.title)}</h2>${desc(p)}${source}${flags}
      <div class="decision">${buttons(p)}</div>
      ${r.status==='ok'?favorite(p,true)+rate:''}
      <label class="notes">Notas privadas<textarea id="notes" maxlength="1200" placeholder="Permisos, correcciones o ideas para el portfolio…" rows="3"></textarea></label>
      </div>
    </div>`
  $('notes').value=r.note
  $('notes').oninput=e=>{reviews[p.id]={...review(p.id),note:e.target.value};save()}
  $('detail').querySelectorAll('.rating select').forEach(sel=>sel.onchange=()=>{
    const vals=[...$('detail').querySelectorAll('.rating select')].map(el=>el.value)
    const scores=vals.includes('')?null:vals.map(Number)
    reviews[p.id]={...review(p.id),scores}
    $('total').textContent=scores?score(review(p.id))+'/8':'Sin puntaje'
    save();draw()
  })
}
function move(offset){
  const id=queue[queue.indexOf(active)+offset]
  if(id){active=id;details();$('detail').scrollTop=0}
}
function show(id){
  active=id;queue=shown.map(p=>p.id)
  $('feedback').hidden=true
  details();$('detail').showModal();$('detail').scrollTop=0
}
function zoom(){
  const p=byId.get(active)
  $('zoom').innerHTML=`${media(p)}<button class="iconOnly" aria-label="Cerrar ampliación">${icon('close')}</button>`
  $('zoom').querySelector('button').onclick=()=>$('zoom').close()
  $('zoom').querySelector('img').onclick=e=>e.target.classList.toggle('magnified')
  $('zoom').showModal()
}
function info(title,content,cta,action){
  $('info').innerHTML=`<div class="dialogTitle"><h2 id="infoTitle">${title}</h2><button class="iconOnly" id="dismiss" aria-label="Cerrar">${icon('close')}</button></div>
    ${content}<div class="actions2">${action?'<button id="cancel" class="outline">Cancelar</button>':''}<button class="primary" id="confirm">${cta}</button></div>`
  $('dismiss').onclick=()=>$('info').close()
  if(action)$('cancel').onclick=$('dismiss').onclick
  $('confirm').onclick=()=>{$('info').close();action?.()}
  $('info').showModal()
}
function confirmAction(title,content,cta,fn){info(title,content,cta,fn)}
$('help').onclick=()=>info('Cómo revisar',`<p>Todos los proyectos empiezan <b>pendientes</b>. Abrí una imagen para ampliarla, ver su origen o anotar una duda. Usá las flechas para cambiar de proyecto.</p>
  <p><b>Con NDA</b> excluye el proyecto. Al destildarlo vuelve a pendientes. Si hay dudas, dejalo pendiente.</p>
  <p><b>Aprobar</b> lo habilita para la selección interna. Podés marcarlo con una estrella y puntuarlo en la ficha. Al retirar la aprobación se quitan su estrella y su puntaje.</p>
  <p><b>Exportar revisión</b> permite devolver el archivo JSON con las decisiones y las notas privadas. La lista CSV incluye únicamente los aprobados.</p>
  <p>Los cambios se guardan en este navegador. Guardá una copia antes de mover el HTML o cambiar de equipo. Este archivo contiene material confidencial. Nada se publica desde acá.</p>`,'Entendido')
function saveFile(name,body,type){
  const blob = new Blob([body],{type})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=name
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function csvText(){
  const filtered=projects.filter(p=>review(p.id).status==='ok')
    .sort((a,b)=>Number(review(b.id).star)-Number(review(a.id).star)||score(review(b.id))-score(review(a.id)))
  const rows=[['Código','Proyecto','Especialidad','Destacado','Puntaje sobre 8'],...filtered.map(p=>{
    const r=review(p.id)
    return [tag(p.id),p.title,categories[p.category],r.star?'Sí':'No',r.scores?score(r):'']
  })]
  return '\ufeff'+rows.map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')
}
const stamp=()=>new Date().toISOString().slice(0,10)
$('json').onclick=()=>saveFile('revision-privada-'+stamp()+'.json',JSON.stringify(pack(),null,2),'application/json')
$('csv').onclick=()=>saveFile('proyectos-aprobados-'+stamp()+'.csv',csvText(),'text/csv;charset=utf-8')
$('load').onclick=()=>$('loadFile').click()
$('loadFile').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>3000000)throw Error()
    const next=validate(JSON.parse(await file.text()))
    const count=status=>Object.values(next).filter(v=>v.status===status).length
    confirmAction('Importar revisión',`<p>El archivo contiene ${count('ok')} aprobados, ${count('nda')} con NDA y ${count('pending')} pendientes.</p><p>Esto reemplazará las decisiones, notas y puntajes de este navegador.</p>`,'Importar',()=>{
      const prior=reviews;reviews=next;save();nav(false)
      notify('Revisión importada',()=>{reviews=prior;save();draw()})
    })
  }catch{info('Archivo incompatible','<p>Elegí una revisión JSON exportada desde esta versión del catálogo. Tus decisiones se conservaron.</p>','Cerrar')}
}
const menus={files:'export',filters:'filter'}
function closeMenus(){
  for(const [id,b] of Object.entries(menus)){$(id).hidden=true;$(b).setAttribute('aria-expanded','false')}
}
for(const [id,b] of Object.entries(menus)){
  $(b).onclick=()=>{
    const open=$(id).hidden;closeMenus()
    if(open){$(id).hidden=false;$(b).setAttribute('aria-expanded','true')}
  }
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.anchor')||e.target.closest('#files button,#apply'))closeMenus()
})
$('allNav').onclick=()=>nav(false)
$('starNav').onclick=()=>nav(true)
$('clear').onclick=()=>resetFilters()
$('clearExtra').onclick=()=>resetFilters(true)
$('search').oninput=draw
for(const id of ['cat','collection','kind','risk','ref','order'])$(id).onchange=draw
$('tabs').onclick=e=>{
  const btn=e.target.closest('[data-tab]')
  if(btn){tab=btn.dataset.tab;draw()}
}
for(const k of ['grid','list'])$(k).onclick=()=>{
  list=k==='list';$('grid').setAttribute('aria-pressed',!list);$('list').setAttribute('aria-pressed',list)
  $('projects').classList.toggle('rows',list)
}
for(const panel of ['projects','detail'])$(panel).addEventListener('click',e=>{
  const button=e.target.closest('[data-act]')
  if(!button||button.disabled)return
  const act=button.dataset.act
  const id=button.closest('.card')?.dataset.id||active
  if(act==='open')show(id)
  else if(act==='close')$('detail').close()
  else if(act==='zoom')zoom()
  else if(act==='prev'||act==='next')move(act==='prev'?-1:1)
  else if(['nda','ok','star'].includes(act))change(id,act)
})
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeMenus()
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select')||$('info').open||$('zoom').open)return
  if($('detail').open){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
  }else if(e.key==='/'){e.preventDefault();$('search').focus()}
})
draw()

