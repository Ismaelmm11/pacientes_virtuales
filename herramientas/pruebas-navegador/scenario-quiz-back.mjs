// Botón Atrás al cuestionario: si el navegador lo devuelve desde su memoria
// (bfcache), la página tiene que recargarse sola (quiz.js) y no enseñarse
// tal como se dejó. Sobre la copia de preview-quiz.php.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.goto('/_preview-quiz.html');
  await sleep(500);
  // Marca en memoria: si la página se recarga, desaparece
  await page.eval(`window.__copiaEnMemoria = true; sessionStorage.removeItem('__desdeMemoria'); addEventListener('pageshow', (e) => { if (e.persisted) sessionStorage.setItem('__desdeMemoria', 'sí'); })`);
  await page.goto('/guia-estilos.html');
  await sleep(500);

  const { currentIndex, entries } = await page.send('Page.getNavigationHistory');
  const reloaded = page.waitLoad();
  await page.send('Page.navigateToHistoryEntry', { entryId: entries[currentIndex - 1].id });
  await Promise.race([reloaded, sleep(4000)]);
  await sleep(800);

  console.log('Tras volver atrás:', JSON.stringify(await page.eval(`({
    url: location.pathname,
    seRecargo: window.__copiaEnMemoria !== true,
    volvioDesdeMemoria: sessionStorage.getItem('__desdeMemoria') ?? 'no',
  })`)));
}
