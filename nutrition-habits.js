// Cada ruta conserva una copia de la mezcla y de sus productos. El perfil
// solo se consulta al importar una ruta o al pulsar «Recuperar habituales».
import {normalizeHabits, HABIT_PRODUCTS_MAX} from './rider-profile.js';

const empty = () => ({ml:600, bottleHc:null, gels:[]});
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checked = b => b ? ' checked' : '';
const abbr = name => name.normalize('NFD').replace(/[^A-Za-z0-9]/g,'').slice(0,6)||'Gel';

export function setRouteHabits(f, value){
  const habits=normalizeHabits(value), before=f.habits?.count;
  // Los bidones de salida ocupan otros tantos huecos; al quitarlos se vuelve a dos.
  if(f.bottlesMode==='smart'&&habits?.count!==before){
    if(habits?.count)f.holders=habits.count;
    else if(before)f.holders=2;
  }
  if(habits)f.habits=habits;
  else delete f.habits;
  if(f.bottlesMode==='smart')f.bottleSize=habits?.ml??null;
}

// Los productos de la ruta reemplazan en el reparto libre solo las categorías
// que incluyen (geles, sólidos). Las existencias y la hora tipo se refieren a los IDs de la despensa.
export function routeFoods(f, stock){
  const gels=f?.habits?.gels;
  if(!gels?.length||f.hourOn||f.onlyStock||f.officialOnly)return stock;
  const own=gels.map((g,i)=>({...g,id:'habit-'+i,kind:g.kind||'gel',abbr:abbr(g.name),ml:0}));
  const kinds=new Set(own.map(item=>item.kind));
  return [...own,...stock.filter(item=>!kinds.has(item.kind))];
}

export function habitsSummary(f){
  const {bottleHc,gels}=f.habits||empty();
  const bottle=f.bottlesMode==='manual'?'Bidones manuales':
    (bottleHc==null?'Mezcla automática':bottleHc+' g/bidón')+' · '+(f.bottleSize||600)+' ml';
  const active=gels.filter(g=>g.on);
  const food=f.tomas?'Tomas manuales':f.hourOn?'Hora tipo':f.onlyStock?'Existencias':
    !gels.length?'Despensa':!active.length?'Sin productos':active.length===1?
    active[0].name+' ('+active[0].hc+' g)':active.length+' productos';
  return bottle+' · '+food;
}

function gelRow(g){
  return `<div class="habit-gel">
    <label title="Usar este producto"><input type="checkbox" name="gelOn"${checked(g.on)}></label>
    <label class="step-label"><input type="text" name="gelName" list="habit-options" maxlength="30" required
      placeholder="Marca" value="${esc(g.name)}"></label>
    <label class="step-label"><select name="gelKind"><option value="gel">Gel</option><option value="solido"${g.kind==='solido'?' selected':''}>Barrita / sólido</option></select></label>
    <label class="step-label"><input type="number" name="gelHc" min="1" max="150" step="1" required
      inputmode="numeric" placeholder="g" value="${esc(g.hc)}"></label>
    <button type="button" class="tv-action" data-remove-gel>×</button>
  </div>`;
}

function fields(h, manual, products){
  return `${manual?'<p class="step-note">Conservas tus bidones manuales. Puedes cambiarlos en Bidones.</p>':
    `<div class="step-fields">
      <label class="step-label">Bidón de salida<select name="ml">${[500,600,750,950].map(ml=>
        `<option value="${ml}"${ml===h.ml?' selected':''}>${ml} ml</option>`).join('')}</select></label>
      <label class="step-label">Hidratos · g/bidón<input type="number" name="bottleHc" min="0" max="250" step="1"
        inputmode="numeric" value="${h.bottleHc??''}" placeholder="Auto"></label>
    </div>
    <p class="step-note">Auto si lo dejas vacío. Con 0, sin hidratos.</p>
    <label class="step-label">Bidones de salida<select name="count">${h.count?'':'<option value="">Según la ruta</option>'}${[1,2,3,4].concat(h.count>4?[h.count]:[]).map(n=>
      `<option value="${n}"${n===h.count?' selected':''}>${n}</option>`).join('')}</select></label>`}
    <div class="habit-products">
      <div class="habit-heading"><b class="tv-label">Mis geles y barritas</b><small>g de hidratos por unidad</small></div>
      <datalist id="habit-options">${products.map(p=>`<option value="${esc(p.name)}">${p.hc} g</option>`).join('')}</datalist>
      <div data-gels>${h.gels.map(gelRow).join('')}</div>
      <button class="tv-action" type="button" data-add-gel>+ Añadir producto</button>
      <p class="step-note" data-gel-note></p>
    </div>`;
}

