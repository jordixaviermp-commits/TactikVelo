// Viento animado: partículas que se mueven con el viento previsto en cada punto de la ruta. Lo usan el mapa de siempre y el de
// las ventanas de detalle. No se mueve nada si el dispositivo pide menos movimiento o la página no está a la vista.
const COUNT=260,SPEED=.09;   // partículas, y píxeles por fotograma por cada km/h

/** `rows`: puntos con `lat`, `lon`, `wind` y `windFrom`. `start` con otros puntos cambia el viento sin reiniciar el dibujo. */
export function windFlow(map){
  let canvas=null,raf=0,parts=[],field=[],rows=[];
  function reset(){
    if(!canvas||!map._loaded)return;
    const size=map.getSize();canvas.width=size.x;canvas.height=size.y;
    field=rows.filter(w=>Number.isFinite(w.wind)&&Number.isFinite(w.windFrom)).map(w=>{
      const p=map.latLngToContainerPoint([w.lat,w.lon]),to=(w.windFrom+180)*Math.PI/180;
      return {x:p.x,y:p.y,u:Math.sin(to)*w.wind,v:-Math.cos(to)*w.wind};
    });
    parts=[];
  }
  const near=(x,y)=>{let best=null,far=Infinity;for(const f of field){const d=(f.x-x)**2+(f.y-y)**2;if(d<far){far=d;best=f}}return best};
  const spawn=()=>{const f=field[Math.floor(Math.random()*field.length)];return {x:f.x+(Math.random()-.5)*220,y:f.y+(Math.random()-.5)*220,age:Math.floor(Math.random()*80),life:60+Math.random()*60}};
  function step(){
    if(!canvas)return;
    const ctx=canvas.getContext('2d');
    if(!document.hidden&&field.length){
      ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.09)';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.globalCompositeOperation='source-over';ctx.strokeStyle='rgba(30,60,90,.55)';ctx.lineWidth=1.6;
      while(parts.length<COUNT)parts.push(spawn());
      ctx.beginPath();
      for(const p of parts){
        const f=near(p.x,p.y),x=p.x+f.u*SPEED,y=p.y+f.v*SPEED;
        ctx.moveTo(p.x,p.y);ctx.lineTo(x,y);p.x=x;p.y=y;p.age++;
        if(p.age>p.life||x<0||y<0||x>canvas.width||y>canvas.height)Object.assign(p,spawn(),{age:0});
      }
      ctx.stroke();
    }
    raf=requestAnimationFrame(step);
  }
  function start(list){
    rows=list;
    if(canvas)return reset();
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    canvas=document.createElement('canvas');canvas.className='windanim';map.getContainer().appendChild(canvas);
    map.on('move zoom resize',reset);reset();raf=requestAnimationFrame(step);
  }
  function stop(){cancelAnimationFrame(raf);raf=0;canvas?.remove();canvas=null;parts=[];map.off('move zoom resize',reset)}
  return {start,stop,reset,get on(){return !!canvas}};
}
