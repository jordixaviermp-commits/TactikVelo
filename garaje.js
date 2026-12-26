// Mis datos y mi garaje: quién pedalea y con qué bicis. Vale para las rutas nuevas; una ruta ya creada conserva lo suyo hasta
// que el ciclista lo pide. Se abre desde Mi perfil, el buscador, la ruta nueva y Ritmo. Cada cambio se guarda al momento.
// Aquí se pinta y se comprueba lo escrito; app.js guarda y lo aplica a la ruta abierta.
import {n1,esc,plural,attrs,row,num,pick,act,group,edit,check,backButton} from './sheet-rows.js';
import {BIKE_TYPES,BIKE_SUBTYPES} from './rider-profile.js';
import {tyreOptions,positionOptions,descentOptions,gearText} from './bike-setup.js';

export const BIKES_MAX=100;
export const LIMITS={ftp:[80,600,1],mass:[30,150,.1],bike:[5,30,.1]};
const TABS=[['yo','Mis datos'],['bicis','Mi garaje']];
const list=o=>Object.entries(o),kilos=v=>n1(v)+' kg';
const text=(at,value)=>`<span><input type="text"${attrs({autocomplete:'off',...at,value})}></span>`;
export const bikeFacts=b=>[BIKE_TYPES[b.profile].label+(b.subtype&&!BIKE_TYPES[b.profile].label.includes(b.subtype)?' · '+b.subtype:''),b.mass!=null&&kilos(b.mass),b.ftp!=null&&'FTP '+b.ftp+' W',gearText(b)].filter(Boolean).join(' · ');
/** Un número escrito: null si se ha vaciado, NaN si no está entre los límites. */
export const typed=(v,[min,max,step])=>{if(String(v).trim()==='')return null;const n=Number(v);return n>=min&&n<=max?Math.round(n/step)*step:NaN};
const round=v=>v==null?null:Math.round(v*10)/10;

