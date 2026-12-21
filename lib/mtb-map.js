// Esquema local del track de Planner. Solo la demo aporta coordenadas ficticias.
// La orientación deriva de la tangente, las indicaciones vienen exclusivamente
// de los giros confirmados por el exportador del trayecto.
const labels = new Map([['IZQ','IZQUIERDA'], ['DER','DERECHA'], ['RECTO','RECTO']]);

function demoCourse(distance) {
  const turns = [[1080,'DER'], [3300,'IZQ'], [6900,'RECTO'], [8250,'IZQ'],
                 [11600,'DER'], [15150,'DER'], [17600,'IZQ']].map(([d,dir])=>({d,dir}));
  let x=0, y=0, heading=0, i=0;
  const points=[];
  for (let d=0; d<=distance; d+=10) {
    points.push({x,y,d});
    if (turns[i]?.d===d) {
      const dir=turns[i++].dir;
      heading+=(dir==='DER'?1:dir==='IZQ'?-1:0)*Math.PI/2;
    }
    const a=heading+0.33*Math.sin(d/65)+0.16*Math.sin(d/33);
    x+=10*Math.sin(a);
    y-=10*Math.cos(a);
  }
  return {points, turns};
}

function project(navigation,distance) {
  const track=navigation?.points;
  if (!Array.isArray(track) || track.length<2) return null;
  const points=[];
  const m=111195;
  for (const p of track) {
    if (!p || ![p.lat,p.lon,p.d].every(Number.isFinite) || Math.abs(p.lat)>90 ||
        Math.abs(p.lon)>180 || p.d<0 || p.d<(points.at(-1)?.d??0)) return null;
    const prev=points.at(-1);
    if (prev?.d===p.d) continue;
    const x=m*((p.lon-track[0].lon+540)%360-180)*Math.cos(track[0].lat*Math.PI/180);
    const y=m*(track[0].lat-p.lat);
    points.push({x,y,d:p.d});
  }
  if (points.length<2 || points[0].d>1 || Math.abs(points.at(-1).d-distance)>2) return null;
  const turns=Array.isArray(navigation.turns) ? navigation.turns.filter(t=>
    labels.has(t?.dir) && Number.isFinite(t.d) && t.d>=0 && t.d<distance
  ).sort((a,b)=>a.d-b.d) : [];
  return {points,turns};
}

function firstAt(data,d) {
  let lo=0, hi=data.length;
  while (lo<hi) {
    const mid=(lo+hi)>>1;
    if (data[mid].d<d) lo=mid+1;
    else hi=mid;
  }
  return lo;
}

function position(points,d) {
  const i=firstAt(points,d);
  if (!i) return points[0];
  if (i===points.length) return points.at(-1);
  const a=points[i-1], b=points[i], f=(d-a.d)/(b.d-a.d);
  return {x:a.x+(b.x-a.x)*f, y:a.y+(b.y-a.y)*f};
}

// Convertir una distancia a tiempo de reproducción respetando las paradas.
// En cruces muy juntos, entrar a mitad del tramo para no repetir el anterior.
function approachTimes(turns,rows,arrivals) {
  let j=0;
  return turns.map(({d},i)=>{
    const at=Math.max(d-80,(d+(turns[i-1]?.d??0))/2);
    while (j+1<rows.length-1 && rows[j+1][0]<=at) j++;
    const [from,,stop]=rows[j], depart=arrivals[j]+stop;
    return Math.round(depart+(arrivals[j+1]-depart)*(at-from)/(rows[j+1][0]-from));
  });
}

export function createCourseMap(navigation,demo,plan,arrivals) {
  const course=demo?demoCourse(plan.distance):project(navigation,plan.distance);
  if (!course) return null;
  const {points,turns}=course;
  const times=approachTimes(turns,plan.rows,arrivals);
  return {
    nextApproach:second=>times.find(t=>t>second),
    instruction(d) {
      const t=turns[firstAt(turns,d)];
      if (!t || t.d-d>200) return null;
      return {dir:t.dir,label:labels.get(t.dir),gap:t.d-d};
    },
    draw(ctx,d,dark,turn) {
      const here=position(points,d), a=position(points,d-10), b=position(points,d+4);
      const angle=-Math.PI/2-Math.atan2(b.y-a.y,b.x-a.x);
      // Incluso a 200 m el cruce debe quedar por debajo de la banda de giro.
      const scale=0.96+(turn ? 1-turn.gap/200 : 0);
      const ink=dark?'#e7f2ff':'#0a1a2c', paper=dark?'#0c1828':'#eff5fa';
      const ahead=dark?'#c2ff19':'#1466df';
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,420,476);
      ctx.clip();
      ctx.fillStyle=paper;
      ctx.fillRect(0,0,420,476);
      ctx.save();
      ctx.translate(210,344);
      ctx.rotate(angle);
      ctx.scale(scale,scale);
      ctx.translate(-here.x,-here.y);
      ctx.lineWidth=1/scale;
      ctx.strokeStyle=dark?'#203247':'#d7e3ed';
      ctx.beginPath();
      for (let k=-9;k<=9;k++) {
        const x=(Math.round(here.x/50)+k)*50;
        const y=(Math.round(here.y/50)+k)*50;
        ctx.moveTo(x,here.y-460); ctx.lineTo(x,here.y+460);
        ctx.moveTo(here.x-460,y); ctx.lineTo(here.x+460,y);
      }
      ctx.stroke();
      ctx.lineJoin=ctx.lineCap='round';
      const i=firstAt(points,d);
      // Recortar por distancia acumulada para limitar el trabajo en tracks largos.
      function trace(from,to,step,color) {
        ctx.beginPath();
        ctx.moveTo(here.x,here.y);
        for (let j=from; j!==to; j+=step) ctx.lineTo(points[j].x,points[j].y);
        ctx.strokeStyle=dark?'#000910':'#ffffff';
        ctx.lineWidth=18/scale;
        ctx.stroke();
        ctx.strokeStyle=color;
        ctx.lineWidth=11/scale;
        ctx.stroke();
      }
      trace(i-1,Math.max(-1,firstAt(points,d-1200)-2),-1,dark?'#6d819b':'#95aabe');
      trace(i,Math.min(points.length,firstAt(points,d+1200)+1),1,ahead);
      if (turn) {
        const p=position(points,d+turn.gap);
        ctx.beginPath();
        ctx.arc(p.x,p.y,11/scale,0,2*Math.PI);
        ctx.lineWidth=5/scale;
        ctx.fillStyle=paper;
        ctx.strokeStyle=ahead;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      ctx.lineJoin='round';
      ctx.beginPath();
      ctx.moveTo(210,317); ctx.lineTo(230,363); ctx.lineTo(210,355); ctx.lineTo(190,363);
      ctx.closePath();
      ctx.fillStyle='#ffad24';
      ctx.strokeStyle='#071121';
      ctx.lineWidth=4;
      ctx.fill(); ctx.stroke();

      ctx.fillStyle=ink;
      ctx.strokeStyle=ink;
      ctx.font='bold 17px sans-serif';
      ctx.textAlign='center';
      ctx.lineWidth=3;
      ctx.beginPath();
      ctx.moveTo(20,440); ctx.lineTo(20,449);
      ctx.lineTo(20+50*scale,449); ctx.lineTo(20+50*scale,440);
      ctx.stroke();
      ctx.fillText('50 m',20+25*scale,433);
      ctx.translate(378,432);
      ctx.fillText('N',0,-20);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0,-16); ctx.lineTo(-10,14); ctx.lineTo(0,9); ctx.lineTo(10,14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
}
