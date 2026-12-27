import assert from 'node:assert/strict';
import {resolve,sep} from 'node:path';
import {launch,base,root} from './detalle.mjs';
import {SUPABASE_SYNC} from '../config.js';

const browser=await launch();
try{
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1280,800]]){
    const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
    page.setDefaultTimeout(12000);
    const calls=[],errors=[];
    const report={today:'2026-12-27',since:'2026-12-26',linked:1,pending:1,saved:0,accounts:2,
      rows:[{day:'2026-12-27',metric:'visita',channel:'garmin',total:11}]};
    let allowed=false;
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async r=>{
      const req=r.request(),url=new URL(req.url());
      if(url.href.startsWith(base)){
        const path=resolve(root,url.pathname.slice(new URL(base).pathname.length)||'index.html');
        return path.startsWith(root+sep)?r.fulfill({path}):r.abort();
      }
      if(url.origin!==SUPABASE_SYNC.url)return r.abort();
      const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(req.method()==='OPTIONS')return r.fulfill({headers,status:204});
      if(url.pathname.endsWith('usage_event_v1')){
        const body=req.postDataJSON();
        assert.equal(req.headers().authorization,undefined);
        assert.equal(req.headers().referer,undefined);
        assert.deepEqual(Object.keys(body).sort(),['p_channel','p_metric']);
        calls.push(body);
        return r.fulfill({headers,status:204});
      }
      if(url.pathname.endsWith('usage_report_v1')){
        assert.equal(req.headers().authorization,'Bearer fake');
        if(req.postDataJSON().p_check)return r.fulfill({headers,status:allowed?200:401,json:allowed});
        return r.fulfill({headers,status:allowed?200:403,json:allowed?report:{}});
      }
      return r.fulfill({headers,json:[]});
    });
    await page.goto(base+'?origen=garmin');
    const gw=page.locator('.gw-welcome');
    await gw.waitFor();
    assert.equal(new URL(page.url()).search,'');
    assert.equal(await gw.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
    assert.deepEqual(calls,[]);
    const check=gw.locator('[data-usage-choice]');
    assert.equal(await check.isChecked(),false);
    await check.check();
    await gw.locator('[data-gw="demo"]').click();
    await page.waitForRequest(r=>r.url().endsWith('usage_event_v1'),{timeout:1000}).catch(()=>{});
    assert.deepEqual(calls.map(x=>x.p_metric),['visita','demo']);
    assert.ok(calls.every(x=>x.p_channel==='garmin'));
    await page.goto(base+'?origen=anterior');
    assert.equal(await gw.count(),0);
    await page.evaluate(key=>sessionStorage.setItem(key,JSON.stringify({id:'10000000-0000-4000-8000-000000000001',email:'test@example.invalid',
      access:'fake',refresh:'fake',expiresAt:Date.now()+3600000})),'tv-cloud-session-v1:'+SUPABASE_SYNC.url);
    await page.reload();
    await page.locator('#accountbtn').click();
    const entry=page.locator('[data-act="usage-panel"]');
    await entry.waitFor({state:'attached'});
    assert.equal(await entry.isVisible(),false);
    assert.ok(await page.locator('.cloud-dlg [data-act=cloud-logout]').isVisible());
    assert.ok(calls.some(x=>x.p_channel==='anterior'));
    await page.locator('.cloud-dlg [data-usage-choice]').uncheck();
    const before=calls.length;
    await page.keyboard.press('Escape');
    allowed=true;
    await page.locator('#accountbtn').click();
    await entry.click();
    await page.locator('#usage-dashboard .usage-content').waitFor();
    assert.equal(await page.locator('#usage-dashboard').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
    await page.locator('#usage-dashboard select').selectOption('garmin');
    await page.locator('#usage-dashboard [data-period="30"]').click();
    await page.locator('#usage-dashboard [data-close]').click();
    await page.locator('#usage-dashboard').waitFor({state:'detached'});
    assert.ok(await entry.isVisible());
    await page.goto(base+'?origen=garmin');
    await gw.waitFor();
    await gw.locator('[data-gw="home"]').first().click();
    assert.equal(calls.length,before);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(width+' px · bienvenida, permiso, demo, retirada y panel de perfil OK');
  }
}finally{await browser.close()}
