// Lo que comes y bebes siempre: bidón y geles, despensa, hora tipo y sudoración.
// Las mismas filas salen en Nutrición (para una ruta) y en Mi perfil (para todas, también sin ruta abierta).
import {icon} from './book-view.js';
import {normalizeHabits,HABIT_PRODUCTS_MAX} from './rider-profile.js';
import {n0,esc,plural,attrs,badge,row,num,pick,check,act,group,edit,tag,remove,backButton} from './sheet-rows.js';

const KINDS=[['gel','Gel'],['solido','Barrita o sólido']];
export const facts=f=>[f.hc?n0(f.hc)+' g de hidratos':'',f.na?n0(f.na)+' mg de sodio':'',f.caf?n0(f.caf)+' mg de cafeína':'',f.kind==='bebida'?n0(f.ml)+' ml':''].filter(Boolean).join(' · ')||(f.kind==='bebida'?'':'Sin gramos: no suma');
const fold=(id,name,note,open,html)=>`<details class="nt-adv" data-nt-open="${id}" ${open?'open':''}><summary><span><b>${name}</b><small>${note}</small></span></summary>${html}</details>`;
const text=(at,value)=>`<span><input type="text"${attrs({maxlength:30,autocomplete:'off',...at,value})}></span>`;

// ---------- Despensa ----------
/** Una fila por alimento: la casilla dice si lo llevas; al tocarla se despliegan sus valores. */
export function foodRow(f,{open=false,only=false}={}){
  const drink=f.kind==='bebida',value=(k,name,unit,max,step=1,min=0)=>row(name,num({'data-pf':f.id,'data-k':k},f[k],unit,min,max,step));
  const note=f.muted?'No se usa: mandan tus geles y barritas habituales':only&&f.on?`El plan usa ${f.use} de ${f.stock}`:f.use?'El plan usa '+f.use:'';
  const box=drink?badge('bottle'):check(f.habit?{'data-nt-habit':f.id,disabled:!f.on,'aria-label':'Lo llevo: '+f.name}:{'data-pon':f.id,'aria-label':'Lo llevo: '+f.name},f.on);
  const name=`<span><b>${esc(f.name)}</b>${f.own?tag(true):''}<small>${esc(facts(f))}</small>${note?`<small class="${f.muted||only&&f.use>f.stock?'is-bad':''}">${note}</small>`:''}</span>`;
  return `<div class="nt-food${f.on||drink?'':' is-off'}"><label>${box}</label>${f.habit?`<button type="button" data-hb-open>${name}<i>Cambiar</i></button>`:`<button type="button" data-nt-food="${esc(f.id)}" aria-expanded="${open}">${name}<i>${open?'Cerrar':'Editar'}</i></button>`}</div>`
    +(only&&f.on&&!drink?`<div class="nt-item nt-stock"><span></span><span>Unidades que llevas</span><span class="nt-step"><button type="button" data-act="stock" data-id="${esc(f.id)}" data-n="-1" aria-label="Llevar uno menos de ${esc(f.name)}" ${f.stock<1?'disabled':''}>${icon('minus')}</button><b>${f.stock}</b><button type="button" data-act="stock" data-id="${esc(f.id)}" data-n="1" aria-label="Llevar uno más de ${esc(f.name)}">${icon('plus')}</button></span></div>`:'')
    +(open&&!f.habit?`<div class="nt-foodedit">${edit(row('Nombre',text({'data-pf':f.id,'data-k':'name'},f.name)),
      value('hc','Hidratos','g',150),value('na','Sodio','mg',2000,10),value('caf','Cafeína','mg',400,5),drink?value('ml','Cantidad','ml',1000,50,100):'',
      f.factory?act('De fábrica: '+esc(f.factory.name),'Usar',{'data-act':'pantry-factory','data-id':f.id},facts(f.factory)):'',f.mine?act('Borrar de tu despensa','Borrar',{'data-act':'pantry-del','data-id':f.id}):'')}</div>`:'');
}
export const foodList=(foods,{open,only,opened})=>{
  const one=f=>foodRow(f,{open:open===f.id,only});
  return group('Alimentos','','despensa')+foods.filter(f=>f.kind!=='bebida').map(one).join('')
    +fold('newfood','Añadir un alimento tuyo','Nombre, tipo e hidratos',opened.has('newfood'),edit(row('Nombre',text({id:'pn-name',placeholder:'Ej.: Membrillo'},'')),row('Tipo',pick({id:'pn-kind'},'solido',[['solido','Sólido'],['gel','Gel o blando'],['bebida','Bebida (bidón)'],['sales','Sales']])),row('Hidratos',num({id:'pn-hc'},25,'g',0,150)))+'<div class="nt-foodadd"><button type="button" class="tv-action is-navy" data-act="pantry-add">Añadir a la despensa</button></div>')
    +group('Bebidas','Para los rellenos')+foods.filter(f=>f.kind==='bebida').map(one).join('');
};
export const factoryRow=()=>act('Valores de fábrica','Volver',{'data-act':'pantry-reset'},'Borra también tus alimentos propios');

