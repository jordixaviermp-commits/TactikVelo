// Envío explícito de una preparación. Ni el track ni la biblioteca entran en esta petición.
import { decodeRacePlan } from './race-plan.js';
import { decodeDisplay } from './display-studio.js';

const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export const edgeKey=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
export async function edgeFingerprint(tv,td){
  const plan=decodeRacePlan(tv);
  if(!decodeDisplay(td,plan).edge63)throw Error('Pantalla incompatible');
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tv+'.'+td))));
}

export async function edgeRequest(client,owner,action,version=null,data={}){
  const body={p_action:action,p_expected:version,p_token:null,p_tv:null,p_td:null};
  let fingerprint;
  if(action==='link'){
    if(!/^[a-f0-9]{32}$/.test(data.token))throw Error('Clave no válida');
    body.p_token=data.token;
  }else if(action==='send'){
    fingerprint=await edgeFingerprint(data.tv,data.td);
    body.p_tv=data.tv;
    body.p_td=data.td;
  }else if(!['status','unlink'].includes(action))throw Error('Acción no válida');
  if(['send','unlink'].includes(action)?!uuid.test(version):version!==null)throw Error('Revisión no válida');
  const r=await client.edge(owner,body);
  if(r?.state==='conflict')throw Error('Conflicto de revisión');
  const expected={send:'pending',link:'linked',unlink:'unlinked'}[action];
  if(!['unlinked','linked','pending','saved'].includes(r?.state)||expected&&r.state!==expected||
    (r.state==='unlinked'?r.version!==null:!uuid.test(r.version))||
    (['pending','saved'].includes(r.state)?!/^[0-9a-f]{64}$/.test(r.fingerprint):r.fingerprint!==null)||
    (action==='send'&&(fingerprint!==r.fingerprint||version===r.version)))throw Error('Respuesta no válida');
  return {state:r.state,version:r.version,fingerprint:r.fingerprint};
}

export async function removeEdgeLink(client,owner){
  const status=await edgeRequest(client,owner,'status');
  if(status.version)await edgeRequest(client,owner,'unlink',status.version);
}

const button=(id,label,style='')=>`<button type="button" class="tv-action ${style}" data-edge-action="${id}">${label}</button>`;
const note=text=>`<p class="tv-meta">${text}</p>`;
const state=(text,style='')=>`<div role="status"><span class="tv-state ${style}">${text}</span></div>`;

