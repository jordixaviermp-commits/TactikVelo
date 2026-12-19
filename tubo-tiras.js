// Tiras JPEG a 300 ppp / 35 mm de ancho, con paginado real según altura de texto.
import { wrap, kmf, FONT } from './chuleta.js';
import { tubeItems, tubeLabel, tubeIcon, tubeFonts } from './tubo.js';
import { makePdf } from './pdf.js';
const PX=300/25.4, PW=Math.round(35*PX), M=12, HEAD=56, FOOT=35, X=174, LINE=43, MONO='"JetBrains Mono", monospace';
export const tubeSize = heightMm => [35,Number(heightMm)===150?150:200];
/** Mide cada bloque, repite el km solo en continuaciones; nunca corta una fila. */
export function packTubeRows(rows,measure,usableHeight) {
  const pages=[];let page=[],used=0;
  const maxLines=Math.max(1,Math.floor((usableHeight-14)/LINE));
  for(const r of tubeItems(rows)){
    const lines=measure(r);
    for(let i=0;i<lines.length;i+=maxLines){
      const part=lines.slice(i,i+maxLines),height=Math.max(54,part.length*LINE+14);
      if(page.length&&used+height>usableHeight){pages.push(page);page=[];used=0;}
      page.push({r,lines:part,height,continuation:i>0});used+=height;
    }
  }
  if(page.length)pages.push(page);return pages;
}
function drawStrip(cv,items,index,count,heightMm){
  const ctx=cv.getContext('2d'),PH=cv.height;ctx.fillStyle='#fff';ctx.fillRect(0,0,PW,PH);ctx.fillStyle='#111';ctx.font=`700 32px ${MONO}`;ctx.fillText('TACTIKVELO '+index+'/'+count,M,37);ctx.fillRect(M,HEAD-3,PW-2*M,3);
  let y=HEAD;
  for(const item of items){const {r,lines,height,continuation}=item;ctx.fillStyle='#111';ctx.font=`700 39px ${MONO}`;ctx.fillText(kmf(r.d),M,y+40,114);tubeIcon(ctx,r.kind,131,y+12,31);ctx.font=`700 38px ${FONT}`;lines.forEach((line,i)=>ctx.fillText(line,X,y+39+i*LINE));if(continuation){ctx.font=`600 19px ${MONO}`;ctx.fillText('cont.',M,y+height-5);}ctx.fillStyle='#9ca3af';ctx.fillRect(M,y+height-2,PW-2*M,1);y+=height;}
  ctx.fillStyle='#111';ctx.font=`600 26px ${MONO}`;ctx.fillText(index<count?'SIGUE '+(index+1)+'/'+count:'FIN · '+heightMm+' mm',M,PH-9);
}
export async function buildTubeStrips(d,{heightMm=200}={}){
  await tubeFonts();const [width,mm]=tubeSize(heightMm),PH=Math.round(mm*PX);
  const probe=document.createElement('canvas').getContext('2d');probe.font=`700 38px ${FONT}`;
  const strips=packTubeRows(d.rows,r=>wrap(probe,tubeLabel(r),PW-X-M,Infinity),PH-HEAD-FOOT);
  if(!strips.length)throw Error('No hay registros en la chuleta');
  const imgs=[];
  for(const [i,s] of strips.entries()){
    const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;drawStrip(cv,s,i+1,strips.length,mm);
    const blob=await new Promise(res=>cv.toBlob(res,'image/jpeg',.97));imgs.push({jpeg:new Uint8Array(await blob.arrayBuffer()),wPx:PW,hPx:PH});
  }
  const pages=[];for(let i=0;i<imgs.length;i+=5)pages.push({title:`${d.name.slice(0,55)} · tiras ${width} x ${mm} mm (${Math.floor(i/5)+1}/${Math.ceil(imgs.length/5)})`,strips:imgs.slice(i,i+5)});
  return {pdf:new Blob([makePdf(pages,{stripMm:[width,mm]})],{type:'application/pdf'}),strips:strips.length,heightMm:mm};
}
