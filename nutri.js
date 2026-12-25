// Nutrición: qué comes, cuánto y cuándo. Es una de las dos caras de la ventana que comparte con Avituallamiento (agua.js).
// Aquí solo se pinta y se recoge el cambio. Los controles llevan los mismos atributos `data-*` que las páginas del Planner,
// así que los atiende app.js; lo propio de esta pantalla (arrastrar, volver al motor) va por `change`.
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {editorFor} from './book-edit.js';
import {workRanges} from './logic.js';
import {n0,esc,clamp,plural,attrs,badge,row,num,pick,check,act,info,group,edit,tag,decided,remove} from './sheet-rows.js';

/** Aviso principal: lo más urgente de la comida. `go` dice adónde lleva tocarlo. */
export function nutriVerdict(D){
  if(!D.feeding&&!D.official)return {level:'warn',text:'Nutrición sin configurar',go:''};
  if(D.review)return {level:'warn',text:D.review+': revisa las tomas',go:'tomas'};
  if(D.official)return {level:'ok',text:n0(D.target)+' g de hidratos en toda la ruta',go:''};
  const low=D.hours.filter(h=>h.low);
  if(D.pct<85)return {level:'warn',text:'Faltan '+n0(D.target-D.hc)+' g de hidratos',go:'food'};
  if(low.length)return {level:'warn',text:(low.length>1?low.length+' horas':'Hora '+(low[0].h+1))+' por debajo del objetivo',go:'food'};
  if(D.caf>D.cafMax)return {level:'warn',text:'Demasiada cafeína: '+n0(D.caf)+' mg',go:'food'};
  if(D.pct>115)return {level:'warn',text:'Un '+(D.pct-100)+' % más de hidratos que tu objetivo',go:'food'};
  return {level:'ok',text:'Hidratos cubiertos',go:''};
}
/** Qué supone tu g/h frente a lo que propone el motor para tu ritmo. */
export function carbMessage({value,proposal,lo,hi,label,hours,bands}){
  if(proposal==null)return {text:'Confirma tu FTP en Ritmo y el motor te propondrá los g/h según tu intensidad.',off:false};
  if(value===proposal)return {text:`Sale de tu ritmo, ${label}: entre ${lo} y ${hi} g/h.`,off:false};
  if(value>=lo&&value<=hi)return {text:`Sigues dentro del rango para tu ritmo, ${label}: entre ${lo} y ${hi} g/h.`,off:false};
  const diff=Math.round(Math.abs(value-proposal)*hours);
  if(value<lo)return {text:`Por debajo del rango para ${label}: ${n0(diff)} g menos en toda la ruta.`,off:true};
  const other=bands.find(b=>!b.mine&&value>=b.lo&&value<=b.hi);
  return {text:`${other?`Es lo que el motor propone para ${other.label}, no para ${label}`:`Por encima del rango para ${label}`}: ${n0(diff)} g más en toda la ruta. Pruébalo antes en un entrenamiento.`,off:true};
}
/** Carril de la gráfica: hidratos de cada hora, comida y bebida, frente al objetivo. */
export const hoursLane=D=>({h:20,draw:x=>D.hours.map(h=>{
  const a=x(h.from)+(h.h?1:0),width=Math.max(1,x(h.to)-1-a),f=Math.min(1,h.food/(h.target||1))*width,dr=Math.min(width-f,h.drink/(h.target||1)*width),at=v=>v.toFixed(1);
  const label=[`Hora ${h.h+1} · ${n0(h.hc)} de ${n0(h.target)} g`,`${n0(h.hc)}/${n0(h.target)} g`,n0(h.hc)+' g'].map(t=>D.official?n0(h.target)+' g':t).find(t=>width>t.length*6.7+6)||'';
  return `<rect class="nt-h" x="${at(a)}" width="${at(width)}" height="20"/><rect class="nt-f" x="${at(a)}" width="${at(f)}" height="20"/><rect class="nt-d" x="${at(a+f)}" width="${at(dr)}" height="20"/><rect class="nt-o ${h.low?'is-low':''}" x="${at(a+.5)}" y=".5" width="${at(Math.max(0,width-1))}" height="19"/>${label?`<text x="${at(a+width/2)}" y="14" text-anchor="middle">${label}</text>`:''}`;
}).join('')});

