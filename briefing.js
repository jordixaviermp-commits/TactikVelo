// Brífing: lo que hay que saber antes de salir, por orden. Primero el día, después qué pasa y a qué hora, y por último qué llevar.
// Aquí solo se elige y se pinta; las cifras llegan de app.js ya calculadas.
import {numberKm} from './en-ruta-view.js';
import {demandMl} from './drink-effort.js';
import {esc,badge,n0,plural} from './sheet-rows.js';
import {mobilePlan} from './en-ruta-plan.js';
import {glanceHtml,glanceRead,glanceKey} from './glance.js';
import {icon} from './book-view.js';

const grams=g=>n0(g)+' g';
const volume=ml=>ml>=1000?(ml/1000).toLocaleString('es-ES',{maximumFractionDigits:3})+' L':n0(ml)+' ml';
const bottleHc=b=>b.hc>0?grams(b.hc)+' HC':b.na>0?'Sales · 0 g HC':'Solo agua';
/** Conserva la mezcla de cada grupo aunque dos bidones tengan el mismo tamaño. */
export function bottleText(bottles){
  return bottles.map(b=>[(b.n>1?b.n+' × ':'')+b.ml+' ml',
    bottleHc(b)+(b.n>1&&b.hc?' por bidón':'')].join(bottles.length===1?'\n':' · ')).join('\n');
}

/** Carga física, recogidas y consumo son tres lecturas distintas del mismo plan. */
export function briefingCarbs(inv,supply){
  const {bike:{bottles,sachets},totals:t}=inv;
  const count=bottles.reduce((n,b)=>n+b.n,0);
  // El inventario guarda la media redondeada por sobre. Sumar las recetas originales.
  const powder=sachets&&count?Math.round(sachets.n/count*bottles.reduce((s,b)=>s+b.n*b.hc,0)):0;
  const pickups=supply.events.filter(e=>e.kind==='pick');
  const refills=supply.events.filter(e=>e.kind==='refill'&&e.ml>=1);
  const picked=pickups.reduce((s,e)=>s+e.hc,0);
  const refill=sachets?0:refills.reduce((s,e)=>s+e.hc,0);
  const left=supply.events.reduce((s,e)=>s+(e.leftHc||0),0);
  const notes=[
    sachets&&plural(sachets.n,'sobre','sobres')+' al salir ('+grams(powder)+')',
    pickups.length&&plural(pickups.length,'bidón recogido','bidones recogidos')+' ('+grams(picked)+')',
    refills.length&&plural(refills.length,'relleno','rellenos')+' · '+volume(refills.reduce((s,e)=>s+e.ml,0))+(refill?' ('+grams(refill)+')':sachets?' con sobres':' sin HC'),
    t.stopHc&&grams(t.stopHc)+' de comida en puestos',
    t.tomaDrinkHc&&grams(t.tomaDrinkHc)+' en tomas de bebida',
    left>=.5&&grams(left)+' sin beber al cambiar',
    supply.finishHc>=.5&&grams(supply.finishHc)+' en meta'
  ].filter(Boolean);
  return {start:t.bikeLoaded+t.pocketHc+powder,collect:Math.round(picked+refill)+t.stopHc,
    total:t.hc+t.stopHc,objective:t.objective,notes};
}

export function carbsHtml(inv,time){
  if(!inv)return '';
  const {start,collect,total,objective,notes}=briefingCarbs(inv,inv.supply);
  const value=(name,g)=>`<div><span>${name}</span><strong>${n0(g)} <small>g</small></strong></div>`;
  return `<section class="bf-carbs bf-card" aria-label="Hidratos de la ruta">
    <div class="bf-target"><b>Hidratos</b>${objective?'<span>Objetivo · '+grams(objective)+' en '+esc(time)+' h</span>':''}</div>
    <div class="br-loaded">${value('Al salir',start)}${value('Recoges',collect)}${value('Consumo total',total)}</div>
    ${notes.length?'<p>'+esc(notes.join(' · '))+'</p>':''}</section>`;
}

