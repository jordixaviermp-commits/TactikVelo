// Barrita lateral de las ventanas largas: dice en qué parte del contenido estás y cuánto queda. En el móvil la del sistema
// desaparece al soltar el dedo. Solo orienta: no se toca ni tapa nada, y no sale si el contenido casi cabe en la pantalla.
const LONG=1.4,MIN=28;
/** `box()` es lo que se desplaza; `inset()` lo que tiene pegado arriba y abajo, en píxeles. */
export function scrollRail(host,signal,box,inset=()=>[0,0]){
  const rail=document.createElement('div');rail.className='tv-rail';rail.hidden=true;rail.setAttribute('aria-hidden','true');rail.innerHTML='<i></i>';host.append(rail);
  const thumb=rail.firstChild;let frame=0;
  function draw(){
    frame=0;const el=box(),view=el?.getBoundingClientRect(),all=el?.scrollHeight||0,tall=el?.clientHeight||0;
    const [top,bottom]=el?inset():[0,0],room=tall-top-bottom-8;
    rail.hidden=!el||all<tall*LONG||room<80;if(rail.hidden)return;
    const size=Math.max(MIN,room*tall/all),part=Math.min(1,Math.max(0,el.scrollTop/(all-tall)));
    Object.assign(rail.style,{top:view.top+top+4+'px',left:view.right-6+'px',height:room+'px'});
    thumb.style.height=size+'px';thumb.style.transform=`translateY(${(part*(room-size)).toFixed(1)}px)`;
  }
  const ask=()=>{frame||=requestAnimationFrame(draw)};
  // El desplazamiento no sube por el árbol, pero sí se puede escuchar al bajar.
  host.addEventListener('scroll',ask,{capture:true,passive:true,signal});
  window.addEventListener('resize',ask,{signal});
  host.addEventListener('toggle',ask,{capture:true,signal});
  // Lo que se repinta, se añade o se quita cambia el largo.
  const look=new MutationObserver(list=>{if(list.some(m=>!rail.contains(m.target)))ask()});look.observe(host,{childList:true,subtree:true});
  signal.addEventListener('abort',()=>{look.disconnect();cancelAnimationFrame(frame)},{once:true});
  ask();
}
