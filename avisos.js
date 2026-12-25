// Avisos: qué puede estropear la salida, dónde pasa y adónde ir a arreglarlo. Usa la ventana de detalle (sheet-view.js): los
// avisos con sitio se ven en el mapa y en el perfil, y debajo hay una línea por tema que se despliega. Aquí solo se pinta: qué
// avisos hay, cuáles cuentan y adónde llevan lo decide app.js con las reglas de siempre.
import {numberKm} from './en-ruta-view.js';
import {esc,plural,badge,check,act,info,group,edit} from './sheet-rows.js';
import {historyHtml,historyPins} from './historial.js';

/** Los temas, por orden cuando empatan en gravedad. */
export const THEMES={agua:['Agua','water'],horarios:['Horarios y luz','clock'],clima:['Tiempo','wind'],avituallamiento:['Comida y sal','food'],plan:['Ruta','alert'],datos:['Datos por llegar','data']};
const RANK={bad:0,warn:1,info:2},SAID={bad:'Crítico',warn:'Aviso',info:'Información'};
/** Los avisos, agrupados por tema y con lo más grave delante. Los datos que faltan van juntos y al final. */
export function noticeThemes(rows){
  const out=new Map();
  for(const r of rows){const k=r.data?'datos':THEMES[r.category]?r.category:'plan';out.has(k)?out.get(k).push(r):out.set(k,[r])}
  const order=Object.keys(THEMES);
  return [...out].map(([key,list])=>{
    list.sort((a,b)=>RANK[a.level]-RANK[b.level]||(a.d??Infinity)-(b.d??Infinity));
    return {key,name:THEMES[key][0],rows:list,level:list[0].level,unread:list.filter(r=>!r.read).length,bad:list.filter(r=>r.level==='bad').length};
  }).sort((a,b)=>(a.key==='datos')-(b.key==='datos')||RANK[a.level]-RANK[b.level]||order.indexOf(a.key)-order.indexOf(b.key));
}
/** Lo pendiente: los críticos siempre, y el resto mientras no se lea ni se silencie su tema. */
export const pending=r=>r.level==='bad'||r.badge;

