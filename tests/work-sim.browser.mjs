import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {buildRacePlan} from '../race-plan.js';
import {encodeTerrainDisplay} from '../display-studio.js';

// El TV1 agrupa el llano y el descenso a igual velocidad en una sola fila.
// La subida se pedalea a 250 W, el llano a 200 W y la bajada a 0 W.
const points = [100,320,320,320,100].map((es,i) => ({
  d:i*3000, es, lat:41+i*.025, lon:2+i*.002
}));
const t = Object.assign([0,600000,1260000,1860000,2460000],{dw:[{d:3000,ms:60000,j:1}]});
const plan = buildRacePlan(points,{t});
const work = {samples:points.map(({d},i)=>({d,kj:[0,150,270,390,390][i]})),total:390};
const terrain = {samples:points.map(({d},i)=>({d,gain:i?220:0})),gain:220,summits:[3000]};
const profile = Array.from({length:24},(_,i)=>Math.min(30,i*5));

// 2 h a 240 W, 10 min de bajada a 0 W y después 180 W hasta las 15 h.
const ultraPoints=[0,36000,39000,270000].map(d=>({d,lat:41+d/150000,lon:2,es:250}));
const ultra=buildRacePlan(ultraPoints,{t:[0,7200000,7800000,54000000]});
const ultraWork={samples:ultraPoints.map(({d},i)=>({d,kj:[0,1728,1728,10044][i]})),total:10044};

function fixture(mode='kj', device=true, drinks=false) {
  const strategy = {enabled:true,mode,firstKj:180,everyKj:50,firstMin:12,everyMin:11,
    backupMin:20,budget:410,reserve:0,live:device};
  const prefs = {fields:[0,0], mapFields:[0,1,3],theme:'light',...(device?{layout:'kj'}:{})};
  const displayCode = encodeTerrainDisplay(plan,prefs,profile,[{type:'F',d:3000},{type:'W',d:9000},...(drinks?[{type:'Q',d:5000}]:[])],
    terrain,device ? {...strategy,count:3,samples:work.samples} : null,[{start:0,end:3000}]);
  const stops = points.slice(1,-1).map(({d})=>({d,kind:'stop'}));
  return {name:'Trabajo variable',planCode:plan.code,displayCode,
    navigation:{points,turns:[{dir:'IZQ',d:3800}]},
    route:{points,stops,hasEle:true,work,strategy,foodCount:3,...(drinks?{drinkReminders:[{d:5000,portion:1,label:'Beber 1/4 bidón'}]}:{})}};
}

