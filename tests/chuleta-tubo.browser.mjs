import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launch,openPlan} from './detalle.mjs';

const browser=await launch();
try {
  for(const [width,height] of [[320,568],[1280,800]]){
    const touch=width===320;
    const {page,plan,errors}=await openPlan(browser,{width,height,touch,
      inject:'globalThis.TV={get S(){return S},fuel,workConfig,retime,update};'});
    const {id}=await plan();
    await page.evaluate(async()=>{
      TV.S.wps.push({d:30000,type:'oficial',name:'Fuente del puente',water:true,stop:3,food:'no',bring:[]});
      TV.fuel().strategy={...TV.workConfig(),drinkPortion:2};
      TV.retime();TV.update();
      TV.S.walls=[{start:18000,end:19000,avg:.13}];
      await document.fonts.ready;
      const draw=CanvasRenderingContext2D.prototype.fillText;
      window.prints=[];
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
        if(this.canvas.width===900)window.prints.push({text:String(text),y});
        return draw.call(this,text,x,y,...rest);
      };
    });
    const press=el=>touch?el.tap():el.click();
    const dialog=page.locator('#dialog[open]');
    async function download(kind){
      await press(page.locator('#change'));
      await page.evaluate(()=>window.prints.length=0);
      await press(dialog.locator('[data-do="'+kind+'"]'));
      await dialog.locator('.cardprev img').evaluate(img=>img.decode());
      const [file]=await Promise.all([page.waitForEvent('download'),press(dialog.locator('[data-act="chu-save"]'))]);
      assert.ok(file.suggestedFilename().startsWith(kind+'-')&&file.suggestedFilename().endsWith('.png'));
      const bytes=await readFile(await file.path());
      assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
      assert.equal(bytes.readUInt32BE(16),900);
      const prints=await page.evaluate(()=>window.prints);
      await press(dialog.locator('[aria-label="Cerrar"]'));
      await dialog.waitFor({state:'hidden'});
      assert.ok(await page.locator('.pv-book-launch').isVisible());
      assert.equal((await plan()).id,id);
      return {png:bytes.toString('base64'),height:bytes.readUInt32BE(20),prints};
    }
    const tube=await download('tubo'),route=await download('chuleta');
    assert.ok(tube.height<route.height,'La versión de tubo ocupa menos que la de ruta');
    const heading=tube.prints.find(p=>p.text==='Comida y bebida');
    assert.ok(heading?.y>525);
    const body=tube.prints.filter(p=>p.y>heading.y).map(p=>p.text).join(' ');
    assert.match(body,/gel|barrita|gominola/i);
    assert.match(body,/beber|bidón/i);
    assert.match(body,/Fuente del puente/);
    assert.doesNotMatch(body,/Puertos/);
    assert.ok(route.prints.some(p=>p.text==='Puertos'));

    // Compara los PNG descargados, no las vistas previas escaladas del diálogo.
    const profile=await page.evaluate(async pngs=>{
      const [a,b]=await Promise.all(pngs.map(async data=>{
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
        const ctx=new OffscreenCanvas(900,236).getContext('2d');
        ctx.drawImage(bitmap,0,-290);
        bitmap.close();
        return ctx.getImageData(0,0,900,236).data;
      }));
      const colors=new Set();
      for(let i=0;i<a.length;i+=4)colors.add((a[i]<<16)|(a[i+1]<<8)|a[i+2]);
      return {same:a.every((byte,i)=>byte===b[i]),food:colors.has(0xe6b300),water:colors.has(0x1e88e5),wall:colors.has(0xc1121f)};
    },[tube.png,route.png]);
    assert.deepEqual(profile,{same:true,food:true,water:true,wall:true});
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Chuletas de tubo y ruta, perfil común en color y vuelta al Planner · '+width+' px');
  }
} finally {await browser.close();}
