const el=id=>document.getElementById(id);
async function start(){
    const dc=await makeDc(), canvas=el('field'), screen=canvas.getContext('2d');
    const timeline=el('timeline'), codes=el('codes'), message=el('message');
    const info=message.textContent;
    const startState=el('startState'), demoTd3=el('demoTd3');
    let previewStart=null;
    startState.value='PLAN LISTO';
    demoTd3.checked=true;
    let current={...settings,useTD3:true}, view=makeView(current), running=false, last=0;
    const active=(group,name,value)=>{
        for(const button of el(group).querySelectorAll('button')){
            button.setAttribute('aria-pressed',String(button.dataset[name]===String(value)));
        }
    };
    const number=(meters)=>meters<1000? Math.round(meters)+' m':(meters/1000).toFixed(1).replace('.',',')+' km';
    const setPlayState=()=>{
        el('symbol').textContent=running?'Ⅱ':'▶';
        el('verb').textContent=running?'Pausar':view.replay.second===view.replay.duration?'Repetir':'Reproducir';
    };
    function paint(){
        const sim=view.replay;
        if(previewStart){
            previewStart.status=startState.value;
            previewStart.studio.dark=view.studio.dark;
        }
        toFrame(previewStart||view,dc);
        if(sim.second===sim.duration) running=false;
        screen.drawImage(dc.canvas,0,0);
        canvas.setAttribute('aria-label',dc.texts.filter(t=>t.font!=='Marks').map(t=>t.text).join(' '));
        timeline.max=String(sim.duration);
        timeline.value=String(sim.second);
        timeline.setAttribute('aria-valuetext',view.clock(sim.second)+' de '+view.clock(sim.duration));
        el('summary').textContent=(sim.mode===2?'Demostración':'Mi plan · TV1 '+view.plan.id)+' · '+(view.studio.dark?'Noche':'Día')+' · '+(previewStart?'Salida simulada':sim.speed+'×');
        el('km').textContent=number(view.plan.distance);
        el('goal').textContent=view.clock(view.plan.total);
        el('hills').textContent=String(view.studio.climbsRemaining(0)??'—');
        el('track').textContent=sim.second===sim.duration?'Meta':view.stopIndex>=0?'Parada':number(view.progress);
        el('now').textContent=view.clock(sim.second);
        el('end').textContent=view.clock(sim.duration);
        active('themes','theme',view.studio.dark?'dark':'light');
        active('scenes','scene',current.raceScenario);
        setPlayState();
    }
    function pause(){
        running=false;
        setPlayState();
    }
    function play(){
        if(view.replay.second===view.replay.duration)seek(view,0);
        running=true;
        last=performance.now();
        paint();
    }
    function resumeAt(second){
        seek(view,second);
        last=performance.now();
        paint();
    }
    function change(next,at=0,dark){
        const v=makeView(next);
        if(!v.plan||!v.replay) return 'Revisa el código TV1. Pégalo completo desde TactikVelo.';
        if(v.studioInvalid) return 'El código de pantalla está incompleto o no corresponde a este TV1. Usa el TD1, TD2 o TD3 del mismo plan o deja el campo vacío.';
        if(dark!==undefined)v.studio.dark=dark;
        current=next;
        view=v;
        if(previewStart)previewStart=makeStartView(view,current);
        resumeAt(at*view.replay.duration);
        return '';
    }
    function messageText(text,error=false){
        message.textContent=text;
        message.classList.toggle('error',error);
    }
    function group(id,key,fn){
        for(const b of el(id).querySelectorAll('button')) b.addEventListener('click',()=>fn(b.dataset[key]));
    }
    function setView(choice){
        const atStart=choice==='start';
        if(atStart===!!previewStart)return;
        pause();
        previewStart=atStart?makeStartView(view,current):null;
        el('raceBox').hidden=el('scenarios').hidden=atStart;
        el('startBox').hidden=!atStart;
        el('load').textContent=atStart?'Cargar en la salida':'Cargar y simular';
        active('views','view',choice);
        paint();
    }
    group('views','view',setView);
    startState.addEventListener('change',paint);
    demoTd3.addEventListener('change',()=>{
        const sim=view.replay;
        const error=change({...current,useTD3:demoTd3.checked},sim.second/sim.duration,view.studio.dark);
        if(error){
            demoTd3.checked=!!current.useTD3;
            el('summary').textContent='No se pudo cargar la pantalla de demostración.';
        }
    });
    group('modes','mode',mode=>{
        pause();
        active('modes','mode',mode);
        codes.hidden=mode!=='1';
        el('demoOptions').hidden=mode!=='2';
        if(mode==='2'){
            if(current.raceMode!==2) change({...current,raceMode:2,planCode:'',displayCode:''},0,view.studio.dark);
            return;
        }
        messageText(info+(current.raceMode===2?' La pantalla muestra la demo hasta que cargues tu plan.':''));
        el('tv').focus();
    });
    group('themes','theme',theme=>{view.studio.dark=theme==='dark';paint()});
    group('scenes','scene',scene=>{
        if(+scene!==current.raceScenario) change({...current,raceScenario:+scene},view.replay.second/view.replay.duration,view.studio.dark);
    });
    el('load').addEventListener('click',()=>{
        pause();
        const clean=id=>el(id).value.replace(/\s/g,'').toUpperCase();
        const planCode=clean('tv'), displayCode=clean('td');
        let error='';
        if(planCode.length>967||!/^TV1[A-Z0-9]+$/.test(planCode))error='Pega un plan TV1 completo.';
        else if(displayCode&&(displayCode.length>837||!/^TD[123][A-Z0-9]+$/.test(displayCode)))error='Pega un código TD1, TD2 o TD3 completo o deja el campo vacío.';
        else error=change({...current,raceMode:1,planCode,displayCode});
        if(error){
            messageText(error+' La vista previa se mantiene sin cambios.',true);
            return;
        }
        messageText('Plan '+view.plan.id+' cargado. '+(displayCode?'':'Añade el código de pantalla para ver el perfil y los avisos que tengas configurados.'));
        if(!previewStart)play();
        if(window.innerWidth<=780)canvas.scrollIntoView({block:'start'});
    });
    el('speed').addEventListener('change',()=>{
        const speed=Number(el('speed').value);
        if(![10,30,60,120].includes(speed))return;
        const second=view.replay.second;
        current.replaySpeed=speed;
        view.replay.speed=speed;
        resumeAt(second);
    });
    el('reset').addEventListener('click',()=>{pause();resumeAt(0)});
    el('play').addEventListener('click',()=>running?pause():play());
    timeline.addEventListener('input',()=>{pause();resumeAt(Number(timeline.value))});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
    el('save').addEventListener('click',()=>{
        const name='TactikVelo-v50-'+(view.replay.mode===2?'demo':'plan')+'-'+(previewStart?'salida':view.replay.second+'s')+'.png';
        canvas.toBlob(blob=>{
            if(!blob){el('summary').textContent='No se pudo guardar la imagen.';return}
            const link=document.createElement('a'), url=URL.createObjectURL(blob);
            link.href=url;link.download=name;
            document.body.appendChild(link);
            link.click();link.remove();
            setTimeout(()=>URL.revokeObjectURL(url),60000);
        },'image/png');
    });
    setInterval(()=>{
        if(!running)return;
        const now=performance.now(),dt=now-last;
        last=now;
        if(dt>3000){pause();return}
        step(view,dt);
        paint();
    },200);
    el('speed').value=String(current.replaySpeed);
    resumeAt(943);
    setView("start");
}
start().catch(()=>{
    el('summary').textContent='No se pudo abrir la vista previa. Descarga el archivo completo y ábrelo en un navegador actualizado.';
});