// ---------- Bidón y geles ----------
/** `mix`: {ml,bottleHc,count,gels} más `manual`, `pinned`, `restore` y `products` (los de la despensa, para elegirlos por su nombre). */
export function habitRows(mix,{open=null,opened,profile=false}){
  const gel=(g,i)=>`<div class="nt-food${g.on?'':' is-off'}"><label>${check({'data-hg':i,'data-k':'on','aria-label':'Lo llevo: '+g.name},g.on)}</label><button type="button" data-hb-edit="${i}" aria-expanded="${open===i}"><span><b>${esc(g.name)}</b><small>${g.kind==='solido'?'Barrita':'Gel'} · ${esc(facts(g))}</small></span><i>${open===i?'Cerrar':'Editar'}</i></button></div>`
    +(open===i?`<div class="nt-foodedit">${edit(row('Nombre',text({'data-hg':i,'data-k':'name',list:'hb-names'},g.name)),row('Tipo',pick({'data-hg':i,'data-k':'kind'},g.kind||'gel',KINDS)),row('Hidratos por unidad',num({'data-hg':i,'data-k':'hc'},g.hc,'g',1,150)),act('Quitar de los habituales','Quitar',{'data-hb-del':i}))}</div>`:'');
  const full=mix.gels.length>=HABIT_PRODUCTS_MAX;
  return (mix.manual?'<p class="rm-empty">Conservas tus bidones manuales. Se cambian en Avituallamiento.</p>'
      :group('Bidón de salida','','bidon')+edit(row('Tamaño',pick({'data-hb':'ml'},mix.ml,[500,600,750,950].map(v=>[v,v+' ml']))),
        row('Cuántos llevas',pick({'data-hb':'count'},mix.count||'',[...(mix.count?[]:[['','Según la ruta']]),...[1,2,3,4].concat(mix.count>4?[mix.count]:[]).map(n=>[n,n])])),
        row('Hidratos por bidón',num({'data-hb':'bottleHc',placeholder:'Auto'},mix.bottleHc??'','g',0,250),'Vacío: los calcula el motor. Con 0, solo agua')))
    +group('Geles y barritas',mix.gels.length+' de '+HABIT_PRODUCTS_MAX,'geles')
    +`<p class="nt-why1">${mix.pinned?`El plan mantiene ${mix.pinned}: estos productos se usan en el reparto automático.`:mix.gels.length?(profile?'Marca los que llevas normalmente. ':'Marca los que llevas hoy. ')+'Sustituyen a los de su tipo en la despensa.':'Sin ninguno, el plan usa los de tu despensa.'}</p>`
    +mix.gels.map(gel).join('')
    +`<datalist id="hb-names">${mix.products.map(p=>`<option value="${esc(p.name)}">${p.hc} g</option>`).join('')}</datalist>`
    +(full?'':fold('newgel','Añadir un gel o una barrita','El tuyo, con los gramos de su envase',opened.has('newgel'),edit(row('Nombre',text({id:'hb-name',list:'hb-names',placeholder:'Marca'},'')),row('Tipo',pick({id:'hb-kind'},'gel',KINDS)),row('Hidratos por unidad',num({id:'hb-hc',placeholder:'0'},'','g',1,150)))+'<div class="nt-foodadd"><button type="button" class="tv-action is-navy" data-hb-add>Añadir a los habituales</button></div>'))
    +(mix.restore?edit(act('Los de Mi perfil','Recuperar',{'data-hb-restore':true},'Vuelve a tu bidón y tus productos de siempre')):'');
}
/** El cambio que pide un control: {next} con los habituales nuevos, {error} con el motivo o null si no es suyo. */
export function habitChange(mix,el,body){
  const s=el.dataset,h={ml:mix.ml,bottleHc:mix.bottleHc??null,gels:mix.gels.map(g=>({...g})),...(mix.count?{count:mix.count}:{})};
  const known=(name,hc)=>[...mix.gels,...mix.products].find(p=>p.name===name&&p.hc===hc),pantry=name=>mix.products.find(p=>p.name===name);
  if(s.hb==='ml')h.ml=+el.value;
  else if(s.hb==='count'){if(+el.value)h.count=+el.value;else delete h.count}
  else if(s.hb==='bottleHc')h.bottleHc=el.value===''?null:Math.max(0,Math.min(250,Math.round(+el.value)));
  else if(s.hg!==undefined){
    const g=h.gels[+s.hg];if(!g)return null;
    if(s.k==='on')g.on=el.checked;
    else if(s.k==='name')g.name=el.value.trim();
    else if(s.k==='kind')g.kind=el.value;
    else g.hc=Math.round(+el.value);
    if(s.k==='name'||s.k==='hc'){const p=known(g.name,g.hc);g.na=p?.na??0;g.caf=p?.caf??0}
  }
  else if(s.hbDel!==undefined)h.gels.splice(+s.hbDel,1);
  else if(s.hbAdd!==undefined){
    const get=id=>body.querySelector('#hb-'+id),name=get('name').value.trim(),match=pantry(name),hc=Math.round(+get('hc').value)||match?.hc||0,p=known(name,hc);
    if(!name||!hc)return {error:'Pon el nombre y los gramos de hidratos'};
    h.gels.push({name,hc,na:p?.na??0,caf:p?.caf??0,on:true,kind:!get('hc').value&&match?match.kind:get('kind').value});
  }
  else return null;
  const next=normalizeHabits(h);
  // Sin nada propio no se guarda nada: es lo mismo que no tener habituales.
  if(!next&&(h.ml!==600||h.bottleHc!==null||h.gels.length||h.count))return {error:'Revisa el nombre y los gramos (de 1 a 150), y no repitas el mismo producto'};
  return {next};
}

