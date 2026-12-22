// La ficha pública y el identificador de manifest.xml son independientes.
export function storeListing(id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return null;
  return 'https://apps.garmin.com/es-ES/apps/' + id;
}

// Un navegador puede compartir fotos y bloquear .fit. Comprobar el fichero real.
export function fitForSharing(fit, device = navigator) {
  try {
    if (!device.share || !device.canShare) return null;
    const files = [new File([fit.blob], fit.file, { type: fit.blob.type })];
    return device.canShare({files}) ? files : null;
  } catch {
    return null;
  }
}

// Llamar desde el toque del usuario, antes de guardar nada en IndexedDB.
// El selector del sistema no confirma la importación ni la sincronización.
export async function shareFit(files, device = navigator) {
  if (!files) return 'unavailable';
  try {
    await device.share({files});
    return 'shared';
  } catch (error) {
    return error?.name === 'AbortError' ? 'cancelled' : 'unavailable';
  }
}
