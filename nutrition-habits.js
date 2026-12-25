// Cada ruta conserva una copia de la mezcla y de sus productos. El perfil
// solo se consulta al importar una ruta o al pulsar «Recuperar». Las filas que los editan están en comida.js.
import {normalizeHabits} from './rider-profile.js';

const empty = () => ({ml:600, bottleHc:null, gels:[]});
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
