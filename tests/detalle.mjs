// Lo común de las pruebas de las pantallas de detalle (Nutrición, Avituallamiento, Ritmo): abrir la app con una ruta ya
// planificada y sin red, y hacer inventario de los controles de una página o de una pantalla.
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
export const root=resolve(import.meta.dirname,'..'),base='http://localhost/TactikVelo/',shots=process.env.SHOTS;
export const launch=()=>chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'chrome'});

function forecast(q,sky){
  const a=Date.parse(q.get('start_date'))/1000,b=Date.parse(q.get('end_date'))/1000;
  const time=Array.from({length:24*(1+(b-a)/86400)},(_,i)=>a+3600*i),fill=v=>time.map(()=>v);
  const own=sky?time.map(t=>sky(new Date(t*1000).getHours())):[],extra=Object.fromEntries(Object.keys(own[0]||{}).map(k=>[k,own.map(v=>v[k])]));
  return q.get('latitude').split(',').map(()=>({hourly:{time,temperature_2m:fill(22),apparent_temperature:fill(22),wind_speed_10m:fill(8),
    wind_direction_10m:fill(290),wind_gusts_10m:fill(12),precipitation_probability:fill(5),precipitation:fill(0),weather_code:fill(1),
    cloud_cover:fill(20),relative_humidity_2m:fill(50),dew_point_2m:fill(9),uv_index:fill(2),is_day:fill(1),...extra}}));
}
/** Fuentes de mentira a mano de la ruta de ejemplo, como las daría OpenStreetMap. */
export async function springs(kms=[20,38,55]){
  const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8'),pts=[...gpx.matchAll(/<trkpt lat="([\d.-]+)" lon="([\d.-]+)"/g)].map(m=>[+m[1],+m[2]]);
  let d=0,last=pts[0],i=0;const out=[];
  for(const p of pts){
    d+=Math.hypot((p[0]-last[0])*111.2,(p[1]-last[1])*111.2*Math.cos(p[0]*Math.PI/180));last=p;
    if(i<kms.length&&d>=kms[i])out.push({type:'node',id:9000+i,lat:p[0]+.0002,lon:p[1],tags:{amenity:'drinking_water',name:'Fuente '+ ++i}});
  }
  return out;
}
/** Página en el Planner con la ruta creada. `inject` se añade al final de app.js; `water` son las fuentes que se encuentran y
    `relief(lat,lon)`, la altitud del terreno: sin ella, esa consulta falla. `sky(hora)` cambia la previsión de cada hora del día. */
export async function openPlan(browser,{width=390,height=844,touch=false,inject='',water=null,relief=null,sky=null,seed=null}={}){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',...(touch?{hasTouch:true,isMobile:true}:{})}),errors=[];
  page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  if(seed)await page.addInitScript(s=>{for(const [k,v] of Object.entries(s))if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v))},seed);
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),headers={'access-control-allow-origin':'*'};
    if(url.hostname==='api.open-meteo.com'&&url.pathname==='/v1/forecast')return r.fulfill({headers,json:forecast(url.searchParams,sky)});
    if(relief&&url.pathname==='/v1/elevation'){
      const at=k=>url.searchParams.get(k).split(',').map(Number),lon=at('longitude');
      return r.fulfill({headers,json:{elevation:at('latitude').map((lat,i)=>relief(lat,lon[i]))}});
    }
    if(water&&/overpass|kumi|private\.coffee|mail\.ru/.test(url.hostname+url.pathname)){
      const q=decodeURIComponent((r.request().postData()||url.search).replace(/\+/g,' '));
      return r.fulfill({headers,json:{elements:/drinking_water/.test(q)&&!/opening_hours|bicycle_repair|cafe/.test(q)?water:[]}});
    }
    if(!url.href.startsWith(base))return r.abort();
    const file=resolve(root,url.pathname.slice('/TactikVelo/'.length)||'index.html');
    if(!file.startsWith(root+sep))return r.abort();
    if(inject&&file.endsWith(sep+'app.js'))return r.fulfill({contentType:'text/javascript',body:await readFile(file,'utf8')+'\n'+inject});
    return r.fulfill({path:file});
  });
  await page.goto(base);
  await page.locator('#file').setInputFiles({name:'r.gpx',mimeType:'application/gpx+xml',buffer:await readFile(resolve(root,'ejemplo.gpx'))});
  await page.locator('[data-act="go"]').click();
  await page.locator('[data-act="step-completa"]').click();
  await page.locator('[data-act="step-create"]').click();
  await page.locator('.pv-book-launch').waitFor();
  const plan=()=>page.evaluate(()=>JSON.parse(localStorage['tv-ultima']));
  return {page,errors,
    /** El plan tal como ha quedado guardado, y la espera a que cumpla algo. */
    plan,
    async saved(check,arg){for(let k=0;k<120;k++){if(check(await plan(),arg))return;await page.waitForTimeout(50)}throw new Error('El plan guardado no cumple '+check)},
    /** Nada de la pantalla de detalle se sale por los lados, salvo la fila de días, que se desliza. */
    over:()=>page.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('#race-mobile :is(.nt-body,.nt-tiles,.nt-state,.rm-top,.rm-bottom,.rm-read,.rm-settings) *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>w+1||r.left<-1)&&!e.closest('.wx-days')}).map(e=>e.className||e.tagName).slice(0,4)}),
    /** Caja de una pieza de la pantalla, leída de una vez: la previsión puede repintarla entre dos consultas. */
    box:(sel,last=false)=>page.evaluate(([sel,last])=>{const all=[...document.querySelectorAll('#race-mobile '+sel)],r=all[last?all.length-1:0].getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}},[sel,last]),
    /** Espera a que termine el desplazamiento de la página: tres lecturas iguales seguidas. */
    async settle(){for(let last=NaN,same=0;same<2;){await page.waitForTimeout(70);const y=await page.evaluate(()=>document.querySelector('#race-mobile .rm-grid').scrollTop);same=y===last?same+1:0;last=y}},
    shot:n=>shots?page.screenshot({path:`${shots}/${width}x${height}-${n}.png`}):0};
}
