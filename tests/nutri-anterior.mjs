// La vista anterior de Nutrición sigue disponible desde las opciones de la pantalla nueva.
export async function openOldNutrition(page,tab='sec-avit'){
  const screen=page.locator('#race-mobile[data-nutri][open]');
  await screen.waitFor();
  await screen.locator('[data-rm-options]').click();
  await screen.locator('[data-nt-link="sec-avit"]').click();
  await screen.waitFor({state:'detached'});
  await page.locator('#top [data-pv="back"]').filter({hasText:'Nutrición'}).waitFor();
  if(tab!=='sec-avit')await page.locator(':is(#top,#sec-avit) [data-pv="'+tab+'"]:visible').first().click();
}
export async function closeNutrition(page){
  const screen=page.locator('#race-mobile[data-nutri][open]');
  await screen.waitFor();
  await screen.locator('[data-rm-back]').click();
  await screen.waitFor({state:'detached'});
}
