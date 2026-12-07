// Solo mirar los gráficos de un paciente (DETAIL_ID, por defecto 25) en
// claro, oscuro y móvil. No cambia nada.
const DETAIL = process.env.DETAIL_ID ?? '25';
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(500);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1000);
  for (const [w, h, name] of [[1280, 900, 'ancho'], [375, 812, 'movil']]) {
    await page.viewport(w, h, w < 600);
    await page.goto(`/profesor/resultados/paciente/${DETAIL}?v=${name}#estadisticas`);
    await sleep(1400);
    for (const [i, selector] of ['.results-charts__wide', '.chart__scatter'].entries()) {
      await page.eval(`(() => { const el = document.querySelector('${selector}'); window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 160, behavior: 'instant' }); })()`);
      await sleep(300);
      await page.shot(`resc-${name}-${i}`);
    }
  }
  await page.viewport(1280, 900);
}
