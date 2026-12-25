// Atajos a las ventanas de detalle para las pruebas de navegador.
import {fileURLToPath} from 'node:url';
const opened=page=>page.locator('#race-mobile[data-sheet][open]');
/** Cierra la ventana de detalle que esté abierta, sea cual sea su cara. */
export async function closeSheet(page){
  const screen=opened(page);
  await screen.waitFor();
  // Si se ha llegado por un enlace, «Atrás» vuelve antes a donde se estaba.
  for(let k=0;k<13&&await screen.count();k++){
    await screen.locator('[data-rm-back]').click();
    await page.waitForTimeout(120);
  }
  await screen.waitFor({state:'detached'});
}
/** Ruta › Análisis desde el Planner, en la parte que se pida: trabajo, motor o confianza. */
export async function openAnalysis(page,part='motor'){
  if(!await opened(page).count())await page.locator('.pv-route-title [data-pv=ruta]').click();
  const screen=page.locator('#race-mobile[data-ruta][open]');
  await screen.waitFor();
  await screen.locator('[data-nt-tab="analisis"]').click();
  await screen.locator(`[data-an="${part}"]`).click();
  return screen.locator('.nt-body');
}
/** Abre todos los plegables de un trozo de pantalla. */
export const unfold=box=>box.evaluate(el=>el.querySelectorAll('details:not([open])').forEach(d=>{d.open=true}));

/** La ruta de ejemplo, cargada como cualquier GPX del ciclista. */
export const openExample=page=>page.locator('#file').setInputFiles(fileURLToPath(new URL('../ejemplo.gpx',import.meta.url)));
