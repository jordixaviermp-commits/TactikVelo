// Neumáticos, postura y forma de bajar. Son diferencias respecto a la bici «Normal» de cada motor: quien no elige
// nada conserva exactamente el mismo cálculo. Un solo sitio para los tres motores, el garaje y las pantallas.
//
// tyre: rodadura (Crr) que se suma. Sale de la dispersión de los ensayos publicados por bicyclerollingresistance.com
// (185 cubiertas de carretera, 180 de gravel y 93 de MTB; 42,5 kg a 28,8 km/h, consulta del 23-12-2026). Normal es la
// mediana; la rápida, el punto medio entre los percentiles 10 y 25; la lenta, entre el 75 y el 90. Se miden en tambor:
// en tierra se aplica la misma diferencia, que es una suposición.
// position: multiplica el CdA. Rangos publicados por postura (Best Bike Split; Debraux et al., 2011): erguida 0,35-0,40,
// manos abajo 0,30-0,35 y acoples 0,25-0,30 m². Normal es ir sobre las manetas. Se supone la postura casi toda la ruta.
// descent: multiplica la velocidad que se admite bajando y en sus curvas. En el estudio de Miller et al. (2018) los
// ciclistas con experiencia tardaron un 11 % menos que los demás en una bajada con curva. No hay medidas por nivel:
// los dos escalones son una suposición de ese orden.
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
export const TYRES=Object.freeze({
  road:{fast:{label:'Rápidos de competición',crr:-.0010},slow:{label:'Reforzados antipinchazos',crr:.0012}},
  gravel:{fast:{label:'Rápidos o semilisos',crr:-.0010},slow:{label:'Con tacos',crr:.0015}},
  mtb:{fast:{label:'Rápidos de XC',crr:-.0013},slow:{label:'Agresivos de trail o enduro',crr:.0018}}
});
export const POSITIONS=Object.freeze({
  upright:{label:'Erguida',cda:1.08},
  low:{label:'Baja y agachada',cda:.93},
  aero:{label:'Con acoples',cda:.82}
});
export const DESCENTS=Object.freeze({careful:{label:'Prudente',speed:.88},fast:{label:'Rápido',speed:1.1}});
const family=profile=>profile==='mtb'||profile==='gravel'?profile:'road';

/** Opciones de neumático de una bici, con «Normal» primero, para un desplegable. */
export const tyreOptions=profile=>({'':'Normales',...Object.fromEntries(Object.entries(TYRES[family(profile)]).map(([k,v])=>[k,v.label]))});
export const positionOptions=()=>({'':'Normal',...Object.fromEntries(Object.entries(POSITIONS).map(([k,v])=>[k,v.label]))});
export const descentOptions=()=>({'':'Normal',...Object.fromEntries(Object.entries(DESCENTS).map(([k,v])=>[k,v.label]))});

/** Solo los campos elegidos: un perfil sin tocar sigue siendo igual a los guardados antes. */
export function bikeGear(b){
  return {...(own(TYRES.road,b?.tyre)?{tyre:b.tyre}:{}),...(own(POSITIONS,b?.position)?{position:b.position}:{})};
}
export function riderDescent(value){
  const out={};
  for(const k of ['road','dirt'])if(own(DESCENTS,value?.[k]))out[k]=value[k];
  return Object.keys(out).length?out:null;
}
/** Los tres datos de un ritmo, ya comprobados. */
export function paceGear(pace){
  const descent=riderDescent(pace?.descent);
  return {...bikeGear(pace),...(descent?{descent}:{})};
}
/** Clave corta para no mezclar salidas hechas con otra configuración. Vacía si todo es «Normal». */
export function gearKey(pace){
  const g=paceGear(pace);
  return [g.tyre&&'t.'+g.tyre,g.position&&'p.'+g.position,g.descent?.road&&'r.'+g.descent.road,g.descent?.dirt&&'d.'+g.descent.dirt].filter(Boolean).join(':');
}
/** Efecto físico, o `null` si todo es «Normal». `crr` se suma; `cda`, `road` y `dirt` multiplican. */
export function gearEffect(pace){
  const g=paceGear(pace);
  if(!Object.keys(g).length)return null;
  return {crr:g.tyre?TYRES[family(pace.profile)][g.tyre].crr:0,cda:g.position?POSITIONS[g.position].cda:1,
    road:DESCENTS[g.descent?.road]?.speed??1,dirt:DESCENTS[g.descent?.dirt]?.speed??1};
}
/** Texto para los resúmenes: solo lo que no es «Normal». */
export function gearText(pace){
  const g=paceGear(pace),out=[];
  if(g.tyre)out.push('neumáticos '+TYRES[family(pace.profile)][g.tyre].label.toLowerCase().replace(' xc',' XC'));
  if(g.position)out.push('postura '+POSITIONS[g.position].label.toLowerCase());
  const {road,dirt}=g.descent||{};
  if(road&&road===dirt)out.push('bajando '+DESCENTS[road].label.toLowerCase());
  else{
    if(road)out.push('en asfalto baja '+DESCENTS[road].label.toLowerCase());
    if(dirt)out.push('en tierra baja '+DESCENTS[dirt].label.toLowerCase());
  }
  return out.join(' · ');
}
