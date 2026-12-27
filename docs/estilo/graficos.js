// Gráficos sintéticos. Ninguna consulta externa ni acceso a trazas personales.
const { I, terrain, profile, deviation } = (() => {
const sym={
 bolt:'M13 2L4 14h7l-1 8 9-12h-7z',
 book:'M12 5Q8 2 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 1v15',
 close:'M5 5l14 14M19 5 5 19',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 next:'M5 6l8 6-8 6ZM18 5v14',
 tool:'M12 22A10 10 0 1 0 12 2a10 10 0 0 0 0 20ZM12 10v7m0-10v.2',
 download:'M4 16v5h16v-5M12 3v12l-4-4m4 4 4-4',
 start:'M3 9.5 12 2l9 7.5V21h-6v-8H9v8H3Z',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
 edge:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM5 17h14M11 19.5h2M8 12l2-3 2 2 3-5',
 chart:'M3 3v17h18M6 14l5-6 4 3 6-7',
 bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 2v1',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21c0-9 16-9 16 0',
 more:'m9 6 6 6-6 6',
 back:'m15 6-6 6 6 6',
 check:'m4 12 5 5L20 6',
 verified:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 12l3.5 3.5L17 9',
 alert:'M12 3 1.8 21h20.4ZM12 10v4m0 3v.1',
 water:'M12 2C9 7 4.8 11 4.8 15c0 9.3 14.4 9.3 14.4 0C19.2 11 15 7 12 2ZM8.5 15q0 2 2 3',
 route:'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9',
 weather:'M11 9a4 4 0 1 0-5 5M8 1v2M1 8h2M3 3l1.5 1.5M14 3l-1.5 1.5M9 20a3 3 0 1 1 .3-6 5 5 0 0 1 9.8-.6A3.35 3.35 0 0 1 19 20z',
 food:'M4 7 17 2l1 3 3 1-1 3 2 3-1 3 2 3-15 5-1-3-3-1 1-3-2-3 1-3-2-2ZM7 6l5 15M14 4l5 15',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 file:'M6 2h8l5 5v15H5V2ZM14 2v6h5M9 14h6m-3-3v6',
 expand:'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
 flag:'M5 22V3q4-3 8 0t8 0v11q-4 3-8 0t-8 0',
 play:'M8 5v14l12-7zM22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM11 19h2',
 mountain:'M2 20 9 5l5 10 3-6 5 11H2ZM6 12l3 2 3-2',
 copy:'M9 8h12v14H9ZM15 5V2H3v14h3',
 pin:'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 share:'M18 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5ZM5 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5ZM18 22a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5ZM7.3 10.7l8.4-5M7.3 13.3l8.4 5',
 pause:'M8 5v14M16 5v14',
 folder:'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',
 edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4'
};
const I=(k,w=20)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${sym[k]}"/></svg>`;

function terrain(close=false,covered=false,selected="A"){
const h=close?172:156,w=362;
let lines='',houses='';
const sine=Math.sin,cos=Math.cos;
for(let i=-22;i<45;i++){
 let d='';
 for(let x=-8;x<=375;x+=4){
 const y=5*i+28*sine(x/56+i/8)+12*cos(x/23+i/10)+4*sine(x/12+i/5)+2*cos(x/6+i/5)+10*sine(x/46-i/5);
 d+=(x===-8?'M':'L')+x+' '+y.toFixed(1)+' ';
 }
 lines+='<path d="'+d+'" stroke-width="'+(i%5===0?1.1:.55)+'"/>';
}
for(let i=0;i<36;i++){let x=(close?184:86)+Math.round(sine(31*i)*26+cos(15*i)*14),y=(close?39:118)+Math.round(sine(14*i)*14+cos(21*i)*11);houses+='<rect x="'+x+'" y="'+y+'" width="'+(3+i%6)+'" height="'+(3+i%4)+'" transform="rotate(-24 '+x+' '+y+')" fill="#c6b8a5" stroke="#f8f6f0" stroke-width=".7"/>'}
let routes=close?'M-8 159L21 156 43 118 61 108 88 114 108 99 133 102 161 88 183 97 202 108 219 106 240 91 250 98 265 98 289 122 313 119 332 109 367 122':'M91 125L68 108 49 112 31 94 44 79 42 65 64 58 76 41 94 39 115 24 143 37 157 28 173 31 190 22 207 37 216 55 247 59 252 44 270 49 269 65 290 80 310 78 324 96 310 113 292 109 267 128 252 118 224 129 204 146 188 139 168 144 159 131 141 134 125 123 113 127 103 116Z';
return `<svg class="map" role="img" aria-label="${close?'Detalle del recorrido. Avituallamiento en el km 26 y fuente cerca del 29.':'Mapa de ejemplo del circuito de Serra del Vent.'}" viewBox="0 ${close?0:4} 362 ${h}" style="width:100%;display:block"><rect width="362" height="200" fill="#f3f2e7"/>
<path fill="#dbe9d8" d="M0 0H223L198 29 155 45 150 56 93 66 66 88 0 81ZM362 0V110L332 92 320 69 289 54 277 16 259 0M0 180L35 145 102 151 139 132 175 122 251 147 272 137 320 147 362 157V210H0Z"/>
<g fill="none" stroke="#bac5b0" opacity=".66">${lines}</g>
<path d="M35 -10C62 27 44 40 95 59S130 96 155 110 190 120 212 144 296 156 316 199" fill="none" stroke="#a9d8ed" stroke-width="6"/>
${['#c8c0ab','#fffdf8'].map((c,i)=>`<path d="M-5 103Q35 117 62 119T125 95Q176 48 195 49C237 48 246 79 273 71S304 36 370 34 M135 205Q105 164 93 121C89 96 101 67 83 44T74 -5" fill="none" stroke="${c}" stroke-width="${i?5:7}"/>`).join('')}${houses}
<path d="${routes}" stroke="#fff" stroke-width="8" fill="none" stroke-linejoin="round"/>
<path d="${routes}" stroke="var(--navy)" stroke-width="5.6" fill="none" stroke-linejoin="round"/>
<path d="${routes}" stroke="var(--volt)" stroke-width="2.1" fill="none" stroke-linejoin="round"/>
<g style="font-family:var(--font)" font-size="12" font-weight="650">
${close?`<path d="M183 97V46" stroke="var(--meteo)" stroke-width="2" stroke-dasharray="4 3"/><circle cx="183" cy="97" r="4" fill="white" stroke="var(--meteo)" stroke-width="2"/>
<rect x="194" y="62" width="56" height="21" rx="3" fill="white"/><text x="222" y="77" text-anchor="middle" fill="var(--meteo)">180 m</text>
${covered?'':`<path d="M289 122L313 119 332 109 367 122" stroke="#fff" stroke-width="7" fill="none"/><path d="M289 122L313 119 332 109 367 122" stroke="var(--bad)" stroke-width="4" stroke-dasharray="6 3" fill="none"/>`}
${[[88,114,'A','var(--tv-ok)'],[183,45,'B','var(--meteo)'],...(covered?[]:[[289,122,'!','var(--bad)']])].map(([x,y,t,c])=>`<g transform="translate(${x},${y})">${t===selected?'<circle r="18" fill="none" stroke="var(--navy)" stroke-width="2"/>':''}<circle r="13" fill="${c}" stroke="white" stroke-width="2.2"/><text y="4.5" text-anchor="middle" fill="white" font-size="14" font-weight="780">${t}</text></g>`).join('')}
${[[88,145,'Km 26'],[183,17,'Km 29'],...(covered?[]:[[289,153,'Km 32']])].map(([x,y,t])=>`<g transform="translate(${x},${y})"><rect x="-28" y="-11" width="56" height="21" rx="3" fill="white"/><text y="4" text-anchor="middle" fill="var(--navy)">${t}</text></g>`).join('')}`:
`<circle cx="91" cy="125" r="8" fill="var(--navy)" stroke="white" stroke-width="2"/><circle cx="91" cy="125" r="3" fill="var(--volt)"/>
<circle cx="269" cy="65" r="7" fill="var(--meteo)" stroke="white" stroke-width="2"/>
<g fill="#4a615b" stroke="#f6f7ec" stroke-width="3" paint-order="stroke"><text x="127" y="82" font-style="italic" letter-spacing="1.6">Serra del Vent</text><text x="55" y="149">Salida / meta</text><text x="258" y="28">El Molí</text></g>`}
</g></svg>`;}

function profile(mode,high=84,km=23.6,major=false){
const pts=[10,13,16,19,17,25,24,32,31,34,41,43,51,48,54,63,62,69,67,69,78,87,84,74,65,58,50,53,44,40,44,42,37,35,38,34,26,22,23,20,19,18,24,26,25,32,35,41,39,47,45,53,55,62,59,68,67,72,83,81,91,97,86,89,82,73,71,65,60,55,51,46,48,38,40,39,32,35,38,33,27,34,31,34,46,49,47,56,52,43,41,37,36,26,29,25,18,13,16,13,10];
const xy=(x)=>[x*3.32+2,high-7-(high-17)*pts[x]/100];
const path=pts.map((v,i)=>(i?'L':'M')+xy(i).map(x=>x.toFixed(1)).join(' ')).join(' ');
const base=high-5;
const section=(a,b)=>pts.slice(a,b+1).map((_,i)=>(i?'L':'M')+xy(a+i).join(' ')).join(' ');
const port=(a,b)=>`<path d="${section(a,b)} L${xy(b)[0]} ${base}H${xy(a)[0]}Z" fill="var(--volt)"/>`;
const wall=(at,label)=>{const [x,y]=xy(at);return `<path d="M${x} 12V${y}" stroke="var(--navy)" stroke-dasharray="2 2"/><rect x="${x-13}" y="0" width="26" height="13" rx="6" fill="white" stroke="var(--navy)"/><text x="${x}" y="10" text-anchor="middle" fill="var(--navy)" font-size="9" font-weight="700">${label}</text>`};

let pos=(mode==='alert'?32:mode==='live'?km:mode==='analysis'?km:null);let a=pos/54*332+2;const y=xy(Math.round(pos/54*100))[1],c=mode==='alert'&&!major?'var(--bad)':mode==='live'?'var(--navy)':'var(--meteo)';const special=mode==='alert'?'32':mode==='live'?km.toFixed(1).replace('.',','):String(km);
return `<div class="profile"><svg role="img" aria-label="Perfil de 54 km${pos===null?'':', referencia en el km '+special}" viewBox="0 0 336 ${high+20}"><g stroke="var(--line)" stroke-width="1">${[0,1,2,3,4].map(f=>'<path d="M'+(2+f*83)+' 7V'+base+'"/>').join('')}<path d="M2 ${high*.37}H334M2 ${high*.69}H334"/></g>
<path d="${path} L334 ${base}H2Z" fill="#dbe4ea"/>${major?port(0,21)+port(41,61):''}<path d="${path}" fill="none" stroke="var(--slate)" stroke-width="1.8" stroke-linejoin="round"/>
${major?'<path d="'+section(48,57)+'" fill="none" stroke="var(--w-cara)" stroke-width="3"/>'+wall(15,'14 %')+wall(55,'16 %'):''}
${mode==='live'?`<svg width="${a}" height="${high}"><path d="${path} L334 ${base}H2Z" fill="#cfe982"/><path d="${path}" fill="none" stroke="#283b0c" stroke-width="2"/></svg>`:''}
${pos?`<path d="M${a} 1V${base}" stroke="${c}" stroke-dasharray="3 2" stroke-width="1.5"/><circle cx="${a}" cy="${y}" r="4.5" stroke="white" stroke-width="1.6" fill="${c}"/>`:''}
<g style="font-family:var(--mono)" font-size="12" font-weight="570" fill="var(--muted)">
${[[2,'0','start'],[85,'13,5','middle'],[pos?a:168,pos?special:'27','middle'],[251,'40,5','middle'],[334,'54 km','end']].map(([x,s,t],i)=>pos&&i!==2&&Math.abs(x-a)<42?'':`<text x="${i===2?Math.max(22,Math.min(x,314)):x}" y="${high+12}" text-anchor="${t}" ${pos&&i===2?'fill="'+c+'" font-weight="800"':''}>${s}</text>`).join('')}</g></svg>${major?'<small>Lima: 1.ª / HC · Rojo: viento de cara</small>':''}</div>`;
}

const deviation=(km=26)=>`<div class="dev"><svg role="img" aria-label="Desfase acumulado. Selección en el km ${km}. Llegada con cuatro minutos de retraso." viewBox="0 0 336 88">
<g stroke="var(--line)" fill="none"><path d="M2 41H334" stroke="var(--muted)" stroke-dasharray="4 3"/><path d="M2 13H334M2 69H334M85 8V77M251 8V77"/></g>
<path d="M2 41L18 37 26 41 39 36 62 35 81 30 88 34 110 30 127 32 148 28 161.85 27 162 9 177 12 193 13 206 20 223 18 246 27 261 23 283 24 299 19 313 20 334 16V41H2Z" fill="var(--tv-info-bg)"/>
<path d="M2 41L18 37 26 41 39 36 62 35 81 30 88 34 110 30 127 32 148 28 161.85 27 162 9 177 12 193 13 206 20 223 18 246 27 261 23 283 24 299 19 313 20 334 16" stroke="var(--meteo)" stroke-linejoin="round" fill="none" stroke-width="2.4"/>
<path d="M${km/54*332+2} 3V78" stroke="var(--meteo)" stroke-dasharray="3 2" stroke-width="1.5"/><circle cx="${km/54*332+2}" cy="${km===26?9:km===13?31:km===41?25:16}" r="4.4" fill="var(--meteo)" stroke="white" stroke-width="1.5"/>
<g style="font-family:var(--mono)" font-size="12" font-weight="600" fill="var(--muted)"><text x="2" y="12">+5 min</text><text x="2" y="57">Plan</text><text x="334" y="57" text-anchor="end">+4 min</text><text x="${Math.min(309,km/54*332+2)}" y="85" fill="var(--meteo)" text-anchor="middle" font-weight="750">Km ${km}</text></g></svg></div>`;
return { I, terrain, profile, deviation };
})();
