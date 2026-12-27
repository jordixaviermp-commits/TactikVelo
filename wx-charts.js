// Gráficas de Tiempo: una debajo de otra, con el mismo eje de horas y una sola línea que se lleva con el dedo. Arriba, el
// perfil con sus subidas y el cielo, para saber dónde te pilla cada cosa. Cada gráfica tiene una sola escala.
// Aquí solo se dibuja: la previsión llega ya calculada y el gesto lo atiende la cara (tiempo.js).
import {VERDICT_LIMITS} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {n0,n1,esc,clamp} from './sheet-rows.js';

const HOUR=3600000,LEFT=34,RIGHT=12,TALL=104,LAND=58,ok=Number.isFinite;
/** Lo que se puede ver en la gráfica y en el mapa. Las claves son las de las gráficas de siempre. */
export const SERIES={
  viento:{name:'Viento',key:'wind',unit:' km/h',also:['gust','Rachas',' km/h'],zero:true},
  temp:{name:'Temperatura',key:'temp',unit:' °C',also:['feels','Sensación',' °C']},
  lluvia:{name:'Lluvia y nubes',key:'pop',unit:' %',also:['clouds','Nubes',' %'],range:[0,100]},
  mm:{name:'Lluvia por hora',key:'mm',unit:' mm',zero:true,fine:true},
  humedad:{name:'Humedad y rocío',key:'hum',unit:' %',also:['dew','Punto de rocío',' °C']},
  uv:{name:'Índice UV y luz',key:'uv',unit:'',zero:true,light:true}
};
export const val=(v,unit,fine)=>ok(v)?(fine?n1(v):n0(v))+unit:'—';
/** Cómo se dibuja cada una: `cols` son columnas; `lines`, líneas con su color; `ref`, la marca a partir de la que conviene mirar. */
const DRAW={
  viento:{cols:'wind',lines:[['gust','var(--navy)','Rachas']],keys:[['wind','Sostenido']],ref:[VERDICT_LIMITS.gustWarn,'aviso',40],least:20},
  temp:{lines:[['temp','var(--k-temp)','Aire'],['feels','var(--k-viento-txt)','Sensación']],band:['temp','feels'],ref:[VERDICT_LIMITS.feelsWarn,'frío',VERDICT_LIMITS.feelsWarn+3,true]},
  lluvia:{lines:[['clouds','var(--line-strong)','Nubes'],['pop','var(--k-lluvia)','Lluvia']],wash:['clouds','pop'],ref:[VERDICT_LIMITS.rainWarn,'aviso',0]},
  mm:{cols:'mm',lines:[],least:1},
  humedad:{lines:[['hum','var(--meteo)','Humedad']],wash:['hum'],least:0},
  uv:{cols:'uv',lines:[],ref:[3,'protección',0],least:4}
};
export const SKY={sun:['var(--k-luz)','Sol'],cloud:['var(--line-strong)','Nubes'],night:['var(--navy)','Noche']};
export const skyKind=r=>r.day===0?'night':ok(r.clouds)&&r.clouds<50?'sun':'cloud';

/** La previsión en cualquier km: los números van de un punto al siguiente; el cielo y la dirección son los del más cercano. */
export function mixAt(rows,d){
  const good=rows.filter(r=>!r.out&&ok(r.wind));if(!good.length)return null;
  const i=good.findIndex(r=>r.d>=d),b=good[i<0?good.length-1:i],a=i>0?good[i-1]:b,f=b.d>a.d?clamp((d-a.d)/(b.d-a.d),0,1):0,near=f<.5?a:b,out={...near};
  for(const k of ['wind','gust','temp','feels','pop','clouds','mm','hum','dew','uv'])if(ok(a[k])&&ok(b[k]))out[k]=a[k]+(b[k]-a[k])*f;
  return out;
}
/** Dos o tres marcas redondas que abarcan los valores. */
export function rounds(lo,hi){
  const raw=(hi-lo||1)/2,mag=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(m=>m*mag).find(s=>s>=raw*.999),a=Math.floor(lo/step+1e-9)*step,out=[];
  for(let v=a;out.length<6;v+=step){out.push(+v.toFixed(4));if(v>=hi-step*1e-6)break}
  return out;
}

