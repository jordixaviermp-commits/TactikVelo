// Planner real y cuenta ficticia. Ninguna solicitud sale del navegador de prueba.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {base,launch,root} from './detalle.mjs';
import {confirmStrategy} from './strategy-flow.mjs';
import {decodeRacePlan} from '../race-plan.js';
import {decodeDisplay} from '../display-studio.js';

const cloud='https://ejemplo.supabase.co',email='ciclista@example.test';
const rpc='/rest/v1/rpc/tactikvelo_edge_web_v1';
const gpx=await readFile(resolve(root,'ejemplo.gpx'),'utf8');
const points=gpx.match(/<trkpt [^>]+>.*?<\/trkpt>/g);
const digest=(tv,td)=>createHash('sha256').update(tv+'.'+td).digest('hex');

async function intercept(page,errors){
  const empty={state:'unlinked',version:null,fingerprint:null};
  const stub={data:empty,requests:[],fail:false,offline:false};
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.href.startsWith(base)){
      const file=resolve(root,url.href.slice(base.length).split('?')[0]||'index.html');
      if(!file.startsWith(root+sep))return route.abort();
      if(file===resolve(root,'config.js'))return route.fulfill({contentType:'text/javascript',
        body:"export const PACING_URL=null, GARMIN_STORE_ID=null, SUPABASE_SYNC="+
          JSON.stringify({url:cloud,publishableKey:'sb_publishable_test',enabled:true})+';'});
      return route.fulfill({path:file});
    }
    if(url.origin!==cloud)return route.abort();
    const reply=(json,status=200)=>route.fulfill({status,json,headers:{'access-control-allow-origin':'*'}});
    try{
      assert.equal(req.method(),'POST');
      assert.equal(url.search,'');
      const body=req.postDataJSON();
      if(url.pathname==='/auth/v1/otp'){
        assert.equal(body.email,email);
        return reply({});
      }
      if(url.pathname==='/auth/v1/verify'){
        assert.deepEqual(body,{email,token:'123456',type:'email'});
        return reply({user:{id:randomUUID(),email},access_token:'test-access',refresh_token:'test-refresh',expires_in:3600});
      }
      // Durante el envío solo se permite la RPC del Edge, sin sincronizar la biblioteca.
      assert.equal(url.pathname,rpc);
      assert.equal(req.headers().authorization,'Bearer test-access');
      assert.equal(req.headers().apikey,'sb_publishable_test');
      assert.deepEqual(Object.keys(body).sort(),['p_action','p_expected','p_td','p_token','p_tv']);
      const {p_action:action,p_expected:expected,p_tv:tv,p_td:td,p_token:token}=body;
      assert.ok(['status','link','send','unlink'].includes(action));
      if(action!=='link')assert.equal(token,null);
      if(action!=='send')assert.deepEqual([tv,td],[null,null]);
      if(action!=='status')assert.equal(expected,stub.data.version);
      stub.requests.push(body);
      if(stub.offline)return route.abort('internetdisconnected');
      if(stub.fail)return reply({message:'Fallo de prueba'},503);
      if(action==='link'){
        assert.match(token,/^[0-9a-f]{32}$/);
        stub.data={state:'linked',version:randomUUID(),fingerprint:null};
      }
      if(action==='send'){
        assert.ok(decodeDisplay(td,decodeRacePlan(tv)).edge63);
        stub.data={state:'pending',version:randomUUID(),fingerprint:digest(tv,td)};
      }
      if(action==='unlink')stub.data=empty;
      const snapshot=stub.data;
      if(action==='status'&&stub.hold){
        const hold=stub.hold;
        stub.hold=null;
        await hold.resume;
      }
      return reply(snapshot);
    }catch(error){errors.push(error.message);return reply({},400);}
  });
  return stub;
}

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',hasTouch:width<600,isMobile:width<600});
  const errors=[];
  page.setDefaultTimeout(9500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async()=>{throw new DOMException('Prueba','NotAllowedError');}
  }}));
  const stub=await intercept(page,errors);
  const dialog=page.locator('#dialog[open]'),sync=dialog.locator('[data-edge-sync]');
  const button=act=>sync.locator('[data-edge-action="'+act+'"]');
  const planner=page.locator('#menubtn');
  const enter=async()=>{
    await planner.click();
    const search=page.locator('#menu #pv-search');
    await search.fill('Garmin');
    await search.press('Enter');
    await sync.waitFor();
  };
  const close=async()=>{await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});await planner.waitFor();};
  const current=async()=>({tv:await dialog.locator('#race-code-text').inputValue(),td:await dialog.locator('#studio-code').inputValue()});
  const layout=async()=>{
    assert.ok(await dialog.evaluate(el=>[el,el.querySelector('[data-edge-sync]')].every(e=>e.scrollWidth<=e.clientWidth+1)),'Sin desbordamiento a '+width);
    assert.ok(await sync.evaluate(el=>[...el.querySelectorAll('button')].every(b=>{
      const r=b.getBoundingClientRect();return !r.width||r.height>=44&&r.left>=-1&&r.right<=innerWidth+1;
    })),'Controles accesibles a '+width);
  };
  const prepare=async(name,size,terrain)=>{
    const segment=points.slice(0,size).join('');
    const sample=gpx.replace(/<name>.*?<\/name>/,'<name>'+name+'</name>')
      .replace(/<trkseg>[\s\S]*?<\/trkseg>/,'<trkseg>'+(terrain?segment:segment.replace(/<ele>.*?<\/ele>/g,''))+'</trkseg>');
    await page.locator('#file').setInputFiles({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from(sample)});
    await page.locator('[data-act="go"]').click();
    await confirmStrategy(page);
    await enter();
  };
  try{
    await page.goto(base);
    await prepare('Serra del Vent',1450,true);
    assert.equal(stub.requests.length,0);
    await button('login').click();
    await dialog.locator('#cloud-mail').fill(email);
    await dialog.locator('[data-act="cloud-code"]').click();
    await dialog.locator('#cloud-otp').fill('123456');
    await dialog.locator('[data-act="cloud-verify"]').click();
    // Tras identificarte se recupera directamente el paso de envío del mismo plan.
    await sync.waitFor();
    await button('link').click();
    const key=sync.locator('[data-edge-key]');
    await key.waitFor();
    const secret=await key.inputValue();
    assert.equal(secret,stub.requests.find(r=>r.p_action==='link').p_token);
    assert.ok(await key.evaluate(e=>e.readOnly));
    await button('copy').click();
    assert.ok(await key.evaluate(e=>e.selectionStart===0&&e.selectionEnd===e.value.length));
    await layout();
    const {tv,td}=await current();
    assert.match(td,/^TD2/);
    await close();
    await page.locator('#change').click();
    await dialog.locator('[data-do="race"]').click();
    await button('send').waitFor();
    assert.equal(await button('send').innerText(),'Enviar a Garmin');
    assert.deepEqual(await current(),{tv,td});
    assert.equal(stub.requests.some(r=>r.p_action==='send'),false);
    await button('send').click();
    await sync.getByText(/Pendiente de descarga/i).first().waitFor();
    const sends=()=>stub.requests.filter(r=>r.p_action==='send');
    assert.equal(sends().length,1);
    assert.deepEqual([sends()[0].p_tv,sends()[0].p_td],[tv,td]);
    assert.doesNotMatch(await sync.innerText(),/Guardado en el Edge/i);
    await layout();
    stub.data={...stub.data,state:'saved'};
    // En móvil esperamos a la comprobación automática. En escritorio se fuerza a mano.
    if(width>=600)await button('refresh').click();
    await sync.getByText(/Guardado en el Edge/i).first().waitFor();
    await layout();
    const [download]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-act="edge-fit"]').click()]);
    assert.ok(download.suggestedFilename().endsWith('-TV'+decodeRacePlan(tv).id+'.fit'));
    assert.equal((await readFile(await download.path())).toString('ascii',8,12),'.FIT');
    assert.equal(sends().length,1);
    // Con el mismo plan y otro reparto de avisos el identificador TV no basta.
    await dialog.locator('#studio-owner').selectOption('display');
    await sync.getByText('Otro plan o pantalla en el vínculo').waitFor();
    const changed=await current();
    assert.equal(changed.tv,tv);
    assert.notEqual(changed.td,td);
    assert.doesNotMatch(await sync.innerText(),/Guardado en el Edge/i);
    await dialog.locator('#studio-owner').selectOption('fit');
    await sync.getByText(/Guardado en el Edge/i).first().waitFor();
    assert.deepEqual(await current(),{tv,td});
    assert.equal(sends().length,1);
    await close();
    assert.equal(await page.evaluate(token=>JSON.stringify([localStorage,sessionStorage]).includes(token),secret),false);
    // Volver desde Compartir consulta el vínculo y nunca reenvía el plan por su cuenta.
    await page.locator('#change').click();
    await dialog.locator('[data-do="race"]').click();
    await sync.getByText(/Guardado en el Edge/i).first().waitFor();
    assert.deepEqual(await current(),{tv,td});
    assert.equal(sends().length,1);
    await close();

    // La respuesta de una preparación que se cerró no puede marcar otra como descargada.
    const release=Promise.withResolvers();
    const started=page.waitForRequest(r=>r.url()===cloud+rpc&&r.postDataJSON().p_action==='status');
    stub.hold={resume:release.promise};
    await enter();
    await started;
    await close();
    await page.locator('#homebtn').click();
    await page.locator('.hm-plan [data-act="lib-share"]').click();
    await dialog.locator('[data-do="race"]').click();
    await sync.getByText(/Guardado en el Edge/i).first().waitFor();
    assert.deepEqual(await current(),{tv,td});
    assert.equal(sends().length,1);
    await dialog.locator('.rd-back[data-act="race-back"]').click();
    await dialog.locator('.library-share-dlg [aria-label="Cerrar"]').click();
    await dialog.waitFor({state:'hidden'});
    await prepare('Font del Molí',550,false);
    await button('send').waitFor();
    const second=await current();
    assert.notEqual(second.tv,tv);
    assert.match(second.td,/^TD1/);
    await sync.getByText('Otro plan o pantalla en el vínculo').waitFor();
    release.resolve();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.doesNotMatch(await sync.innerText(),/Guardado en el Edge/i);
    await layout();

    stub.fail=true;
    await button('send').click();
    await button('refresh').waitFor();
    assert.match(await sync.innerText(),/No se pudo confirmar el envío/);
    assert.doesNotMatch(await sync.innerText(),/Guardado en el Edge|Pendiente de descarga/i);
    assert.equal(stub.data.fingerprint,digest(tv,td));
    await close();
    stub.fail=false;
    stub.offline=true;
    await page.context().setOffline(true);
    await enter();
    await button('refresh').waitFor();
    assert.match(await sync.innerText(),/Sin conexión/);
    assert.doesNotMatch(await sync.innerText(),/Guardado en el Edge|Pendiente de descarga/i);
    assert.ok(await dialog.locator('[data-act="edge-fit"]').isVisible());
    assert.deepEqual(await current(),second);
    await layout();
    stub.offline=false;
    await page.context().setOffline(false);
    await button('refresh').click();
    await button('send').click();
    await sync.getByText(/Pendiente de descarga/i).first().waitFor();
    assert.equal(stub.data.fingerprint,digest(second.tv,second.td));
    assert.equal(stub.requests.filter(r=>r.p_action==='link').length,1);
    await sync.locator('details > summary').click();
    await button('unlink').click();
    await button('link').waitFor();
    assert.equal(stub.data.state,'unlinked');
    await close();
    assert.deepEqual(errors,[]);
    console.log('Sincronización Garmin simulada y regreso al Planner a '+width+' px');
  }catch(error){
    console.error(width,errors,stub.requests.map(r=>r.p_action),await sync.allInnerTexts());
    throw error;
  }finally{await page.close();}
}

const browser=await launch();
try{for(const [w,h] of [[320,568],[1280,800]])await check(browser,w,h);}
finally{await browser.close();}
