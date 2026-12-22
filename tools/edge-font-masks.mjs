// Build-time conversion: the Garmin atlases are grayscale (white = glyph coverage).
// Embed white + alpha PNGs so browsers never need to read back canvas pixels.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const dir=new URL('../garmin/race-display/assets850/fonts/',import.meta.url);
const sig=Buffer.from([137,80,78,71,13,10,26,10]);
function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const type=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([type,data])));return Buffer.concat([len,type,data,crc]);}
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
export function grayscaleCoverage(png){
  if(!png.subarray(0,8).equals(sig)||png[24]!==8||png[25]!==0||png[28]!==0)throw Error('Expected non-interlaced 8-bit grayscale PNG');
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20),parts=[];
  for(let off=8;off<png.length;){const n=png.readUInt32BE(off),kind=png.toString('ascii',off+4,off+8);if(kind==='IDAT')parts.push(png.subarray(off+8,off+8+n));off+=12+n;}
  const raw=inflateSync(Buffer.concat(parts)),pixels=Buffer.alloc(w*h);if(raw.length!==(w+1)*h)throw Error('Invalid PNG scanlines');
  for(let y=0;y<h;y++){const f=raw[y*(w+1)];if(f>4)throw Error('Unknown PNG filter');for(let x=0;x<w;x++){const i=y*w+x,a=x?pixels[i-1]:0,b=y?pixels[i-w]:0,c=x&&y?pixels[i-w-1]:0;pixels[i]=(raw[y*(w+1)+x+1]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;}}
  return {w,h,pixels};
}
export function toMaskPng(png){const {w,h,pixels}=grayscaleCoverage(png),ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=4; // grayscale + alpha
  const rows=Buffer.alloc((2*w+1)*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=y*(2*w+1)+1+2*x;rows[j]=255;rows[j+1]=pixels[y*w+x];}
  return Buffer.concat([sig,chunk('IHDR',ihdr),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
export function makeFontData(){const fonts={};for(const file of readdirSync(dir).filter(x=>x.endsWith('.fnt')).sort()){const name=file.slice(0,-4),meta=readFileSync(new URL(file,dir),'utf8'),png=toMaskPng(readFileSync(new URL(name+'_0.png',dir)));fonts[name]={meta,png:'data:image/png;base64,'+png.toString('base64')};}return fonts;}
if(process.argv[1]===fileURLToPath(import.meta.url))writeFileSync(new URL('../lib/edge850-fonts.js',import.meta.url),'// Máscaras alfa de los glifos originales de Race Display, 420 × 600.\n// Generado por tools/edge-font-masks.mjs. Licencias: fonts/LICENSE-Inter.txt y fonts/LICENSE-Saira.txt.\nexport const fontData = '+JSON.stringify(makeFontData(),null,2)+';\n');