const root = resolve(import.meta.dirname,'..');
const base = 'http://localhost/TactikVelo/';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});
try {
  for (const width of [320,1280]) {
    const page = await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>{
      const url = r.request().url();
      if (!url.startsWith(base)) return r.abort();
      const f=resolve(root,url.slice(base.length)||'index.html');
      if (!f.startsWith(root+sep)) return r.abort();
      return r.fulfill({path:f});
    });
    await page.goto(base);
    const np=await page.evaluate(async opts=>{
      const {createEdge850}=await import('./lib/edge850-v50.js');
      const canvas=document.createElement('canvas');
      const regular=await createEdge850(canvas,opts);
      const gap=await createEdge850(canvas,{...opts,effort:'gap'});
      const frame=(engine,second)=>{
        const {npWatts,npLabel,watts}=engine.render(second,{layout:'original'});
        return {npWatts,npLabel,watts,text:canvas.getAttribute('aria-label')};
      };
      return [frame(regular,599),frame(regular,7200),frame(regular,7800),frame(regular,54000),
        frame(regular,600),frame(gap,326),frame(gap,900)];
    },{planCode:ultra.code,route:{work:ultraWork},dark:width===320});
    assert.deepEqual(np.map(v=>v.npWatts),[null,240,235,191,240,null,240]);
    assert.match(np[0].text,/NP RUTA CALCULANDO/);
    assert.equal(np[2].watts,0);assert.match(np[2].text,/NP RUTA 235 W/);
    assert.match(np[3].text,/NP RUTA 191 W/);
    assert.match(np[5].text,/NP PARC\. SIN POTENCIA/);
    assert.equal(np[6].npLabel,'NP PARC.');assert.match(np[6].text,/NP PARC\. 240 W/);
    const sim = page.locator('#race-simulator');
    const el = key => sim.locator('[data-sim-'+key+']');
    const txt = key => el(key).innerText();
    const label = () => sim.locator('canvas[aria-label]').getAttribute('aria-label');
    const range = sim.locator('input[type=range]');
    const seek = t => range.evaluate((e,sec)=>{
      e.value=String(sec); e.dispatchEvent(new Event('input'));
    },t);
    const now = async () => Number(await range.inputValue());
    const pos = async () => Number(await sim.locator('.sim-profile').getAttribute('aria-valuenow'));
    const ready = () => page.waitForFunction(()=>!document.querySelector('#race-simulator')?.hasAttribute('aria-busy'));
    const effort = async name => {
      await el('effort').selectOption(name);
      await ready();
    };
    const open = async options=>{
      await page.evaluate(async opts=>{
        const {showRaceSimulator} = await import('./race-simulator.js');
        const owner=document.querySelector('#dialog');
        if (!owner.open) owner.showModal();
        showRaceSimulator({...opts,owner});
      },options);
      await el('food').waitFor({timeout:5000});
    };
    const close = async ()=>{
      await el('back').click();
      await sim.waitFor({state:'detached'});
    };
    await open(fixture());
    assert.match(await label(),/PERFIL 410 kJ.*COMIDA EN 180 kJ/);
    assert.match(await txt('food'),/Por kJ · Edge/);
    await seek(600);
    assert.equal(await txt('kj'),'150');
    await seek(635);
    assert.equal(await txt('kj'),'150','Una parada no acumula trabajo');
    assert.match(await txt('power'),/^0 W/);
    await seek(750);
    assert.equal(await txt('kj'),'168');
    assert.equal(await txt('delta'),'0');
    assert.equal(await txt('projection'),'390');
    assert.match(await label(),/VS. PLAN kJ 0.*TOTAL kJ 168.*COMIDA EN.*12 kJ.*AGUA/);
    await el('alert').click();
    assert.equal(await now(),810);
    assert.match(await label(),/COMIDA 1\/3 AHORA.*IZQUIERDA/);
    assert.match(await txt('count'),/^1\/3 avisos emitidos/);
    assert.equal(await el('confirm').count(),0);
    assert.match(await sim.locator('.sim-fuel li').first().textContent(),/Aviso emitido/);
    await seek(700);
    assert.match(await txt('count'),/^0\/3/);
    await seek(810);
    assert.match(await txt('count'),/^1\/3/);
    await el('alert').click();
    assert.equal(await now(),1410,'Se respeta el mínimo aun si se alcanza antes el trabajo');
    await seek(1260);
    assert.equal(await txt('plan'),'270');
    for (const [mode,sign] of [['attack',1],['wind',1],['draft',-1],['plan',0]]) {
      await effort(mode);
      assert.ok(Math.abs((await pos())-6000)<=5);
      assert.equal(Math.sign(Number(await txt('delta'))),sign);
      assert.equal(Math.sign(Number(await txt('projection'))-390),sign);
    }
    await sim.locator('[data-sim-view="map"]').click();
    await seek(615);
    assert.match(await label(),/PARADA PLANIFICADA/);
    await seek(805);
    assert.match(await label(),/kJ VS PLAN/);
    await seek(810);
    assert.match(await label(),/TRABAJO kJ 180/);
    await seek(850);
    assert.match(await label(),/COMIDA 1\/3 AHORA/,'El giro tiene prioridad sobre el aviso en el mapa');
    await sim.locator('[data-sim-view="race"]').click();
    await effort('coast');
    await seek(400);
    assert.equal(await txt('kj'),'0');
    assert.equal(await txt('delta'),'-100');
    await el('alert').click();
    assert.equal(await now(),1260);
    assert.match(await txt('next'),/tiempo máximo/);
    await effort('lost');
    await seek(400);
    assert.equal(await txt('kj'),'—');
    assert.equal(await txt('delta'),'—');
    assert.match(await label(),/VS. PLAN kJ --.*kJ PARC. --.*COMIDA RELOJ/);
    await el('alert').click();
    assert.equal(await now(),780,'El reloj sin sensor excluye la parada');
    await effort('gap');
    await seek(450);
    assert.equal(await txt('kj'),'98');
    assert.equal(await txt('projection'),'—');
    assert.match(await label(),/PARC\./);
    await el('alert').click();
    assert.equal(await now(),780);
    assert.match(await txt('next'),/sin señal/);
    await seek(970);
    assert.match(await txt('next'),/kJ/,'Vuelve al trabajo en el ciclo siguiente');
    await effort('fixed');
    await el('watts').fill('300');
    await el('watts').dispatchEvent('change');
    await ready();
    await seek(1000);
    assert.equal(await txt('kj'),'282');
    assert.ok(await sim.evaluate(d=>d.scrollWidth<=d.clientWidth+1),'Desbordamiento a '+width);
    await close();
    await open(fixture('time'));
    await effort('coast');
    await el('alert').click();
    assert.equal(await now(),780);
    assert.match(await txt('next'),/tiempo/);
    await close();
    await open(fixture('kj',false));
    await seek(450);
    assert.match(await txt('food'),/Solo web/);
    assert.doesNotMatch(await label(),/kJ/);
    assert.match(await label(),/COMIDA EN/);
    await close();
    await open(fixture('time'));
    await seek(700);
    await el('signal').selectOption('lost');
    await el('alert').click();
    assert.equal(await now(),780,'La toma por reloj sigue activa sin GPS');
    assert.match(await label(),/VS\. T\. EST\..*VS\. PLAN kJ --.*COMIDA 1\/3 AHORA.*SIN GPS - PLAN ESTIMADO/);
    await seek(1000);
    assert.equal(await txt('kj'),'218');
    assert.equal(await txt('delta'),'—');
    assert.equal(await txt('projection'),'—');
    assert.match(await txt('margin'),/Posición estimada/);
    assert.match(await txt('next'),/Próximo aviso/);
    assert.equal(await sim.locator('.sim-fuel li').count(),1);
    await el('signal').selectOption('ok');
    assert.equal(await txt('kj'),'218');
    assert.equal(await txt('delta'),'0');
    assert.equal(await sim.locator('.sim-fuel li').count(),1,'Recuperar señal no repite avisos');
    assert.ok(!await el('alert').isDisabled());
    await el('alert').click();
    assert.equal(await sim.locator('.sim-fuel li').count(),2);
    await close();
    const portions=fixture();
    const planned=[{kind:'gel',grams:30},{kind:'solid',grams:40},{kind:'gel',grams:50}];
    portions.route.meals=planned.map((m,i)=>({...m,d:[3600,6500,9600][i],label:['Gel 30 g · Limón','Sólido 40 g · Cacao','Gel 50 g · Naranja'][i]}));
    portions.displayCode=encodeTerrainDisplay(plan,{},profile,[],terrain,
      {...portions.route.strategy,count:3,samples:work.samples},[],[],planned);
    await open(portions);
    const history=()=>sim.locator('.sim-log ol').textContent();
    const marks=()=>sim.locator('.sim-profile').getAttribute('aria-description');
    await el('alert').click();
    assert.match(await history(),/Gel 30 g · Limón/);
    assert.match(await marks(),/Limón/);
    await seek(820);
    assert.match(await marks(),/Limón/);
    await el('signal').selectOption('off');
    await el('alert').click();
    assert.match(await history(),/Limón.*Cacao/);
    assert.match(await label(),/SOLIDO 40 g AHORA/);
    await el('signal').selectOption('ok');
    assert.equal(await sim.locator('.sim-log li').count(),2);
    await seek(700);
    assert.equal(await history(),'');
    await effort('descent');
    await seek(1200);
    assert.match(await label(),/POTENCIA 3 s 0 W NP RUTA [1-9]\d+ W/);
    await close();
    const timeOnly = fixture('time', false);
    timeOnly.route.work = null;
    await open(timeOnly);
    assert.equal(await el('effort').count(),0);
    await el('alert').click();
    assert.equal(await now(),780,'La alternativa por tiempo no requiere curva de trabajo');
    await close();
    await open(fixture('kj',true,true));
    assert.match(await sim.locator('[data-sim-drink]').innerText(),/Beber 1\/4/);
    assert.match(await label(),/BEBIDA 1\/4/);
    await el('signal').selectOption('off');
    await el('alert').click();
    assert.equal(await now(),810,'El aviso por kJ sigue activo en el desvío');
    assert.match(await label(),/TOTAL kJ 180.*COMIDA 1\/3 AHORA.*DESVIO - PLAN ESTIMADO/);
    assert.doesNotMatch(await label(),/IZQUIERDA|AQUI/);
    await seek(1060);
    assert.match(await txt('drink'),/Beber 1\/4 bidón · punto estimado/);
    assert.match(await label(),/BEBIDA 1\/4 EST\./);
    await el('signal').selectOption('ok');
    assert.match(await txt('drink'),/Beber 1\/4 bidón · AQUÍ/);
    assert.equal(await sim.locator('.sim-fuel li').count(),1);
    assert.equal(await el('confirm').count(),0);
    await close();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Trabajo, escenarios y avisos en el simulador a '+width+' px');
  }
} finally {
  await browser.close();
}
