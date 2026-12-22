import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {confirmStrategy} from './strategy-flow.mjs';

const root=resolve(import.meta.dirname,'..');
const base='http://localhost/TactikVelo/';
const products=[['GelDeNombreLargoSinEspacios',30],["Gel d'estiu",25],['Gel B',40]];
const browser=await chromium.launch(process.env.CHROMIUM_PATH
  ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'});

try {
  for(const width of [320,390,768,1280]){
    const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(base))return route.abort();
      const path=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length)||'index.html');
      if(path===resolve(root,'config.js'))return route.fulfill({
        contentType:'text/javascript',body:'export const PACING_URL=null, GARMIN_STORE_ID=null;'
      });
      return path.startsWith(root+sep)?route.fulfill({path}):route.abort();
    });
    const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const profile=()=>read('tv-rider-garage-v1');
    const act=name=>page.locator('[data-act="'+name+'"]:visible');
    const form=page.locator('#dialog[open] [data-step-panel="habits"]');
    const field=name=>form.locator('[name="'+name+'"]');
    const noOverflow=async target=>assert.ok(await target.evaluate(el=>
      el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1
    ),'Sin desbordamiento en '+target+' a '+width+' px');
    const open=async()=>{
      await page.locator('#file').setInputFiles(resolve(root,'ejemplo.gpx'));
      await act('go').click();
      assert.equal(await act('step-sencilla').getAttribute('aria-pressed'),'true');
      await act('step-habits').click();
      await form.waitFor();
    };
    const apply=async()=>{
      await form.locator('[type="submit"]').click();
      await form.waitFor({state:'hidden'});
      assert.equal(await act('step-rapida').getAttribute('aria-pressed'),'true');
      await noOverflow(page.locator('.strategy-step'));
    };
    await page.goto(base);
    await open();
    await page.evaluate(()=>document.fonts.ready);
    const before=await profile();
    if(width===390){
      await field('bottleHc').fill('45');
      await field('rememberHabits').check();
      await apply();
      await act('step-back').click();
      await page.locator('.setup-page').waitFor();
      assert.deepEqual(await profile(),before,'Cancelar el paso descarta el borrador');
      await act('go').click();
      await act('step-habits').click();
    }
    assert.equal(await field('bottleHc').inputValue(),'');
    await field('ml').selectOption('750');
    await field('bottleHc').fill('60');
    for(const [name,hc] of products){
      await form.locator('[data-add-gel]').click();
      await field('gelName').last().fill(name);
      await field('gelHc').last().fill(String(hc));
    }
    await field('rememberHabits').check();
    await noOverflow(form);
    await noOverflow(page.locator('#dialog[open]'));
    await apply();
    assert.deepEqual(await profile(),before,'Aplicar aún no modifica el perfil');
    const plan=await confirmStrategy(page,{mode:'rapida'});
    const saved=await profile();
    assert.deepEqual(saved.habits.gels.map(g=>[g.name,g.hc]),products);
    assert.deepEqual(plan.fuel.habits,saved.habits);
    assert.ok(plan.fuel.bottles.length>0&&plan.fuel.bottles.every(b=>b.ml===750&&b.hc===60));
    await page.locator('#top .pv-board [data-pv="briefing"]').click();
    const pack=page.locator('#tp-briefing .briefing-pack');
    await noOverflow(pack);
    const inventory=await pack.innerText();
    assert.match(inventory,/Bidón de 750 ml/);
    assert.match(inventory,/60 g (HC|de hidratos)/);
    assert.ok(products.some(([name])=>inventory.includes(name)),'El Brífing incluye un gel elegido');

    if(width===390){
      await page.locator('#tp-briefing [data-pv="sec-avit"]').click();
      await page.locator('#sec-avit [data-pv="f-despensa"]').click();
      await act('route-habits').click();
      assert.equal(await field('rememberHabits').count(),0);
      await field('gelOn').first().uncheck();
      await field('bottleHc').fill('40');
      await form.locator('[type="submit"]').click();
      await form.waitFor({state:'hidden'});
      const changed=await read('tv-ultima');
      assert.ok(changed.fuel.bottles.every(b=>b.hc===40));
      assert.equal(changed.fuel.habits.gels[0].on,false);
      assert.deepEqual(await profile(),saved);
      await act('route-habits').click();
      await form.locator('[data-restore-habits]').click();
      await form.locator('[type="submit"]').click();
      assert.deepEqual((await read('tv-ultima')).fuel.habits,plan.fuel.habits);
      await page.reload();
      await open();
      assert.equal(await field('ml').inputValue(),'750');
      assert.equal(await field('bottleHc').inputValue(),'60');
      assert.deepEqual(await field('gelName').evaluateAll(nodes=>nodes.map(el=>el.value)),products.map(p=>p[0]));
      assert.equal(await field('rememberHabits').isChecked(),false);
      await field('bottleHc').fill('0');
      await field('gelHc').first().fill('35');
      await apply();
      const next=await confirmStrategy(page,{mode:'rapida'});
      assert.notEqual(next.id,plan.id);
      assert.equal(next.fuel.habits.gels[0].hc,35);
      assert.ok(next.fuel.bottles.length>0&&next.fuel.bottles.every(b=>b.hc===0));
      assert.deepEqual(await profile(),saved);
      assert.deepEqual((await read('tv-plan-ruta-'+plan.id)).fuel.habits,plan.fuel.habits);
      await page.locator('#homebtn').click();
      await open();
      assert.equal(await field('bottleHc').inputValue(),'60');
      assert.equal(await field('gelHc').first().inputValue(),'30');
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Bidones y geles habituales a '+width+' px');
  }
} finally {
  await browser.close();
}
