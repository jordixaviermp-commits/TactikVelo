// Adaptación del dibujo y los tipos utilizados por el campo de 420 × 600.
function extend(ctor, key, fn){ Object.defineProperty(ctor.prototype,key,{configurable:true,value:fn}); }

 extend(Number,"toNumber",function(){return Math.trunc(this.valueOf())});
 extend(Number,"toFloat",function(){return this.valueOf()});
 extend(Number,"abs",function(){return Math.abs(this.valueOf())});
 extend(Number,"format",function(fmt){
   if(fmt.endsWith('d'))return (''+Math.trunc(this)).padStart(Number(fmt.slice(1,-1))||0,'0');
   if(fmt.endsWith('f'))return this.toFixed(Number(fmt.slice(2,-1))||0);
   throw Error('Unsupported numeric format '+fmt);
 });
 extend(String,"equals",function(s){return this.valueOf()===s});
 extend(String,"find",function(s){const i=this.indexOf(s);return i===-1?null:i});
 extend(String,"toUtf8Array",function(){return [...this].map(c=>c.charCodeAt(0))});
 extend(Array,"size",function(){return this.length});
 extend(Array,"add",Array.prototype.push);

const WatchUi={loadResource:f=>f},Application={Properties:{getValue:id=>settings[id]}};
let ms=0, settings={raceMode:2,raceScenario:1,replaySpeed:60,planCode:"",displayCode:""};
const System={getTimer:()=>ms}, DataField={initialize(){}};
const Activity={TIMER_STATE_OFF:0,TIMER_STATE_ON:3,TIMER_STATE_PAUSED:2,TIMER_STATE_STOPPED:1}, Position={QUALITY_USABLE:3};
const Graphics = Object.freeze({TEXT_JUSTIFY_LEFT:0, TEXT_JUSTIFY_CENTER:1, TEXT_JUSTIFY_RIGHT:2, TEXT_JUSTIFY_VCENTER:4, COLOR_TRANSPARENT:-1, COLOR_WHITE:0xffffff,COLOR_BLACK:0});

