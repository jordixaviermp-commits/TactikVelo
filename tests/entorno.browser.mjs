// Plan real con respuestas meteorológicas y tramos simulados. Sin peticiones externas.
import assert from 'node:assert/strict';
import {launch,openPlan} from './detalle.mjs';

const browser=await launch();
try{
  for(const width of [320,1280]){
    const {page,errors}=await openPlan(browser,{width,sky:()=>({soil_moisture_0_to_1cm:.34,precipitation:.3}),
      inject:`window.testEnvironment=()=>{
        SURF_CTL?.abort();S.sLoading=false;S.sErr='';S.surfaceAttempted=true;S.pendingSurface=null;
        Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
        S.exp.engine='astra';
        const d1=S.track.distance;
        S.surf={segs:[{d0:0,d1,cls:'sendero'}],trailVersion:TRAIL_VERSION,
          quality:[{d0:0,d1,q:'technical'}],
          detail:[{d0:0,d1:d1*.5,k:'d',q:'technical'},{d0:d1*.5,d1:d1*.75,k:'s',q:'',material:'rock'},
            {d0:d1*.75,d1,k:'s'}],forest:[{d0:0,d1:d1*.5,wooded:true}]};
        retime();update();
      }`});
    page.setDefaultTimeout(20000);
    await page.waitForFunction(()=>localStorage.getItem('tv-prevision'));
    await page.evaluate(()=>window.testEnvironment());
    const act=k=>page.locator('[data-act="'+k+'"]').first().click();
    await act('step-configure');
    await act('step-data');
    const form=page.locator('[data-step-panel="data"]'),extra=form.locator('.step-extra');
    await extra.scrollIntoViewIfNeeded();
    const text=await extra.innerText();
    assert.match(text,/50 % de la ruta con mapa/);
    assert.match(text,/10 % menor/);
    assert.match(text,/100 % de pistas y senderos con datos/);
    assert.match(text,/34 %/);
    assert.match(text,/Senderos de Astra MTB/);
    assert.match(text,/50 % con dificultad del mapa/);
    assert.match(text,/Rodadura por material en/);
    assert.match(text,/Dificultad estimada en/);
    assert.equal(await extra.locator('input').count(),0);
    assert.ok(await form.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('.step-body').scrollWidth<=el.querySelector('.step-body').clientWidth+1));
    await form.locator('[data-act="close"]').click();
    await act('step-back');
    await page.locator('#top .pv-head[data-pv="tiempo"]').click();
    const time=page.locator('#race-mobile[open]');
    await time.locator('[data-nt-tab="horas"]').click();
    const summary=time.locator('[data-wx-environment]');
    await summary.locator('summary').click();
    assert.match(await summary.innerText(),/34 %/);
    await summary.locator('[data-wx-at]').click();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Datos y buscadores y detalle meteorológico comprobados a '+width+' px.');
  }
}finally{await browser.close();}