// Cada visita al paso de envío tiene su propio estado. No se guarda la clave en el navegador.
export function mountEdgeSync(root,{client,tv,td,active,login,canSend,onSent,onSendError,chevron}){
  let busy=false,stopped=false,poll=null,remaining=0,current=null,key='',fingerprint;
  const owner=client.who()?.id;
  const alive=()=>!stopped&&root.isConnected&&active();
  const manual=root.parentElement.querySelector('[data-edge-manual]');
  const draw=html=>{
    if(!alive())return;
    const focus=root.contains(document.activeElement)?document.activeElement?.dataset.edgeAction:null;
    const open=root.querySelector('details')?.open;
    root.innerHTML=html;
    if(open&&root.querySelector('details'))root.querySelector('details').open=true;
    if(focus)(root.querySelector('[data-edge-action="'+focus+'"]')||root.querySelector('button'))?.focus({preventScroll:true});
  };
  function signin(){
    draw(button('login','Iniciar sesión para enviar','is-navy')+
      note('Envío automático desde Race Display v64. Si usas v63, elige el modo compatible y copia los códigos aquí abajo.'));
  }
  function show(){
    const {state:status,fingerprint:remote}=current;
    if(status==='unlinked'){
      key='';
      draw(button('link','Vincular mi Garmin','is-navy')+note('Solo la primera vez. Necesitas Race Display v64 o posterior y Garmin Connect en el móvil. Los campos nuevos requieren la v66.'));
      return;
    }
    const match=!!remote&&remote===fingerprint;
    let summary=state('Vínculo creado');
    if(remote&&!match)summary=state('Otro plan o pantalla en el vínculo','is-warn')+note('El nuevo envío sustituirá al anterior.');
    if(match&&status==='pending')summary=state('Pendiente de descarga','is-warn')+note('Abre Race Display en modo Real con el móvil conectado, antes de iniciar la actividad.');
    if(match&&status==='saved')summary=state('Guardado en el Edge','is-ok')+note('Plan TV'+tv.slice(-3)+' y pantalla disponibles sin cobertura.');
    const setup=key?
      note('En Connect IQ abre Race Display → Configuración. Pega esta clave en «Clave de vínculo», guarda y sincroniza una vez. Mantenla privada.')+
      '<input data-edge-key readonly autocomplete="off" aria-label="Clave de vínculo" spellcheck="false">'+
      button('copy','Copiar clave')+'<span class="tv-meta" data-edge-copy role="status"></span>':'';
    draw(setup+summary+
      button('send',match?'Volver a enviar':'Enviar a Garmin',match?'':'is-primary')+
      note('Solo el plan y la pantalla, incluida la salida aproximada. El trayecto FIT se descarga aparte.')+
      (match&&status==='pending'?button('refresh','Comprobar descarga'):'')+
      '<details class="race-install"><summary><b>Gestionar vínculo</b>'+chevron+'</summary>'+
      note('Una clave por cuenta. Si has perdido la clave, desvincula el dispositivo y crea otra.')+
      button('unlink','Desvincular Garmin')+'</details>');
    if(key)root.querySelector('[data-edge-key]').value=key;
    if(match&&status==='pending')scheduleCheck();
  }
  function scheduleCheck(){
    if(remaining--<=0)return;
    poll=setTimeout(()=>{
      if(!alive())return;
      if(document.visibilityState==='visible')void run('status',true);
      else scheduleCheck();
    },5000);
  }
  async function run(action,automatic=false,savedConfirmed=false){
    if(busy||!alive())return;
    if(!owner||client.who()?.id!==owner){signin();return;}
    if(action==='unlink'&&!confirm('¿Revocar la clave y borrar el envío de la nube? Para quitar el plan local, vacía «Clave de vínculo» en Connect IQ.'))return;
    if(action==='send'&&!savedConfirmed&&!canSend(()=>run('send',false,true)))return;
    busy=true;
    clearTimeout(poll);
    if(!automatic)remaining=24;
    const main=root.querySelector('[data-edge-action="'+action+'"]');
    root.setAttribute('aria-busy','true');
    if(main)main.textContent=action==='send'?'Enviando…':'Procesando…';
    try{
      if(navigator.onLine===false)throw Error('Sin conexión');
      fingerprint??=await edgeFingerprint(tv,td);
      if(!alive())return;
      const token=action==='link'?edgeKey():null;
      const response=await edgeRequest(client,owner,action,['send','unlink'].includes(action)?current.version:null,{token,tv,td});
      if(!alive())return;
      const previous=current;
      current=response;
      if(action==='link')key=token;
      if(action==='send')onSent();
      if(response.state==='saved'||(previous&&previous.version!==current.version&&action==='status'))key='';
      if(!previous||action==='unlink'||action==='link')manual.open=response.state==='unlinked';
      if(automatic&&previous?.version===response.version&&previous.state===response.state){
        scheduleCheck();
      }else show();
    }catch(error){
      if(!alive())return;
      if(action==='send')onSendError?.();
      if(!client.who()){signin();return;}
      const text=error.message==='Conflicto de revisión'?'El vínculo cambió en otra ventana. Comprueba el estado antes de enviar.':
        navigator.onLine===false?'Sin conexión. Puedes usar los códigos manuales.':
        action==='send'?'No se pudo confirmar el envío. Comprueba el estado antes de repetirlo.':
        'No se pudo comprobar el vínculo. Revisa la conexión o usa los códigos manuales.';
      draw(state(text,'is-warn')+button('refresh','Comprobar estado'));
    }finally{
      busy=false;
      root.removeAttribute('aria-busy');
    }
  }
  root.onclick=async event=>{
    const action=event.target.closest('[data-edge-action]')?.dataset.edgeAction;
    if(!action||!alive()||busy)return;
    if(action==='login'){login();return;}
    if(action==='copy'){
      const input=root.querySelector('[data-edge-key]'),msg=root.querySelector('[data-edge-copy]');
      try{await navigator.clipboard.writeText(input.value);msg.textContent='Clave copiada. Pégala en Connect IQ.';}
      catch{input.select();msg.textContent='Copia la clave seleccionada.';}
      return;
    }
    await run(action==='refresh'?'status':action);
  };
  if(!td)draw(state('Revisa la configuración de pantalla antes de enviar.','is-warn'));
  else if(!owner)signin();
  else{
    draw(state('Consultando vínculo…'));
    void run('status');
  }
  return ()=>{
    stopped=true;clearTimeout(poll);key='';
    root.onclick=null;root.replaceChildren();
  };
}
