// El PNG comparte cabecera y perfil con la chuleta de ruta. Las tiras impresas siguen siendo monocromas.
import { wrap, kmf, hm, FONT, drawSheetOverview, SHEET_WIDTH as W, SHEET_MARGIN as M } from './chuleta.js';

const MONO='"JetBrains Mono", monospace';
export const tubeItems = rows => (rows||[]).filter(r=>['toma','agua','bidon','parada'].includes(r.kind));
export function tubeLabel(r) {
  if(r.kind==='agua') return r.title && r.title!=='Rellenar bidones' ? 'Relleno: '+r.title : 'Rellenar agua';
  if(r.kind==='bidon') return ['Bidón',r.title||'',r.ml?'('+r.ml+' ml)':''].filter(Boolean).join(' ');
  if(r.kind==='parada') return [r.title||'Avituallamiento',r.water?'Rellenar agua':'',r.eat].filter(Boolean).join(' · ');
  if(r.kind==='meta') return 'Meta / Llegada';
  return r.eat||'Comida';
}
/** Iconos monocromos, sin depender de emoji ni color. */
export function tubeIcon(ctx,kind,x,y,size) {
  ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);ctx.fillStyle='#111';ctx.strokeStyle='#111';ctx.lineWidth=2;ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();
  if(kind==='agua') {ctx.moveTo(12,2);ctx.bezierCurveTo(9,7,5,11,5,15);ctx.arc(12,15,7,Math.PI,0,true);ctx.bezierCurveTo(19,11,15,7,12,2);ctx.fill();}
  else if(kind==='bidon') {ctx.fillRect(9,2,6,3);ctx.beginPath();ctx.roundRect(7,6,10,16,2);ctx.fill();}
  else if(kind==='parada') {ctx.moveTo(2,10);ctx.lineTo(12,3);ctx.lineTo(22,10);ctx.lineTo(19,10);ctx.lineTo(19,22);ctx.lineTo(5,22);ctx.lineTo(5,10);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(10,14,4,8);}
  else if(kind==='meta') {ctx.moveTo(5,22);ctx.lineTo(5,3);ctx.lineTo(20,3);ctx.lineTo(20,14);ctx.lineTo(5,14);ctx.stroke();ctx.fillRect(5,3,5,5);ctx.fillRect(15,3,5,5);ctx.fillRect(10,8,5,6);}
  else {ctx.moveTo(4,3);ctx.lineTo(4,11);ctx.lineTo(10,11);ctx.lineTo(10,3);ctx.moveTo(7,3);ctx.lineTo(7,22);ctx.moveTo(18,3);ctx.lineTo(18,22);ctx.moveTo(18,3);ctx.quadraticCurveTo(11,10,18,13);ctx.stroke();}
  ctx.restore();
}
export async function tubeFonts() {
  try {await Promise.race([Promise.all([document.fonts.load('700 36px Inter'),document.fonts.load('700 36px "JetBrains Mono"')]),new Promise(r=>setTimeout(r,1500))]);}catch{}
}

// Las paradas sin toma ni recarga no aportan ninguna acción a la lista.
// Conserva las filas originales para el PDF, incluso si hay avisos de bebida.
export function tubeNutrition({rows,water=[],sips=[]}) {
  const result=[];
  for(const row of tubeItems(rows)){
    if(row.kind!=='parada'){result.push(row);continue;}
    const refill=water.some(w=>w.src==='parada'&&Math.abs(w.d-row.d)<1);
    if(row.eat||refill)result.push({...row,water:refill});
  }
  for(const q of sips)result.push({kind:'sorbo',d:q.d,ms:q.ms,eat:q.label});
  return result.sort((a,b)=>a.d-b.d);
}

export async function buildTubeSheet(d) {
  await tubeFonts();
  const header=document.createElement('canvas');
  header.width=W;header.height=760;
  const probe=header.getContext('2d');
  probe.fillStyle='#fff';probe.fillRect(0,0,W,header.height);
  const top=drawSheetOverview(probe,d,'Chuleta de tubo');
  const textX=M+235;
  probe.font=`700 32px ${FONT}`;
  const layout=tubeNutrition(d).map(r=>{
    const lines=wrap(probe,tubeLabel(r),W-M-textX,Infinity);
    return {r,lines,height:Math.max(84,lines.length*40+24)};
  });
  const cv=document.createElement('canvas');
  cv.width=W;cv.height=top+76+(layout.length?layout.reduce((sum,row)=>sum+row.height,0):70)+M;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,cv.height);ctx.drawImage(header,0,0);
  ctx.fillStyle='#0B111E';ctx.fillRect(M,top+8,W-2*M,3);
  ctx.font=`800 32px ${FONT}`;ctx.fillText('Comida y bebida',M,top+54);
  let y=top+76;
  if(!layout.length){
    ctx.font=`600 26px ${FONT}`;ctx.fillText('Sin tomas ni recargas planificadas.',M,y+38);
  }
  layout.forEach(({r,lines,height},i)=>{
    if(i%2===0){ctx.fillStyle='#f3f2ee';ctx.fillRect(M-8,y,W-2*M+16,height-3);}
    ctx.fillStyle='#0B111E';ctx.font=`700 32px ${MONO}`;
    ctx.fillText(kmf(r.d)+' km',M,y+34,164);
    ctx.fillStyle='#5c6068';ctx.font=`600 25px ${MONO}`;
    ctx.fillText(hm(d.start+r.ms),M,y+66);
    const drink=r.kind==='toma'&&d.marks.aguas.includes(r.d)&&!d.marks.tomas.includes(r.d);
    const kind=drink||r.kind==='sorbo'?'agua':r.kind;
    tubeIcon(ctx,kind,M+178,y+height/2-19,38);
    ctx.fillStyle='#0B111E';ctx.font=`700 32px ${FONT}`;
    lines.forEach((line,j)=>ctx.fillText(line,textX,y+height/2+10+(j-(lines.length-1)/2)*40));
    y+=height;
  });
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));
  if(!blob)throw Error('La imagen supera el tamaño admitido por el dispositivo.');
  return {blob,canvas:cv};
}