function make(api){
  const {opened,body,total,change}=api,A=()=>api.D.avisos;
  let only=null;   // nivel que se está mirando al tocar una cifra
  let byKm=false;  // el historial, por hora o por km
  // Historial: lo que has cambiado, en su km. No es un aviso, así que no cuenta en la campana.
  const past=()=>api.tab==='historial',log=()=>A().history||[];
  const live=()=>A().rows.filter(pending),seenRows=()=>A().rows.filter(r=>!pending(r)),worst=rows=>rows.some(r=>r.level==='bad')?'bad':rows.some(r=>r.level==='warn')?'warn':'ok';
  const shown=()=>(api.tab==='vistos'?seenRows():live()).filter(r=>!only||(only==='datos'?r.data:r.level===only&&!r.data));
  const themes=()=>noticeThemes(shown());
  /** Un aviso puede reunir varios fenómenos, cada uno en su km. */
  const parts=r=>r.parts?.length?r.parts.map((p,i)=>({...p,id:r.id+':'+i,row:r})):[{id:r.id,kind:r.kind,level:r.level,text:r.text,hint:r.hint,d:r.d,row:r}];
  const placed=p=>Number.isFinite(p.d)&&p.d>0&&p.d<=total;
  const points=()=>past()?historyPins(log()):shown().flatMap(parts).filter(placed).map(p=>({id:p.id,kind:p.kind,d:p.d,label:p.text,small:SAID[p.level],own:p.level==='bad',row:p.row}));
  // Lo crítico se encuentra ya desplegado.
  for(const t of noticeThemes(live()))if(t.bad)opened.add('av-'+t.key);

  function line(p){
    const text=`<span><b>${esc(p.text)}</b>${placed(p)?`<small>km ${numberKm(p.d)} · ${esc(api.D.clock(p.d))}</small>`:''}${p.hint?`<small>${esc(p.hint)}</small>`:''}</span>`;
    return placed(p)?`<button type="button" class="av-row lv-${p.level}" data-nt-pick="${esc(p.id)}" aria-pressed="${api.sel===p.id}">${badge(p.kind)}${text}</button>`:`<div class="av-row lv-${p.level}">${badge(p.kind)}${text}</div>`;
  }
  /** Descargas: en qué está cada una y cómo repetirla. El error técnico queda plegado. */
  const load=r=>`<div class="av-row av-data">${badge('data')}<span><b>${esc(r.data.name)}</b><small>${r.data.loading?'Buscando…':esc(r.data.note)}</small>${r.data.detail?`<details data-nt-open="${esc(r.id)}" ${opened.has(r.id)?'open':''}><summary>Detalle técnico</summary><small>${esc(r.data.detail)}</small></details>`:''}</span>${r.data.loading||!r.data.what?'':`<button type="button" class="tv-action" data-av-load="${r.data.what}">Reintentar</button>`}</div>`;
  function theme(t,first){
    const key='av-'+t.key,lines=t.rows.flatMap(parts),links=[...new Map(t.rows.filter(r=>r.link).map(r=>[r.link[0],r.link])).values()],reads=t.rows.filter(r=>!r.read).map(r=>r.key),past=t.rows.filter(r=>r.read);
    const count=t.bad?plural(t.bad,'crítico','críticos'):t.key==='datos'?'':t.rows.length>1?plural(t.rows.length,'aviso','avisos'):SAID[t.level];
    const brief=t.key==='datos'?t.rows.map(r=>r.data.name.toLowerCase()).join(', '):lines[0].text+(lines.length>1?` y ${lines.length-1} más`:'');
    return `<details class="av-theme lv-${t.level}" data-nt-open="${key}" data-source="${t.key}" ${opened.has(key)?'open':''}><summary>${badge(t.key==='datos'?'data':lines[0].kind)}<span><b>${t.name}</b><small>${esc(brief)}</small></span>${count?`<em>${count}</em>`:''}</summary>
      ${t.key==='datos'?t.rows.map(load).join(''):lines.map(line).join('')}
      <div class="av-foot">${t.key==='datos'?'':links.map(([to,name],i)=>`<button type="button" class="tv-action ${first&&!i?'is-primary':''}" data-nt-link="${to}">${esc(name)}</button>`).join('')}${reads.length?`<button type="button" class="tv-action" data-av-read="${esc(reads.join(' '))}">Marcar leído</button>`:''}${past.length?`<button type="button" class="tv-action" data-av-unread="${esc(past.map(r=>r.key).join(' '))}">Volver a avisar</button>`:''}${past.length&&!reads.length?'<small>Leído · vigente</small>':''}</div></details>`;
  }

  return {
    points,
    verdict(){
      const bad=live().find(r=>r.level==='bad'),n=live().filter(r=>!r.data).length;
      if(bad)return {level:'bad',text:bad.text,go:bad.category};
      return n?{level:'warn',text:plural(n,'aviso','avisos')+' por revisar',go:'pendiente'}:{level:'ok',text:'Nada que revisar',go:''};
    },
    tiles(){
      const all=A().rows,bad=all.filter(r=>r.level==='bad').length,warn=all.filter(r=>r.level!=='bad'&&!r.data),news=warn.filter(pending).length,data=all.filter(r=>r.data),wait=data.filter(r=>r.data.loading).length;
      return [{k:'bad',glyph:'alert',name:'Críticos',value:bad,small:bad?'por resolver':'ninguno',on:only==='bad',off:!bad,cls:bad?'is-bad':''},
        {k:'warn',glyph:'bell',name:'Avisos',value:warn.length,small:warn.length?news?news+' sin leer':'leídos':'ninguno',on:only==='warn',off:!warn.length},
        {k:'datos',glyph:'data',name:'Datos',value:data.length?data.length:'OK',small:data.length?wait===data.length?'llegando':'sin llegar':'al día',on:only==='datos',off:!data.length}];
    },
    /** Tocar una cifra deja solo lo suyo en el mapa, en el perfil y en la lista. Tocarla otra vez lo devuelve todo. */
    tile(k){
      only=only===k?null:k;
      if(only&&!shown().length)return api.show(api.tab==='vistos'?'pendiente':'vistos');
      if(only)for(const t of themes())opened.add('av-'+t.key);
      if((api.tab==='reglas'||past())&&only)return api.show('pendiente');
      api.render();
    },
    /** Para el mapa que acompaña en pantallas grandes: lo mismo que cuenta la gráfica. */
    layer:()=>({cells:A().cells.map(c=>({from:c.from,to:c.to,color:c.color,key:c.level})),order:[]}),
    strip:()=>({label:past()?'Perfil de la ruta con tus cambios en su km':'Perfil de la ruta con los avisos en su km',lanes:A().cells.length?[{h:10,draw:x=>`<rect class="av-lane" x="${x(0)}" width="${x(total)-x(0)}" height="10"/>`+A().cells.map(c=>`<rect class="av-${c.level}" x="${x(c.from).toFixed(1)}" width="${Math.max(2,x(c.to)-x(c.from)).toFixed(1)}" height="10"/>`).join('')}]:[],pins:points()}),
    read(d){const c=A().cells.find(c=>d>=c.from&&d<c.to);return c?esc(c.text):A().cells.length?'Sin avisos en este punto':''},
    legend:()=>A().cells.length?`<span><i class="av-bad"></i>Crítico</span><span><i class="av-warn"></i>Aviso</span>`:'',
    tabs(){const n=A().count,m=seenRows().length;return [['pendiente','Revisar'+(n?`<em aria-label="${n} por revisar">${n}</em>`:'')],['historial','Historial'],['vistos','Vistos'+(m?' '+m:'')],['reglas','Qué avisa']]},
    state(){if(past()){const n=log().filter(r=>r.k!=='new').length;return `<span><b>${n?plural(n,'cambio tuyo','cambios tuyos'):'Sin cambios tuyos'}</b>${historyPins(log()).length?'En la gráfica, los que siguen en el plan':'No cuentan en la campana'}</span>`}const own=live().filter(r=>!r.data),bad=own.filter(r=>r.level==='bad').length,n=own.length-bad;return `<span><b>${only?'Solo '+{bad:'los críticos',warn:'los avisos',datos:'los datos'}[only]:own.length?[bad&&plural(bad,'crítico','críticos'),n&&plural(n,'aviso','avisos')].filter(Boolean).join(' y ')+' por revisar':'Nada pendiente'}</b>${only?'Toca otra vez la cifra para verlo todo':'Leer un aviso no lo resuelve'}</span>`},
    sheet(){
      if(api.tab==='reglas')return group('Qué cuenta en la campana','','campana')+edit(...A().rules.map(r=>`<label class="rm-set"><span>${r.name}<small>${r.fixed?'Avisa siempre':r.on?'Avisa':'En silencio: solo sale en «Vistos»'}</small></span>${check({'data-act':'notice-toggle','data-category':r.key,disabled:r.fixed},r.on)}</label>`))
        +'<p class="nt-why1">Un aviso crítico sale siempre, aunque su tema esté en silencio.</p>'
        +group('Cuándo avisa el motor','','limites')+edit(...A().limits.map(([name,value])=>info(name,value)))
        +'<p class="nt-why1">Se comprueba con tu horario y con el conservador. Si un aviso cambia de valor o de sitio, vuelve a salir aunque lo hubieras leído.</p>';
      if(past())return historyHtml(log(),total,Date.now(),{pins:historyPins(log()),sel:api.sel,byKm});
      const list=themes();
      if(!list.length)return `<div class="nt-empty"><p>${api.tab==='vistos'?'Aquí quedan los avisos leídos que siguen vigentes y los de temas en silencio.':'No hay nada que revisar con los datos disponibles.'}</p></div>`;
      const first=api.tab==='pendiente'&&list.find(t=>t.key!=='datos');
      return list.map(t=>theme(t,t===first)).join('')+(api.tab==='pendiente'&&A().check?group('Estrategia','','estrategia')+edit(act('Última propuesta',A().check[1],{'data-nt-link':'!strategy'},A().check[0])):'');
    },
    bottom(){
      const mild=live().filter(r=>r.level!=='bad'&&!r.data);
      return api.tab==='pendiente'&&mild.length>1?`<button type="button" data-av-read="${esc(mild.map(r=>r.key).join(' '))}">Marcar leídos los ${mild.length} no críticos</button>`:'';
    },
    go(to){
      only=null;if(api.tab!=='pendiente')api.show('pendiente');
      if(THEMES[to])opened.add('av-'+to);
      api.render();const el=THEMES[to]?body.querySelector(`[data-nt-open="av-${to}"]`):body.firstElementChild;if(el)api.reveal(el);
    },
    pick(id){if(past())return;const p=points().find(p=>p.id===id);if(p){const t=noticeThemes([p.row])[0];opened.add('av-'+t.key)}},
    // Aquí la gráfica es media respuesta: se entra viéndola, y la lista sube al deslizar.
    shown(tab){if(tab==='historial'&&historyPins(log()).length)api.top()},
    listOf:p=>!p.row?'historial':pending(p.row)?'pendiente':'vistos',
    opens:()=>null,
    place:()=>false,
    quit(){only=null},
    fresh(){if(only&&!shown().length)only=null},
    change(t){if(t.name==='hs-av'){byKm=t.value==='km';api.render()}},
    click(s){
      if(s.avRead)change({type:'read',keys:s.avRead.split(' '),on:true});
      else if(s.avUnread)change({type:'read',keys:s.avUnread.split(' '),on:false});
      else if(s.avLoad)change({type:'load',what:s.avLoad});
    }
  };
}
export const avisosFace={key:'avisos',aside:true,label:'Avisos',glyph:'bell',title:'Avisos',list:'pendiente',make};