/**
 * `D` es lo que recibe la ventana, `cells(k)` los tramos con su color y `ele(d)` la altitud. Devuelve el HTML y `place`, que
 * lleva la línea, los puntos y las cifras a un km sin volver a dibujar.
 */
export function wxCharts({D,keys,width,total,cells,ele,active}){
  const w=D.wx,rows=w.rows.filter(r=>!r.out&&ok(r.wind)),L=D.line,W=width,x=d=>LEFT+(W-LEFT-RIGHT)*clamp(L.at(d)/L.T,0,1),tx=ms=>LEFT+(W-LEFT-RIGHT)*clamp(ms/L.T,0,1),f1=v=>v.toFixed(1);
  const inv=px=>clamp(L.dAt(clamp((px-LEFT)/(W-LEFT-RIGHT),0,1)*L.T),0,total),scales={};

  // ---------- lo que comparten ----------
  const every=[1,2,3,6,12].find(h=>(W-LEFT-RIGHT)*h*HOUR/L.T>=52)||24,hours=[],first=new Date(L.start);
  first.setMinutes(0,0,0);first.setHours(first.getHours()+1);
  for(let ms=first.getTime();ms<L.start+L.T;ms+=HOUR)if(!(new Date(ms).getHours()%every))hours.push(ms);
  const night=w.sun?.nights?w.sun.nights.map(n=>[Math.max(0,n.from-L.start),Math.min(L.T,n.to-L.start)]).filter(([a,b])=>b>a):
    w.sun?[[0,w.sun.rise-L.start],[w.sun.set-L.start,L.T]].filter(([a,b])=>b>0&&a<L.T&&b>a):[];
  const back=h=>night.map(([a,b])=>`<rect class="wx-night" x="${f1(tx(a))}" width="${f1(tx(b)-tx(a))}" height="${h}"/>`).join('')
    +L.climbs.map(c=>`<rect x="${f1(x(c.d0))}" width="${f1(Math.max(1,x(c.d1)-x(c.d0)))}" height="${h}" style="fill:${c.color};opacity:.1"/>`).join('')
    +hours.map(ms=>`<path class="nt-tick" d="M${f1(tx(ms-L.start))} 0V${h}"/>`).join('');
  /** Etiquetas de una fila: las que se pisarían con otra ya puesta no salen. */
  const labels=(items,y)=>{
    const used=[];
    return items.map(([px,text,anchor='middle'])=>{
      const wide=text.length*7.1,l=anchor==='start'?px:anchor==='end'?px-wide:clamp(px-wide/2,0,W-wide);
      if(used.some(([a,b])=>l<b+6&&l+wide>a-6))return '';
      used.push([l,l+wide]);return `<text x="${f1(l)}" y="${y}">${text}</text>`;
    }).join('');
  };

  // ---------- perfil, cielo y ejes ----------
  function land(){
    const n=Math.round(W/3),h=LAND,top=20,pts=Array.from({length:n+1},(_,i)=>{const d=inv(LEFT+(W-LEFT-RIGHT)*i/n);return {d,e:ele(d),x:LEFT+(W-LEFT-RIGHT)*i/n}}),lo=Math.min(...pts.map(p=>p.e)),rise=Math.max(120,Math.max(...pts.map(p=>p.e))-lo),y=e=>h-3-(h-3-top)*(e-lo)/rise;
    scales.land=d=>y(ele(d));
    const line=pts.map(p=>f1(p.x)+','+f1(y(p.e))).join(' ');
    return `<svg width="${W}" height="${h+22}" role="img" aria-label="Horas, perfil y cielo de la ruta">${labels([[LEFT,D.clock(0),'start'],[W-RIGHT,D.clock(total),'end'],...hours.map(ms=>[tx(ms-L.start),w.hm(ms)])],12)}
      <g transform="translate(0 0)"><g transform="translate(0 16)">${back(h-16)}</g>${D.hasEle?`<polygon class="wx-land" points="${f1(LEFT)},${h} ${line} ${f1(W-RIGHT)},${h}"/><polyline class="nt-crest" points="${line}"/>`:''}
      ${L.climbs.map(c=>{const mid=(x(c.d0)+x(c.d1))/2;return x(c.d1)-x(c.d0)>=12?`<text class="wx-no" x="${f1(mid)}" y="${h-7}" text-anchor="middle">${c.no}</text>`:''}).join('')}<path class="wx-cross" d="M0 16V${h+12}"/><circle class="wx-dot" data-wx-dot="land" r="4.5" style="fill:var(--navy)"/></g>
      <g transform="translate(0 ${h+4})">${cells('viento').map(c=>`<rect x="${f1(x(c.from))}" width="${f1(Math.max(.6,x(c.to)-x(c.from)+.3))}" height="8" style="fill:${SKY[skyKind(c.r)][0]}"/>`).join('')}</g></svg>`;
  }
  function kms(){
    const step=[1,2,5,10,20,25,50,100].find(k=>(W-LEFT-RIGHT)*k*1000/total>=58)||200,items=[[LEFT,'km 0','start'],[W-RIGHT,numberKm(total)+' km','end']];
    for(let d=step*1000;d<total;d+=step*1000)items.push([x(d),String(d/1000)]);
    return `<svg width="${W}" height="18" aria-hidden="true">${labels(items,13)}</svg>`;
  }

  // ---------- una gráfica ----------
  function chart(k){
    const s=SERIES[k],g=DRAW[k],sets=[g.cols,...g.lines.map(l=>l[0])].filter(Boolean),all=rows.flatMap(r=>sets.map(key=>r[key])).filter(ok);
    const head=`<div class="wx-chart-top"><button type="button" data-wx-mag="${k}" aria-pressed="${active===k}">${s.name}</button><span class="wx-vals">${[...(g.keys||[]).map(([key,t])=>[key,'',t]),...g.lines.map(([key,c,t])=>[key,c,t])].map(([key,c,t])=>`<span>${c?`<i style="background:${c}"></i>`:''}${sets.length>1?t.toLowerCase()+' ':''}<b data-wx-val="${key}"></b></span>`).join('')}${k==='viento'?'<span data-wx-val="kind"></span>':k==='humedad'?'<span>rocío <b data-wx-val="dew"></b></span>':k==='mm'?'<span><b data-wx-val="mm"></b></span>':k==='uv'?'<span><b data-wx-val="uv"></b></span><span data-wx-val="day"></span>':''}</span><button type="button" class="nt-del" data-wx-hide="${k}" aria-label="Quitar ${s.name}" title="Quitar">${icon('close')}</button></div>`;
    if(!all.length)return `<div class="wx-chart" data-wx-chart="${k}">${head}<p class="nt-why1">La previsión no trae este dato.</p></div>`;
    let lo=s.range?.[0]??Math.min(...all),hi=s.range?.[1]??Math.max(...all);
    if(s.zero)lo=0;if(g.least)hi=Math.max(hi,g.least);if(!s.range&&!s.zero&&hi-lo<4){lo-=2;hi+=2}
    // La marca de aviso solo sale si los valores se acercan a ella.
    const ref=g.ref&&(g.ref[3]?lo<=g.ref[2]:hi>=g.ref[2])?g.ref:null;
    if(ref){lo=Math.min(lo,ref[0]);hi=Math.max(hi,ref[0]*(s.zero?1.08:1))}
    const marks=s.range?[0,50,100]:rounds(lo,hi);lo=marks[0];hi=marks.at(-1);
    const lanes=k==='viento'||k==='humedad'?20:0,h=TALL,room=h-14,y=v=>14+(room-1)*(1-(clamp(v,lo,hi)-lo)/(hi-lo||1));
    for(const key of sets)scales[k+':'+key]=v=>y(v);
    const pts=key=>rows.filter(r=>ok(r[key])).map(r=>[x(r.d),y(r[key])]),path=p=>p.map(([a,b])=>f1(a)+','+f1(b)).join(' ');
    const grid=marks.map(v=>`<path class="wx-grid" d="M${LEFT} ${f1(y(v))}H${W-RIGHT}"/><text x="${LEFT-5}" y="${f1(y(v)+4)}" text-anchor="end">${Number.isInteger(v)?n0(v):n1(v)}</text>`).join('');
    // Columnas con un hilo de aire entre ellas y la punta redondeada.
    const cols=g.cols?cells(k).filter(c=>ok(c.r[g.cols])).map(c=>{const a=x(c.from),b=Math.max(a+1,x(c.to)-1.5),t=y(c.r[g.cols]),r=Math.min(3,(b-a)/2,h-t);return h-t<.5?'':`<path d="M${f1(a)} ${h}V${f1(t+r)}q0 ${-f1(r)} ${f1(r)} ${-f1(r)}H${f1(b-r)}q${f1(r)} 0 ${f1(r)} ${f1(r)}V${h}Z" style="fill:${c.color}"/>`}).join(''):'';
    const wash=(g.wash||[]).map(key=>{const p=pts(key),c=g.lines.find(l=>l[0]===key)[1];return p.length>1?`<polygon points="${f1(p[0][0])},${h} ${path(p)} ${f1(p.at(-1)[0])},${h}" style="fill:${c};opacity:.14"/>`:''}).join('');
    const band=g.band?(()=>{const [a,b]=g.band.map(pts);return a.length>1&&b.length>1?`<polygon points="${path(a)} ${path([...b].reverse())}" style="fill:var(--line-strong);opacity:.18"/>`:''})():'';
    const lines=g.lines.map(([key,c])=>{const p=pts(key);return p.length>1?`<polyline class="wx-line2" points="${path(p)}" style="stroke:${c}"/>`:''}).join('');
    const limit=ref?`<path class="wx-ref" d="M${LEFT} ${f1(y(ref[0]))}H${W-RIGHT}"/><text class="wx-lbl" x="${W-RIGHT}" y="${f1(y(ref[0])-4)}" text-anchor="end">${ref[1]} ${n0(ref[0])}${s.unit}</text>`:'';
    // El extremo que importa lleva su cifra: la racha más fuerte, la sensación más baja, la lluvia más probable…
    const pick=k==='temp'?[['temp',1],['feels',-1]]:[[k==='viento'&&rows.some(r=>ok(r.gust))?'gust':k==='lluvia'?'pop':sets[0],1]];
    const tops=pick.map(([key,sign])=>{
      const r=rows.filter(r=>ok(r[key])).reduce((b,r)=>!b||sign*r[key]>sign*b[key]?r:b,null);if(!r||k==='lluvia'&&r[key]<10||k==='mm'&&r[key]<.1)return '';
      const t=val(r[key],s.unit,s.fine),half=t.length*3.6,px=clamp(x(r.d),LEFT+half,W-RIGHT-half),py=sign>0?Math.max(11,y(r[key])-6):Math.min(h-4,y(r[key])+15);
      return ref&&Math.abs(py-y(ref[0])+4)<13&&px+half>W-RIGHT-90?'':`<text class="wx-lbl" x="${f1(px)}" y="${f1(py)}" text-anchor="middle">${t}</text>`;
    }).join('');
    // El viento lleva debajo hacia dónde sopla respecto a ti; la humedad, el rocío en cifras: es otra unidad y no comparte escala.
    let lane='';
    if(lanes){
      const n=Math.max(2,Math.floor((W-LEFT-RIGHT)/(k==='viento'?34:46)));
      for(let i=0;i<n;i++){
        const px=LEFT+(W-LEFT-RIGHT)*(i+.5)/n,r=mixAt(rows,inv(px));
        if(k==='humedad')lane+=ok(r?.dew)?`<text x="${f1(px)}" y="${h+15}" text-anchor="middle">${n0(r.dew)}°</text>`:'';
        else if(ok(r?.side))lane+=`<path class="wx-arrow" transform="translate(${f1(px)} ${h+11}) rotate(${n0(r.side+180).replace('−','-')})" d="M-6 0H6M2 -4L6 0L2 4" style="stroke:${w.kinds[r.kind]||'var(--muted)'}"/>`;
      }
    }
    const vs=rows.map(r=>r[s.key]).filter(ok),say=vs.length?'de '+val(Math.min(...vs),'',s.fine)+' a '+val(Math.max(...vs),s.unit,s.fine):'sin datos';
    return `<div class="wx-chart" data-wx-chart="${k}">${head}<svg width="${W}" height="${h+lanes+1}" role="img" aria-label="${s.name}: ${say}">${back(h)}${grid}${wash}${band}${cols}${limit}${lines}${tops}${lane}<path class="wx-cross" d="M0 0V${h}"/>
      ${sets.map(key=>`<circle class="wx-dot" data-wx-dot="${k}:${key}" r="4.5" style="fill:${g.lines.find(l=>l[0]===key)?.[1]||'var(--navy)'}"/>`).join('')}</svg>${k==='viento'?`<p class="wx-key">${[['cara','De cara'],['lateral','Lateral'],['favor','A favor'],['poco','Poco']].filter(([kind])=>rows.some(r=>r.kind===kind)).map(([kind,t])=>`<span><i style="background:${w.kinds[kind]}"></i>${t}</span>`).join('')}<span>← te frena · → te empuja</span></p>`:''}</div>`;
  }

  const kinds=[...new Set(cells('viento').map(c=>skyKind(c.r)))];
  const html=`<div class="wx-stack" data-wx-stack><div class="wx-now" role="status"><b data-wx-now="km"></b><span data-wx-now="time"></span><span data-wx-now="land"></span></div>
    <div class="wx-plots">${land()}
    <p class="wx-key">${kinds.map(k=>`<span><i style="background:${SKY[k][0]}"></i>${SKY[k][1]}</span>`).join('')}</p>
    ${keys.map(chart).join('')}${kms()}</div></div>`;

  /** Lleva la línea a un km. `kind` son los nombres de la dirección y `land`, el terreno. */
  function place(root,d,{said,land:under}){
    const stack=root.querySelector('[data-wx-stack]'),r=mixAt(rows,d);if(!stack||!r)return;
    const px=x(d);
    for(const l of stack.querySelectorAll('.wx-cross'))l.setAttribute('transform',`translate(${f1(px)} 0)`);
    stack.querySelector('[data-wx-now=km]').textContent=numberKm(d)+' km';stack.querySelector('[data-wx-now=time]').textContent=D.clock(d);stack.querySelector('[data-wx-now=land]').textContent=under;
    for(const c of stack.querySelectorAll('[data-wx-dot]')){
      const [k,key]=c.dataset.wxDot.split(':'),y=key?ok(r[key])?scales[c.dataset.wxDot]?.(r[key]):null:D.hasEle?scales.land(d):null;
      c.toggleAttribute('hidden',y==null);if(y!=null){c.setAttribute('cx',f1(px));c.setAttribute('cy',f1(y))}
    }
    for(const box of stack.querySelectorAll('[data-wx-chart]')){
      const s=SERIES[box.dataset.wxChart];
      for(const el of box.querySelectorAll('[data-wx-val]')){
        const key=el.dataset.wxVal;
        el.textContent=key==='kind'?said[r.kind]||'':key==='day'?(r.day===0?'de noche':'de día'):val(r[key],key==='dew'?' °C':s.unit,s.fine);
      }
    }
  }
  return {html,place,inv};
}
