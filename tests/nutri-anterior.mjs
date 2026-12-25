// Las páginas de siempre siguen en Opciones de cada ventana de detalle, en «Vista anterior».
const opened=page=>page.locator('#race-mobile[data-sheet][open]');
/** Desde la ventana abierta pasa a sus páginas de siempre y, si se pide, a una de ellas. `name` es el del botón de volver. */
async function openOld(page,face,name,links,tab){
  const screen=page.locator(`#race-mobile[data-${face}][open]`);
  await screen.waitFor();
  await screen.locator('[data-rm-options]').click();
  await screen.locator(links.map(id=>`[data-nt-link="${id}"]`).join()).click();
  await screen.waitFor({state:'detached'});
  const top=page.locator('#top');
  await top.locator('[data-pv="back"]').filter({hasText:name}).waitFor();
  const at=page.locator(`:is(#top,#sec-avit) [data-pv="${tab}"]:visible`).first();
  const here=links.includes(tab)&&(!await at.count()||await at.getAttribute('aria-current')==='page');
  if(!here)await at.click();
}
export const openOldNutrition=(page,tab='sec-avit')=>openOld(page,'nutri','Nutrición',['sec-avit'],tab);
export const openOldWater=(page,tab='f-bidones')=>openOld(page,'agua','Avituallamiento',['f-bidones','f-paradas'],tab);
export const openOldPace=page=>openOld(page,'ritmo','Ritmo',['pace'],'pace');
export const openOldRoute=(page,tab='ruta')=>openOld(page,'ruta','Ruta',[tab],tab);
/** Previsión, gráficas, tabla y ropa de siempre: `tab` es la página. */
export const openOldWeather=(page,tab='tiempo')=>openOld(page,'tiempo','Tiempo',[tab],tab);
/** Abre la página de Ruta de siempre desde el título del Planner. */
export async function oldRoute(page){await page.locator('.pv-route-title [data-pv=ruta]').click();await openOldRoute(page);}
/** Vuelve del todo al Planner: de la página de siempre a su ventana, y de ahí al resumen. */
export async function leaveOld(page){await page.locator('#top [data-pv="back"]').click();await closeSheet(page);}
/** Cierra la ventana de detalle que esté abierta, sea cual sea su cara. */
export async function closeSheet(page){
  const screen=opened(page);
  await screen.waitFor();
  await screen.locator('[data-rm-back]').click();
  await screen.waitFor({state:'detached'});
}
export const closeNutrition=closeSheet;
