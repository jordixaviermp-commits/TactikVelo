// Gráfica corrediza de las pantallas de detalle: la ruta de lado a lado, con el terreno coloreado por pendiente, las subidas
// con su nombre, los pueblos, las horas y los puntos del plan. Deslizar la recorre, tocar pone la línea donde toques y los
// puntos se arrastran. No sabe nada del plan: avisa de cada gesto y lo demás lo decide la pantalla.
import {pointAt,gradeAt,gradeColor,GRADE_DOWN,GRADE_UP} from './logic.js';
import {numberKm} from './en-ruta-view.js';
import {icon} from './book-view.js';
import {esc,clamp,n0,n1} from './sheet-rows.js';

/** Ancho de una hora, sitio de cada punto, margen lateral, espera para distinguir «deslizo» de «arrastro el punto» y alcance de un extremo del tramo. */
const HOUR=200,PIN=44,SIDE=18,HOLD=130,LONGEST=9000,REACH=26;
const hhmm=ms=>{const d=new Date(ms);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
/** Hueco aproximado de un texto de 12 px. */
const wide=t=>t.length*6.7;

/** Separa los puntos que se tocarían, moviendo lo justo a cada uno. `xs` viene ordenado. */
export function spread(xs,gap,lo,hi){
  const out=xs.map(x=>clamp(x,lo,hi));
  gap=Math.min(gap,(hi-lo)/Math.max(1,out.length-1));
  for(let k=0;k<60;k++){
    let moved=false;
    for(let i=1;i<out.length;i++){
      const lack=gap-(out[i]-out[i-1]);
      if(lack>.05){out[i-1]-=lack/2;out[i]+=lack/2;moved=true}
    }
    for(let i=0;i<out.length;i++)out[i]=clamp(out[i],lo+gap*Math.min(i,(hi-lo)/gap),hi-gap*Math.min(out.length-1-i,(hi-lo)/gap));
    if(!moved)break;
  }
  return out;
}
/** Nombre de una subida según el sitio que tiene: completo, sin nombre o solo su número. */
export function climbText(c,room){
  const size=n1((c.d1-c.d0)/1000)+' km al '+n0(c.avg*100)+' %';
  return [c.name&&`${c.no} ${c.name} · ${size}`,c.name&&`${c.no} ${c.name}`,`${c.no} · ${size}`,`${c.no} · ${n0(c.avg*100)} %`,String(c.no)].filter(Boolean).find(t=>wide(t)<=room)||String(c.no);
}

export function makeStrip(host,signal,{points,total,explore,move,moving}){
  host.innerHTML=`<div class="nt-strip"><div class="nt-ribbon"><div class="nt-art"></div><i class="nt-line" aria-hidden="true"></i></div></div><i class="nt-seen" aria-hidden="true"></i>
    <input type="range" data-nt-cursor min="0" max="${total}" step="any" value="0" aria-label="Explorar la ruta por distancia">`;
  const find=s=>host.querySelector(s),box=find('.nt-strip'),ribbon=find('.nt-ribbon'),art=find('.nt-art'),line=find('.nt-line'),range=find('input');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let spec=null,W=0,view=0,full=0,fit=false,cur=0,x=()=>0,inv=()=>0,user=false,anchor={at:0,off:0},frame=0,skip=false;

  const long=()=>full>view+1;
  /** Lugar de la línea al deslizar: pasa del borde izquierdo al derecho mientras la ruta corre por debajo. */
  const natural=s=>s+view*(W>view?s/(W-view):0);

  // ---------- pintar ----------
  function terrain(base,room){
    const n=clamp(Math.round(W/3),80,900),list=[];
    for(let i=0;i<=n;i++){
      const d=inv(SIDE+(W-2*SIDE)*i/n),p=pointAt(points,d);
      list.push({d,es:Number.isFinite(p?.es)?p.es:0,g:gradeAt(points,d,150),x:SIDE+(W-2*SIDE)*i/n});
    }
    const lo=list.reduce((a,p)=>Math.min(a,p.es),Infinity),rise=Math.max(120,list.reduce((a,p)=>Math.max(a,p.es),-Infinity)-lo);
    const y=e=>base-5-(room-5)*(e-lo)/rise;
    let out='',run=null;
    const flush=()=>{if(run)out+=`<path class="nt-soil ${run.cls}" d="M${run.pts.join('L')}L${run.end.toFixed(1)},${base}L${run.from.toFixed(1)},${base}Z"${run.color?` style="fill:${run.color}"`:''}/>`};
    for(let i=1;i<list.length;i++){
      const a=list[i-1],b=list[i],still=spec.axis==='time'&&i>1&&i<n&&b.d-a.d<1;
      const color=still?'':spec.fill?spec.fill((a.d+b.d)/2)||'':b.g>GRADE_UP?gradeColor(b.g):'',cls=still?'is-stop':color?'':b.g<GRADE_DOWN?'is-down':'is-flat';
      const at=p=>p.x.toFixed(1)+','+y(p.es).toFixed(1);
      if(run&&run.color===color&&run.cls===cls){run.pts.push(at(b));run.end=b.x}
      else{flush();run={color,cls,pts:[at(a),at(b)],from:a.x,end:b.x}}
    }
    flush();
    return {svg:out+`<polyline class="nt-crest" points="${list.map(p=>p.x.toFixed(1)+','+y(p.es).toFixed(1)).join(' ')}"/>`,y:d=>{const p=pointAt(points,d);return y(Number.isFinite(p?.es)?p.es:lo)}};
  }
  /** Coloca textos en una franja y descarta los que se pisan. Los primeros mandan. */
  function lane(items,y,cls){
    const used=[];
    return items.map(t=>{
      const w=wide(t.text),l=clamp(t.x-(t.anchor==='start'?0:t.anchor==='end'?w:w/2),2,Math.max(2,W-w-2));
      if(used.some(([a,b])=>l<b+8&&l+w>a-8))return '';
      used.push([l,l+w]);
      return `<text class="${cls} ${t.cls||''}" x="${l.toFixed(1)}" y="${y}">${esc(t.text)}</text>`;
    }).join('');
  }
  /** Dónde se bebe: una gota con la parte del bidón. Si se juntan queda la gota sola, y si ni así caben, un punto. */
  function sipRow(list,y){
    const near=list.reduce((n,s,i)=>i?Math.min(n,x(s.d)-x(list[i-1].d)):n,Infinity),full=near>=27,drop=near>=13;
    return list.map(s=>{const px=x(s.d);return `<g class="nt-sipat"><title>${esc(s.label)}</title>${drop?`<path d="M${(px-(full?6:0)).toFixed(1)} ${y}c-1.5 3-4.5 5-4.5 8.5a4.5 4.5 0 0 0 9 0c0-3.5-3-5.5-4.5-8.5Z"/>`:`<circle cx="${px.toFixed(1)}" cy="${y+8}" r="2"/>`}${full?`<text x="${px.toFixed(1)}" y="${y+12}">${esc(s.text)}</text>`:''}</g>`}).join('');
  }
  function ticks(){
    const items=[{x:SIDE,text:spec.axis==='time'?hhmm(spec.start):'0 km',anchor:'start'},{x:W-SIDE,text:spec.axis==='time'?hhmm(spec.start+spec.T):numberKm(total)+' km',anchor:'end'}],lines=[];
    if(spec.axis==='time'){
      const step=[1,2,3,6,12].find(h=>(W-2*SIDE)*h*3600000/spec.T>=54)||24,first=new Date(spec.start);
      first.setMinutes(0,0,0);first.setHours(first.getHours()+1);
      for(let ms=first.getTime();ms<spec.start+spec.T;ms+=3600000){
        if(new Date(ms).getHours()%step)continue;
        const d=spec.dAt(ms-spec.start),px=x(d);lines.push(px);
        items.push({x:px,text:hhmm(ms)+((W-2*SIDE)*step*3600000/spec.T>140?' · km '+numberKm(d):'')});
      }
    }else{
      const step=[1,2,5,10,20,50,100].find(k=>(W-2*SIDE)*k*1000/total>=64)||200;
      for(let d=step*1000;d<total;d+=step*1000){lines.push(x(d));items.push({x:x(d),text:d/1000+' km'})}
    }
    return {items,lines};
  }
  function draw(next=spec){
    spec=next;view=box.clientWidth;
    const H=box.clientHeight;if(!view||!H||!spec)return;
    const pins=[...spec.pins].sort((a,b)=>a.d-b.d),hours=spec.T/3600000;
    full=Math.min(LONGEST,Math.max(view,Math.round(HOUR*hours),PIN*pins.length+2*SIDE));
    const was=W,ratio=was>view?box.scrollLeft/(was-view):0;
    W=fit?view:full;
    x=spec.axis==='time'?d=>SIDE+(W-2*SIDE)*clamp(spec.at(d)/spec.T,0,1):d=>SIDE+(W-2*SIDE)*clamp(d/total,0,1);
    inv=px=>{const f=clamp((px-SIDE)/(W-2*SIDE),0,1);return spec.axis==='time'?clamp(spec.dAt(f*spec.T),0,total):f*total};
    ribbon.style.width=W+'px';host.classList.toggle('is-fit',W<=view);host.classList.toggle('is-sweep',!!spec.sweep);
    const lanes=spec.lanes||[],low=lanes.reduce((n,l)=>n+l.h+3,0),tall=H-low>=150,towns=long()&&!fit&&tall?spec.towns||[]:[],base=H-low-16-(towns.length?14:0),sips=spec.sips||[],top=sips.length?35:17;
    const gap=pins.length>1?(W-2*SIDE)/pins.length:PIN,named=tall&&gap>=PIN-1,size=named?34:clamp(gap-4,20,tall?30:26),pinH=!pins.length?0:named?size+27:size;
    const land=terrain(base,Math.max(tall?26:18,base-top-pinH-9)),places=spread(pins.map(p=>x(p.d)),named?PIN:size+2,SIDE+size/2-8,W-SIDE-size/2+8);
    const climbs=(spec.climbs||[]).map(c=>{
      const a=x(c.d0),b=x(c.d1);
      return `<g class="nt-climb${c.on?' is-on':''}"><rect x="${a.toFixed(1)}" y="0" width="${Math.max(1,b-a).toFixed(1)}" height="${base}" style="fill:${c.color}"/><path d="M${a.toFixed(1)} 1.5H${b.toFixed(1)}" style="stroke:${c.color}"/></g>`;
    }).join('');
    const names=(spec.climbs||[]).map(c=>({x:(x(c.d0)+x(c.d1))/2,text:climbText(c,x(c.d1)-x(c.d0)-2),rank:c.d0-c.d1})).sort((a,b)=>a.rank-b.rank);
    const axis=ticks();
    let y=H-low;
    const rows=lanes.map(l=>{const s=`<g transform="translate(0 ${y})">${l.draw(x,W,inv)}</g>`;y+=l.h+3;return s}).join('');
    art.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(spec.label)}">${climbs}
      ${axis.lines.map(px=>`<path class="nt-tick" d="M${px.toFixed(1)} ${top}V${base}"/>`).join('')}${land.svg}
      ${pins.map((p,i)=>`<path class="nt-stem" d="M${places[i].toFixed(1)} ${top+pinH-(named?1:0)}L${x(p.d).toFixed(1)} ${land.y(p.d).toFixed(1)}"/><circle class="nt-foot" cx="${x(p.d).toFixed(1)}" cy="${land.y(p.d).toFixed(1)}" r="3"/>`).join('')}
      ${spec.over?spec.over(x,land.y,base):''}${sipRow(sips,18)}
      ${lane(names,12,'nt-name')}${towns.length?lane(towns.map(t=>({x:x(t.d),text:t.name})),base+13,'nt-town'):''}${lane(axis.items,H-low-4,'nt-axis')}${rows}</svg>`
      +(spec.marks||[]).map(m=>`<span class="nt-mark rm-${m.kind}" style="left:${x(m.d).toFixed(1)}px;top:${base-1}px" title="${esc(m.label)}">${icon(m.kind)}</span>`).join('')
      +pins.map((p,i)=>`<button type="button" class="nt-chip rm-${p.kind}${p.on?' is-on':''}${p.own?' is-own':''}" data-nt-pick="${p.id}"${p.move?' data-nt-drag':''} style="left:${places[i].toFixed(1)}px;top:${top}px;--s:${size}px" aria-label="${esc(p.label)}, km ${numberKm(p.at??p.d)}, ${spec.clock(p.at??p.d)}${p.move?'. Flechas para moverlo':''}"><span>${icon(p.kind)}</span>${named?`<b>${spec.clock(p.at??p.d)}</b><small>${esc(p.small||'')}</small>`:''}</button>`).join('');
    // Al cambiar el ancho, la parte que se veía sigue a la vista.
    if(was&&was!==W&&W>view){user=false;box.scrollLeft=ratio*(W-view)}
    host.style.setProperty('--top',top+'px');host.style.setProperty('--end',(H-low)+'px');
    // Lo que una pantalla pone encima y no se repinta con la gráfica (un mando que se está arrastrando).
    spec.after?.({x,y:H-low,W,ribbon});
    place(cur);seen();
  }
  function place(d){cur=clamp(d,0,total);line.style.transform=`translateX(${x(cur).toFixed(1)}px)`;range.value=cur;range.setAttribute('aria-valuetext','Km '+numberKm(cur)+(spec?', '+spec.clock(cur):''))}
  function seen(){host.style.setProperty('--from',W>view?box.scrollLeft/W:0);host.style.setProperty('--part',W>view?view/W:1)}

  // ---------- recorrer ----------
  function scroll(left,smooth=true){user=false;box.scrollTo({left:clamp(left,0,Math.max(0,W-view)),behavior:smooth&&!calm.matches?'smooth':'auto'})}
  /** Pone la línea en ese punto y, si no se ve, lo trae a la vista. */
  function show(d,smooth=true){
    place(d);const px=x(cur);
    if(W>view&&(px<box.scrollLeft+44||px>box.scrollLeft+view-44))scroll(px-view/2,smooth);
    anchor={at:box.scrollLeft,off:px-natural(box.scrollLeft)};
  }
  box.addEventListener('scroll',()=>{
    seen();
    if(!user||W<=view||drag?.d!=null)return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const s=box.scrollLeft,left=anchor.off*Math.max(0,1-Math.abs(s-anchor.at)/view);
      place(inv(clamp(natural(s)+left,s,s+view)));explore(cur);
    });
  },{passive:true});
  const tap=e=>{place(inv(e.clientX-ribbon.getBoundingClientRect().left));anchor={at:box.scrollLeft,off:x(cur)-natural(box.scrollLeft)};explore(cur)};
  // Con ratón, o si cabe toda la ruta, el dedo lleva la línea. Un dedo que baja está moviendo la página: la línea vuelve.
  let rub=null;
  ribbon.addEventListener('pointerdown',e=>{
    user=e.pointerType!=='mouse';
    if(e.button||e.target.closest('button'))return;
    if(e.pointerType==='mouse'||W<=view){rub=cur;ribbon.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')tap(e)}
  });
  ribbon.addEventListener('pointermove',e=>{if(rub!==null&&!drag)tap(e)});
  ribbon.addEventListener('pointerup',()=>{rub=null});
  ribbon.addEventListener('pointercancel',()=>{if(rub!==null){place(rub);explore(cur)}rub=null});
  ribbon.addEventListener('click',e=>{if(!e.target.closest('button')&&!skip)tap(e)});
  range.addEventListener('input',()=>{show(range.valueAsNumber);explore(cur)});
  // Con ratón no hay deslizamiento lateral: la rueda recorre la ruta si la página no la necesita.
  box.addEventListener('wheel',e=>{
    if(W<=view||Math.abs(e.deltaX)>Math.abs(e.deltaY)){user=true;return}
    if(host.closest('.rm-grid')?.scrollHeight>host.closest('.rm-grid')?.clientHeight+1)return;
    e.preventDefault();user=true;box.scrollLeft+=e.deltaY;
  },{passive:false});

  // ---------- arrastrar un punto ----------
  let drag=null;
  function follow(){
    const r=ribbon.getBoundingClientRect();
    drag.d=clamp(inv(drag.px-r.left),300,Math.max(300,total-300));
    drag.b.style.left=x(drag.d)+'px';drag.b.classList.add('is-drag');
    const time=drag.b.querySelector('b');if(time)time.textContent=spec.clock(drag.d);
    place(drag.d);moving(drag.id,drag.d);
  }
  /** Cerca de los bordes, la ruta corre sola para poder llevar el punto más allá. */
  function edge(){
    if(!drag)return;
    if(drag.d!=null&&W>view){
      const r=box.getBoundingClientRect(),px=drag.px-r.left,v=px<38?(px-38)/3:px>r.width-38?(px-r.width+38)/3:0;
      if(v){box.scrollLeft+=v;follow()}
    }
    drag.frame=requestAnimationFrame(edge);
  }
  host.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-nt-drag]');if(!b||e.button)return;
    // Con el dedo hace falta apoyarlo un instante: si ya viene en marcha, lo que quiere es deslizar la gráfica.
    const wait=e.pointerType==='touch'&&!b.classList.contains('is-on')&&W>view;
    drag={b,id:b.dataset.ntPick,x:e.clientX,px:e.clientX,left:box.scrollLeft,d:null,wait,slide:false};
    if(wait)drag.timer=setTimeout(()=>{if(drag){drag.wait=false;b.classList.add('is-held')}},HOLD);
    b.setPointerCapture(e.pointerId);drag.frame=requestAnimationFrame(edge);
  });
  host.addEventListener('pointermove',e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x;drag.px=e.clientX;
    if(drag.wait&&Math.abs(dx)>7){drag.wait=false;drag.slide=true;clearTimeout(drag.timer)}
    if(drag.slide){user=true;box.scrollLeft=drag.left-dx;return}
    if(drag.wait||drag.d===null&&Math.abs(dx)<5)return;
    follow();
  });
  function drop(cancel){
    if(!drag)return;
    const {b,id,d,slide,timer}=drag;clearTimeout(timer);cancelAnimationFrame(drag.frame);drag=null;b.classList.remove('is-held');
    if(d===null&&!slide)return;
    // Soltar tras arrastrar no es también un toque.
    skip=true;setTimeout(()=>{skip=false});
    if(d!==null)move(id,cancel?null:d);
  }
  host.addEventListener('pointerup',()=>drop(false));
  host.addEventListener('pointercancel',()=>drop(true));
  host.addEventListener('click',e=>{if(skip||spec?.sweep){e.stopImmediatePropagation();e.preventDefault()}},true);

  // ---------- marcar un tramo ----------
  // Con `spec.sweep` ({range,set}) toda la gráfica es del dedo: sobre un extremo lo mueve y en cualquier otro sitio marca un tramo
  // nuevo. Un toque acerca el extremo más próximo. El navegador no puede quedarse el gesto para mover la página.
  let swept=null;
  host.addEventListener('pointerdown',e=>{
    if(!spec?.sweep||e.button)return;
    e.preventDefault();e.stopPropagation();
    const px=e.clientX-ribbon.getBoundingClientRect().left,range=spec.sweep.range,whole=range[0]<=0&&range[1]>=total,chip=e.target.closest('[data-nt-pick]')?.dataset.ntPick;
    const off=range.map(d=>Math.abs(px-x(d))),end=chip?chip==='to'?1:0:!whole&&Math.min(...off)<=REACH?off[1]<off[0]?1:0:null;
    swept={px,was:range,fixed:end===null?null:range[1-end],on:false};
    host.setPointerCapture(e.pointerId);
  },true);
  host.addEventListener('pointermove',e=>{
    if(!swept)return;
    const px=e.clientX-ribbon.getBoundingClientRect().left;
    if(!swept.on&&Math.abs(px-swept.px)<6)return;
    swept.on=true;
    const d=inv(px),from=swept.fixed??inv(swept.px);place(d);explore(cur);
    cancelAnimationFrame(swept.frame);swept.frame=requestAnimationFrame(()=>{if(swept)spec.sweep.set([Math.min(from,d),Math.max(from,d)],false)});swept.last=[Math.min(from,d),Math.max(from,d)];
  });
  const lift=cancel=>{
    if(!swept)return;
    const {on,px,was,last,frame}=swept;cancelAnimationFrame(frame);swept=null;
    if(cancel)return spec.sweep.set(was,true);
    if(on)return spec.sweep.set(last,true);
    const d=inv(px),near=Math.abs(d-was[0])<=Math.abs(d-was[1])?0:1;place(d);explore(cur);spec.sweep.set(near?[was[0],d]:[d,was[1]],true);
  };
  host.addEventListener('pointerup',()=>lift(false));
  host.addEventListener('pointercancel',()=>lift(true));
  host.addEventListener('touchmove',e=>{if(swept)e.preventDefault()},{passive:false});

  const watch=new ResizeObserver(()=>{if(box.clientWidth!==view||box.clientHeight)draw()});watch.observe(host);
  signal.addEventListener('abort',()=>{watch.disconnect();cancelAnimationFrame(frame)},{once:true});
  return {draw,show,place,long,
    get fit(){return fit},get cur(){return cur},get x(){return x},
    /** Toda la ruta de un vistazo o el detalle deslizable. */
    zoom(on=!fit){fit=on;draw();if(!fit)show(cur,false)},
    focus:()=>range.focus({preventScroll:true})};
}
