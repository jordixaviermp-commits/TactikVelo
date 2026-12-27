// Eventos opcionales del navegador, separados de Analytics deportivo y de la sesión.
const choiceKey = 'tv-usage-v1';
const events = new Set(['visita','vuelta','demo','ruta','estrategia','error_envio']);
const dateInMadrid = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',dateStyle:'short'});

export function usageChannel(search) {
  const value = new URLSearchParams(search).get('origen');
  return ['garmin','anterior'].includes(value) ? value : 'directo';
}

export function createUsage({config,search='',getStorage=()=>globalThis.localStorage,
  send=globalThis.fetch,now=()=>new Date()}){
  const channel=usageChannel(search);
  let pageCounted=false;
  const preference=()=>{
    try { return getStorage().getItem(choiceKey)||''; } catch { return ''; }
  };
  const enabled=()=>/^\d{4}-\d{2}-\d{2}$/.test(preference());
  function event(metric){
    if (!events.has(metric)||!enabled()||!config?.enabled||config.pilot||config.beta) return;
    try {
      // Sin token de usuario, ruta, URL completa, identificadores ni colas offline.
      void send(config.url+'/rest/v1/rpc/tactikvelo_usage_event_v1',{
        method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},
        body:JSON.stringify({p_channel:channel,p_metric:metric}),credentials:'omit',
        referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)
      }).catch(()=>{});
    } catch { /* La medición nunca puede impedir una acción del ciclista. */ }
  }
  function visit(){
    if (pageCounted||!enabled()) return;
    pageCounted=true;
    event('visita');
    if(preference()<dateInMadrid.format(now())) event('vuelta');
  }
  function choose(ok){
    try {
      getStorage().setItem(choiceKey,ok?(enabled()?preference():dateInMadrid.format(now())):'off');
      if(ok)visit();
      return enabled()===ok;
    } catch {return false;}
  }
  function choice(profile=false){
    if(!config?.enabled||config.pilot||config.beta||(!profile&&preference()))return '';
    return `<div class="tv-ui tv-usage-choice">
      <label class="tv-meta"><input type="checkbox" data-usage-choice ${enabled()?'checked':''}>
      <span>Compartir estadísticas de uso opcionales</span></label>
      <small class="tv-meta">Solo recuentos de visitas y acciones, sin rutas ni correo. Puedes cambiarlo en Mi perfil.
      <a href="privacy.html#estadisticas" target="_blank" rel="noopener">Detalles</a></small>
    </div>`;
  }
  return {channel,visit,event,choose,enabled,choice};
}
