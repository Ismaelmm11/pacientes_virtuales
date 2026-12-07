// Capturas de las secciones de identidad, consulta y personalidad del
// formulario de editar (paciente de prueba, id en PF_ID).
export default async function (page, { sleep }) {
  const id = process.env.PF_ID;
  await page.viewport(1280, 900);
  await page.scheme('light', 'reduce');
  await page.goto('/login');
  await sleep(400);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await page.goto(`/profesor/pacientes/${id}/editar`);
  await sleep(800);
  for (const s of ['identity', 'clinical', 'personality', 'extra']) {
    await page.eval(`document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('#section-${s}').scrollIntoView()`);
    await sleep(400);
    await page.shot(`pfs-${s}`);
  }
  await page.viewport(320, 800, true);
  await page.goto(`/profesor/pacientes/${id}/editar`);
  await sleep(800);
  await page.eval(`document.querySelector('[data-form-index-toggle]').click()`);
  await sleep(300);
  await page.shot('pfs-movil-indice');
  await page.eval(`document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('[data-form-index-toggle]').click(); document.querySelector('#section-clinical').scrollIntoView()`);
  await sleep(400);
  await page.shot('pfs-movil-consulta');
}
