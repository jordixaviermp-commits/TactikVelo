import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import html from '../tools/race-preview/build.cjs';

// El programa debe funcionar sin red incluso al importar los dos textos.
export async function checkRacePreview(browser) {
  const example = name => readFile(new URL('../garmin/race-display/ejemplo/'+name,import.meta.url),'utf8');
  for(const width of [360,1280]){
    const context=await browser.newContext({viewport:{width,height:844},offline:true});
    try{
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(String(error)));
      await page.setContent(html);
      const screen=page.locator('#field');
      const label=()=>screen.getAttribute('aria-label');
      const time=()=>page.locator('#now').textContent();
      const view=name=>page.locator('[data-view="'+name+'"]').click();
      const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.waitForFunction(()=>document.querySelector('#field').getAttribute('aria-label').includes('PLAN CARGADO'));
      assert.match(await label(),/COMIDA.*BEBIDA.*RECARGA.*LISTO PARA SALIR/);
      await view('race');
      assert.match(await label(),/DEMO 60X/);
      await page.evaluate(()=>document.fonts.ready);
      await fits();
      assert.match(await label(),/ADELANTADO/);
      const initial=await time();
      const previousLabel=await label();
      await view('start');
      assert.ok(await page.locator('#play').isHidden());
      assert.ok(await page.locator('#startState').isVisible());
      assert.match(await page.locator('#summary').textContent(),/Salida simulada/);
      const states=['PLAN LISTO','ESPERANDO GPS','ACTIVA EL TRAYECTO','TRAYECTO DISTINTO','REVISA TRAYECTO','SIN REFERENCIA'];
      const messages=new Set();
      for(const state of states){
        await page.locator('#startState').selectOption(state);
        const text=await label();
        assert.doesNotMatch(text,/DEMO 60X|SIM 60X|ADELANTADO|RETRASADO/);
        assert.match(text,/0:36:00/);
        assert.equal(await time(),initial);
        messages.add(text);
      }
      assert.equal(messages.size,states.length);
      await page.locator('[data-theme="light"]').click();
      await fits();
      await view('race');
      assert.equal(await time(),initial);
      assert.equal(await label(),previousLabel);
      await page.locator('#demoTd3').uncheck();
      assert.match(await label(),/AGUA/);
      assert.doesNotMatch(await label(),/RECARGA/);
      assert.equal(await time(),initial);
      await page.locator('#demoTd3').check();
      assert.equal(await label(),previousLabel);
      await page.locator('[data-scene="2"]').click();
      assert.match(await label(),/RETRASADO/);
      await page.locator('[data-mode="1"]').click();
      await page.locator('#tv').fill(await example('plan-TV1.txt'));
      await page.locator('#td').fill(await example('pantalla-TD2.txt'));
      await page.locator('#load').click();
      await page.waitForFunction(()=>document.querySelector('#field').getAttribute('aria-label').includes('SIM 60X'));
      await page.locator('#reset').click();
      assert.equal(await time(),'0:00:00');
      await view('start');
      await page.locator('#startState').selectOption('PLAN LISTO');
      const ownStart=await label();
      await page.locator('#td').fill('TD3INVALIDO');
      await page.locator('#load').click();
      assert.ok(await page.locator('#message.error').isVisible());
      assert.equal(await label(),ownStart);
      await page.locator('#td').fill(await example('pantalla-TD3.txt'));
      await page.locator('#load').click();
      assert.match(await page.locator('#message').textContent(),/cargado/);
      assert.equal(await time(),'0:00:00');
      await fits();
      await view('race');
      assert.match(await label(),/SIM 60X.*BEBIDA.*RECARGA/);
      assert.equal(await page.locator('#verb').textContent(),'Reproducir');
      await page.locator('#play').click();
      await page.waitForFunction(()=>document.querySelector('#now').textContent!=='0:00:00');
      await view('start');
      const paused=await time();
      await view('race');
      assert.equal(await time(),paused);
      assert.equal(await page.locator('#verb').textContent(),'Reproducir');
      assert.deepEqual(errors,[]);
    }finally{await context.close();}
  }
}
