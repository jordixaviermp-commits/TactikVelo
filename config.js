// TactikVelo · ajustes de quien la publica. Con PACING_URL en null no sale ningún enlace a otra app.
// (En el repositorio de origen se puede poner '../pacing/' para pasar la ruta a Pacing.)
export const PACING_URL = null;

// Solo tras validar y publicar el campo. UUID de la ficha pública en apps.garmin.com/apps/<UUID>.
export const GARMIN_STORE_ID = null;

// Proyecto independiente TactikVelo (UE). No utiliza la base de datos del club.
// La clave es publicable, no administrativa. RLS comprobada; falta validar el correo real.
// Mantener enabled=false hasta comprobar entrega, acceso y sincronización entre dispositivos.
export const SUPABASE_SYNC = Object.freeze({
  url: 'https://tmubzjoozqrkszrailbc.supabase.co',
  publishableKey: 'sb_publishable_QNgAauN2-w67v8iSaXlVqA_FpDupgBI',
  enabled: false
});
