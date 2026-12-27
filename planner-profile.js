// El perfil del Planner amplía el dibujo de glance.js sin reemplazar el cursor
// ni las marcas de paradas, comida y bebida.
import {clamp,esc,n0} from './sheet-rows.js';
import {climbCategory} from './logic.js';

// Cada muestra termina donde empieza la siguiente. En el perfil se ven
// incluso los tramos cortos y los huecos sin previsión separan dos zonas.
export function plannerWindSpans(rows,total){
  const spans=[];
  rows.forEach((w,i)=>{
    const from=Math.max(0,w.d),to=Math.min(total,rows[i+1]?.d??total);
    if(!(to>from)||w.out||w.kind!=='cara'||!Number.isFinite(w.wind))return;
    const prev=spans.at(-1);
    if(prev&&prev.to===from){
      prev.to=to;
      prev.wind=Math.max(prev.wind,w.wind);
    }else spans.push({from,to,wind:w.wind});
  });
  return spans;
}

// Solo los puertos de primera y especial; se conserva el criterio de
// categorización de Ruta y del resto del Planner.
export function plannerMajorClimbs(climbs,total){
  return climbs.map(c=>({from:Math.max(0,c.start),to:Math.min(total,c.end),cat:climbCategory(c)}))
    .filter(c=>c.to>c.from&&(c.cat==='1'||c.cat==='HC'));
}

let profileSize;
export function clearPlannerProfile(){
  profileSize?.disconnect();
  profileSize=null;
}

// La interpolación usa los puntos ya simplificados del SVG. Así cada guía
// termina en la curva dibujada incluso en recorridos de muchos kilómetros.
function heightAt(points,x){
  const i=points.findIndex(p=>p.x>=x);
  if(i<1)return (i<0?points.at(-1):points[0]).y;
  const a=points[i-1],b=points[i];
  return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
}