// El perfil y el Planner comparten el editor, pero guardan por separado.
export function renderHabits(form,{fuel,profile,products,profileEditor=false}){
  const manual=fuel.bottlesMode==='manual', saved=fuel.habits||empty();
  const current={...saved,ml:fuel.bottleSize||saved.ml,...(profileEditor&&!saved.count?{count:2}:{})};
  const options=products.filter(p=>(p.kind==='gel'||p.kind==='solido')&&p.hc>0);
  const pinned=fuel.tomas?'las tomas manuales':fuel.hourOn?'tu hora tipo':fuel.onlyStock?'las existencias marcadas':'';
  const body=form.querySelector('.step-body');
  body.innerHTML=`<div class="habit-fields"></div>
    ${pinned?`<p class="step-note">El plan mantiene ${pinned}. Tus productos se usan en el reparto automático libre.</p>`:''}
    ${profile&&!manual?'<button type="button" class="tv-action" data-restore-habits>Recuperar habituales</button>':''}
    <p class="step-note">${profileEditor?'Preferencias guardadas para las nuevas rutas personalizadas.':'Solo para esta ruta.'}</p>`;
  const panel=body.querySelector('.habit-fields');
  const alert=form.querySelector('[role=alert]');
  let known;
  function refresh(){
    const rows=[...panel.querySelectorAll('.habit-gel')];
    rows.forEach((row,i)=>{
      const labels=['Usar producto','Nombre del producto','Tipo de producto','Hidratos en gramos del producto','Eliminar producto'];
      row.querySelectorAll('input,select,button').forEach((el,k)=>el.setAttribute('aria-label',labels[k]+' '+(i+1)));
    });
    panel.querySelector('[data-add-gel]').hidden=rows.length>=HABIT_PRODUCTS_MAX;
    panel.querySelector('[data-gel-note]').textContent=rows.length?
      (profileEditor?'Marca los que llevas normalmente.':'Marca los que llevas hoy. Lo que no indiques sale de tu despensa.'):'Añade hasta '+HABIT_PRODUCTS_MAX+' o usa los de tu despensa.';
    alert.hidden=true;
  }
  function show(h){
    known=h.gels.slice();
    panel.innerHTML=fields(h,manual,options);
    refresh();
  }
  show(current);
  body.addEventListener('click',e=>{
    if(e.target.closest('[data-restore-habits]')){
      show(profile);form.elements.bottleHc.focus();
    }else if(e.target.closest('[data-add-gel]')){
      const list=panel.querySelector('[data-gels]');
      if(list.children.length>=HABIT_PRODUCTS_MAX)return;
      list.insertAdjacentHTML('beforeend',gelRow({name:'',hc:'',on:true}));
      refresh();list.lastElementChild.querySelector('[name=gelName]').focus();
    }else if(e.target.closest('[data-remove-gel]')){
      e.target.closest('.habit-gel').remove();
      refresh();panel.querySelector('[data-add-gel]').focus();
    }
  });
  body.addEventListener('change',e=>{
    if(e.target.name==='gelName'){
      const match=options.find(p=>p.name===e.target.value.trim());
      const amount=e.target.closest('.habit-gel').querySelector('[name=gelHc]');
      if(match&&!amount.value){amount.value=match.hc;e.target.closest('.habit-gel').querySelector('[name=gelKind]').value=match.kind;}
    }
    refresh();
  });
  return ()=>{
    const gels=[...panel.querySelectorAll('.habit-gel')].map(row=>{
      const name=row.querySelector('[name=gelName]').value.trim();
      const hc=Number(row.querySelector('[name=gelHc]').value);
      const product=[...known,...options].find(p=>p.name===name&&p.hc===hc);
      return {name,hc,na:product?.na??0,caf:product?.caf??0,on:row.querySelector('[name=gelOn]').checked,kind:row.querySelector('[name=gelKind]').value};
    });
    const ml=manual?saved.ml:Number(form.elements.ml.value);
    const raw=manual?saved.bottleHc:form.elements.bottleHc.value;
    const bottleHc=raw===''||raw===null?null:Number(raw);
    const pick=manual?saved.count:Number(form.elements.count.value)||undefined;
    const habits=normalizeHabits({ml,bottleHc,gels,count:pick});
    if(!habits&&(ml!==600||bottleHc!==null||gels.length||pick)){
      alert.hidden=false;alert.textContent='Revisa el nombre y los gramos de cada producto. Evita repetir el mismo producto.';
      return null;
    }
    return {habits};
  };
}
