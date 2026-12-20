function makeView(options){
    const previous=settings;
    settings={...previous,...options};
    const v=new DeviceRaceView();
    v.initialize();
    settings=previous;
    return v;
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
    sim.foodUntil=sim.waterUntil=-1;
    sim.seek(v,target);
}
function toFrame(v,dc){
    dc.texts.length=0;
    v.onUpdate(dc);
    return dc;
}
