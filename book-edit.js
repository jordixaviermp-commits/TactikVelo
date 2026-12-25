// Rutómetro usa la pantalla Consulta de En ruta y añade estos controles en la fila elegida.
// Aquí solo se pinta y se recoge el cambio: el cálculo y el guardado son del Planner (`change`).
/** Duración, nunca con aspecto de hora del día. */
export const minutes=ms=>{const m=Math.round(ms/60000);if(ms>0&&m<1)return '<1\u00a0min';return m<60?m+'\u00a0min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const n0=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
const n1=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
// Todo se cambia tocando el propio dato: una lista de nombre y valor, sin botones.
export const box=(...rows)=>{const el=make('div','rm-edit');el.append(...rows.filter(Boolean));return el};
/** Dato que se escribe. */
function field(label,key,value,{min,max,step=1,unit},run){
  const row=make('label','rm-set'),wrap=make('span'),input=make('input');
  Object.assign(input,{type:'number',min,max,step,value,inputMode:step<1?'decimal':'numeric'});
  input.dataset.rmEdit=key;
  input.onfocus=()=>input.select();
  input.onchange=()=>{
    const v=input.valueAsNumber;
    if(!Number.isFinite(v)){input.value=value;return}
    run(Number((Math.round(Math.max(min,Math.min(max,v))/step)*step).toFixed(1)));
  };
  wrap.append(input,make('i','',unit));row.append(make('span','',label),wrap);
  return row;
}
/** Nombre propio. */
function title(label,key,value,hint,run){
  const row=make('label','rm-set'),input=make('input');
  Object.assign(input,{type:'text',value,placeholder:hint,maxLength:40,autocomplete:'off',enterKeyHint:'done'});input.dataset.rmEdit=key;
  input.onchange=()=>{if(input.value.trim()!==value)run(input.value)};
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
  row.append(make('span','',label),input);
  return row;
}
/** Dato que se elige. */
export function choice(label,key,options,value,run){
  const row=make('label','rm-set'),select=make('select');
  select.dataset.rmEdit=key;
  for(const [v,text] of options)select.append(new Option(text,v,false,String(v)===String(value)));
  select.onchange=()=>{if(select.value!=='')run(select.value)};
  row.onclick=e=>{if(e.target!==select)try{select.showPicker()}catch{}};
  row.append(make('span','',label),select);
  return row;
}
function clock(label,key,value,run){
  const row=make('label','rm-set'),input=make('input'),mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  Object.assign(input,{type:'time',value});input.dataset.rmEdit=key;
  input.onchange=()=>{
    if(!input.value){input.value=value;return}
    // La diferencia más corta: una toma de las 23:55 puede pasar a las 00:10.
    const diff=(mins(input.value)-mins(value)+2160)%1440-720;
    if(diff)run(diff*60000);
  };
  row.append(make('span','',label),input);
  return row;
}
/** Dato que se cambia en su página: tocarlo lleva allí y, al volver, se regresa a esta fila. */
export function link(label,key,value,run){
  const row=make('button','rm-set');
  row.type='button';row.dataset.rmEdit=key;row.onclick=run;
  row.append(make('span','',label),make('b','',value));
  return row;
}

/** Dato que solo se consulta. */
export function info(label,value,color){
  const row=make('div','rm-set rm-info'),text=make('strong','',value);
  if(color)text.style.setProperty('--dot',color);
  row.append(make('span','',label),text);
  return row;
}
/** Fuente o servicio del mapa: sus datos y cómo añadirlo a la ruta. */
export function poiEditor(v,mins,change){
  const save=(min,refill)=>change({type:'poi',kind:v.kind,id:v.id,min:Number(min),refill});
  return box(info(v.type||'Tipo',v.where),info(v.kind==='water'?'Agua':'Horario',v.state),
    v.refill?choice('Rellenar agua','poi-water',[['','No'],['1','Sí · añadir a la ruta']],'',()=>save(v.stop,true)):null,
    choice('Parada','poi-stop',[['','Sin añadir'],...mins.filter(Boolean).map(m=>[m,m+' min · añadir a la ruta'])],'',m=>save(m,false)));
}

/** Texto secundario de una fila: lo que hay que saber sin abrirla. */
export function climbNote(c){
  return [Number.isFinite(c.watts)?n0.format(c.watts)+'\u00a0W':'',c.zone||(c.own?'Fijada por ti':''),minutes(c.ms)].filter(Boolean).join(' · ');
}
export function climbDetail(c){
  return [n1.format(c.length/1000)+' km al '+n1.format(c.grade)+' %',n0.format(c.gain)+' m de subida',
    Number.isFinite(c.watts)&&c.ftp?n0.format(100*c.watts/c.ftp)+' % del FTP':''].filter(Boolean).join(' · ');
}
export const wallNote=w=>['Máx. '+n0.format(w.max)+' %',Number.isFinite(w.watts)?n0.format(w.watts)+'\u00a0W':'',minutes(w.ms)].filter(Boolean).join(' · ');
export const windNote=s=>minutes(s.ms)+' · '+s.label+' · '+n0.format(s.head)+'\u00a0km/h de frente';

/** `wall` es el nombre de la subida cuando se abre desde uno de sus muros. */
function climbEditor(c,change,wall=''){
  const set=power=>change({type:'climb',i:c.i,...power});
  const watts=field('Vatios','climb-w',Math.round(c.own?.w??c.target),{min:60,max:600,unit:'W'},w=>set({w}));
  // La zona sigue al FTP; una cifra escrita a mano queda fija.
  return box(choice(wall||'Intensidad','climb-zone',[['plan','Plan · '+c.plan+' W'],...c.zones.map(z=>[z.k,z.label+' · '+z.w+' W']),['own','A medida']],
    c.own?c.own.k||'own':'plan',k=>k==='own'?watts.querySelector('input').focus():set(k==='plan'?{}:{k})),watts,
    wall?null:title('Nombre','climb-name',c.named||'','Ponle nombre',name=>change({type:'climb-name',i:c.i,name})));
}
function mealEditor(m,foods,change,open){
  const act=(op,data)=>change({type:'toma',i:m.i,op,...data}),several=m.items.length>1;
  return box(...m.items.flatMap((it,j)=>{
    if(!it.editable)return [link(it.name,'item-'+j,'Paradas y agua',()=>open('f-paradas'))];
    const options=foods.some(f=>f.id===it.id)?foods:[{id:it.id,name:it.name,hc:it.hc},...foods];
    const units=[...new Set([1,2,3,4,it.n])].sort((a,b)=>a-b);
    return [
      choice('Producto','swap-'+j,options.map(f=>[f.id,f.name+' · '+(f.id===it.id?it.hc:f.hc)+' g']),it.id,id=>act('swap',{j,id})),
      field('Hidratos','grams-'+j,it.hc,{min:0,max:150,unit:'g'},hc=>act('grams',{j,hc})),
      choice('Unidades','units-'+j,[...units.map(n=>[n,n]),[0,several?'Quitar producto':'Quitar toma']],it.n,n=>act('count',{j,n:Number(n)-it.n}))
    ];
  }),clock('Hora','time',m.time,ms=>act('time',{ms})),
  choice('Añadir','add',[['','Otro producto'],...foods.map(f=>[f.id,f.name+' · '+f.hc+' g'])],'',id=>act('add',{id})));
}
const setupRow=(r,change,open)=>{
  const [label,value,how]=r,run=v=>change({type:'setup',key:how.key,value:v});
  if(how?.options)return choice(label,'set-'+how.key,how.options,how.value,run);
  if(how?.unit)return field(label,'set-'+how.key,how.value,how,run);
  return link(label,'set-'+label.toLowerCase(),value,()=>open(how));
};
/** Controles de un punto. Devuelve null si ese punto solo se consulta. */
export function editorFor(p,book,change,open){
  if(p.kind==='climb')return climbEditor(book.climbs.find(c=>c.i===p.c),change);
  if(p.kind==='wall'){
    // El muro se gestiona con la potencia de la subida que lo contiene.
    const c=book.climbs.find(c=>c.i===book.walls.find(w=>w.i===p.c).climb);
    return c?climbEditor(c,x=>change({...x,wall:p.c}),c.name):null;
  }
  if(p.link)return box(link(p.link[0],'mark',p.link[1],()=>open(p.link[2])));
  if(p.kind==='start')return box(...book.setup.rows.map(r=>setupRow(r,change,open)));
  if(p.kind==='food'){
    const m=book.meals.find(x=>x.i===p.i);
    return m?mealEditor(m,book.foods,change,open):null;
  }
  const s=book.stops.find(x=>Math.abs(x.d-p.d)<1);
  const pause=s&&choice('Tiempo parado','stop',s.options.map(v=>[v,v?v+' min':'Sin parar']),s.min,v=>change({type:'stop',kind:p.kind,d:s.d,min:Number(v)}));
  if(p.kind==='stop')return pause?box(pause):null;
  if(p.kind==='drink'||p.kind==='water')return box(p.kind==='water'&&pause,link('Bidones y agua','water','Cambiar',()=>open('f-bidones')));
  return null;
}