/** Una entrega y una recarga se distinguen incluso si coinciden en el mismo puesto. */
export function supplyPoints(points,supply,refillName,minutes=new Map()){
  const events=new Map();
  for(const e of supply.events){
    const key=e.kind+'-'+e.ms;
    if(!events.has(key))events.set(key,[]);
    events.get(key).push(e);
  }
  return points.map(p=>{
    const pick=p.ml!=null,kind=pick?'bottle':'water';
    const e=events.get((pick?'pick':'refill')+'-'+p.ms)?.shift();
    const change=e?.leftMl>=1?'Quedan al llegar '+volume(e.leftMl)+(e.leftHc>=.5?' ('+grams(e.leftHc)+' HC)':''):'';
    const action=pick?'Recoge '+volume(p.ml)+' · '+bottleHc(p):
      e&&e.ml<1?'Sin relleno necesario':(e?.leftMl>=1?'Cambia a':'Rellena')+(e?' '+volume(e.ml):'')+' · '+refillName+(e?.hc>=.5?' · '+grams(e.hc)+' HC':'');
    const pause=!pick&&minutes.get(p.d);
    return {...p,kind,skip:e&&e.ml<1,action:[change,action,pause&&pause+' min'].filter(Boolean).join(' · ')};
  });
}

// Cada fracción muestra lo consumido de ese bidón, nunca una orden de ingerir
// ese volumen de golpe. Una recarga es otra carga del bidón que ya llevabas.
const fractions=['','¼','½','¾','Fin'];
function bottleMark(m,afterSupply){
  const name=(afterSupply?'Carga ':'Bidón ')+m.bottle;
  const state=m.quarter===4?(afterSupply?'terminada':'vacío'):fractions[m.quarter];
  return {d:m.d,kind:'drink',fraction:fractions[m.quarter],
    label:name+' · '+state+' · '+volume(demandMl(m.totalMl))+' acumulados'};
}

/** Las comidas mantienen las etiquetas de En ruta y la hora es la de paso del Planner. */
export function briefingMarks({total,clock,meals,progress,points,stops}){
  const mobileMeals=meals.filter(t=>t.items.length).map(t=>({d:t.d,
    items:t.items.map(i=>({n:i.n,kind:i.food?.kind,name:i.food?.name||i.name,hc:i.food?.hc??i.hc,ml:i.food?.ml}))}));
  const takes=mobilePlan({distance:total,mobileMeals})
    .filter(x=>x.kind==='food'||x.kind==='drink');
  const firstSupply=Math.min(Infinity,...points.filter(p=>!p.skip).map(p=>p.d));
  const drinks=(progress?.marks||[]).map(m=>bottleMark(m,m.d>firstSupply));
  const supplies=points.filter(p=>!p.skip).map(p=>({d:p.d,kind:p.kind,label:[p.action,
    !stops.some(s=>s.kind==='stop'&&Math.abs(s.d-p.d)<1)&&(p.name||p.font),
    !p.confirmed&&p.kind==='water'&&'Sin confirmar'].filter(Boolean).join(' · ')}));
  const posts=stops.filter(s=>s.kind==='stop').map(s=>({d:s.d,kind:s.kind,label:[s.title,s.note].filter(Boolean).join(' · ')}));
  return [...posts,...supplies,...takes,...drinks].sort((a,b)=>a.d-b.d).map(x=>({...x,at:clock(x.d)}));
}

// En una ultra se agrupan únicamente los símbolos cercanos de la misma clase.
// La leyenda y el listado conservan todas las tomas y sus kilómetros exactos.
function profilePins(marks,total){
  const pins=[];
  for(const kind of new Set(marks.map(m=>m.kind))){
    const same=marks.filter(m=>m.kind===kind);
    const groups=[];
    for(const m of same){
      const last=groups.at(-1);
      if(last&&m.d-last[0].d<total*(same.length>12 ? .06 : .025))last.push(m);
      else groups.push([m]);
    }
    for(const group of groups){
      const label=group.map(x=>'km '+numberKm(x.d)+' · '+x.at+' · '+x.label).join('\n');
      pins.push({kind,d:group[0].d,label,group,text:group.length>1?'×'+group.length:group[0].fraction||''});
    }
  }
  return pins;
}

function stepsHtml(marks,open,finish){
  if(!marks.length&&!finish)return '';
  const rows=list=>`<ol>${list.map(m=>`<li><b>km ${numberKm(m.d)}</b><time>${esc(m.at)}</time><i class="rm-${m.kind}">${icon(m.kind)}</i><span>${esc(m.label)}</span></li>`).join('')}</ol>`;
  const limit=marks.length>8?4:marks.length;
  const more=marks.length>limit?`<details data-sec="briefing-steps" ${open?'open':''}><summary>Ver ${marks.length-limit} más</summary>${rows(marks.slice(limit))}</details>`:'';
  return `<div class="bf-steps" aria-label="Qué toca en cada kilómetro">${rows(marks.slice(0,limit))}${more}${finish?'<p>'+esc(finish)+'</p>':''}</div>`;
}