// ---------- Mi hora tipo ----------
/** Una hora con sus tomas, que se repite toda la salida. `gph` es el objetivo de la ruta, si hay ruta. */
export function hourRows(H,gph=null){
  const free=new Set(H.slots.map(s=>s.min)),spot=m=>`calc(26px + (100% - 52px)*${m/60})`;
  const slot=(s,k)=>`<div class="nt-slot"><div class="nt-slot-top"><label><span>A los</span>${`<select${attrs({'data-hmin':k,'aria-label':'Minuto de la toma '+(k+1)})}>${[...new Set([...Array(12).keys()].map(m=>m*5).concat(s.min))].sort((a,b)=>a-b).map(m=>`<option value="${m}"${m===s.min?' selected':free.has(m)?' disabled':''}>${m}${m!==s.min&&free.has(m)?' (ya usado)':''}</option>`).join('')}</select>`}<span>min</span></label><b>${n0(s.hc)} g</b>${remove('Quitar la toma de los '+s.min+' min',{'data-act':'hour-del-slot','data-s':k})}</div>
      ${s.items.map((it,i)=>`<div class="nt-item"><span>${badge('food')}</span><span>${esc(it.name)}${it.on?'':'<small class="is-bad">No está en tu despensa: no cuenta</small>'}</span><span class="nt-step"><button type="button" data-act="hour-step" data-s="${k}" data-i="${i}" data-d="-1" aria-label="${it.n>1?'Uno menos de':'Quitar'} ${esc(it.name)}">${icon('minus')}</button><b>${it.n}</b><button type="button" data-act="hour-step" data-s="${k}" data-i="${i}" data-d="1" aria-label="Uno más de ${esc(it.name)}" ${it.n>=6?'disabled':''}>${icon('plus')}</button></span></div>`).join('')}
      ${row(s.items.length?'Añadir otro alimento':'Qué tomas a ese minuto',pick({'data-hadd':k},'',[['','Elegir…'],...H.foods.map(f=>[f.id,f.name])]))}</div>`;
  const warn=[H.close&&'Tienes dos tomas a menos de 5 minutos: sepáralas si quieres comer con calma.',H.manual&&'Has editado las tomas a mano: tu hora tipo se aplicará cuando vuelvas a automático.',H.short&&'Salida corta: tu hora tipo no llega a aplicarse.'].filter(Boolean);
  const sum=!H.slots.length?'Pon lo que sueles tomar a cada minuto de la hora, por ejemplo 2 dátiles a los 15 min. Se repite toda la salida.'
    :`Cada hora: ${n0(H.hc)} g de comida${gph==null?', sin contar la bebida.':`${H.drink?` y unos ${n0(H.drink)} g de bebida`:''}, ${n0(H.hc+H.drink)} g de tus ${gph} g/h.`} En la primera hora nada antes del minuto 10, ni en los últimos 10 de la ruta.`;
  return group('Mi hora tipo',plural(H.slots.length,'toma','tomas')+' cada hora','hora')+`<div class="nt-clock" aria-hidden="true"><i></i>${[0,15,30,45,60].map(m=>`<span style="left:${spot(m)}">${m}</span>`).join('')}${H.slots.map(s=>`<b style="left:${spot(s.min)}">${icon('food')}</b>`).join('')}</div>`
    +H.slots.map(slot).join('')+edit(act(H.slots.length?'Otra toma en la hora':'Primera toma de la hora','Añadir',{'data-act':'hour-add-slot',disabled:H.slots.length>=12}),row('Apartarlas de rampas y bajadas',check({'data-hour':'terrain'},H.terrain),'Mueve cada toma hasta 8 min'))
    +`<p class="nt-why1">${sum}</p>`+warn.map(t=>`<p class="rm-empty nt-bad">${t}</p>`).join('');
}

