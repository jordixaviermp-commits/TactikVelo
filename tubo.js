// Vista móvil compartible, en blanco y negro. Solo representa los registros del plan existente.
import { wrap, kmf, FONT } from './chuleta.js';

const W=650, M=20, MONO='"JetBrains Mono", monospace';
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
function profile(ctx,d,rows,y) {
  const x=M,w=W-2*M,h=96,pts=d.track?.points||[],end=d.km||1;
  ctx.strokeStyle='#cbd5e1';ctx.strokeRect(x,y,w,h+48);
  ctx.fillStyle='#111';ctx.font=`700 18px ${FONT}`;ctx.fillText('AVITUALLAMIENTOS EN RUTA',x+10,y+23);
  const p=d.track?.hasEle===false?[]:pts.filter(q=>Number.isFinite(q.ele)), lo=p.reduce((a,q)=>Math.min(a,q.ele),Infinity),hi=p.reduce((a,q)=>Math.max(a,q.ele),-Infinity);
  const yy=e=>y+h-10-(hi>lo?(e-lo)/(hi-lo):.5)*43;
  const xx=dist=>x+8+Math.max(0,Math.min(1,dist/end))*(w-16);
  ctx.beginPath();if(p.length>1){p.forEach((q,i)=>i?ctx.lineTo(xx(q.d),yy(q.ele)):ctx.moveTo(xx(q.d),yy(q.ele)));}else{ctx.moveTo(xx(0),y+h-10);ctx.lineTo(xx(end),y+h-10);ctx.font=`500 17px ${FONT}`;ctx.fillText('Sin perfil de altitud disponible',x+10,y+51);}ctx.lineWidth=2;ctx.strokeStyle='#111';ctx.stroke();
  const marks=rows.filter(r=>r.kind!=='toma');
  let last=-Infinity;ctx.font=`600 16px ${MONO}`;
  for(const r of marks){const px=xx(r.d);let py=y+h-10;if(p.length>1){let i=p.findIndex(q=>q.d>=r.d);if(i<0)i=p.length-1;const a=p[Math.max(0,i-1)],b=p[i],f=b.d>a.d?(r.d-a.d)/(b.d-a.d):0;py=yy(a.ele+(b.ele-a.ele)*Math.max(0,Math.min(1,f)));}ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px,y+h+5);ctx.strokeStyle='#64748b';ctx.stroke();ctx.beginPath();ctx.arc(px,py,4,0,Math.PI*2);ctx.fill();if(px-last>70&&px<x+w-55){ctx.fillText(kmf(r.d),px,y+h+24);last=px;}}
  ctx.fillText('0 km',x+8,y+h+43);ctx.textAlign='right';ctx.fillText(kmf(end)+' km',x+w-8,y+h+43);ctx.textAlign='left';return y+h+48;
}
export async function buildTubeSheet(d) {
  await tubeFonts();
  const rows=[...tubeItems(d.rows),{kind:'meta',d:d.km}],cv=document.createElement('canvas'),probe=cv.getContext('2d');
  probe.font=`800 30px ${FONT}`;const title=wrap(probe,d.name,W-2*M,Infinity);
  probe.font=`600 24px ${FONT}`;
  const layout=rows.map(r=>({r,lines:wrap(probe,tubeLabel(r),W-2*M-177,Infinity)}));
  const top=title.length*36+M+51, graph=144, heights=layout.map(({lines})=>Math.max(45,lines.length*29+12));
  cv.width=W;cv.height=top+graph+12+heights.reduce((a,b)=>a+b,0)+M;
  const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,cv.height);ctx.fillStyle='#111';ctx.font=`800 30px ${FONT}`;
  title.forEach((line,i)=>ctx.fillText(line,M,M+30+i*36));ctx.font=`700 22px ${MONO}`;ctx.fillText(kmf(d.km)+' km',M,top-20);
  let y=profile(ctx,d,rows,top)+12;
  layout.forEach(({r,lines},i)=>{const h=heights[i];ctx.strokeStyle='#cbd5e1';ctx.beginPath();ctx.moveTo(M,y+h);ctx.lineTo(W-M,y+h);ctx.stroke();ctx.fillStyle='#111';ctx.font=`700 23px ${MONO}`;ctx.fillText(kmf(r.d)+' km',M,y+30,120);tubeIcon(ctx,r.kind,M+125,y+9,26);ctx.font=`600 24px ${FONT}`;lines.forEach((l,j)=>ctx.fillText(l,M+177,y+30+j*29));y+=h;});
  const blob=await new Promise(res=>cv.toBlob(res,'image/png'));return {blob,canvas:cv};
}