export function briefingProfile({id,track,marks,read,bands,dry,highlight,label,arrival,open,supply,progress,consumedAt}){
  const total=track.distance,pins=profilePins(marks,total);
  glanceRead(id,d=>{
    const nearest=marks.reduce((best,m)=>!best||Math.abs(m.d-d)<Math.abs(best.d-d)?m:best,null);
    const near=nearest&&Math.abs(nearest.d-d)<=(nearest.fraction?1:total*.015);
    const here=near?marks.filter(x=>Math.abs(x.d-nearest.d)<1):[];
    const where=near&&numberKm(d)!==numberKm(nearest.d)?'km '+numberKm(nearest.d)+' · '+esc(nearest.at)+' · ':'';
    const grouped=near?pins.filter(p=>p.group.length>1&&Math.abs(p.d-nearest.d)<1)
      .flatMap(p=>p.group.filter(m=>!here.includes(m))):[];
    const action=here.length?'<b>'+where+esc(here.map(x=>x.label).join(' · '))+'</b>':'';
    const out=dry.some(x=>d>=x.from&&d<=x.to);
    const extra=grouped.map(m=>'km '+numberKm(m.d)+' · '+esc(m.at)+' · '+esc(m.label));
    const balance=consumedAt&&progress?.consumedMl>0&&!here.some(x=>x.fraction)?
      'Bebida acumulada · '+volume(demandMl(consumedAt(d))):'';
    return [read(d),out&&'<b class="pv-out">Sin agua</b>',balance,action,...extra].filter(Boolean).join(' · ');
  });
  const plot=glanceHtml(id,track,{axis:true,tapPins:true,bands,dry,highlight,label,pins,
    order:[['stop','water','bottle'],['food'],['drink']],ends:'Prevista '+arrival,
    rest:marks.length?'Toca una marca o desliza':'Pasa el dedo por el perfil'});
  const hasProgress=progress?.marks.length>0;
  const names=hasProgress?{drink:['marca de bebida','marcas de bebida']}:{};
  const amount=demandMl(progress?.consumedMl||0);
  const last=hasProgress?demandMl(progress.marks.at(-1).totalMl):0;
  const tail=last&&amount>last?volume(amount-last)+' desde la última marca':'';
  const consumed=amount?'Bebida prevista · '+volume(amount)+(tail?' ('+tail+')':''):'';
  const rest=supply?.finishMl>=1?'En meta quedan '+volume(Math.floor(supply.finishMl+1e-8))+
    (supply.finishHc>=.5?' con '+grams(supply.finishHc)+' HC':''):'';
  const hint=hasProgress?'<p class="bf-progress-note">Las fracciones indican el consumo acumulado de cada bidón. Los avisos se adaptan al terreno.</p>':'';
  return {plot:glanceKey(marks,false,names)+plot+hint,steps:stepsHtml(marks,open,[consumed,rest].filter(Boolean).join(' · '))};
}

const hasWind=w=>!w.out&&w.kind&&Number.isFinite(w.wind);
// La muestra siguiente delimita el tramo incluso si queda fuera de la previsión.
// Las bandas, los minutos y el porcentaje comparten los mismos tramos con datos.
export function briefingWind(rows,total,ms,kinds){
  const cuts=[];
  let covered=0,front=0;
  rows.forEach((w,i)=>{
    const to=Math.min(total,rows[i+1]?.d??total);
    if(!hasWind(w)||!(to>w.d))return;
    cuts.push({from:w.d,to,color:kinds[w.kind]});
    covered+=to-w.d;
    if(w.kind==='cara')front+=to-w.d;
  });
  return {cuts,against:headMs(rows,total,ms),share:covered?front/covered:null,
    partial:covered>0&&(covered<total-1e-6||rows.some(w=>!hasWind(w)))};
}

