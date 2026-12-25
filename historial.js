// Historial de una ruta: qué ha cambiado el ciclista, cuándo y en qué km. No depende de la pantalla: compara el plan guardado
// con el de antes, así que recoge cualquier cambio. app.js describe el plan; aquí se comparan, se anotan y se escribe la lista.
import {esc,attrs,plural,badge} from './sheet-rows.js';
import {diffPoints} from './cambios.js';

export const HISTORY_MAX=60;
const JOIN=2*60000;
/** El texto viaja en las copias, que no admiten comillas ni marcas. */
export const plain=t=>String(t??'').replace(/'/g,'’').replace(/"/g,'”').replace(/[<>`]/g,'').slice(0,120);
/** Hasta la v163 se apuntaba como cambio lo que aparecía al activar la comida: valores sin «antes». */
const noise=(r,all)=>r.k==='feeding'||r.k!=='new'&&!r.k.includes(':')&&!/^n\d/.test(r.k)&&(!r.was||!r.now)&&!(r.k.startsWith('p-mio-')&&all.filter(x=>x.k.startsWith('p-')&&Math.abs(x.at-r.at)<1000).length===1);
export function normalizeHistory(rows){
  return (Array.isArray(rows)?rows:[]).filter(r=>r&&typeof r==='object'&&Number.isFinite(r.at)&&typeof r.name==='string'&&typeof r.k==='string').filter((r,i,all)=>!noise(r,all)).slice(-HISTORY_MAX)
    .map(r=>({k:r.k.slice(0,60),at:r.at,name:plain(r.name),was:plain(r.was),now:plain(r.now),...(typeof r.to==='string'?{to:r.to.slice(0,60)}:{}),...(Number.isFinite(r.d)?{d:r.d}:{})}));
}
const KIND={food:['Toma','a','f-tomas'],water:['Relleno','o','f-agua'],bottle:['Bidón en ruta','o','f-bidones'],stop:['Parada','a','f-paradas'],mark:['Punto','o','puntos'],clock:['Control','o','!deadlines'],avoid:['Fuente descartada','a','f-agua']};
const HOW={added:'añadid',missing:'quitad',moved:'movid',changed:'cambiad'};
const kmText=d=>'km '+(d/1000).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const place=p=>p.label+' · '+kmText(p.d);
/**
 * Lo que cambia entre dos descripciones del plan. Cada una es `{shape,facts,points,start}`: `facts` son los valores sueltos
 * `{clave:{name,value,to,d}}`; `points`, las listas `{tipo:[{d,label,to}]}`, con null si la lleva el motor, y `start(tipo)` la
 * lista de la que partió el ciclista. Con otro horario (`shape`) las tomas cambian de km sin que nadie las mueva.
 */
export function historyDiff(a,b){
  const out=[];
  for(const k of new Set([...Object.keys(a.facts),...Object.keys(b.facts)])){
    const x=a.facts[k],y=b.facts[k];if(x?.value===y?.value)continue;
    // Lo que aparece o desaparece entero lo trae la app (activar la comida, otra altitud). Solo cuentan un nombre puesto o un alimento propio.
    // Devolver los vatios a la intensidad también es una decisión suya: si no, los de antes parecerían seguir en el plan.
    if(k==='watts'&&!y){out.push({k,name:x.name,was:x.value,now:'Los de la intensidad',to:x.to});continue}
    if((!x||!y)&&!/^n\d/.test(k)&&!(k.startsWith('p-mio-')&&a.facts.gph&&b.facts.gph))continue;
    const f=y||x;out.push({k,name:f.name,was:x?.value??'',now:y?.value??'',to:f.to,...(Number.isFinite(f.d)?{d:f.d}:{})});
  }
  const fed=x=>!!x.facts.gph,turned=fed(a)!==fed(b);
  for(const [kind,[name,g,to]] of Object.entries(KIND)){
    if(turned&&!['stop','mark','clock'].includes(kind))continue;
    let was=a.points[kind],now=b.points[kind];
    if(!was&&!now)continue;
    if(!now){out.push({k:kind,name:name+'s',was:'A mano',now:'Las del motor'.replace('Las',g==='a'?'Las':'Los'),to});continue}
    if(!was)was=b.start?.(kind);
    if(!was){out.push({k:kind,name:name+'s',was:g==='a'?'Las del motor':'Los del motor',now:'A mano',to});continue}
    for(const r of diffPoints(now,was)){
      if(kind==='food'&&r.kind==='moved'&&a.shape!==b.shape)continue;
      const p=r.mine||r.motor;
      out.push({k:kind+':'+r.kind,name:name+(kind==='avoid'?(r.kind==='missing'?' recuperada':''):' '+HOW[r.kind]+g),was:r.motor?place(r.motor):'',now:r.mine?place(r.mine):'',to:r.mine?.to||to,d:p.d});
    }
  }
  return out;
}
/** Anota los cambios. Los seguidos sobre lo mismo son uno solo, y lo que se pone y se quita enseguida no se anota. */
export function addHistory(list,entries,at){
  const out=[...list];
  for(const e of entries.map(e=>({...e,at,name:plain(e.name),was:plain(e.was),now:plain(e.now)}))){
    const i=out.findLastIndex(p=>at-p.at<JOIN&&p.k!=='new'&&(/:/.test(p.k)&&/^(food|water|bottle|stop|mark|clock|avoid):/.test(p.k)?p.k.split(':')[0]===e.k.split(':')[0]&&p.now===e.was&&p.now!==''||p.now===''&&p.was===e.now&&p.k.split(':')[0]===e.k.split(':')[0]:p.k===e.k));
    if(i<0){out.push(e);continue}
    const p=out.splice(i,1)[0];
    if(p.was===e.now)continue;
    // Añadir y luego mover sigue siendo añadir.
    out.push({...e,was:p.was,...(p.was===''&&e.now?{k:p.k,name:p.name}:{})});
  }
  return out.slice(-HISTORY_MAX);
}
const clock=at=>new Date(at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
export function dayName(at,now=Date.now()){
  const day=t=>new Date(t).setHours(12,0,0,0),n=Math.round((day(now)-day(at))/864e5);
  return n===0?'Hoy':n===1?'Ayer':new Date(at).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'});
}
const change=r=>r.k==='new'?r.now:!r.was?r.now:!r.now?r.was:r.was+' → '+r.now;
/** Lo último que se tocó, en una línea. */
export function lastText(list,now=Date.now()){
  const r=list.filter(r=>r.k!=='new').at(-1);
  return r?r.name+(Number.isFinite(r.d)?' · '+kmText(r.d):'')+' · '+(dayName(r.at,now)==='Hoy'?'':dayName(r.at,now)+' ')+clock(r.at):'';
}
const PIN={food:'food',water:'water',bottle:'bottle',stop:'stop',mark:'info',clock:'clock',avoid:'water'};
const pinOf=k=>/^[wn]\d/.test(k)?'climb':PIN[k.split(':')[0]];
/**
 * Los cambios que se ven en la gráfica: los que siguen en el plan, cada uno donde está ahora. Lo quitado, y las posiciones por
 * las que pasó algo antes de moverlo, solo salen en la lista.
 */
export function historyPins(list){
  const out=[];
  list.forEach((r,i)=>{
    const kind=pinOf(r.k);if(!kind||!Number.isFinite(r.d)||!r.now)return;
    const g=r.k.split(':')[0],later=list.slice(i+1).some(x=>x.k.split(':')[0]===g&&(x.k===r.k&&!/:/.test(r.k)||x.was===r.now));
    if(!later)out.push({id:'hs'+i,i,kind,d:r.d,label:r.name+', '+change(r),small:kmText(r.d).slice(3)});
  });
  return out;
}
/** `pins`: los que se eligen en la gráfica, y `sel` el elegido. Sin ellos, cada línea lleva a su ajuste. */
export function historyHtml(list,total,now=Date.now(),{pins=null,sel=null,byKm=false}={}){
  const rows=[...list].reverse(),mine=rows.filter(r=>r.k!=='new'),spots=mine.filter(r=>Number.isFinite(r.d)).sort((a,b)=>a.d-b.d||a.at-b.at),SHOW=8;
  if(!mine.length)return '<section class="hs"><h3 class="tv-section">Historial</h3><p class="tv-meta">Cada cambio que hagas en esta ruta se apuntará aquí, con su hora y su km.</p></section>';
  const far=spots.at(-1),pinned=new Map((pins||[]).map(p=>[list[p.i],p]));
  const line=(r,when)=>{
    const p=pinned.get(r),on=p&&p.id===sel;
    return p?`<button type="button" class="hs-row is-pin" data-nt-pick="${p.id}" aria-pressed="${on}"><time>${esc(when)}</time><span><b>${esc(r.name)}</b><small>${esc(change(r))}</small></span>${badge(p.kind)}</button>${on?`<p class="hs-go"><button type="button" class="tv-action"${attrs({'data-act':'planner-link','data-pv':r.to||'cambios'})}>Ir a cambiarlo</button></p>`:''}`:link(r,when);
  };
  const link=(r,when)=>`<button type="button" class="hs-row"${attrs({'data-act':'planner-link','data-pv':r.to||'cambios'})}><time>${esc(when)}</time><span><b>${esc(r.name)}</b><small>${esc(change(r))}</small></span></button>`;
  let day='';const timed=rows.map(r=>{const d=dayName(r.at,now),head=d===day?'':`<h4>${esc(d)}</h4>`;day=d;return head+(r.k==='new'?`<p class="hs-new"><time>${clock(r.at)}</time><b>${esc(r.name)}</b></p>`:line(r,clock(r.at)))});
  const old=timed.slice(SHOW).join('');
  return `<section class="hs${pins?' is-list':''}">${pins?'':'<h3 class="tv-section">Historial</h3>'}
    <p class="hs-last"><b>Lo último: ${esc(lastText(list,now))}</b>${far?`<span>El punto más lejano que has tocado es el ${kmText(far.d)}${total?' de '+(total/1000).toLocaleString('es-ES',{maximumFractionDigits:1}):''}.</span>`:''}</p>
    ${spots.length?`<div class="hs-by"><label><input type="radio" name="${pins?'hs-av':'hs'}" value="time"${byKm?'':' checked'}><span>Por hora</span></label><label><input type="radio" name="${pins?'hs-av':'hs'}" value="km"${byKm?' checked':''}><span>Por kilómetro</span></label></div>`:''}
    ${pins&&byKm?'':`<div class="hs-time">${timed.slice(0,SHOW).join('')}${timed.length>SHOW?`<details class="hs-old"${sel&&old.includes(`"${sel}"`)?' open':''}><summary>Ver ${plural(timed.length-SHOW,'anterior','anteriores')}</summary>${old}</details>`:''}</div>`}
    ${pins&&!byKm?'':`${spots.length?`<div class="hs-km">${spots.map(r=>line(r,kmText(r.d).slice(3))).join('')}</div>`:''}`}</section>`;
}