function riderSummary(rider){
  const both=rider.ftp!=null&&rider.mass!=null;
  const say=[rider.ftp!=null&&rider.ftp+' W',rider.mass!=null&&kilos(rider.mass),both&&(rider.ftp/rider.mass).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1})+' W/kg'].filter(Boolean).join(' · ');
  return `<div class="nt-who"><span><b>${say||'Aún no has puesto tus datos'}</b>${both?'El motor los usa en cada ruta nueva. Las que ya tienes no cambian.':'Lo que falte lo estima el motor, y en cada ruta te pedirá confirmarlo.'}</span></div>`;
}
function mineAction(route){
  return route&&!route.same?group('Ruta abierta','','ruta')+edit(act(`Esta ruta usa ${route.ftp} W y ${kilos(route.mass)}`,'Usar los míos',{'data-gj-mine':true},'Conserva lo que tenía al crearla')):'';
}
/** `route`: null sin ruta, o {stage:'setup'|'plan',bike,ftp,mass,same,apply}. */
export function riderRows({rider,route}){
  const down=(k,name)=>row(name,pick({'data-gj':'descent','data-k':k},rider.descent?.[k]||'',list(descentOptions())));
  return riderSummary(rider)
    +group('Fuerza y peso','','fuerza')+edit(row('FTP',num({'data-gj':'ftp',placeholder:'—'},rider.ftp??'','W',...LIMITS.ftp),'La potencia que aguantas alrededor de una hora'),row('Tu peso',num({'data-gj':'mass',placeholder:'—'},rider.mass??'','kg',...LIMITS.mass),'Con la ropa puesta'))
    +group('Cómo bajas','','bajas')+edit(down('road','En asfalto'),down('dirt','En tierra'))+'<p class="nt-why1">Cambia el tiempo previsto en las bajadas y en sus curvas. Si dudas, déjalo en normal.</p>'
    +(route?.stage==='setup'?group('Ruta nueva','','ruta')+edit(row('Aplicar también a esta ruta',check({'data-gj':'apply'},route.apply),'La que estás preparando'))
      :route?`<div data-gj-route>${mineAction(route)}</div>`:'');
}
/** Una línea por bici: la marcada es la de las rutas nuevas; al tocarla se despliegan sus datos. */
export function bikeRow(b,{open=false,first=false,route=null}){
  const num1=(k,name,unit,limits,note)=>row(name,num({'data-gj-bike':b.id,'data-k':k,placeholder:'—'},b[k]??'',unit,...limits),note),choose=(k,name,options,note)=>row(name,pick({'data-gj-bike':b.id,'data-k':k},b[k]||'',options),note);
  const used=route?.bike===b.id;
  return `<div class="nt-food"><label><span class="nt-check"><input type="radio" name="gj-first"${attrs({'data-gj-first':b.id,'aria-label':'Predeterminada en rutas nuevas: '+b.name,checked:first})}></span></label><button type="button" data-gj-open="${esc(b.id)}" aria-expanded="${open}"><span><b>${esc(b.name)}</b><small>${esc(bikeFacts(b))}</small>${first||used?`<small class="gj-is">${[first&&'Para las rutas nuevas',used&&'En esta ruta'].filter(Boolean).join(' · ')}</small>`:''}</span><i>${open?'Cerrar':'Editar'}</i></button></div>`
    +(open?`<div class="nt-foodedit">${edit(row('Nombre',text({'data-gj-bike':b.id,'data-k':'name',maxlength:80},b.name)),
      choose('profile','Modalidad',list(BIKE_TYPES).map(([k,v])=>[k,v.label]),'Fija el aire, la rodadura y el terreno'),choose('subtype','Tipo',BIKE_SUBTYPES[b.profile].map(t=>[t,t])),
      num1('mass','Peso','kg',LIMITS.bike,'Con bidones y bolsas'),num1('ftp','FTP con esta bici','W',LIMITS.ftp,'Vacío: el tuyo'),
      choose('tyre','Neumáticos',list(tyreOptions(b.profile))),choose('position','Postura habitual',list(positionOptions())),
      row('Modelo y medida',text({'data-gj-bike':b.id,'data-k':'tires',maxlength:100,placeholder:'Marca, 700 × 28'},b.tires),'Solo como nota: no cambia el cálculo'),
      route&&!used?act('Usarla en esta ruta','Usar',{'data-gj-use':b.id}):'',act('Eliminar del garaje','Eliminar',{'data-gj-del':b.id},'Las rutas guardadas conservan sus datos'))}</div>`:'');
}
export function bikeRows({bikes,defaultId,route},{open=null,adding=false}={}){
  return `<div class="nt-who"><span><b>${bikes.length?plural(bikes.length,'bici guardada','bicis guardadas'):'Todavía no tienes bicis guardadas'}</b>${bikes.length?'Marca la que usas en las rutas nuevas. Toca una para cambiar sus datos.':'Guarda la tuya para no repetir su peso y sus neumáticos en cada ruta.'}</span></div>`
    +(bikes.length?group('Mis bicis','','bicis')+bikes.map(b=>bikeRow(b,{open:open===b.id,first:b.id===defaultId,route})).join(''):'')
    +(bikes.length>=BIKES_MAX?`<p class="rm-empty">El garaje admite hasta ${BIKES_MAX} bicis.</p>`:`<details class="nt-adv" data-gj-new ${adding||!bikes.length?'open':''}><summary><span><b>Añadir una bici</b><small>Nombre y modalidad; lo demás, después</small></span></summary>${edit(row('Nombre',text({id:'gj-name',maxlength:80,placeholder:'Marca o modelo'},'')),row('Modalidad',pick({id:'gj-kind'},'road_endurance',list(BIKE_TYPES).map(([k,v])=>[k,v.label]))))}<div class="nt-foodadd"><button type="button" class="tv-action is-navy" data-gj-add>Añadir al garaje</button></div></details>`);
}
/** El cambio que pide un control: {rider}, {bikes} o {defaultId} nuevos, {error} con el motivo, o null si no es suyo. */
export function garageChange(G,el){
  const s=el.dataset;
  if(s.gj==='ftp'||s.gj==='mass'){
    const v=typed(el.value,LIMITS[s.gj]);
    return Number.isNaN(v)?{error:s.gj==='ftp'?'El FTP va de 80 a 600 W':'El peso va de 30 a 150 kg'}:{rider:{...G.rider,[s.gj]:round(v)}};
  }
  if(s.gj==='descent')return {rider:{...G.rider,descent:{...G.rider.descent,[s.k]:el.value}}};
  if(s.gjFirst!==undefined)return {defaultId:s.gjFirst};
  if(s.gjBike===undefined)return null;
  const b=G.bikes.find(b=>b.id===s.gjBike);if(!b)return null;
  let v=el.value;
  if(s.k==='name'&&!v.trim())return {error:'La bici necesita un nombre'};
  if(s.k==='mass'||s.k==='ftp'){v=round(typed(v,s.k==='mass'?LIMITS.bike:LIMITS.ftp));if(Number.isNaN(v))return {error:s.k==='mass'?'El peso de la bici va de 5 a 30 kg':'El FTP va de 80 a 600 W'}}
  return {bike:b.id,bikes:G.bikes.map(x=>x===b?{...b,[s.k]:v}:x)};
}

/**
 * `data()` lee lo guardado; `save(change)` guarda `{rider,bikes,defaultId}` y dice si ha podido; `use(id)` pone una bici en la ruta
 * abierta y `mine()`, los datos del ciclista. `ask` confirma antes de borrar.
 */
