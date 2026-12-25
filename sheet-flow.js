// Detalle deslizante. En móvil la pantalla es una sola página: el detalle sube por encima del perfil, y las
// cifras y las pestañas se quedan pegadas arriba. Con dos columnas la lista se desplaza sola y aquí no hay nada que mover.
// Dónde se activa lo decide css/sheet.css; este archivo solo mide y desplaza.
import {scrollRail} from './scroll-rail.js';
export function makeSheetFlow(modal,signal){
  const find=s=>modal.querySelector(s),grid=find('.rm-grid'),top=find('.nt-status'),tiles=find('.nt-tiles'),plot=find('.nt-plot'),read=find('.rm-read'),
    bar=find('.nt-bar'),state=find('.nt-state'),body=find('.nt-body'),bottom=find('.rm-bottom'),button=find('[data-nt-fold]');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let target=null,open=null;
  const flows=()=>getComputedStyle(grid).overflowY==='auto';
  const box=()=>flows()?grid:body;
  const pinned=()=>getComputedStyle(plot).position==='sticky';
  /** Alto de lo que se queda pegado arriba. */
  const stack=()=>flows()?tiles.offsetHeight+bar.offsetHeight+(pinned()?plot.offsetHeight+read.offsetHeight:0):0;
  /** Desplazamiento en el que las pestañas llegan arriba. La línea de estado nunca se pega: sirve de referencia. */
  const fold=()=>grid.scrollTop+state.getBoundingClientRect().top-grid.getBoundingClientRect().top-stack();
  const folded=()=>flows()&&grid.scrollTop>=fold()-2;

  function paint(){
    const now=folded();if(now===open)return;
    open=now;top.inert=now;
    button.setAttribute('aria-expanded',String(now));
    button.title=now?'Volver al resumen':'Ampliar el detalle';button.setAttribute('aria-label',button.title);
  }
  function measure(){
    modal.style.setProperty('--nt-cifras',tiles.offsetHeight+'px');
    modal.style.setProperty('--nt-barra',bar.offsetHeight+'px');
    modal.style.setProperty('--nt-perfil',plot.offsetHeight+'px');
    modal.style.setProperty('--nt-lectura',read.offsetHeight+'px');
    paint();
  }
  function move(top,smooth){
    const el=box();top=Math.max(0,Math.min(el.scrollHeight-el.clientHeight,top));
    target=smooth&&flows()&&!calm.matches&&Math.abs(el.scrollTop-top)>1?top:null;
    el.scrollTo({top,behavior:target===null?'auto':'smooth'});
    paint();
  }
  /** Con un punto elegido, el perfil también se queda a la vista. Al soltarlo, el detalle sigue arriba si ya lo estaba. */
  function pin(on){
    if(modal.classList.contains('nt-pin')===on)return;
    const up=folded();modal.classList.toggle('nt-pin',on);
    if(up&&!on&&grid.scrollTop<fold())grid.scrollTop=fold();
    paint();
  }

  const watch=new ResizeObserver(measure);for(const el of [grid,tiles,bar,plot,read])watch.observe(el);
  signal.addEventListener('abort',()=>watch.disconnect(),{once:true});
  grid.addEventListener('scroll',()=>{if(target!==null&&Math.abs(grid.scrollTop-target)<2)target=null;paint()},{passive:true});
  grid.addEventListener('scrollend',()=>{target=null});
  // Si el ciclista toca la pantalla, manda su dedo.
  for(const type of ['pointerdown','wheel','touchstart'])grid.addEventListener(type,()=>{target=null},{passive:true});
  // Con dos columnas la lista ya tiene la barra del navegador.
  scrollRail(modal,signal,()=>flows()?grid:null,()=>[stack(),bottom.hidden?0:bottom.offsetHeight]);
  button.onclick=()=>{if(folded())move(0,true);else{pin(false);move(fold(),true)}};

  return {
    flows,folded,pin,measure,
    /** ¿Se ve el perfil ahora mismo? */
    seen:()=>!flows()||pinned()||grid.scrollTop<fold()-24,
    /** Dónde está la página. Con el detalle arriba se cuenta desde las pestañas: lo de encima puede cambiar de alto. */
    get place(){return folded()?{past:grid.scrollTop-fold()}:{top:box().scrollTop}},
    /** Tras repintar, la página sigue donde estaba o termina el movimiento que tenía a medias. */
    restore({top,past}){if(target===null)box().scrollTop=top??fold()+past;else move(target,true)},
    /** Compensa lo que se ha movido algo que estaba a la vista, de `was` a `now`. */
    hold(was,now){
      if(target!==null||flows()&&!folded())return;
      const view=box().getBoundingClientRect();
      if(was>=view.top+stack()-1&&was<view.bottom)box().scrollTop+=now-was;
    },
    /** Vuelve al resumen. */
    home(){if(flows())move(0,true)},
    /** Principio del detalle, con todo el alto disponible. */
    start(smooth=true){if(flows())move(fold(),smooth);else body.scrollTop=0},
    /** Lleva una fila a la vista: bajo las pestañas o, si basta, moviendo lo imprescindible para que quepa hasta `last`. */
    reveal(el,first=true,last=el){
      if(!el)return;
      const view=box().getBoundingClientRect(),top=view.top+stack(),end=view.bottom-(flows()&&!bottom.hidden?bottom.offsetHeight:0);
      const a=el.getBoundingClientRect().top,z=(last||el).getBoundingClientRect().bottom;
      // Si no caben el margen de arriba y el de abajo, manda el de arriba.
      const by=first||a<top||z-a+12>end-top?a-top-6:z>end?z-end+6:0;
      if(by)move(box().scrollTop+by,true);
    }
  };
}
