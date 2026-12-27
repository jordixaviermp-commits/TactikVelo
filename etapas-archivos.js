// Cada archivo genera una ruta independiente. La biblioteca solo recibe el lote
// una vez leídos todos los recorridos y confirmado su orden en el editor.
import {parseGPX,parseFIT,buildTrack,stationsFromWpts} from './logic.js';
import {fitCrc} from './fit.js';

function readGpx(xml){
  if(!/<(?:\w+:)?gpx\b/.test(xml)||!/<\/(?:\w+:)?gpx>\s*$/.test(xml))
    throw Error('GPX incompleto o dañado.');
  if(typeof DOMParser!=='undefined'){
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    if(doc.documentElement.localName!=='gpx'||doc.getElementsByTagName('parsererror').length)
      throw Error('GPX incompleto o dañado.');
  }
  // El lector general omite posiciones incompletas. En un lote, hacerlo en
  // silencio podría unir dos extremos de una etapa que en realidad no se tocan.
  for(const [,attrs] of xml.matchAll(/<(?:\w+:)?(?:trkpt|rtept)\b([^>]*)>/g)){
    const lat=/\blat\s*=\s*["']([^"']+)/.exec(attrs)?.[1]?.trim();
    const lon=/\blon\s*=\s*["']([^"']+)/.exec(attrs)?.[1]?.trim();
    if(!lat||!lon||!(Math.abs(Number(lat))<=90&&Math.abs(Number(lon))<=180))
      throw Error('Hay puntos sin posición o con coordenadas no válidas.');
  }
  return parseGPX(xml);
}

function readFit(bytes){
  if(bytes.length<14||bytes[0]<12)throw Error('FIT incompleto o dañado.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const end=bytes[0]+view.getUint32(4,true);
  if(end+2>bytes.length||fitCrc(bytes,0,0,end)!==view.getUint16(end,true))
    throw Error('FIT incompleto o dañado.');
  return parseFIT(bytes);
}

export async function readStages(files){
  const stages=[];
  for(const file of files){
    const original=file.name;
    const ext=/\.(gpx|fit)$/i.exec(original)?.[0];
    if(!ext)throw Error(original+' · Elige un archivo GPX o FIT.');
    const filename=original.slice(0,-ext.length).slice(0,120-ext.length)+ext;
    try{
      const routeFormat=ext.slice(1).toUpperCase();
      const raw=routeFormat==='FIT'?readFit(new Uint8Array(await file.arrayBuffer())):readGpx(await file.text());
      if(raw.points.length<2)throw Error('Faltan puntos con posición.');
      if(raw.points.length>60000)throw Error('El track supera los 60.000 puntos. Reduce el tamaño del archivo.');
      if(raw.points.some(p=>!(Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&(p.ele==null||Math.abs(p.ele)<12000))))
        throw Error('El recorrido contiene coordenadas o altitudes no válidas.');
      const track=buildTrack(raw.points);
      const pts=raw.points.map(p=>[p.lat,p.lon,p.ele??null]);
      const wps=stationsFromWpts(raw.wpts,track.points).map(w=>({...w,type:'oficial',water:true,food:'no',file:true}));
      const id='r'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,12));
      const name=(raw.name||original.slice(0,-ext.length).trim()||'Etapa').slice(0,120);
      stages.push({id,name,filename,pts,wps,routeFormat,km:track.distance/1000,gain:track.hasEle?track.gain:null});
    }catch(error){
      const reason=error instanceof RangeError||error instanceof TypeError||error.name==='NotReadableError'
        ?'No se puede leer el archivo. Comprueba el formato.':error.message;
      throw Error(filename+' · '+reason);
    }
  }
  return stages;
}

// Mantener la hora de salida local incluso si esa noche cambia la hora oficial.
export function stageStart(first,index){
  const d=new Date(first);
  d.setDate(d.getDate()+index);
  return d.getTime();
}
