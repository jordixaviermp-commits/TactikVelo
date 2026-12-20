'use strict';
// Reproduce el subconjunto de Monkey C del campo para la vista previa local.
// Solo procesa fuentes del repositorio. Los códigos de los ciclistas son datos.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n?/g,'\n').trim();
const root=path.resolve(__dirname,'../../garmin/race-display');
const fontDir=path.join(root,'assets850/fonts'),uiFonts=path.resolve(__dirname,'../../fonts')+'/';
const asset=file=>read(path.join(__dirname,file));
const encode=f=>fs.readFileSync(f).toString('base64');
const bank={};
for(const file of fs.readdirSync(fontDir).filter(v=>v.endsWith('.fnt'))){
 const meta=read(path.join(fontDir,file));
 bank[file.slice(0,-4)]={meta,png:'data:image/png;base64,'+encode(path.join(fontDir,/^page .*file="([^"]+)"/m.exec(meta)[1]))};
}
const properties={};
function translate(source){
 let s=source.replace(/\/\/[^\n]*/g,'').replace(/\/\*[\s\S]*?\*\//g,'');
 while(/Array<[^<>]+>/.test(s))s=s.replace(/Array<[^<>]+>/g,'Array');
 s=s.replace(/\s+as\s+[\w.]+\??(?:\s+or\s+[\w.]+\??)*/g,'').replace(/\.length\(\)/g,'.length')
    .replace(/(\w+) instanceof (String|Number)\b/g,(_,key,t)=>'(typeof '+key+'==="'+t.toLowerCase()+'")')
    .replace(/\$\.Rez\.Fonts\.(\w+)/g,'"$1"')
    .replace(/actual=\((powerSamples[^;]+)\)\/3;/,'actual=Math.trunc(($1)/3);');
 const [,name,base,body]=s.match(/class\s+(\w+)(?:\s+extends\s+([\w.]+))?\s*\{([\s\S]*)\}\s*$/);
 const fields=properties[name]=new Set(properties[base]||[]);
 const functions=[...body.matchAll(/(?:private\s+|static\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*\{/g)];
 const initializers=body.slice(0,functions[0].index).replace(/(?:var|const)\s+(\w+)\s*(?:=([^;]*))?;/g,(_m,k,v)=>{fields.add(k);return 'self.'+k+'='+(v||'null')+';'});
 for(const [,key] of functions)fields.add(key);
 const methods=functions.map(([head,key,args],i)=>{
    const start=functions[i].index+head.length;
    const raw=body.slice(start,functions[i+1]?.index??body.length).trimEnd()
      .replace(/RaceView\.(?=initialize\(|onTimerReset\(|compute\(|onUpdate\()/g,'parent.')
      .replace(/,\s*(ref|b)=(?!=)/g,';var $1=');
    const locals=new Set([...args.split(',').map(k=>k.trim()),...[...raw.matchAll(/\bvar\s+(\w+)/g)].map(m=>m[1])]);
    const method=raw.replace(/"(?:[^"\\]|\\.)*"|(?<!\.)\b[A-Za-z_]\w*\b/g,t=>fields.has(t)&&!locals.has(t)?'self.'+t:t);
    return 'self.'+key+'=function('+args+'){'+method+';';
 }).join('\n');
 return 'function '+name+'(){ const self=this; '+(base==='RaceView'?'RaceView.call(self);const parent={...self};':'')+
   '\n'+initializers+'\n'+methods+'\n'+(name==='RaceReplay'?'self.initialize(...arguments);':'')+'}\n';
}
const classes=['RacePlan','DisplaySettings','RaceReplay','RaceView','DeviceRaceView'].map(id=>translate(read(path.join(root,id==='DeviceRaceView'?'source850':'source',id+'.mc')))).join('\n');

const demoTD2=read(path.join(root,'ejemplo/pantalla-TD2.txt'));
if(!/^TD2[A-Z0-9]+$/.test(demoTD2))throw Error('Pantalla de ejemplo TD2 incorrecta');
const common='const demoTD2='+JSON.stringify(demoTD2)+';\nconst fontData='+JSON.stringify(bank)+';\n'+asset('canvas.js')+'\n'+classes+
  '\nObject.assign(RaceView,new RaceView());\n'+asset('common.js');
const runtime=`(function(){'use strict';
function createCanvas(w,h){ const c=document.createElement('canvas'); c.width=w;c.height=h;return c }
function loadImage(src){return new Promise((ok,fail)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src=src})}
`+common+'\n'+asset('player.js')+'\n})();';
if(runtime.match(/<\/script|\beval\(|\bFunction\(/))throw Error('Unsafe runtime');
let page=asset('page.html');
const replace=(tok,val)=>{page=page.replace('__'+tok+'__',()=>val)};
replace('SCRIPT',runtime);
replace('HASH','sha256-'+crypto.createHash('sha256').update(runtime).digest('base64'));
replace('MARK',asset('mark.svg'));
replace('INTER',encode(uiFonts+'inter-latin-wght-normal.woff2'));
replace('SAIRA',encode(uiFonts+'saira-latin-wdth-normal.woff2'));
replace('MONO',encode(uiFonts+'jetbrains-mono-latin-wght-normal.woff2'));
replace('LICENSES',['Inter','Saira','JetBrainsMono'].map(n=>read(uiFonts+'LICENSE-'+n+'.txt').replace(/--+/g,'—')).join('\n\n'));
if(/__[A-Z]+__/.test(page))throw Error('Unreplaced template token');

// Validación de sintaxis en la generación, sin ejecutar el programa.
new (require('node:vm').Script)(runtime);
module.exports=page;
if(require.main===module){
 const dest=process.argv[2]||'TactikVelo-v50-Simulador.html';
 fs.writeFileSync(dest,page,{flag:'wx'});
 console.log(dest);
}
