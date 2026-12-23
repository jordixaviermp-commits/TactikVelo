// Mi roadbook usa la pantalla Consulta de En ruta y añade estos controles en la fila elegida.
// Aquí solo se pinta y se recoge el cambio: el cálculo y el guardado son del Planner (`change`).
/** Duración, nunca con aspecto de hora del día. */
export const minutes=ms=>{const m=Math.round(ms/60000);if(ms>0&&m<1)return '<1\u00a0min';return m<60?m+'\u00a0min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const n0=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
const n1=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
function button(label,key,run,{on,name,cls=''}={}){
  const b=make('button','tv-action '+cls,label);
  b.type='button';b.dataset.rmEdit=key;b.onclick=run;
  if(on!==undefined){b.setAttribute('aria-pressed',String(on));b.classList.toggle('is-navy',on)}
  if(name)b.setAttribute('aria-label',name);
  return b;
}
function field(label,key,value,{min,max,step,unit},run){
  const box=make('label','rm-field',label),wrap=make('span'),input=make('input');
  Object.assign(input,{type:'number',min,max,step,value,inputMode:'numeric'});
  input.dataset.rmEdit=key;
  input.onchange=()=>{
    const v=input.valueAsNumber;
    if(!Number.isFinite(v)){input.value=value;return}
    run(Math.round(Math.max(min,Math.min(max,v))));
  };
  wrap.append(input,make('i','',unit));box.append(wrap);
  return box;
}
function choice(label,key,options,value,run){
  const box=make('label','rm-field',label),select=make('select');
  select.dataset.rmEdit=key;
  for(const [v,text] of options)select.append(new Option(text,v,false,String(v)===String(value)));
  select.onchange=()=>{if(select.value!=='')run(select.value)};
  box.append(select);
  return box;
}
const line=(cls,...nodes)=>{const el=make('div',cls);el.append(...nodes);return el};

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

function climbEditor(c,change){
  const set=power=>change({type:'climb',i:c.i,...power});
  const box=make('div','rm-edit');
  const now=Math.round(c.own?.w??c.target);
  const watts=field('Vatios','climb-w',now,{min:60,max:600,step:5,unit:'W'},w=>set({w}));
  // La zona sigue al FTP; una cifra escrita a mano queda fija.
  const own=line('rm-item',...(c.zones.length?[choice('Zona','climb-zone',[['','A medida'],...c.zones.map(z=>[z.k,z.label])],c.own?.k||'',k=>set({k}))]:[]),watts);
  own.hidden=!c.own;
  const option=(label,note,key,run,on)=>{
    const b=button('',key,run,{on});
    b.append(make('span','',label),make('small','',note));
    return b;
  };
  box.append(line('rm-choices',
    option('Plan',c.plan+'\u00a0W','climb-plan',()=>c.own?set({}):(own.hidden=true),!c.own),
    option('Personalizar',c.own?now+'\u00a0W':'Zona o vatios','climb-own',()=>{own.hidden=false;own.querySelector('select,input').focus()},!!c.own)),own);
  if(!c.zones.length)box.append(make('p','tv-meta','Confirma tu FTP en Ritmo para elegir por zonas.'));
  return box;
}
function mealEditor(m,foods,change){
  const act=(op,data)=>change({type:'toma',i:m.i,op,...data}),box=make('div','rm-edit');
  m.items.forEach((it,j)=>{
    if(!it.editable){box.append(make('p','tv-meta',it.name+' · se cambia en Paradas o en Bidones y agua'));return}
    const options=foods.some(f=>f.id===it.id)?foods:[{id:it.id,name:it.name,hc:it.hc},...foods];
    box.append(line('rm-item',
      choice('Producto','swap-'+j,options.map(f=>[f.id,f.name+' · '+(f.id===it.id?it.hc:f.hc)+' g']),it.id,id=>act('swap',{j,id})),
      field('Hidratos por unidad','grams-'+j,it.hc,{min:0,max:150,step:1,unit:'g'},hc=>act('grams',{j,hc}))));
    box.append(line('rm-steps',
      button('−1','less-'+j,()=>act('count',{j,n:-1}),{name:'Quitar una unidad de '+it.name}),
      make('b','rm-count',it.n+(it.n===1?' unidad':' unidades')),
      button('+1','more-'+j,()=>act('count',{j,n:1}),{name:'Añadir una unidad de '+it.name})));
  });
  box.append(line('rm-steps',button('−5\u00a0min','earlier',()=>act('time',{ms:-300000}),{name:'Adelantar 5 minutos'}),
    make('b','rm-count',m.time),button('+5\u00a0min','later',()=>act('time',{ms:300000}),{name:'Retrasar 5 minutos'})));
  box.append(line('rm-item',choice('Añadir a esta toma','add',[['','Elige un producto'],...foods.map(f=>[f.id,f.name+' · '+f.hc+' g'])],'',id=>act('add',{id})),
    button('Quitar toma','remove',()=>act('remove'))));
  return box;
}
/** Controles de un punto. Devuelve null si ese punto solo se consulta. */
export function editorFor(p,book,change,open){
  if(p.kind==='climb')return climbEditor(book.climbs.find(c=>c.i===p.c),change);
  if(p.kind==='wall'){
    // El muro se gestiona con la potencia de la subida que lo contiene.
    const c=book.climbs.find(c=>c.i===book.walls.find(w=>w.i===p.c).climb);
    if(!c)return null;
    const box=climbEditor(c,x=>change({...x,wall:p.c}));
    box.prepend(make('p','tv-meta','Vatios de toda la subida: '+c.name));
    return box;
  }
  if(p.kind==='start'){
    // Resumen de lo configurado: se lee aquí y se cambia en su página del Planner.
    const box=make('div','rm-edit'),dl=make('dl','rm-setup');
    for(const [name,value] of book.setup.rows)dl.append(make('dt','',name),make('dd','',value));
    box.append(dl,line('rm-choices',button('Cambiar ritmo','setup-pace',()=>open('pace')),button('Cambiar nutrición','setup-food',()=>open('sec-avit'))));
    return box;
  }
  if(p.kind==='food'){
    const m=book.meals.find(x=>x.i===p.i);
    return m?mealEditor(m,book.foods,change):null;
  }
  if(p.kind==='stop'){
    const s=book.stops.find(x=>Math.abs(x.d-p.d)<1);
    if(s)return line('rm-edit',choice('Tiempo parado','stop',s.options.map(v=>[v,v?v+'\u00a0min':'Sin parar']),s.min,v=>change({type:'stop',d:s.d,min:Number(v)})));
  }
  if(p.kind==='drink'||p.kind==='water')return line('rm-edit',button('Cambiar bidones y agua','water',()=>open('f-bidones')));
  return null;
}
