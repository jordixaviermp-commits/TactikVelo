// TactikVelo · ajustes de quien la publica. Con PACING_URL en null no sale ningún enlace a otra app.
// (En el repositorio de origen se puede poner '../pacing/' para pasar la ruta a Pacing.)
export const PACING_URL = null;

// UUID de la ficha pública Connect IQ proporcionada por el titular. Independiente del ID del manifest.
export const GARMIN_STORE_ID = 'f030a7ea-f528-4350-86db-d3f24d58a42a';

// Proyecto independiente TactikVelo (UE). No utiliza la base de datos del club.
// La clave es publicable, no administrativa. RLS, correo y transporte real comprobados.
// Registro público: activar en producción únicamente tras validar correo y RLS.
export const SUPABASE_SYNC = Object.freeze({
  url: 'https://tmubzjoozqrkszrailbc.supabase.co',
  publishableKey: 'sb_publishable_QNgAauN2-w67v8iSaXlVqA_FpDupgBI',
  enabled: true,
  beta: false,
  // Guard de revisiones instalado y verificado en Supabase (20261221172940).
  revisionGuard: 'v1',
  // RPC v3 instalado y verificado en Supabase (20261221174638).
  incrementalSync: 'v1'
});
