// TactikVelo · ajustes de quien la publica. Con PACING_URL en null no sale ningún enlace a otra app.
// (En el repositorio de origen se puede poner '../pacing/' para pasar la ruta a Pacing.)
export const PACING_URL = null;

// Solo tras validar y publicar el campo. UUID de la ficha pública en apps.garmin.com/apps/<UUID>.
export const GARMIN_STORE_ID = null;

// V46: activar solo tras aplicar y comprobar las políticas RLS de la migración.
// Usar exclusivamente una Publishable key (sb_publishable_*), nunca una clave secreta.
// export const SUPABASE_SYNC = { url: 'https://cfecqvgzgsgekvskjjkj.supabase.co', publishableKey: 'sb_publishable_...' };
export const SUPABASE_SYNC = null;