export function openGarage({tab='yo',bike=null,data,save,use,mine,ask,say,onExit}){
  if(document.getElementById('race-mobile'))return;
  const el=document.createElement('dialog'),note=document.getElementById('toast'),home=note?.parentElement,from=document.activeElement;
  let open=bike,adding=false,apply=true;
  el.id='race-mobile';el.className='tv-ui';el.dataset.sheet='';el.dataset.comida='';el.dataset.garaje='';el.setAttribute('aria-labelledby','gj-title');
  el.innerHTML=`<header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32"><div><h2 class="tv-title" id="gj-title">Mis datos y bicis</h2></div>${backButton()}</header>
    <div class="nt-bar fd-bar"><div class="nt-tabs" role="tablist" aria-label="Mis datos y bicis">${TABS.map(([k,t])=>`<button type="button" role="tab" id="gj-tab-${k}" aria-controls="gj-body" data-gj-tab="${k}">${t}</button>`).join('')}</div></div>
    <div class="rm-scroll nt-body" id="gj-body" role="tabpanel" tabindex="-1"></div>`;
  const body=el.querySelector('.nt-body'),read=()=>{const D=data();return D.route?{...D,route:{...D.route,apply}}:D};
  const key=x=>!body.contains(x)?'':x.id?'#'+CSS.escape(x.id):[...x.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('');
  function render(){
    if(!el.open)return;
    const k=key(document.activeElement),top=body.scrollTop,D=read();
    body.innerHTML=tab==='yo'?riderRows(D):bikeRows(D,{open,adding});body.scrollTop=top;
    body.setAttribute('aria-labelledby','gj-tab-'+tab);
    for(const b of el.querySelectorAll('[data-gj-tab]'))b.setAttribute('aria-selected',b.dataset.gjTab===tab);
    if(k)body.querySelector(k)?.focus({preventScroll:true});
  }
  const later=()=>setTimeout(render),store=r=>{if(r.error||!save(r,{apply})){say(r.error||'No hay espacio para guardar',true);return false}return true};
  body.addEventListener('change',e=>{
    if(e.target.dataset.gj==='apply'){apply=e.target.checked;if(apply&&!store({rider:data().rider})){apply=false;e.target.checked=false}return}
    const r=garageChange(data(),e.target);if(!r)return;
    const saved=store(r);
    if(tab==='yo'){
      // El siguiente campo puede estar ya en edición cuando se atienda un
      // temporizador. Solo cambian el resumen y la acción de la ruta abierta.
      const {rider,route}=read(),action=body.querySelector('[data-gj-route]');
      body.querySelector('.nt-who').outerHTML=riderSummary(rider);
      if(action&&(!action.firstElementChild||route?.same))action.innerHTML=mineAction(route);
      const {gj,k}=e.target.dataset;
      if(gj==='ftp'||gj==='mass')e.target.value=rider[gj]??'';
      if(!saved&&gj==='descent')e.target.value=rider.descent?.[k]||'';
      return;
    }
    later();
  });
  body.addEventListener('click',e=>{
    const fold=e.target.closest('summary')?.parentElement;if(fold){adding=!fold.open;return}
    const s=e.target.closest('button')?.dataset;if(!s)return;
    if(s.gjOpen!==undefined)open=open===s.gjOpen?null:s.gjOpen;
    else if(s.gjUse!==undefined)use(s.gjUse);
    else if(s.gjMine!==undefined)mine();
    else if(s.gjDel!==undefined){
      const D=data(),b=D.bikes.find(b=>b.id===s.gjDel);if(!b||!ask('¿Eliminar «'+b.name+'» de tu garaje? Las rutas guardadas conservan sus datos.'))return;
      if(store({bikes:D.bikes.filter(x=>x!==b)}))open=null;
    }else if(s.gjAdd!==undefined){
      const D=data(),name=body.querySelector('#gj-name').value.trim(),profile=body.querySelector('#gj-kind').value;
      if(!name){say('Pon el nombre de la bici',true);return body.querySelector('#gj-name').focus()}
      const id='b-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10));
      if(!store({bike:id,added:true,bikes:[...D.bikes,{id,name,profile}]}))return;
      open=id;adding=false;render();return body.querySelector(`[data-gj-open="${id}"]`)?.scrollIntoView({block:'start'});
    }else return;
    later();
  });
  el.querySelector('.fd-bar').addEventListener('click',e=>{const k=e.target.closest('[data-gj-tab]')?.dataset.gjTab;if(k){tab=k;open=null;render();body.scrollTop=0}});
  el.querySelector('[data-rm-back]').addEventListener('click',()=>el.close());
  el.addEventListener('close',()=>{if(note)home.append(note);el.remove();from?.isConnected&&from.focus({preventScroll:true});onExit?.()},{once:true});
  document.body.append(el);if(note)el.append(note);
  el.showModal();render();
  if(open)body.querySelector(`[data-gj-open="${CSS.escape(open)}"]`)?.scrollIntoView({block:'start'});
  return el;
}