/** Ratos con viento de cara: junta puntos seguidos de la previsión y deja los más largos. Un respiro de menos de 1,5 km no los parte. */
export function headwinds(rows,total,max=3){
  const out=[];
  let gap=false;
  rows.forEach((w,i)=>{
    if(!hasWind(w)){gap=true;return}
    if(w.kind!=='cara')return;
    const to=Math.min(total,rows[i+1]?.d??total),last=out.at(-1);if(to<=w.d)return;
    if(last&&!gap&&w.d-last.to<1500){last.to=to;last.wind=Math.max(last.wind,w.wind);last.gust=Math.max(last.gust,w.gust||0)}
    else out.push({from:w.d,to,wind:w.wind,gust:w.gust||0});
    gap=false;
  });
  const long=out.filter(s=>s.to-s.from>=3000);
  return (long.length?long:out).sort((a,b)=>(b.to-b.from)-(a.to-a.from)).slice(0,max).sort((a,b)=>a.from-b.from);
}
/** Dónde empieza la lluvia probable y cuánto llega a ser. */
export function firstRain(rows){
  const wet=rows.filter(w=>!w.out&&w.pop>=40);
  return wet.length?{d:wet[0].d,pop:Math.max(...wet.map(w=>w.pop)),mm:Math.max(0,...wet.map(w=>w.mm||0))}:null;
}
/** Lo que pasa en ruta, por orden de paso. `clock(d)` da la hora. */
export function moments({rows,total,clock,stops=[],climbs=[],dry=[],sunsets=[]}){
  const list=[];
  for(const s of headwinds(rows,total))list.push({d:s.from,to:s.to,kind:'wind',go:'wx-chart',title:'Viento de cara',note:`hasta ${Math.round(s.wind)} km/h${s.gust>s.wind+5?`, rachas de ${Math.round(s.gust)}`:''} · ${numberKm(s.to-s.from)} km`});
  const rain=firstRain(rows);
  if(rain)list.push({d:rain.d,kind:'rain',go:'wx-table',title:'Lluvia probable',note:`hasta ${Math.round(rain.pop)} %${rain.mm>=.2?` · ${rain.mm.toLocaleString('es-ES',{maximumFractionDigits:1})} mm/h`:''}`});
  for(const c of [...climbs].sort((a,b)=>b.gain-a.gain).slice(0,3))list.push({d:c.d0,to:c.d1,kind:'climb',go:'climbs',title:c.name,note:`${numberKm(c.d1-c.d0)} km al ${(c.avg*100).toLocaleString('es-ES',{maximumFractionDigits:1})} % · +${Math.round(c.gain)} m`});
  for(const s of stops)list.push(s);
  for(const s of dry)list.push({d:s.from,to:s.to,kind:'dry',go:'f-paradas',level:'bad',title:'Sin agua',note:s.to>=total-1?'Hasta la meta':`Hasta el km ${numberKm(s.to)}`});
  for(const {d,at} of sunsets)if(d<total)list.push({d,at,kind:'moon',go:'wx-kit',level:'warn',title:'Se hace de noche',note:'Lleva luces'});
  return list.sort((a,b)=>a.d-b.d||(a.level==='bad'?-1:1)).map(m=>({...m,at:m.at??clock(m.d),until:m.to&&m.kind!=='dry'?clock(m.to):''}));
}

export const momentsHtml=list=>`<section class="bf-card" aria-label="Qué pasa y a qué hora"><h3 class="tv-section">Qué pasa y a qué hora</h3>${list.length?`<ol class="bf-list">${list.map(m=>
  `<li><button type="button" class="bf-row${m.level?' lv-'+m.level:''}" data-act="planner-link" data-pv="${m.go}"><time>${esc(m.at)}${m.until&&m.until!==m.at?`<small>a ${esc(m.until)}</small>`:''}</time>${badge(m.kind)}<span><b>${esc(m.title)}</b><small>km ${numberKm(m.d)}${m.to&&m.kind!=='dry'?'–'+numberKm(m.to):''} · ${esc(m.note)}</small></span></button></li>`).join('')}</ol>`:'<p class="hint">Sin paradas, viento de cara ni subidas destacables.</p>'}</section>`;