// ---------- Mi perfil › Mi comida y bebida ----------
const TABS=[['bidon','Bidón y geles'],['despensa','Despensa'],['hora','Hora tipo'],['sudor','Sudoración']];
/** Lo que elige el control que tenía el foco, para devolvérselo tras repintar. */
const focusKey=el=>el?.id?'#'+CSS.escape(el.id):el?[...el.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join(''):'';
/** `data()` lee lo guardado; `save(habits)` guarda los habituales y dice si ha podido. Lo demás lo atiende app.js. */
export function openMyFood({tab='bidon',food=null,data,save,say,onExit}){
  if(document.getElementById('race-mobile'))return;
  const el=document.createElement('dialog'),opened=new Set(),note=document.getElementById('toast'),home=note?.parentElement,from=document.activeElement;
  let gel=null;
  el.id='race-mobile';el.className='tv-ui';el.dataset.sheet='';el.dataset.comida='';el.setAttribute('aria-labelledby','fd-title');
  el.innerHTML=`<header class="rm-top"><img alt="" src="icons/mark.svg" width="32" height="32"><div><h2 class="tv-title" id="fd-title">Mi comida y bebida</h2></div>${backButton()}</header>
    <div class="nt-bar fd-bar"><div class="nt-tabs" role="tablist" aria-label="Mi comida y bebida">${TABS.map(([k,t])=>`<button type="button" role="tab" id="fd-tab-${k}" aria-controls="fd-body" data-fd-tab="${k}">${t}</button>`).join('')}</div></div>
    <div class="rm-scroll nt-body" id="fd-body" role="tabpanel" tabindex="-1"></div>`;
  const body=el.querySelector('.nt-body');
  function html(D){
    if(tab==='despensa'){const n=D.foods.filter(f=>f.kind!=='bebida'&&f.on).length;return `<div class="nt-who"><span><b>${plural(n,'alimento marcado','alimentos marcados')}</b>El plan elige entre los que marques. Los gramos vienen en el envase: toca uno para poner los de tu marca.</span></div>`+foodList(D.foods,{open:food,opened})+edit(factoryRow())}
    if(tab==='hora')return '<div class="nt-who"><span><b>Lo que comes en una hora cualquiera</b>Se aplica en las rutas donde elijas «Mi hora tipo», en Nutrición › Ajustes.</span></div>'+hourRows(D.hour);
    if(tab==='sudor')return '<div class="nt-who"><span><b>Cuánto y cómo sudas con calor</b>Es tu punto de partida. En cada ruta el motor lo baja si hace frío, y puedes cambiarlo allí sin tocar esto.</span></div>'+edit(row('Sudoración habitual',pick({'data-water-sweat':true},D.sweat.level,D.sweat.levels),'Mucho: acabas con el maillot empapado'),row('Sal en el sudor',pick({'data-sweat-salt':true},D.sweat.salt,[['low','Poca'],['normal','Normal'],['high','Mucha']]),'Mucha: te quedan marcas blancas en la ropa'));
    return '<div class="nt-who"><span><b>Lo que llevas normalmente</b>Se usa en las rutas nuevas, al elegir «Usar mis bidones» y «Usar mis alimentos». En cada ruta puedes cambiarlo sin tocar esto.</span></div>'+habitRows(D.mix,{open:gel,opened,profile:true});
  }
  function render(){
    if(!el.open)return;
    const key=body.contains(document.activeElement)?focusKey(document.activeElement):'',top=body.scrollTop;
    body.innerHTML=html(data());body.scrollTop=top;
    body.setAttribute('aria-labelledby','fd-tab-'+tab);
    for(const b of el.querySelectorAll('[data-fd-tab]'))b.setAttribute('aria-selected',b.dataset.fdTab===tab);
    if(key)body.querySelector(key)?.focus({preventScroll:true});
  }
  const later=()=>setTimeout(render);
  function store(r){
    if(r.error){say(r.error,true);return false}
    if(!save(r.next)){say('No hay espacio para guardar',true);return false}
    return true;
  }
  body.addEventListener('change',e=>{
    const t=e.target;
    if(t.id==='hb-name'){const p=data().mix.products.find(p=>p.name===t.value.trim());if(p&&!body.querySelector('#hb-hc').value){body.querySelector('#hb-hc').value=p.hc;body.querySelector('#hb-kind').value=p.kind}return}
    if(/^(hb|pn)-/.test(t.id))return;
    const r=habitChange(data().mix,t,body);if(r)store(r);
    later();
  });
  body.addEventListener('click',e=>{
    const fold=e.target.closest('summary')?.parentElement;
    if(fold?.dataset.ntOpen){fold.open?opened.delete(fold.dataset.ntOpen):opened.add(fold.dataset.ntOpen);return}
    const b=e.target.closest('button');if(!b)return;
    const s=b.dataset;
    if(s.ntFood!==undefined)food=food===s.ntFood?null:s.ntFood;
    else if(s.hbEdit!==undefined)gel=gel===+s.hbEdit?null:+s.hbEdit;
    else if(s.hbAdd!==undefined||s.hbDel!==undefined){if(!store(habitChange(data().mix,b,body)))return;gel=null;if(s.hbAdd!==undefined)opened.delete('newgel')}
    if(s.act==='pantry-add'&&body.querySelector('#pn-name').value.trim())opened.delete('newfood');
    later();
  });
  el.querySelector('.fd-bar').addEventListener('click',e=>{const k=e.target.closest('[data-fd-tab]')?.dataset.fdTab;if(k){tab=k;food=gel=null;render();body.scrollTop=0}});
  el.querySelector('[data-rm-back]').addEventListener('click',()=>el.close());
  el.addEventListener('close',()=>{if(note)home.append(note);el.remove();from?.isConnected&&from.focus({preventScroll:true});onExit?.()},{once:true});
  document.body.append(el);if(note)el.append(note);
  el.showModal();render();
  if(food)body.querySelector(`[data-nt-food="${CSS.escape(food)}"]`)?.scrollIntoView({block:'start'});
  return el;
}
