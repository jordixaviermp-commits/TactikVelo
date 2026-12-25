// «Tus cambios»: todo lo que el ciclista ha decidido en esta ruta, junto a lo que propone el motor, en una sola lista. Se abre
// desde la cabecera de cualquier ventana de detalle. app.js reúne los datos; aquí se comparan las tomas y se escribe la lista.
import {esc,attrs,plural,tag} from './sheet-rows.js';

const SAME=50,NEAR=1000;
/**
 * Diferencias entre dos listas de puntos `{d,label}`: los del ciclista y los del motor, que son su propuesta de partida.
 * Devuelve `{kind,mine,motor}`, con `kind` added, missing, moved o changed, por orden de km.
 */
export function diffPoints(mine,motor){
  const a=mine.map((p,i)=>({...p,i})),b=motor.map((p,i)=>({...p,i})),out=[];
  const pair=(ok,kind)=>{
    const all=[];
    for(const x of a)for(const y of b)if(ok(x,y))all.push([Math.abs(x.d-y.d),x,y]);
    for(const [,x,y] of all.sort((p,q)=>p[0]-q[0])){
      if(!a.includes(x)||!b.includes(y))continue;
      a.splice(a.indexOf(x),1);b.splice(b.indexOf(y),1);if(kind)out.push({kind,mine:x,motor:y});
    }
  };
  const same=(x,y)=>x.label===y.label,close=(x,y)=>Math.abs(x.d-y.d)<NEAR;
  pair((x,y)=>same(x,y)&&Math.abs(x.d-y.d)<SAME);
  pair((x,y)=>same(x,y)&&Math.abs(x.d-y.d)<NEAR*15,'moved');
  pair(close,'changed');
  for(const x of a)out.push({kind:'added',mine:x});
  for(const y of b)out.push({kind:'missing',motor:y});
  return out.sort((p,q)=>(p.mine||p.motor).d-(q.mine||q.motor).d);
}
export const countChanges=groups=>groups.reduce((n,g)=>n+g.rows.length,0);
/** `C`: motor de la ruta y grupos `{name,rows:[{name,mine,motor,to,back,run}]}`. `to` es el sitio donde se cambia. */
export function changesHtml(C,undo=0){
  const n=countChanges(C.groups);let i=0;
  const line=r=>`<div class="cb-row"><button type="button" class="cb-go"${attrs({'data-act':'planner-link','data-pv':r.to})}><b>${esc(r.name)}</b>
      <span>${tag(true)}<strong>${esc(r.mine)}</strong></span><span>${tag(false)}<i>${esc(r.motor)}</i></span></button>${r.run?`<button type="button" class="cb-back" data-cb-back="${i++}" aria-label="${esc((r.back||'Usar motor')+': '+r.name)}">${esc(r.back||'Usar motor')}</button>`:''}</div>`;
  return `<div class="cb-list"><h3 class="tv-section">Tus cambios</h3>
    <button type="button" class="cb-motor" data-act="planner-link" data-pv="motor"><span>${n?`<b>${plural(n,'cambio tuyo','cambios tuyos')}</b>El resto lo decide el motor ${esc(C.engine.replace(/^Motor /,''))}.`:`<b>Sigues al motor ${esc(C.engine.replace(/^Motor /,''))} en todo</b>Lo que cambies saldrá aquí, junto a su propuesta.`}</span><em>Comparar motores ›</em></button>
    ${C.groups.filter(g=>g.rows.length).map(g=>`<h4>${esc(g.name)}<small>${g.rows.length}</small></h4>${g.rows.map(line).join('')}`).join('')}
    ${undo?'<button type="button" class="cb-undo" data-nt-op="undo">Deshacer el último cambio</button>':''}
    <p class="tv-meta">La intensidad, la bicicleta y la hora de salida las eliges siempre tú: no cuentan como cambios.</p>${C.log||''}</div>`;
}
/** Las funciones de volver al motor, en el orden de sus botones. */
export const changeRuns=C=>C.groups.flatMap(g=>g.rows).filter(r=>r.run).map(r=>r.run);
