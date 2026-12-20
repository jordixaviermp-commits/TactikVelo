function makeView(options){
    const previous=settings;
    settings={...previous,...options};
    const v=new DeviceRaceView();
    try{v.initialize()}finally{settings=previous}
    if(v.replay?.mode===2 && options.useTD3===false){
        const studio=new DisplaySettings();
        v.studioInvalid=!studio.load(demoTD2,v.plan);
        if(!v.studioInvalid){
            v.studio=studio;
            v.replay.seek(v,0);
        }
    }
    return v;
}
// La salida es una vista independiente. No toca las medidas de la carrera.
function makeStartView(v,options){
    const demo=v.replay.mode===2;
    return makeView({
        raceMode:0,
        planCode:demo?v.replay.demoPlan():options.planCode,
        displayCode:demo?(options.useTD3===false?demoTD2:v.replay.demoDisplay()):options.displayCode
    });
}
function step(v,dt){
    ms+=Math.max(0,Math.min(1000,Math.round(dt)));
}
function seek(v,second){
    const sim=v.replay;
    const target=Math.max(0,Math.min(sim.duration,Math.round(second)));
    // El salto directo debe omitir los avisos ya vencidos.
    const before=Math.max(0,target-3*sim.speed);
    sim.remainder=0;
    sim.seek(v,before);
    sim.foodUntil=sim.waterUntil=sim.drinkUntil=sim.refillUntil=-1;
    sim.seek(v,target);
}
function toFrame(v,dc){
    dc.texts.length=0;
    v.onUpdate(dc);
    return dc;
}