/** Cabecera: cuándo, cuánto y lo que puede estropear la salida. */
export const dayHtml=({name,day,start,end,range,time,facts,bad})=>`<section class="bf-day"><p class="bf-name"><b>${esc(name)}</b><span>${esc(day)}</span></p>
  <div class="bf-times"><div><span>Salida</span><b>${start}</b></div><div><span>Prevista</span><b>${esc(end)}</b></div><div><span>${range?'Con margen':'Duración'}</span><b>${range?esc(range):time}</b></div></div>
  <p class="bf-facts">${[range?time+' h':'',...facts].filter(Boolean).map(esc).join(' · ')}</p></section>
  ${bad.length?`<button type="button" class="bf-alert" data-act="notice-open">${badge('alert')}<span><b>${esc(bad[0].text)}</b><small>${bad.length>1?`y ${bad.length-1} ${bad.length>2?'avisos críticos':'aviso crítico'} más · `:''}Resuélvelo antes de salir</small></span></button>`:''}`;
/** Chuleta: lo que hay que llevar y lo que va a pasar, en cuatro cuadros que caben sin mover la pantalla. `tiles`: {kind,go,name,value,unit,description,detail,note,sub,level,art}. */
export const sheetHtml=tiles=>`<section class="bf-sheet" aria-label="Chuleta">${tiles.map(t=>`<button type="button" class="bf-tile is-${t.kind}${t.level?' lv-'+t.level:''}" data-act="${t.go?'planner-link':'step-configure'}"${t.go?` data-pv="${t.go}"`:''}${t.description?` title="${esc(t.description)}"`:''}>
  <span class="bf-what">${t.art||badge(t.kind)}<span>${esc(t.name)}</span></span><b>${esc(t.value)}${t.unit?` <small>${esc(t.unit)}</small>`:''}</b>${t.detail?`<span class="bf-note">${esc(t.detail)}</span>`:''}<span class="bf-note">${esc(t.note||'')}</span>${t.sub?`<span class="bf-sub">${esc(t.sub)}</span>`:''}</button>`).join('')}</section>`;
/** «Plátano, 2 gel y 3 más»: lo que va en el maillot, sin pasar de `max` clases. */
export function packText(items,max=6){
  const sum=new Map();for(const it of items)sum.set(it.name,(sum.get(it.name)||0)+it.n);
  const all=[...sum].map(([name,n])=>(n>1?n+' × ':'')+name.toLowerCase()),shown=all.length>max?all.slice(0,max-1):all,text=shown.join(', ')+(all.length>shown.length?` y ${all.length-shown.length} más`:'');
  return text.charAt(0).toUpperCase()+text.slice(1);
}
/** Cuánto rato hay viento de cara, sumando todos los tramos. `ms(d)`: tiempo de paso. */
export const headMs=(rows,total,ms)=>rows.reduce((n,w,i)=>hasWind(w)&&w.kind==='cara'?n+Math.max(0,ms(Math.min(total,rows[i+1]?.d??total))-ms(w.d)):n,0);
export const skyHtml=(facts,plot,legend,steps='')=>`<section class="bf-card bf-sky" aria-label="Perfil, tomas, paradas y tiempo">${plot}${legend.length?`<p class="bf-legend">${legend.map(([c,t])=>`<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</p>`:''}<p class="bf-air">${facts.map(([name,value])=>`<span>${name} <b>${esc(value)}</b></span>`).join('')}</p>${steps}</section>`;
/** Horas de sol, ropa por tramos y equipo del día, con las mismas marcas que Tiempo. */
export const wearHtml=(tips,gear,sun=[])=>tips.length||gear.length||sun.length?`<section class="bf-card briefing-group" aria-label="Sol, ropa y equipo"><h3 class="tv-section">Sol, ropa y equipo</h3>
  ${sun.length?`<p class="bf-air bf-sun">${sun.map(([name,at])=>`<span>${name} <b>${esc(at)}</b></span>`).join('')}</p>`:''}
  ${tips.map(t=>`<div class="bf-tip"><b>${esc(t.title)}</b><small>${t.d>0?`km ${numberKm(t.d)} · `:''}${t.t}</small><p>${esc(t.text)}</p></div>`).join('')}
  ${gear.length?`<ul class="gear">${gear.map(g=>`<li class="grow"><label class="check"><input type="checkbox" data-gear="${esc(g.id)}" ${g.done?'checked':''}><span class="gl">${esc(g.label)}${g.why?`<small>${esc(g.why)}</small>`:''}</span></label></li>`).join('')}</ul>`:''}
  <div class="bf-foot"><button type="button" class="pv-btn" data-act="planner-link" data-pv="f-equipo">Lista completa</button></div></section>`:'';
