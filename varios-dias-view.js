// Cada etapa apunta al identificador de su ruta. La vista no posee copias del
// ritmo, los controles de paso, los avituallamientos ni los códigos del Edge.
import {esc,n0,n1,plural} from './sheet-rows.js';
import {groupPlan} from './varios-dias.js';
import {readStages,stageStart} from './etapas-archivos.js';

const finite=Number.isFinite;
const metric=(x,f,unit)=>finite(x)?f(x)+' '+unit:'—';
const dayName=(g,i)=>(g.kind==='tour'?'Día ':'Etapa ')+(i+1);
const title=g=>g.kind==='tour'?'Salida de varios días':'Carrera por etapas';
const count=g=>g.kind==='tour'?plural(g.ids.length,'día','días'):plural(g.ids.length,'etapa','etapas');
const date=ms=>finite(ms)?new Date(ms).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Sin fecha';
const inputDate=ms=>{const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
function length(ms){
  if(!finite(ms))return '—';
  const m=Math.round(ms/60000);
  return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0')+' min':'');
}
const distance=d=>[metric(d.km,n1,'km'),finite(d.gain)?'+'+n0(d.gain)+' m':'Sin desnivel registrado'].join(' · ');
const small=s=>'<span class="tv-meta">'+esc(s)+'</span>';
const action=(a,t,cls='')=>`<button type="button" class="tv-action ${cls}" ${a}>${t}</button>`;
const chevron='<span aria-hidden="true" class="md-arrow">›</span>';
const entry=(attrs,name,note)=>`<button type="button" class="tv-row" ${attrs}><span><b>${esc(name)}</b>${small(note)}</span>${chevron}</button>`;

export function groupLink(group,id){
  const i=group?.ids.indexOf(id)??-1;
  if(i<0)return '';
  return `<div class="tv-ui md-link"><button type="button" data-act="multi-current" data-id="${esc(group.id)}" class="tv-row" aria-haspopup="dialog">
  <span class="tv-label">${esc(group.name)}</span><b>${dayName(group,i)} de ${group.ids.length}</b>${chevron}</button></div>`;
}

function summary(group,entries){
  const p=groupPlan(group,entries),max=Math.max(0,...p.days.map(d=>d.work||0));
  const stats=[['Distancia',metric(p.km,n1,'km')],['Desnivel',metric(p.gain,n0,'m+')],['Tiempo de ruta',length(p.total)],['Trabajo',metric(p.work,n0,'kJ')]];
  const first=p.days.find(d=>!d.ready&&!d.missing),focus=p.days.findIndex(d=>d.priority);
  const completed=p.ready===group.ids.length;
  const rows=p.days.map((d,i)=>{
    const id=esc(d.id),label=dayName(group,i);
    if(d.missing)return `<li class="tv-panel md-day"><b>${label} · Ruta no disponible</b>${small('Edita el orden para sustituirla o quitarla.')}</li>`;
    const work=finite(d.work)?`<div class="md-work"><span aria-hidden="true"><i style="width:${max?100*d.work/max:0}%"></i></span><b>${n0(d.work)} kJ</b></div>`:'';
    const details=[i&&finite(d.prior)?n0(d.prior)+' kJ previos':'',i&&finite(d.gap)&&d.gap>=0?'Entre etapas '+length(d.gap):''].filter(Boolean);
    return `<li class="tv-panel md-day" data-md-day="${id}">
      <div class="md-day-head"><b class="tv-label">${label}</b>${d.priority?'<span class="tv-state">Objetivo</span>':''}
        ${p.hardest===d.id?'<span class="tv-state">Más kJ</span>':''}
        <span class="tv-meta">${esc(date(d.start))}</span></div>
      <button class="md-main" type="button" data-md-open="${id}" aria-label="Abrir ${label} en Planner · ${esc(d.name)}">
        <span><b>${esc(d.name)}</b>${small(distance(d))}</span><b class="md-clock">${d.ready?length(d.total):'Preparar'}</b>${chevron}</button>
      ${work}
      ${details.length?small(details.join(' · ')):''}
      ${d.issue?`<p class="tv-notice is-warn">${esc(d.issue)}</p>`:''}
      <div class="md-controls">
        ${d.ready?action(`data-md-pace="${id}" aria-label="Editar ritmo de ${label}"`,esc([d.pace,finite(d.np)?'NP '+n0(d.np)+' W':''].filter(Boolean).join(' · ')||'Ritmo')+' ›') :
          action(`data-md-prepare="${id}"`,'Crear estrategia',first===d?'is-primary':'')}
        ${action(`data-md-date="${id}" aria-label="Fecha y hora de ${label}"`,'Fecha')}
      </div>
    </li>`;
  }).join('');
  return `<section class="md-summary">
    <div class="md-topline"><span class="tv-meta">${title(group)} · ${count(group)}</span>${action('data-md-edit','Editar')}</div>
    <div class="md-stats tv-panel">${stats.map(([label,value])=>`<div><span class="tv-meta">${label}</span><b class="tv-value">${value}</b></div>`).join('')}</div>
    ${!completed?small(p.ready+' de '+group.ids.length+' con estrategia. Los totales pendientes se completan al planificar cada día.'):''}
    ${focus>=0?`<div class="md-keyline tv-panel"><b class="tv-label">${dayName(group,focus)} · Objetivo</b>${small(focus===0?'Empiezas con la etapa objetivo.':finite(p.days[focus].prior)?n0(p.days[focus].prior)+' kJ de trabajo previsto antes de la salida.':'Falta calcular el trabajo de las etapas anteriores.')}</div>`:''}
    <ol class="md-list">${rows}</ol>
    ${action('data-md-add',group.kind==='tour'?'Añadir día':'Añadir etapa')}
    ${small('Los kJ comparan el trabajo previsto. Cada día conserva su propio ritmo, horario y código Garmin.')}
  </section>`;
}

function editor(g,all,pending,first){
  const used=new Set(g.ids),byId=new Map(all.map(r=>[r.id,r]));
  const choices=all.filter(r=>!used.has(r.id));
  const ordered=g.ids.map((id,i)=>{
    const route=pending.get(id)||byId.get(id),key=g.key===id,e=esc(id),lab=dayName(g,i);
    const when=pending.has(id)?stageStart(first,i):route?.start;
    const desc=route?[distance(route),date(when)].join(' · '):'Quita esta etapa para continuar';
    return `<li class="md-selected" data-md-ordered="${e}">
      <span class="md-index tv-label">${i+1}</span><div><b>${esc(route?.name||'Ruta no disponible')}</b>${small(desc)}
      ${route?.filename?small(route.filename):''}</div>
      <div class="md-order">
        ${action(`data-md-key="${e}" aria-pressed="${key}" aria-label="Marcar ${lab} como objetivo"`,key?'✓ Objetivo':'Objetivo')}
        ${action(`data-md-up="${e}" aria-label="Subir ${lab}" ${!i?'disabled':''}`,'↑')}
        ${action(`data-md-down="${e}" aria-label="Bajar ${lab}" ${i===g.ids.length-1?'disabled':''}`,'↓')}
        ${action(`data-md-remove="${e}" aria-label="Quitar ${lab} del grupo"`,'×')}
      </div></li>`;
  }).join('');
  return `<section class="md-editor">
    <fieldset class="md-kind"><legend class="tv-label">Tipo de salida</legend>
      ${['race','tour'].map(kind=>action(`data-md-kind="${kind}" aria-pressed="${kind===g.kind}"`,title({kind}))).join('')}</fieldset>
    <label class="tv-label">Nombre ${g.kind==='race'?'de la edición':'de la salida'}
      <input type="text" maxlength="100" data-md-name value="${esc(g.name)}" placeholder="${g.kind==='race'?'Nombre de la prueba y año':'Nombre de la salida'}"></label>
    ${action('data-md-import','Añadir GPX o FIT','is-navy')}<input type="file" data-md-file accept=".gpx,.fit" multiple hidden>
    ${pending.size?`<label class="tv-label">Inicio del primer día<input data-md-start type="datetime-local" value="${inputDate(first)}"></label>
      ${small('Los archivos nuevos siguen el orden de la lista, un día por etapa. '+(g.kind==='race'?'Empiezan en MTB · A competir.':'Empiezan en Z2.')+' Puedes cambiar la fecha y el ritmo de cada día. Las rutas guardadas conservan su plan.')}`:''}
    ${ordered?`<div class="tv-panel"><div class="md-caption"><b class="tv-section">Orden de salida</b>${small(count(g))}</div><ol class="md-list">${ordered}</ol></div>`:''}
    ${choices.length?`<div class="tv-panel"><div class="md-caption"><b class="tv-section">Mis rutas</b>${small('Añade en orden de salida')}</div>
      ${choices.map(r=>`<button type="button" class="tv-row" data-md-pick="${esc(r.id)}"><span><b>${esc(r.name)}</b>${small(distance(r))}${small(date(r.start)+' · '+(r.ready?r.pace:'Pendiente de plan'))}</span><span class="md-plus" aria-hidden="true">+</span></button>`).join('')}</div>`:
      !ordered?small('Puedes elegir varios archivos a la vez. Cada recorrido tendrá su propia estrategia.') : ''}
    ${g.id?action('data-md-delete','Desagrupar rutas'):''}
  </section>`;
}

// El borrador y los archivos sin guardar viven solo en este diálogo.
export function openMultiDay(api){
  const modal=document.createElement('dialog');
  modal.id='multi-day';modal.className='tv-ui';modal.setAttribute('aria-labelledby','md-title');
  const pending=new Map();
  // Las rutas de versiones anteriores pueden requerir reconstruir el perfil.
  // Durante la edición, cambiar el orden o el objetivo no cambia los perfiles.
  let rows=null;
  const entries=()=>rows??=api.entries();
  let selected=api.selected||'',view=selected?'summary':api.groups().length?'list':'edit';
  let draft={id:'',name:'',kind:'race',ids:[],key:null},first=api.first,busy=false,dirty=false;
  const find=s=>modal.querySelector(s),group=()=>api.groups().find(g=>g.id===selected);
  const message=text=>{const box=find('[role=alert]');box.textContent=text;box.hidden=!text;if(text)box.scrollIntoView({block:'nearest'})};
  function render(focus='',preserve=false){
    const y=modal.scrollTop,g=group();
    if(view==='summary'&&!g)view='list';
    const edit=view==='edit';
    const head=edit?(draft.id?'Editar etapas':'Varios días'):view==='summary'?esc(g.name):'Varios días';
    const content=edit?editor(draft,entries(),pending,first):view==='summary'?summary(g,entries()):`
      <section class="md-groups">${action('data-md-new','Crear grupo de etapas','is-primary')}
      <div class="tv-panel">${api.groups().map(x=>entry(`data-md-group="${esc(x.id)}"`,x.name,title(x)+' · '+count(x))).join('')}</div></section>`;
    const back=view!=='list'&&api.groups().length;
    modal.innerHTML=`<header class="md-header">${back?action('data-md-back aria-label="Volver"','‹'):''}
      <h2 tabindex="-1" id="md-title" class="tv-title">${head}</h2>${action('data-md-close aria-label="Cerrar"','×')}</header>
      ${content}<div class="md-bottom"><p role="alert" class="tv-notice is-warn" hidden></p>
      ${edit?action('data-md-save','Guardar'+(draft.ids.length?' '+count(draft):''),'is-primary'):''}</div>`;
    modal.scrollTop=preserve?y:0;
    const target=focus&&find(focus);
    (target||find('h2')).focus({preventScroll:true});
    if(target)target.scrollIntoView({block:'nearest'});
  }
  function leave(back){
    if(busy||dirty&&!confirm('¿Descartar los cambios sin guardar?'))return;
    if(!back){modal.close();return}
    pending.clear();dirty=false;
    if(view==='edit'&&selected)view='summary';
    else{view='list';selected=''}
    render();
  }
  function startEdit(g){
    draft=g?{...g,ids:[...g.ids]}:{id:'',name:'',kind:'race',ids:[],key:null};
    const start=g&&entries().find(row=>row.id===g.ids[0])?.start;
    dirty=false;first=finite(start)?start:api.first;view='edit';render();
  }
  async function waiting(job){
    busy=true;modal.setAttribute('aria-busy','true');
    try{await job()}catch(e){if(modal.open)message(e.message||'No se han guardado los cambios.')}
    finally{busy=false;modal.removeAttribute('aria-busy')}
  }
  modal.addEventListener('cancel',e=>{e.preventDefault();leave(false)});
  modal.addEventListener('close',()=>{modal.remove();api.exit()},{once:true});
  modal.addEventListener('input',e=>{
    if(e.target.matches('[data-md-name]')){draft.name=e.target.value;dirty=true}
  });
  modal.addEventListener('change',async e=>{
    const f=e.target;
    if(f.matches('[data-md-start]')){
      if(!f.value||!finite(new Date(f.value).getTime())){message('Elige la fecha y la hora del primer día.');return}
      first=new Date(f.value).getTime();dirty=true;message('');
      // Conserva el campo y el botón que se vaya a pulsar al salir del calendario.
      modal.querySelectorAll('[data-md-ordered]').forEach((item,i)=>{
        const route=pending.get(item.dataset.mdOrdered);
        if(route)item.querySelector('.tv-meta').textContent=distance(route)+' · '+date(stageStart(first,i));
      });
    }
    if(!f.matches('[data-md-file]')||!f.files.length||busy)return;
    const files=[...f.files];f.value='';
    await waiting(async()=>{
      const stages=await readStages(files);
      for(const row of stages){pending.set(row.id,row);draft.ids.push(row.id)}
      dirty=true;render('[data-md-start]',true);
    });
  });
  modal.addEventListener('click',async e=>{
    const b=e.target.closest('button');
    if(!b||busy)return;
    const s=b.dataset;
    if('mdClose'in s)return leave(false);
    if('mdBack'in s)return leave(true);
    if('mdNew'in s)return startEdit(null);
    if('mdGroup'in s){selected=s.mdGroup;view='summary';return render()}
    if('mdEdit'in s||'mdAdd'in s)return startEdit(group());
    if('mdImport'in s)return find('[data-md-file]').click();
    const id=s.mdOpen||s.mdPace||s.mdPrepare||s.mdDate;
    if(id){
      if(!api.canOpen(id))return message('Esta ruta ya no está disponible.');
      modal.close();api.open(id,s.mdPace?'pace':s.mdDate?'date':'plan',selected);return;
    }
    if('mdDelete'in s){
      if(!confirm('¿Desagrupar las etapas? Las rutas y sus estrategias seguirán en Mis rutas.'))return;
      if(!api.remove(draft.id))return message('No se pudo guardar el cambio.');
      selected='';view='list';dirty=false;pending.clear();render();return;
    }
    if('mdSave'in s){
      const name=draft.name.trim();
      if(!name){message('Escribe un nombre para identificar estas etapas.');return find('[data-md-name]').focus()}
      if(!draft.ids.length)return message('Añade una ruta guardada o un archivo GPX o FIT.');
      if(pending.size&&!find('[data-md-start]').value)return message('Indica el inicio del primer día.');
      return waiting(async()=>{
        rows=null;
        selected=await api.save({...draft,name},pending,first);
        pending.clear();dirty=false;view='summary';render();
      });
    }
    let focus='';
    if(s.mdKind){draft.kind=s.mdKind;focus='[data-md-kind="'+draft.kind+'"]'}
    else if(s.mdPick){
      const start=!draft.ids.length&&entries().find(r=>r.id===s.mdPick)?.start;
      if(finite(start))first=start;
      draft.ids.push(s.mdPick);focus='[data-md-key="'+s.mdPick+'"]'}
    else if(s.mdRemove){
      draft.ids=draft.ids.filter(x=>x!==s.mdRemove);pending.delete(s.mdRemove);
      if(draft.key===s.mdRemove)draft.key=null;
      focus='[data-md-import]';
    }
    else if(s.mdKey){draft.key=draft.key===s.mdKey?null:s.mdKey;focus='[data-md-key="'+s.mdKey+'"]'}
    else if(s.mdUp||s.mdDown){
      const i=draft.ids.indexOf(s.mdUp||s.mdDown),j=i+(s.mdUp?-1:1);
      if(i<0||j<0||j>=draft.ids.length)return;
      [draft.ids[i],draft.ids[j]]=[draft.ids[j],draft.ids[i]];
      focus='[data-md-key="'+draft.ids[j]+'"]';
    }else return;
    dirty=true;render(focus,true);
  });
  document.body.append(modal);render();modal.showModal();
}
