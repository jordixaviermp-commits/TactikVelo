import {launch,base,root} from './detalle.mjs';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';

const browser=await launch();
try{
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:768},serviceWorkers:'block'});
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(!url.startsWith(base))return r.abort();
      if(url===base)return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="es"><body></body></html>'});
      const path=resolve(root,new URL(url).pathname.slice(new URL(base).pathname.length));
      return path.startsWith(root+sep)?r.fulfill({path}):r.abort();
    });
    await page.goto(base);
    const result=await page.evaluate(async()=>{
      const {openGarage}=await import('./garaje.js');
      let rider={ftp:265,mass:70},route={stage:'setup',ftp:265,mass:70};
      openGarage({data:()=>({rider,bikes:[],route}),save:(r,opts)=>{
        rider=r.rider;
        if(opts.apply)route.mass=rider.mass;
        return true;
      },say:()=>{}});
      // La escritura comienza en el mismo turno que el cambio de la casilla.
      const input=document.querySelector('[data-gj="mass"]');
      document.querySelector('[data-gj="apply"]').click();
      input.focus();
      input.value='75';
      input.dispatchEvent(new Event('input',{bubbles:true}));
      await new Promise(resolve=>setTimeout(resolve,0));
      const focused=document.activeElement===input;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      return {focused,saved:rider.mass,used:route.mass,header:document.querySelector('.nt-who b').textContent};
    });
    assert.deepEqual(result,{focused:true,saved:75,used:70,header:'265 W · 75,0 kg · 3,5 W/kg'});
    await page.keyboard.press('Escape');
    await page.locator('#race-mobile').waitFor({state:'detached'});
    await page.close();
    console.log(width+' px · peso actualizado sin cambiar la ruta ni perder el foco');
  }
}finally{await browser.close()}