export function mountPlannerProfile({plot,track,climbs=[],weather=[],sunset,icon}){
  clearPlannerProfile();
  const total=track?.distance;
  const box=plot?.querySelector('.gl-plot'),graph=box?.querySelector(':scope > svg:first-of-type');
  const terrain=graph?.querySelector('polygon'),line=graph?.querySelector('polyline');
  if(!(total>0)||!terrain||!line?.points.length)return;
  const {width,height}=graph.viewBox.baseVal;
  const px=d=>width*clamp(d/total,0,1);
  const points=Array.from(line.points);
  // Las etiquetas de muro se desplazan ligeramente en los extremos para
  // que quepan. La guía conserva el km real y une la etiqueta con él.
  box.querySelectorAll('.dp-wall-stem').forEach(stem=>stem.remove());
  for(const pin of box.querySelectorAll('.gl-pin[data-wall-d]')){
    const actual=100*px(Number(pin.dataset.wallD))/width,display=parseFloat(pin.style.left);
    const stem=graph.ownerDocument.createElement('i');
    stem.className='gl-stem dp-wall-stem';
    stem.setAttribute('aria-hidden','true');
    stem.dataset.anchor=String(actual);
    stem.style.left=Math.min(display,actual)+'%';
    stem.style.width=Math.abs(display-actual)+'%';
    stem.style.setProperty('--row',pin.style.getPropertyValue('--row'));
    stem.style.setProperty('--row-wide',pin.style.getPropertyValue('--row-wide'));
    if(display<actual)stem.classList.add('is-right');
    if(Math.abs(display-actual)>.01)stem.classList.add('is-offset');
    pin.before(stem);
  }
  const guides=Array.from(box.querySelectorAll('.gl-stem'),stem=>{
    const x=Number(stem.dataset.anchor??parseFloat(stem.style.left))*width/100;
    stem.style.setProperty('--ridge',heightAt(points,x)/height);
    return x;
  });
  const rect=(from,to)=>`<rect x="${px(from)}" width="${px(to)-px(from)}" height="${height}"/>`;
  const majors=plannerMajorClimbs(climbs,total);
  if(majors.length){
    graph.insertAdjacentHTML('afterbegin',`<defs><clipPath id="dp-hill">${majors.map(c=>rect(c.from,c.to)).join('')}</clipPath></defs>`);
    const fill=terrain.cloneNode(false);
    fill.setAttribute('class','dp-hill-fill');
    fill.setAttribute('clip-path','url(#dp-hill)');
    terrain.after(fill);
    const km=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:1});
    const names=majors.map(c=>`Puerto ${c.cat==='HC'?'especial (HC)':'de 1.ª categoría'}, km ${km(c.from)}–${km(c.to)}`);
    graph.setAttribute('aria-label',[graph.getAttribute('aria-label'),...names].filter(Boolean).join('. '));
    for(const cat of ['HC','1']){
      const n=majors.filter(c=>c.cat===cat).length;
      if(!n)continue;
      const label=cat==='HC'?'HC':'1.ª';
      const title=n+' '+(n===1?'puerto':'puertos')+' '+(cat==='HC'?'de categoría especial':'de 1.ª categoría');
      plot.querySelector('.gl-key')?.insertAdjacentHTML('afterbegin',`<span title="${title}" aria-label="${title}"><i class="dp-summit">${icon('ruta')}</i>${label} · ${n}</span>`);
    }
  }
  // Mantener las marcas de los muros dentro del relieve, por debajo de
  // ambas líneas, para que se lean también si coinciden con viento de cara.
  const walls=graph.querySelectorAll('.gl-wall');
  if(walls.length){
    graph.insertAdjacentHTML('afterbegin','<defs><clipPath id="dp-terrain"></clipPath></defs>');
    graph.querySelector('#dp-terrain').append(terrain.cloneNode(false));
    for(const wall of walls){
      wall.setAttribute('clip-path','url(#dp-terrain)');
      line.before(wall);
    }
  }
  const spans=plannerWindSpans(weather,total);
  const dusk=Number.isFinite(sunset?.d);
  if(!spans.length&&!dusk)return;
  const layer=document.createElement('div');
  layer.className='dp-wind-marks';
  graph.before(layer);
  let clock,clockX;
  if(dusk){
    clockX=px(sunset.d);
    graph.insertAdjacentHTML('beforeend',`<g class="dp-night"><title>${esc(sunset.label)}</title>${rect(sunset.d,sunset.to??total)}<line x1="${clockX}" y1="0" x2="${clockX}" y2="${height}" vector-effect="non-scaling-stroke"/></g>`);
    layer.innerHTML=`<span class="dp-dusk-point" role="img" aria-label="${esc(sunset.label)}">${icon('sun')} ${esc(sunset.time)}</span>`;
    clock=layer.firstElementChild;
  }
  if(spans.length){
    // Recortar una copia de la misma curva ajusta el trazo al relieve
    // y conserva la distancia de cada tramo al cambiar de tamaño.
    const windows=spans.map(s=>rect(s.from,s.to)).join('');
    graph.insertAdjacentHTML('afterbegin',`<defs><clipPath id="dp-front-wind">${windows}</clipPath></defs>`);
    const front=line.cloneNode(false);
    front.setAttribute('class','dp-wind-line');
    front.setAttribute('clip-path','url(#dp-front-wind)');
    graph.append(front);
    const km=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:1});
    const labels=spans.map(s=>`Viento de cara del km ${km(s.from)} al ${km(s.to)}, hasta ${n0(s.wind)} km/h`);
    graph.setAttribute('aria-label',[graph.getAttribute('aria-label'),...labels].filter(Boolean).join('. '));
  }

  // Una sola indicación del viento en el hueco disponible del tramo más
  // largo. El ocaso conserva su kilómetro aunque movamos el reloj.
  const longest=[...spans].sort((a,b)=>(b.to-b.from)-(a.to-a.from));
  const arrange=()=>{
    const size=graph.clientWidth,scale=size/width;
    if(!size)return;
    const stems=guides.map(x=>x*scale);
    const occupied=stems.map(x=>[x-4,x+4]);
    const free=(x,r)=>occupied.every(([a,b])=>x+r<=a||x-r>=b);
    const space=(x,r)=>{
      const a=(x-r)/scale,b=(x+r)/scale;
      const ys=[heightAt(points,a),heightAt(points,b),...points.filter(p=>p.x>a&&p.x<b).map(p=>p.y)];
      return {above:Math.min(...ys)>height*.44,below:Math.max(...ys)<height*.56};
    };
    if(clock){
      const pin=clockX*scale,half=clock.offsetWidth/2;
      const candidates=[pin,...stems.flatMap(v=>[v-half-5,v+half+5])]
        .map(x=>clamp(x,half,size-half)).filter(x=>free(x,half))
        .sort((a,b)=>Math.abs(a-pin)-Math.abs(b-pin));
      const x=candidates.find(v=>space(v,half).above)??candidates[0]??clamp(pin,half,size-half);
      clock.style.left=x+'px';
      occupied.push([x-half-3,x+half+3]);
      layer.style.setProperty('--leader',Math.min(x,pin)+'px');
      layer.style.setProperty('--reach',Math.abs(x-pin)+'px');
    }
    layer.querySelector('i')?.remove();
    for(const s of longest){
      const x=clamp(px((s.from+s.to)/2)*scale,11,size-11);
      const {above,below}=space(x,11);
      if(!below&&(!above||!free(x,11)))continue;
      layer.insertAdjacentHTML('beforeend',`<i aria-hidden="true" class="${below?'is-low':'is-high'}" style="left:${x}px">${icon('wind')}</i>`);
      break;
    }
  };
  if(typeof ResizeObserver==='function'){
    profileSize=new ResizeObserver(arrange);
    profileSize.observe(graph);
  }else arrange();
}
