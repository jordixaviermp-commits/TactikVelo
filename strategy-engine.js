// Selección de una estrategia de ruta. No modifica el ritmo elegido ni los
// datos personales. Los candidatos proceden del mismo simulador del Planner.
const MIN = 60000;
export function strategyStatus(s, buffer = 5 * MIN) {
  const details = [];
  const add=(level,text,category='plan')=>{
    if(!details.some(r=>r.text===text&&r.level===level))details.push({level,text,category});
  };
  if (!s || !Number.isFinite(s.start) || !Number.isFinite(s.total) ||
      !Number.isFinite(s.slow) || s.total <= 0 || s.slow < s.total) {
    add('bad','Horario no disponible','horarios');
    return {level:'conflict',issues:details.map(r=>r.text),details};
  }
  for(const text of s.dataIssues||[])add('warn',text);
  if (!s.stable) add('warn','Los tiempos de las recargas aún no son estables','agua');
  if (!s.weather) add('warn','Previsión completa y actual pendiente','clima');
  if (!s.elevation) add('warn','Altitud pendiente de confirmar');
  if (s.water === 'deficit') add('bad','Agua insuficiente según el cálculo','agua');
  else if (s.water !== 'covered') add('warn','Revisa el agua y la disponibilidad de los puntos','agua');
  if (s.waterReview) add('warn','Hay una comprobación climática pendiente','agua');
  // Utilizar el motivo y su gravedad real, no un segundo conflicto genérico.
  const reasons=(s.verdictReasons||[]).filter(r=>r&&typeof r.text==='string'&&['bad','warn'].includes(r.level));
  for(const r of reasons){
    if(s.water==='deficit'&&r.text==='Falta agua en el escenario conservador')continue;
    if(s.controls?.some(c=>c.margin<0)&&/horario\(s\) fuera del límite conservador/.test(r.text))continue;
    add(r.level,r.text,r.category||'plan');
  }
  if (s.verdict === 'bad'&&!reasons.some(r=>r.level==='bad'))add('bad','Hay avisos relevantes de ruta, horario o meteorología');
  else if (s.verdict !== 'go'&&s.verdict!=='bad'&&!reasons.length)add('warn','Revisa los avisos de ruta y meteorología');
  if (s.controls?.some(c=>c.margin < 0)) add('bad','Fuera de un horario límite','horarios');
  if (s.controls?.some(c=>!Number.isFinite(c.margin))) add('warn','Horario de control sin calcular','horarios');
  else if (!s.controls?.some(c=>c.margin<0)&&s.controls?.some(c=>c.margin < buffer)) add('warn','Margen inferior a cinco minutos','horarios');
  details.sort((a,b)=>Number(b.level==='bad')-Number(a.level==='bad'));
  return {level:details.some(r=>r.level==='bad')?'conflict':details.length?'review':'ready',issues:details.map(r=>r.text),details};
}

// Busca dentro del mismo día, nunca en el pasado. El margen se aplica a
// todos los controles, no solo a la meta. Limitar trabajo en móviles.
export function departureOptions(current, { earliest, locked=false, priority='', max=8,
  step=15*MIN, buffer=5*MIN }={}) {
  if (locked || !Number.isFinite(earliest) || !Number.isFinite(current?.start) ||
      !current.weather || !current.stable) return [];
  const controls=current.controls||[];
  const valid=controls.filter(x=>Number.isFinite(x.margin));
  const deficit=valid.length?Math.max(0, buffer-Math.min(...valid.map(x=>x.margin))):0;
  if (!deficit && priority!=='time' && current.verdict==='go' && current.water==='covered') return [];
  if (!deficit && strategyStatus(current,buffer).level==='ready') return [];
  const first=Math.max(1,Math.ceil(deficit/step)), offsets=new Set();
  for(let i=0;i<max;i++){
    const shift=(first+i)*step, st=current.start-shift;
    if(st>=earliest) offsets.add(st);
  }
  // Comparar también el escalón previo, ya que el viento puede mejorar.
  const prev=current.start-(first-1)*step;
  if(first>1 && prev>=earliest && offsets.size<max)offsets.add(prev);
  return [...offsets].sort((a,b)=>b-a);
}

export function selectScenario(current,candidates,{locked=false,buffer=5*MIN}={}) {
  const currentStatus=strategyStatus(current,buffer);
  if(locked || currentStatus.level==='ready')return {selected:current,status:currentStatus};
  // El cambio de hora solo se propone si mejora de forma comprobada, todas
  // las restricciones encajan y no depende de puntos no confirmados.
  const eligible=(candidates||[]).filter(s=>s.start<current.start &&
    s.stable && s.weather && strategyStatus(s,buffer).level==='ready')
    .sort((a,b)=>b.start-a.start);
  const selected=eligible[0]||current;
  return {selected,status:strategyStatus(selected,buffer)};
}

// Diagnóstico temporal independiente de la vista. Solo datos comparables,
// ordenados cronológicamente; cada predicción usa actividades anteriores.
export function calibrationEvidence(rows,key) {
  const chronological=new Map();
  for(const r of rows||[])if(r?.key===key&&typeof r.id==='string'&&
    Number.isFinite(r.ratio)&&r.ratio>=.6&&r.ratio<=1.8 &&
    Number.isFinite(Number(r.id))&&Number(r.id)>0)chronological.set(r.id,r);
  const ordered=[...chronological.values()].sort((a,b)=>Number(a.id)-Number(b.id)).slice(-20);
  const median=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?(x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2:null};
  const fit=a=>{
    const groups=new Map();
    for(const r of a){if(!groups.has(r.t))groups.set(r.t,[]);groups.get(r.t).push(r.v);}
    const v=[...groups.values()].map(median), before=[],after=[];
    for(let i=3;i<v.length;i++){
      const expected=Math.min(1.25,Math.max(.85,median(v.slice(0,i))));
      before.push(Math.abs(v[i]-1));after.push(Math.abs(v[i]-expected));
    }
    const b=median(before),a1=median(after);
    return {n:v.length,checks:before.length,before:b,after:a1,validated:before.length>=3&&a1+0.005<b};
  };
  return {global:fit(ordered.map(r=>({t:Number(r.id),v:r.ratio}))),
    terrain:Object.fromEntries(['carretera','pista','sendero'].map(k=>[k,fit(ordered.filter(r=>Number.isFinite(r.terrain?.[k])&&r.terrain[k]>=.6&&r.terrain[k]<=1.8).map(r=>({t:Number(r.id),v:r.terrain[k]})))]))};
}