let cache=null;
const attrs=s=>Object.fromEntries([...s.matchAll(/([a-zA-Z]+)=(-?\d+)/g)].map(m=>[m[1],Number(m[2])]));
async function readFonts(){
 const fonts={};
 for(const [name,data] of Object.entries(fontData)){const meta=data.meta,chars=new Map(),img=await loadImage(data.png);
  const mask=createCanvas(img.width,img.height),ctx=mask.getContext('2d');
  ctx.drawImage(img,0,0);
  const rgba=ctx.getImageData(0,0,img.width,img.height);
  for(let i=0;i<rgba.data.length;i+=4){
   rgba.data[i+3]=rgba.data[i];rgba.data[i]=rgba.data[i+1]=rgba.data[i+2]=255;
  }
  ctx.putImageData(rgba,0,0);
  for(let line of meta.split(/\r?\n/)){
   if(!line.startsWith('char '))continue;
   const g=attrs(line);
   let xmin=g.width,xmax=-1,ymin=g.height,ymax=-1;
   for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){
    if(rgba.data[((g.y+j)*img.width+g.x+i)*4+3]){
     xmin=Math.min(xmin,i);xmax=Math.max(xmax,i);ymin=Math.min(ymin,j);ymax=Math.max(ymax,j);
    }
   }
   if(xmax>=0)g.ink=[xmin,ymin,xmax+1,ymax+1];
   chars.set(String.fromCodePoint(g.id),g);
  }
  fonts[name]={mask,chars,colors:new Map(),height:attrs(meta.match(/^common .+$/m)[0]).lineHeight};
 }
 return fonts;
}
function color(c){return typeof c==='string'?c:c===-1?'transparent':'#'+(c & 0xFFFFFF).toString(16).padStart(6,'0')}
function tinted(font,col){
 if(!font.colors.has(col)){
  const w=font.mask.width,h=font.mask.height,bitmap=createCanvas(w,h),ctx=bitmap.getContext('2d');
  ctx.drawImage(font.mask,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=color(col);ctx.fillRect(0,0,w,h);
  font.colors.set(col,bitmap);
 }
 return font.colors.get(col);
}
async function makeDc(w=420,h=600){
 const fonts=await (cache??=readFonts()),canvas=createCanvas(w,h),ctx=canvas.getContext('2d');
 const issues=[],texts=[],seen=new Set();
 const warn=msg=>{if(!seen.has(msg)){seen.add(msg);issues.push(msg)}};
 ctx.imageSmoothingEnabled=false;
 let fg=Graphics.COLOR_WHITE,bg=Graphics.COLOR_BLACK,pen=1;
 ctx.fillStyle=ctx.strokeStyle=color(fg);
 const fontOf=id=>{const key=String(id).split('.').pop();if(!fonts[key])warn('Fuente desconocida '+id);return fonts[key]||fonts.Labels};
 const glyphs=(v,id)=>{let f=fontOf(id),run=[],width=0;for(let ch of String(v)){const g=f.chars.get(ch);if(!g){warn('Sin glifo '+JSON.stringify(ch)+' en '+id+' para '+JSON.stringify(v));continue}run.push(g);width+=g.xadvance}return {f,run,width}};
 const check=(op,x0,y0,x1,y1)=>{if(![x0,y0,x1,y1].every(Number.isFinite)||x0<0||y0<0||x1>w||y1>h||x1<x0||y1<y0)warn(op+' fuera de pantalla ['+[x0,y0,x1,y1].join(',')+']')};
 const dc={
  issues,texts,canvas,ctx,
  getWidth(){return w},getHeight(){return h},
  setColor(f,b=Graphics.COLOR_TRANSPARENT){fg=f;bg=b;ctx.fillStyle=ctx.strokeStyle=color(fg)},
  clear(){ctx.clearRect(0,0,w,h);ctx.fillStyle=color(bg);ctx.fillRect(0,0,w,h);ctx.fillStyle=color(fg)},
  setPenWidth(v){ctx.lineWidth=pen=Math.max(1,Math.trunc(v))},
  getFontHeight(id){return fontOf(id).height},
  getTextWidthInPixels(v,id){return glyphs(v,id).width},
  drawText(x,y,id,v,justify=Graphics.TEXT_JUSTIFY_LEFT){
   const {f,run,width}=glyphs(v,id),bitmap=tinted(f,fg);
   x=Math.trunc(x);y=Math.trunc(y);
   if(justify&Graphics.TEXT_JUSTIFY_RIGHT)x-=width;
   else if(justify&Graphics.TEXT_JUSTIFY_CENTER)x-=Math.floor(width/2);
   if(justify&Graphics.TEXT_JUSTIFY_VCENTER)y-=Math.floor(f.height/2);
   const item={x,y,font:id,text:v,width,height:f.height,fg,bg};
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(let g of run){
    const dx=x+g.xoffset,dy=y+g.yoffset;
    if(g.ink){const [l,t,r,b]=g.ink;x0=Math.min(x0,dx+l);x1=Math.max(x1,dx+r);y0=Math.min(y0,dy+t);y1=Math.max(y1,dy+b)}
    ctx.drawImage(bitmap,g.x,g.y,g.width,g.height,dx,dy,g.width,g.height);x+=g.xadvance;
   }
   if(x0!==Infinity){item.ink=[x0,y0,x1,y1];check('Texto '+JSON.stringify(v)+' ('+id+')',x0,y0,x1,y1)}
   texts.push(item);
  },
  fillRectangle(x,y,a,b){[x,y,a,b]=[x,y,a,b].map(Math.trunc);check('Rectángulo',x,y,x+a,y+b);ctx.fillRect(x,y,a,b)},
  fillPolygon(points){
   if(points.length<3){warn('Polígono incompleto');return}
   ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i].map(Math.trunc);check('Polígono',x,y,x,y);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}
   ctx.closePath();ctx.fill();
  },
  drawLine(a,b,c,d){
   [a,b,c,d]=[a,b,c,d].map(Math.trunc);check('Línea',Math.min(a,c),Math.min(b,d),Math.max(a,c)+1,Math.max(b,d)+1);
   const z=pen%2===1?0.5:0;ctx.beginPath();ctx.moveTo(a+z,b+z);ctx.lineTo(c+z,d+z);ctx.stroke();
  },
  fillCircle(x,y,r){[x,y,r]=[x,y,r].map(Math.trunc);check('Círculo',x-r,y-r,x+r+1,y+r+1);ctx.beginPath();ctx.arc(x+.5,y+.5,r+.5,0,2*Math.PI);ctx.fill()},

 };
 return dc;
}
