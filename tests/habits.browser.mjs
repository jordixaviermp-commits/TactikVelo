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
    const noOverflow=async target=>assert.ok(await target.evaluate(el=>
      el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1
    ),'Sin desbordamiento en '+target+' a '+width+' px');
    const open=async()=>{
      await page.locator('#file').setInputFiles(resolve(root,'ejemplo.gpx'));
      await act('go').click();
      assert.equal(await act('step-sencilla').getAttribute('aria-pressed'),'true');
      assert.equal(await act('step-auto').getAttribute('aria-pressed'),'true');
      assert.equal(await act('step-habits').count(),0);
    };
    const custom=async()=>{
      await act('step-rapida').click();
      await act('step-manual').click();
      await page.locator('[data-step-preference=bottle]').check();
      await page.locator('[data-step-preference=food]').check();
      await noOverflow(page.locator('.strategy-step'));
    };
    await page.goto(base);
    // Sin tocar el perfil, el bidón estándar de 600 ml también se puede fijar.
    await open();
    await act('step-rapida').click();
    await act('step-manual').click();
    assert.ok(await page.locator('[data-step-preference=food]').isDisabled());
    await page.locator('[data-step-preference=bottle]').check();
    const standard=await confirmStrategy(page,{mode:'rapida'});
    assert.equal(standard.fuel.bottleSize,600);
    assert.ok(standard.fuel.bottles.length>0&&standard.fuel.bottles.every(b=>b.ml===600));
    await page.evaluate(()=>localStorage.clear());
    await page.goto(base);
    // Más de tres productos, con una barrita, se guardan con su tipo.
    await page.locator('#accountbtn').click();
    await act('habits-edit').click();
    const many=page.locator('#race-mobile[data-comida][open]');
    const addProduct=async(name,hc,kind='gel')=>{
      if(!await many.locator('#hb-name').isVisible())await many.locator('[data-nt-open="newgel"]>summary').click();
      await many.locator('#hb-name').fill(name);await many.locator('#hb-hc').fill(String(hc));await many.locator('#hb-kind').selectOption(kind);
      await many.locator('[data-hb-add]').click();await many.locator('[data-hb-edit]').filter({hasText:name}).waitFor();
    };
    const leave=async()=>{await many.locator('[data-rm-back]').click();await many.waitFor({state:'detached'});await page.locator('#dialog[open] [data-act="close"]').first().click();};
    for(let i=1;i<=4;i++)await addProduct('Producto '+i,20+i,i===4?'solido':'gel');
    await many.locator('[data-hb="count"]').selectOption('3');
    await noOverflow(many);
    await leave();
    const stored=(await profile()).habits;
    assert.equal(stored.gels.length,4);
    assert.equal(stored.gels[3].kind,'solido');
    await open();
    await act('step-rapida').click();
    await act('step-manual').click();
    await page.locator('[data-step-preference=bottle]').check();
    const three=await confirmStrategy(page,{mode:'rapida'});
    assert.equal(three.fuel.holders,3);
    assert.equal(three.fuel.bottles.filter(b=>!b.pick).length,3);
    await page.evaluate(()=>localStorage.clear());
    await page.goto(base);
    // Las preferencias viven en Mi perfil y se guardan independientemente.
    await page.locator('#accountbtn').click();
    await act('habits-edit').click();
    await many.locator('[data-hb="ml"]').selectOption('750');
    await many.locator('[data-hb="bottleHc"]').fill('60');await many.locator('[data-hb="bottleHc"]').blur();
    assert.equal(await many.locator('[data-hb="count"]').inputValue(),'2','Dos bidones de salida por defecto');
    for(const [name,hc] of products)await addProduct(name,hc);
    await noOverflow(many);
    await leave();
    const saved=await profile();
    assert.equal(saved.habits.count,2);
    assert.deepEqual(saved.habits.gels.map(g=>[g.name,g.hc]),products);
    await open();
    await page.evaluate(()=>document.fonts.ready);
    if(width===390){
      await custom();
      // Volver a Automática elimina las dos restricciones, no el perfil.
      await act('step-auto').click();
      assert.equal(await page.locator('[data-step-preference]').count(),0);
      const automatic=await confirmStrategy(page,{mode:'rapida'});
      assert.equal(automatic.fuel.habits,undefined);
      assert.equal(automatic.fuel.bottleSize,null);
      assert.deepEqual(await profile(),saved);
      await page.locator('#homebtn').click();
      await open();
      await custom();
      await act('step-back').click();
      await page.locator('.setup-page').waitFor();
      assert.deepEqual(await profile(),saved);
      await act('go').click();
      assert.equal(await act('step-auto').getAttribute('aria-pressed'),'true');
    }
    await custom();
    const plan=await confirmStrategy(page,{mode:'rapida'});
    assert.deepEqual(plan.fuel.habits,saved.habits);
    assert.ok(plan.fuel.bottles.length>0&&plan.fuel.bottles.every(b=>b.ml===750&&b.hc===60));
    await page.locator('#top .pv-end [data-pv="briefing"]').click();
    const pack=page.locator('#tp-briefing .briefing-pack');
    await noOverflow(pack);
    const inventory=await pack.innerText();
    assert.match(inventory,/Bidón de 750 ml/);
    assert.match(inventory,/60 g (HC|de hidratos)/);
    assert.ok(products.some(([name])=>inventory.includes(name)),'El Brífing incluye un gel elegido');

    if(width===390){
      await page.locator('#tp-briefing [data-pv="sec-avit"]').click();
      await page.locator('#race-mobile[data-nutri] [data-nt-tab="despensa"]').click();
      const N=page.locator('#race-mobile[data-nutri]');
      assert.equal(await N.locator('[data-nt-open="habits"]').getAttribute('open'),null);
      await N.locator('[data-hb-open]').first().click();
      await N.locator('[data-hg="0"][data-k="on"]').uncheck();
      await N.locator('[data-hb="bottleHc"]').fill('40');await N.locator('[data-hb="bottleHc"]').blur();
      await page.waitForFunction(()=>JSON.parse(localStorage['tv-ultima']).fuel.bottles.every(b=>b.hc===40));
      const changed=await read('tv-ultima');
      assert.equal(changed.fuel.habits.gels[0].on,false);
      assert.deepEqual(await profile(),saved);
      await N.locator('[data-hb-restore]').click();
      await page.waitForFunction(()=>JSON.parse(localStorage['tv-ultima']).fuel.habits.bottleHc===60);
      assert.deepEqual((await read('tv-ultima')).fuel.habits,plan.fuel.habits);
      await page.reload();
      await open();
      await act('step-rapida').click();
      await act('step-manual').click();
      // Solo alimentos: la mezcla queda automática.
      await page.locator('[data-step-preference=food]').check();
      const next=await confirmStrategy(page,{mode:'rapida'});
      assert.notEqual(next.id,plan.id);
      assert.equal(next.fuel.habits.bottleHc,null);
      assert.equal(next.fuel.bottleSize,null);
      assert.deepEqual(next.fuel.habits.gels,saved.habits.gels);
      assert.deepEqual(await profile(),saved);
      assert.deepEqual((await read('tv-plan-ruta-'+plan.id)).fuel.habits,plan.fuel.habits);
      await page.locator('#homebtn').click();
      await open();
      await act('step-rapida').click();
      await act('step-manual').click();
      await page.locator('[data-step-preference=bottle]').check();
      const bottleOnly=await confirmStrategy(page,{mode:'rapida'});
      assert.equal(bottleOnly.fuel.habits.bottleHc,60);
      assert.deepEqual(bottleOnly.fuel.habits.gels,[]);
      assert.deepEqual(await profile(),saved);
      await act('step-configure').click();
      assert.equal(await act('step-manual').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('[data-step-preference=bottle]').isChecked(),true);
      assert.equal(await page.locator('[data-step-preference=food]').isChecked(),false);
      await act('step-back').click();
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Bidones y geles habituales a '+width+' px');
  }
} finally {
  await browser.close();
}
