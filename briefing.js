// Brífing: lo que hay que saber antes de salir, por orden. Primero el día, después qué pasa y a qué hora, y por último qué llevar.
// Aquí solo se elige y se pinta; las cifras llegan de app.js ya calculadas.
import {numberKm} from './en-ruta-view.js';
import {esc,badge} from './sheet-rows.js';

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
export const skyHtml=(facts,plot,legend)=>`<section class="bf-card bf-sky" aria-label="La ruta y el tiempo"><p class="bf-air">${facts.map(([name,value])=>`<span>${name} <b>${esc(value)}</b></span>`).join('')}</p>${plot}${legend.length?`<p class="bf-legend">${legend.map(([c,t])=>`<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</p>`:''}</section>`;
/** Horas de sol, ropa por tramos y equipo del día, con las mismas marcas que Tiempo. */
export const wearHtml=(tips,gear,sun=[])=>tips.length||gear.length||sun.length?`<section class="bf-card briefing-group" aria-label="Sol, ropa y equipo"><h3 class="tv-section">Sol, ropa y equipo</h3>
  ${sun.length?`<p class="bf-air bf-sun">${sun.map(([name,at])=>`<span>${name} <b>${esc(at)}</b></span>`).join('')}</p>`:''}
  ${tips.map(t=>`<div class="bf-tip"><b>${esc(t.title)}</b><small>${t.d>0?`km ${numberKm(t.d)} · `:''}${t.t}</small><p>${esc(t.text)}</p></div>`).join('')}
  ${gear.length?`<ul class="gear">${gear.map(g=>`<li class="grow"><label class="check"><input type="checkbox" data-gear="${esc(g.id)}" ${g.done?'checked':''}><span class="gl">${esc(g.label)}${g.why?`<small>${esc(g.why)}</small>`:''}</span></label></li>`).join('')}</ul>`:''}
  <div class="bf-foot"><button type="button" class="pv-btn" data-act="planner-link" data-pv="f-equipo">Lista completa</button></div></section>`:'';
