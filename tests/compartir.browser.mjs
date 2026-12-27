import assert from 'node:assert/strict';
import {decodePlan} from '../logic.js';
import {launch,openPlan} from './detalle.mjs';

const browser=await launch();
try {
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1280,800]]){
    const {page,plan,errors,shot}=await openPlan(browser,{width,height,touch:width<768});
    const {id,start}=await plan();
    const name=await page.evaluate(id=>JSON.parse(localStorage['tv-recientes']).find(r=>r.id===id).name,id);
    // Los mensajes y el portapapeles no salen del navegador de prueba.
    await page.evaluate(()=>{
      window.shared={};
      window.open=url=>{shared.whatsapp=url;};
      Object.defineProperty(navigator,'share',{value:async data=>{shared.native=data;}});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{shared.copy=text;}}});
    });
    if(width===320)await page.addStyleTag({content:'html {font-size:125%}'});
    const dialog=page.locator('#dialog[open]'),menu=dialog.locator('.library-share-dlg');
    const action=key=>menu.locator('[data-do="'+key+'"]');
    let reference;
    for(const [from,selector] of [['cabecera','#change'],['barra','.pv-end [data-act="llevar"]'],['inicio','.hm-plan [data-act="lib-share"]']]){
      if(from==='inicio')await page.locator('#homebtn').click();
      const opener=page.locator(selector);
      if(from==='cabecera')await opener.press('Enter');
      else if(width<768)await opener.tap();
      else await opener.click();
      await menu.waitFor();
      assert.ok(await menu.evaluate(el=>el.contains(document.activeElement)));
      assert.ok((await menu.locator('.library-share-head').innerText()).includes(name));
      assert.equal(await menu.locator('[data-lib-route]').getAttribute('data-lib-route'),id);
      const manual=menu.locator('details.library-garmin');
      const toggle=manual.locator('summary');
      assert.equal(await manual.evaluate(e=>e.open),false);
      assert.deepEqual(await menu.locator('[data-do]').evaluateAll(btns=>btns.slice(0,2).map(b=>b.dataset.do)),['race','fit']);
      assert.ok(await menu.evaluate(el=>{
        const head=el.querySelector('.library-share-head').getBoundingClientRect();
        const [race,fit]=[...el.querySelectorAll('[data-do]')].map(b=>b.getBoundingClientRect());
        return [race,fit].every(r=>Math.abs(r.left-head.left)<1&&Math.abs(r.width-head.width)<1)
          &&race.height>=64&&fit.top>=race.bottom&&fit.bottom<=innerHeight;
      }),'Race Display y FIT visibles a ancho completo en '+width+' px');
      assert.equal(await action('race').evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(11, 17, 30)');
      if(from==='cabecera'){
        await menu.locator('[data-act="lib-prepare"]').waitFor({state:'attached'});
        await shot('compartir-sin-codigos');
        await toggle.click();
        await menu.locator('[data-act="lib-prepare"]').click();
      }else await toggle.click();
      await menu.locator('[data-act="lib-copy-display"]').waitFor();
      assert.match(await manual.locator('[data-share-ref]').innerText(),/^TV[A-Z0-9]{3}$/);
      const items=await menu.locator('button[data-do],button[data-act^="lib-copy-"]').evaluateAll(buttons=>
        buttons.map(b=>[b.dataset.do||b.dataset.act,b.innerText,b.disabled]));
      assert.deepEqual(items.map(([key])=>key).sort(),[
        'fit','race','enruta','briefing','tubo','chuleta','card','brief','wa-summary','whatsapp','link','link-copy',
        'lib-copy-plan','lib-copy-display'
      ].sort());
      reference??=items;
      assert.deepEqual(items,reference,width+' px · '+from);
      assert.ok(await dialog.evaluate(el=>[document.documentElement,el,...el.querySelectorAll('.library-share-dlg,button')]
        .every(n=>n.scrollWidth<=n.clientWidth+1)&&[...el.querySelectorAll('button')].every(b=>b.offsetHeight>=44)),width+' px · tamaño táctil y sin desbordamiento en '+from);
      await toggle.click();
      await dialog.evaluate(el=>el.scrollTop=0);
      await shot('compartir-'+from);
      await action('race').click();
      await dialog.locator('.race-dlg[data-studio-step-current="3"]').waitFor();
      assert.equal(await dialog.locator('.race-update').isVisible(),false,'La misma estrategia sigue vigente desde '+from);
      assert.ok(await dialog.evaluate(el=>document.activeElement.matches('.rd-step[data-step="3"]')&&
        [...el.querySelectorAll('.rd-step')].every(b=>b.scrollWidth<=b.clientWidth+1)));
      await shot('compartir-envio-'+from);
      await dialog.locator('.rd-back[data-act="race-back"]').click();
      await menu.waitFor();
      assert.equal(await menu.locator('[data-lib-route]').getAttribute('data-lib-route'),id);
      if(from!=='cabecera'){
        await page.evaluate(()=>{window.shared={};});
        await action('link-copy').click();
        await page.waitForFunction(()=>shared.copy?.includes('#p='));
        await menu.getByText(/Enlace copiado/).waitFor();
        const linked=await decodePlan((await page.evaluate(()=>shared.copy)).split('#p=')[1]);
        assert.equal(linked.name,name);
        assert.equal(linked.start,start);
        await action('whatsapp').click();
        await page.waitForFunction(()=>shared.whatsapp);
        const sent=await page.evaluate(()=>shared);
        assert.equal(sent.native,undefined,'Copiar enlace no abre el selector de envío');
        const wa=new URL(sent.whatsapp);
        assert.equal(wa.hostname,'wa.me');
        assert.equal(wa.searchParams.get('text').split('\n')[0],name);
        await action('link').click();
        await page.waitForFunction(()=>shared.native?.url);
        const native=await page.evaluate(()=>shared.native);
        assert.equal(native.title,name);
        assert.equal((await decodePlan(native.url.split('#p=')[1])).start,start);
        if(width===390){
          await action('briefing').click();
          await dialog.getByRole('button',{name:'Volver a Llevar y compartir'}).click();
          await action('wa-summary').click();
          await dialog.locator('[data-wa-token] img').waitFor();
          await dialog.getByRole('button',{name:'Cerrar',exact:true}).click();
          if(from==='barra')await opener.tap();
          await menu.waitFor();
        }
      }
      if(from==='cabecera')await page.keyboard.press('Escape');
      else await menu.getByRole('button',{name:'Cerrar',exact:true}).click();
      await dialog.waitFor({state:'detached'});
      await page.waitForFunction(s=>document.activeElement?.matches(s),selector);
      assert.equal((await plan()).id,id);
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Compartir en cabecera, barra e Inicio · '+width+' px');
  }
} finally {await browser.close();}