const MODES=[['kj','Por kJ'],['time','Por tiempo'],['adaptive','Adaptativa'],['off','Del plan']];
const pos=g=>100*(clamp(g,20,120)-20)/100;
/** Referencias que ya tenía la página Objetivo. */
const PRESETS=[[40,'Rodaje suave'],[80,'Ritmo de marcha'],[100,'Competición / Ultra']];

function make(api){
  const {change,native,opened,body,find}=api;
  let food=null;
  const off=()=>!api.D.feeding&&!api.D.official;
  const points=()=>api.D.points2.filter(p=>p.kind==='food');

  // ---------- Tomas ----------
  function editor(p){
    return p.station?edit(act('Se come en '+esc(p.station),'Ver la parada',{'data-nt-cross':'agua:stop:'+p.d})):'<div data-nt-meal></div>';
  }
  const line=p=>`<button type="button" class="rm-point rm-food" data-nt-pick="${p.id}" aria-expanded="${p.id===api.sel}"><span class="rm-number">${numberKm(p.d)}</span><span class="rm-label">${badge('food')}<span><b>${esc(p.label)}</b>${p.own?tag(true):''}${p.note?`<span class="rm-water-note">${esc(p.note)}</span>`:''}</span></span><strong>${api.D.clock(p.d)}</strong></button>${p.id===api.sel?`<div class="rm-detail nt-detail">${editor(p)}</div>`:''}`;
  function meals(){
    const D=api.D,all=points();
    if(D.official)return '<div class="rm-head nt-legs"><span>Tramo</span><span>Hidratos</span></div>'+D.legs.map(l=>`<div class="nt-leg"><span><b>Km ${numberKm(l.from)} – ${numberKm(l.to)}</b><small>${esc(l.name)}</small></span><strong>${n0(l.hc)} g</strong></div>`).join('')
      +'<p class="rm-empty">Lo que toca comer entre un puesto y el siguiente. Confirma con la organización qué dan en cada uno.</p>';
    return D.hours.map((o,i)=>{
      const list=all.filter(p=>p.d>=o.from&&(p.d<o.to||i===D.hours.length-1)),max=Math.max(o.target,o.hc)||1;
      return `<div class="nt-hour" data-nt-hour="${o.h}"><span>Hora ${o.h+1} · ${D.clock(o.from)}</span><i><u style="width:${100*o.food/max}%"></u><s style="width:${100*o.drink/max}%"></s></i><b class="${o.low?'is-bad':''}">${n0(o.hc)}/${n0(o.target)} g</b>${o.low?`<small>Faltan ${n0(o.target-o.hc)} g en esta hora</small>`:!list.length&&o.drink>=.8*o.target&&o.target>0?'<small class="nt-calm">La bebida ya cubre la hora</small>':''}</div>`+list.map(line).join('');
    }).join('')||'<p class="rm-empty">Sin tomas previstas. Elige un km en la gráfica y añade la primera.</p>';
  }

  // ---------- Ajustes ----------
  function carbs(){
    const c=api.D.carb,own=c.own,msg=carbMessage(c);
    // Con muchos rangos juntos solo se nombran los que caben.
    const names=c.bands.filter((b,i)=>i===0||pos((b.lo+b.hi)/2)-pos((c.bands[i-1].lo+c.bands[i-1].hi)/2)>12);
    return `<div class="nt-guide"><div class="nt-duo"><div><span>El motor propone</span><strong>${c.proposal??'—'}<small> g/h</small></strong></div><div class="${own?'is-own':''}"><span>${own?'Tú decides':'Tu plan'}</span><label class="nt-type"><input type="number" data-nt-gph min="1" max="200" step="1" inputmode="numeric" value="${c.value}" aria-label="Hidratos por hora que decides"><small> g/h</small></label></div></div>
      <div class="nt-scale"><div class="nt-track">${c.bands.map(b=>`<i class="${b.mine?'is-mine':''}" style="left:${pos(b.lo)}%;width:${Math.max(1,pos(b.hi)-pos(b.lo))}%"></i>`).join('')}${c.proposal!=null?`<u style="left:${pos(c.proposal)}%"></u>`:''}</div><input type="range" data-nt-carbs min="20" max="120" step="1" value="${clamp(c.value,20,120)}" aria-label="Hidratos por hora"></div>
      <div class="nt-names">${names.map(b=>`<span class="${b.mine?'is-mine':''}" style="left:${pos((b.lo+b.hi)/2)}%"><b>${esc(b.short)}</b>${b.mine?'tu ritmo':b.lo+'–'+b.hi}</span>`).join('')}</div>
      <p class="${own&&msg.off?'is-off':''}">${esc(msg.text)}</p>${api.D.drinkOver?`<p class="is-off">Solo con la bebida tomas unos ${n0(api.D.drinkOver)} g/h, más que tu objetivo: baja los gramos de los bidones o bebe más despacio.</p>`:''}${own&&c.proposal!=null?`<button type="button" class="tv-action is-navy" data-nt-op="gph-auto">Usar los ${c.proposal} g/h del motor</button>`:''}
      <div class="nt-chips" role="group" aria-label="Valores habituales">${PRESETS.map(([v,t])=>`<button type="button" data-nt-preset="${v}" aria-pressed="${c.value===v}"><b>${v}</b>${t}</button>`).join('')}</div>${c.note?`<p class="nt-why1">${esc(c.note)}</p>`:''}</div>`;
  }
  /** Una hora con sus tomas, que se repite toda la salida. */
  function hourType(){
    const H=api.D.hour,free=new Set(H.slots.map(s=>s.min)),spot=m=>`calc(26px + (100% - 52px)*${m/60})`;
    const slot=(s,k)=>`<div class="nt-slot"><div class="nt-slot-top"><label><span>A los</span>${`<select${attrs({'data-hmin':k,'aria-label':'Minuto de la toma '+(k+1)})}>${[...new Set([...Array(12).keys()].map(m=>m*5).concat(s.min))].sort((a,b)=>a-b).map(m=>`<option value="${m}"${m===s.min?' selected':free.has(m)?' disabled':''}>${m}${m!==s.min&&free.has(m)?' (ya usado)':''}</option>`).join('')}</select>`}<span>min</span></label><b>${n0(s.hc)} g</b>${remove('Quitar la toma de los '+s.min+' min',{'data-act':'hour-del-slot','data-s':k})}</div>
      ${s.items.map((it,i)=>`<div class="nt-item"><span>${badge('food')}</span><span>${esc(it.name)}${it.on?'':'<small class="is-bad">No está en tu despensa: no cuenta</small>'}</span><span class="nt-step"><button type="button" data-act="hour-step" data-s="${k}" data-i="${i}" data-d="-1" aria-label="${it.n>1?'Uno menos de':'Quitar'} ${esc(it.name)}">${icon('minus')}</button><b>${it.n}</b><button type="button" data-act="hour-step" data-s="${k}" data-i="${i}" data-d="1" aria-label="Uno más de ${esc(it.name)}" ${it.n>=6?'disabled':''}>${icon('plus')}</button></span></div>`).join('')}
      ${row(s.items.length?'Añadir otro alimento':'Qué tomas a ese minuto',pick({'data-hadd':k},'',[['','Elegir…'],...H.foods.map(f=>[f.id,f.name])]))}</div>`;
    const warn=[H.close&&'Tienes dos tomas a menos de 5 minutos: sepáralas si quieres comer con calma.',H.manual&&'Has editado las tomas a mano: tu hora tipo se aplicará cuando vuelvas a automático.',H.short&&'Salida corta: tu hora tipo no llega a aplicarse.'].filter(Boolean);
    return group('Mi hora tipo',plural(H.slots.length,'toma','tomas')+' cada hora','hora')+`<div class="nt-clock" aria-hidden="true"><i></i>${[0,15,30,45,60].map(m=>`<span style="left:${spot(m)}">${m}</span>`).join('')}${H.slots.map(s=>`<b style="left:${spot(s.min)}">${icon('food')}</b>`).join('')}</div>`
      +H.slots.map(slot).join('')+edit(act(H.slots.length?'Otra toma en la hora':'Primera toma de la hora','Añadir',{'data-act':'hour-add-slot',disabled:H.slots.length>=12}),row('Apartarlas de rampas y bajadas',check({'data-hour':'terrain'},H.terrain),'Mueve cada toma hasta 8 min'))
      +`<p class="nt-why1">${H.slots.length?`Cada hora: ${n0(H.hc)} g de comida${H.drink?` y unos ${n0(H.drink)} g de bebida`:''}, ${n0(H.hc+H.drink)} g de tus ${api.D.gph} g/h. En la primera hora nada antes del minuto 10, ni en los últimos 10 de la ruta.`:'Pon lo que sueles tomar a cada minuto de la hora, por ejemplo 2 dátiles a los 15 min. Se repite toda la salida.'}</p>`+warn.map(t=>`<p class="rm-empty nt-bad">${t}</p>`).join('');
  }
  /** Cómo reparte el motor las tomas, con los números de esta ruta. */
  const how=()=>`<details class="nt-adv" data-nt-open="how" ${opened.has('how')?'open':''}><summary><span><b>Cómo se reparten</b><small>Primera toma, terreno y alimentos</small></span></summary><div class="nt-why1">${api.D.how.map(t=>`<p>${esc(t)}</p>`).join('')}</div></details>`;
  function settings(){
    const D=api.D;
    if(D.official)return group('Consumo',n0(D.target)+' g')+edit(row('Hidratos por hora',num({'data-official-rate':'officialGph'},D.gph,'g/h',0)),act('Líquido, capacidad y puestos','Avituallamiento',{'data-nt-cross':'agua:rates'}))+'<p class="rm-empty">Solo cuentan los avituallamientos oficiales. Tus ajustes de comida se conservan y vuelven al desactivar ese modo.</p>';
    const own=D.own.food,W=D.work,kj=W.mode==='kj'||W.mode==='adaptive',set=(k,v,unit)=>num({'data-nt-work':k},v||'',unit,...workRanges[k]),auto=!W.auto&&W.enabled;
    return `<div class="nt-who"><span>${own.length?`<b>${plural(own.length,'ajuste tuyo','ajustes tuyos')}</b>${esc(own.slice(0,3).join(', ').replace(/^./,x=>x.toUpperCase()))}${own.length>3?'…':''}. El resto, del motor.`:'<b>Sigues al motor en todo</b>Cambia lo que quieras: siempre verás su propuesta.'}</span>${own.length?'<button type="button" data-nt-op="engine">Volver al motor</button>':''}</div>`
    +group('Hidratos',n0(D.target)+' g en la ruta','carbs')+carbs()+edit(act('¿Vas a ir más rápido?',D.pace,{'data-nt-link':'pace'},'Cambia el ritmo y el motor ajusta su propuesta'))
    +group('Reparto',plural(D.meals.length,'toma','tomas'),'reparto')+edit(
      decided('Cuándo comes',D.spread.own,pick({'data-nt-spread':true},D.spread.hour?'hour':D.spread.mode,[['smart','Inteligente'],['manual','Cada X minutos'],['hour','Mi hora tipo']]),{motor:'el reparto inteligente',back:{'data-nt-op':'spread-auto'}}),
      D.spread.hour||D.spread.mode==='smart'?'':row('Una toma cada',pick({id:'every'},D.spread.every,[20,30,40,45,60].map(m=>[m,m+' min']))),
      act('Hidratos de la bebida',n0(D.drinkHc)+' g',{'data-nt-cross':'agua:bottles'},'Los gramos de cada bidón se cambian en Avituallamiento'))
    +(D.spread.hour?hourType():how())
    +`<details class="nt-adv" data-nt-open="adv" ${opened.has('adv')?'open':''}><summary><span><b>Avanzado</b> ${W.own?tag(true):''}<small>Avisos de comida ${esc(W.text)} · ${W.total?n0(W.total)+' kJ':'sin potencia prevista'}</small></span></summary>`
      +group('Avisos de comida',esc(W.text),'avisos')+edit(
        decided('Modalidad',W.own,pick({'data-nt-work':'mode'},W.enabled?W.mode:'off',MODES),{note:W.enabled?(W.auto?'El motor calcula los intervalos':'Intervalos puestos por ti'):'Conserva las horas del reparto',motor:W.proposal,back:{'data-nt-op':'work-auto'}}),
        ...(W.enabled?[kj?row('Primera '+tag(auto),set('firstKj',W.firstKj,'kJ')):'',kj?row('Después, cada '+tag(auto),set('everyKj',W.everyKj,'kJ')):'',
          row((kj?'Primera, por tiempo ':'Primera ')+tag(auto),set('firstMin',W.firstMin,'min'),kj?'Si falla el potenciómetro':''),row((kj?'Después, por tiempo ':'Después, cada ')+tag(auto),set('everyMin',W.everyMin,'min')),
          kj?row('Tiempo máximo entre avisos '+tag(auto),set('backupMin',W.backupMin,'min')):'']:[]))
        +W.schedules.map(t=>`<p class="nt-why1">${esc(t)}</p>`).join('')+'<p class="nt-why1">En carrera, los avisos avanzan solos: no hay que confirmarlos ni acreditan lo que has comido.</p>'
      +group('Trabajo',W.total?n0(W.total)+' kJ previstos':'Sin potencia prevista','trabajo')+edit(row('Objetivo total '+tag(!!W.budget),set('budget',W.budget,'kJ'),'Vacío: lo calcula el motor'),W.climb?row('Reserva para la última subida '+tag(!!W.reserve),set('reserve',W.reserve,'kJ'),'Vacío: la calcula el motor'):'',
        row('Llevar los kJ a Race Display',check({'data-nt-work':'live'},W.live),'Requiere v53 o posterior'),act('Recordar para rutas nuevas','Guardar',{'data-nt-op':'work-remember'},'Avisos de comida y bebida, y versión del Garmin'))+'</details>';
  }

  // ---------- Llevar ----------
  function pack(){
    const D=api.D;
    if(D.official)return group('Por tramos',n0(D.target)+' g')+edit(...D.legs.map(l=>info(`Km ${numberKm(l.from)} – ${numberKm(l.to)}`,n0(l.ml)+' ml · '+n0(l.hc)+' g',l.over)))+'<p class="rm-empty">Confirma con la organización la comida y el agua de cada puesto.</p>';
    const K=D.pack,item=r=>`<label class="nt-item"><span class="nt-check"><input type="checkbox" data-inv="${esc(r.id)}" ${r.done?'checked':''}></span><span>${r.html}</span></label>`;
    const zone=z=>z.rows.length?group(esc(z.title),esc(z.note||''))+z.rows.map(item).join(''):'';
    return `<div class="nt-who"><span><b>Llevas ${n0(K.hc)} g de ${n0(K.objective)} g</b>${esc(K.text)}</span><strong class="nt-count" data-briefing-progress>${K.progress}</strong></div>`+(K.warn?`<p class="rm-empty nt-bad">${esc(K.warn)}</p>`:'')
      +K.zones.map(zone).join('')+edit(act('Lista para llevar','Copiar',{'data-act':'pack-copy'}),row('Organizar por bolsillos',check({'data-inv-pockets':true},K.pockets),'Izquierdo, derecho y central'),act('Qué alimentos puede usar el plan','Despensa',{'data-nt-op':'larder'}));
  }
  // ---------- Despensa ----------
  const facts=f=>[f.hc?n0(f.hc)+' g de hidratos':'',f.na?n0(f.na)+' mg de sodio':'',f.caf?n0(f.caf)+' mg de cafeína':'',f.kind==='bebida'?n0(f.ml)+' ml':''].filter(Boolean).join(' · ')||(f.kind==='bebida'?'':'Sin gramos: no suma');
  /** Una fila por alimento: la casilla dice si lo llevas; al tocarla se despliegan sus valores. */
  function foodRow(f){
    const P=api.D.pantry,open=food===f.id,drink=f.kind==='bebida',value=(k,name,unit,max,step=1,min=0)=>row(name,num({'data-pf':f.id,'data-k':k},f[k],unit,min,max,step));
    const note=f.muted?'No se usa: mandan tus geles y barritas habituales':P.only&&f.on?`El plan usa ${f.use} de ${f.stock}`:f.use?'El plan usa '+f.use:'';
    const box=drink?badge('bottle'):check(f.habit?{'data-nt-habit':f.id,disabled:!f.on,'aria-label':'Lo llevo: '+f.name}:{'data-pon':f.id,'aria-label':'Lo llevo: '+f.name},f.on);
    const name=`<span><b>${esc(f.name)}</b>${f.own?tag(true):''}<small>${esc(facts(f))}</small>${note?`<small class="${f.muted||P.only&&f.use>f.stock?'is-bad':''}">${note}</small>`:''}</span>`;
    return `<div class="nt-food${f.on||drink?'':' is-off'}"><label>${box}</label>${f.habit?`<button type="button" data-act="route-habits">${name}<i>Cambiar</i></button>`:`<button type="button" data-nt-food="${esc(f.id)}" aria-expanded="${open}">${name}<i>${open?'Cerrar':'Editar'}</i></button>`}</div>`
      +(P.only&&f.on&&!drink?`<div class="nt-item nt-stock"><span></span><span>Unidades que llevas</span><span class="nt-step"><button type="button" data-act="stock" data-id="${esc(f.id)}" data-n="-1" aria-label="Llevar uno menos de ${esc(f.name)}" ${f.stock<1?'disabled':''}>${icon('minus')}</button><b>${f.stock}</b><button type="button" data-act="stock" data-id="${esc(f.id)}" data-n="1" aria-label="Llevar uno más de ${esc(f.name)}">${icon('plus')}</button></span></div>`:'')
      +(open&&!f.habit?`<div class="nt-foodedit">${edit(row('Nombre',`<span><input type="text" maxlength="30" data-pf="${esc(f.id)}" data-k="name" value="${esc(f.name)}"></span>`),
        value('hc','Hidratos','g',150),value('na','Sodio','mg',2000,10),value('caf','Cafeína','mg',400,5),drink?value('ml','Cantidad','ml',1000,50,100):'',
        f.factory?act('De fábrica: '+esc(f.factory.name),'Usar',{'data-act':'pantry-factory','data-id':f.id},facts(f.factory)):'',f.mine?act('Borrar de tu despensa','Borrar',{'data-act':'pantry-del','data-id':f.id}):'')}</div>`:'');
  }
  function larder(){
    const P=api.D.pantry,foods=P.foods.filter(f=>f.kind!=='bebida'),used=foods.filter(f=>f.on&&!f.muted).length;
    return `<div class="nt-who"><span><b>${plural(used,'alimento','alimentos')} para el plan</b>Marca lo que llevas. Los gramos vienen en el envase: tócalo para poner los de tu marca.</span></div>`
      +(used?'':'<p class="rm-empty nt-bad">No has elegido ningún alimento: el plan solo reparte la bebida.</p>')
      +(api.D.manual?'<p class="rm-empty">Las tomas que has cambiado a mano guardan los valores que tenían.</p>':'')
      +group('Alimentos','','despensa')+foods.map(foodRow).join('')
      +`<details class="nt-adv" data-nt-open="newfood" ${opened.has('newfood')?'open':''}><summary><span><b>Añadir un alimento tuyo</b><small>Nombre, tipo e hidratos</small></span></summary>${edit(row('Nombre','<span><input type="text" id="pn-name" maxlength="30" placeholder="Ej.: Membrillo"></span>'),row('Tipo',pick({id:'pn-kind'},'solido',[['solido','Sólido'],['gel','Gel o blando'],['bebida','Bebida (bidón)'],['sales','Sales']])),row('Hidratos',num({id:'pn-hc'},25,'g',0,150)))}<div class="nt-foodadd"><button type="button" class="tv-action is-navy" data-act="pantry-add">Añadir a la despensa</button></div></details>`
      +group('Bebidas','Para los rellenos')+P.foods.filter(f=>f.kind==='bebida').map(foodRow).join('')
      +group('Cuánto llevas','')+edit(row('Planificar solo con lo que llevo',check({id:'onlystock'},P.only),'Indica tus unidades y el plan no pasará de ahí'),act('Bidón y geles habituales',P.habits,{'data-act':'route-habits'}),act('Valores de fábrica','Volver',{'data-act':'pantry-reset'},'Borra también tus alimentos propios'));
  }
  const empty=()=>`<div class="nt-empty"><h3 class="tv-section">¿Cómo quieres comer en esta ruta?</h3>
    <button type="button" class="tv-action is-primary" data-nt-op="start">Crear el plan automático</button><button type="button" class="tv-action" data-nt-op="start-own">Poner las tomas a mano</button><button type="button" class="tv-action" data-nt-op="start-official">Solo avituallamientos oficiales</button>
    <p class="tv-meta">El automático parte de ${api.D.carb.value} g/h. Podrás cambiar cualquier toma.</p></div>`;

  return {
    points,
    verdict:()=>nutriVerdict(api.D),
    tiles(){
      const D=api.D,none=off(),t=api.tab,K=D.pack;
      return [{k:'tomas',glyph:'food',name:'Hidratos',value:none?'—':D.official?n0(D.target)+' g':D.pct+' %',small:none?'sin plan':D.official?'entre puestos':n0(D.hc)+' de '+n0(D.target)+' g',cls:none||D.official?'':D.pct<85?'is-bad':D.pct>115?'is-warn':'',on:t==='tomas'&&!none,off:none},
        {k:'ajustes',glyph:'bolt',name:'Objetivo',value:none?'—':n0(D.gph)+' <i>g/h</i>',small:none?'sin plan':D.official?'oficial':D.carb.own?'lo decides tú':'del motor',on:t==='ajustes'&&!none,off:none},
        {k:'llevar',glyph:'bag',name:'Llevar',value:none||!K?'—':K.progress,small:none?'sin plan':K?'preparado':'por tramos',on:t==='llevar'&&!none,off:none}];
    },
    tile:k=>api.show(k),
    strip(){
      const D=api.D;
      return {label:'Perfil de la ruta con las tomas y los hidratos de cada hora',lanes:D.hours.length&&(D.feeding||D.official)?[hoursLane(D)]:[],
        pins:points().map(p=>({id:p.id,kind:'food',d:p.d,label:p.label,small:n0(p.grams)+' g',move:p.move,own:p.own})),
        marks:D.points2.filter(p=>p.kind==='stop'||p.kind==='water').map(p=>({kind:p.kind,d:p.d,label:p.label}))};
    },
    read(d){
      const next=points().find(p=>p.d>d+1);
      return next?'Próxima toma a '+numberKm(next.d-d)+' km':api.D.meals.length?'Ya no quedan tomas':'';
    },
    drop:p=>p.station?null:{'data-nt-op':'drop','data-i':p.i},
    tabs:()=>[['tomas',api.D.official?'Tramos':'Tomas'],['ajustes','Ajustes',off()],['despensa','Despensa',!!api.D.official],['llevar','Llevar',off()]],
    state(){
      const D=api.D,n=plural(D.meals.length,'toma','tomas'),caf=D.caf?' · '+n0(D.caf)+' mg cafeína'+(D.caf>D.cafMax?' <em class="nt-over">demasiada</em>':''):'';
      return off()?'<span><b>Sin plan de nutrición</b>Elige cómo empezar</span>':D.official?`<span><b>Avituallamientos oficiales</b>${plural(D.legs.length,'tramo','tramos')} entre puestos</span>`
        :D.manual?`<span><b>Editado por ti · ${n} · ${n0(D.foodHc)} g</b>El motor propone ${plural(D.engine.n,'toma','tomas')} · ${n0(D.engine.hc)} g${D.caf>D.cafMax?' · <em class="nt-over">'+n0(D.caf)+' mg de cafeína</em>':''}</span><button type="button" data-act="fuel-auto">Volver a automático</button>`
        :`<span><b>Automático · ${esc(D.work.text)}</b>${n}${caf}${D.own.food.length?' · '+plural(D.own.food.length,'ajuste tuyo','ajustes tuyos'):''}</span>`;
    },
    sheet(){
      const D=api.D;
      return (D.review&&!off()&&api.tab==='tomas'?`<div class="nt-who is-ask"><span><b>${esc(D.review)}</b>Comprueba ${D.official?'los consumos por tramo':'las horas y cantidades de las tomas'} con la nueva duración.</span><button type="button" data-nt-op="reviewed">Ya lo he revisado</button></div>`:'')
        +(api.tab==='despensa'&&!D.official?larder():(D.stale&&!off()&&!D.official?`<p class="rm-empty nt-bad">Tus tomas llevan ${esc(D.stale)}, que ya no está en tu despensa.</p>`:'')+(D.manual&&!off()&&!D.official&&api.tab==='ajustes'?'<p class="rm-empty">Has editado las tomas: lo que cambies aquí no las toca hasta que vuelvas a automático. Tampoco se mueven si cambia la duración de la ruta.</p>':'')+(off()?empty():api.tab==='tomas'?meals():api.tab==='ajustes'?settings():pack()));
    },
    mounted(){
      const slot=body.querySelector('[data-nt-meal]'),p=points().find(p=>p.id===api.sel);
      if(slot&&p){const el=editorFor({kind:'food',i:p.i},{meals:api.D.meals,foods:api.D.foods},c=>change(c),()=>{});if(el)slot.replaceWith(el)}
    },
    bottom:({at,k})=>api.tab!=='tomas'||!api.D.feeding||api.D.official?'':at?`<button type="button" data-nt-add="meal">${icon('plus')}Toma en el ${k}</button>`:`<button type="button" data-nt-aim>${icon('plus')}Elige en la gráfica dónde añadir</button>`,
    add:(k,d)=>change({type:'add',d}),
    options(){
      const D=api.D;
      return (D.why.food.length?`<h3 class="tv-section">Qué ha decidido el plan</h3><ul class="nt-why">${D.why.food.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'')
        +'<h3 class="tv-section">Plan</h3>'+edit(row('Ver las tomas en el Planner',check({id:'feedmap'},D.feedOnMap),'En su perfil y su mapa'),
          D.revert?act('Última estrategia creada','Deshacer',{'data-act':'smart-undo'},'Vuelve al plan que tenías antes de crearla'):'',D.feeding?act('Plan de nutrición','Quitar',{'data-act':'feed-off'},'Quita las tomas y el plan de agua'):'');
    },
    go(to){
      if(to==='food'){api.show('tomas');const low=api.D.hours.find(h=>h.low);if(low)api.reveal(body.querySelector(`[data-nt-hour="${low.h}"]`));return}
      if(['tomas','ajustes','llevar'].includes(to))return api.show(to);
      if(['carbs','reparto','hora','avisos','trabajo'].includes(to)){if(['avisos','trabajo'].includes(to))opened.add('adv');api.show('ajustes');return api.reveal(api.group(to)||api.group('reparto'))}
      if(to==='despensa')api.show(api.D.official?'llevar':to);
    },
    place:(p,d)=>change({type:'toma',i:p.i,op:'at',d}),
    opens:(open,list)=>open?.kind==='food'?list.find(p=>p.i===open.i):null,
    ops:{larder:()=>api.show('despensa'),reviewed:()=>change({type:'reviewed'}),'gph-auto':()=>change({type:'gph-auto'}),engine:()=>change({type:'engine-food'}),'spread-auto':()=>change({type:'spread',value:'smart'}),
      'work-auto':()=>change({type:'work',key:'auto'}),'work-remember':()=>change({type:'work-remember'}),drop:s=>change({type:'toma',i:+s.i,op:'remove'}),
      start:()=>change({type:'start'}),'start-own':()=>change({type:'start',own:true}),'start-official':()=>native('change',{officialOnly:''},undefined,true)},
    change(t,s){
      if(s.ntCarbs!==undefined||s.ntGph!==undefined){const v=Math.round(t.valueAsNumber);if(v>0&&v<=200&&v!==api.D.carb.value)change({type:'setup',key:'gph',value:v});else api.render()}
      else if(s.ntSpread!==undefined){change({type:'spread',value:t.value});if(t.value==='hour'&&api.D.spread.hour)api.reveal(api.group('hora'))}
      else if(s.ntWork)change({type:'work',key:s.ntWork,value:t.type==='checkbox'?t.checked:t.value});
      else if(s.ntHabit){native('click',{act:'pantry-toggle',id:s.ntHabit});api.render()}
    },
    click(s){
      if(s.ntFood!==undefined){food=food===s.ntFood?null:s.ntFood;api.render();return body.querySelector(`[data-nt-food="${CSS.escape(s.ntFood)}"]`)?.focus({preventScroll:true})}
      // Al volver al plan de antes se enseña cómo queda.
      if(s.act==='smart-undo')api.options(false);
      if(s.ntPreset!==undefined&&+s.ntPreset!==api.D.carb.value)change({type:'setup',key:'gph',value:+s.ntPreset});
    },
    // La escala y el número son el mismo dato: al mover uno se ve en el otro.
    input(t,s){if(s.ntCarbs!==undefined)find('[data-nt-gph]').value=t.value;else if(s.ntGph!==undefined&&t.valueAsNumber>0)find('[data-nt-carbs]').value=clamp(t.valueAsNumber,20,120)}
  };
}
export const nutriFace={key:'nutri',label:'Nutrición',glyph:'food',title:'Nutrición',list:'tomas',make};
