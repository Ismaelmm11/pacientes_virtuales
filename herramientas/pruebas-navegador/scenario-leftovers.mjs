// Lo que quedaba (02/12): páginas puente del alumno (alumno1) y crear y
// editar asignatura en su propia página, la que se usa sin JavaScript
// (profesor1). Crea "PRUEBA sin JS": borrarla después desde tinker.
async function login(page, sleep, email) {
  await page.goto('/login');
  await sleep(500);
  if (await page.eval(`location.pathname !== '/login'`)) {
    const out = page.waitLoad();
    await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
    await out;
    await sleep(500);
    await page.goto('/login');
    await sleep(500);
  }
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = ${JSON.stringify(email)}; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1000);
}

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');

  // --- Alumno: páginas puente ---------------------------------------------
  await login(page, sleep, 'alumno1@test.com');
  for (const url of ['/alumno/asignaturas', '/alumno/consultas', '/alumno/resultados']) {
    await page.goto(url);
    await sleep(800);
    console.log(url, '→', await page.eval(`(document.querySelector('h1')?.textContent.trim() ?? 'SIN H1') + ' | ' + (document.querySelector('nav.breadcrumbs')?.innerText.replace(/\\s+/g, ' ') ?? '') + ' | ' + (document.querySelector('.error-page__card .btn')?.getAttribute('href') ?? '')`));
  }
  await page.shot('left-1-puente');

  // --- Profesor: crear y editar en su página ---------------------------------
  await login(page, sleep, 'profesor1@test.com');
  await page.goto('/profesor/asignaturas');
  await sleep(1200);
  console.log('Crear es enlace:', await page.eval(`document.querySelector('[data-create-subject]').tagName + ' ' + document.querySelector('[data-create-subject]').getAttribute('href')`));

  await page.goto('/profesor/asignaturas/crear');
  await sleep(900);
  console.log('Página crear:', await page.eval(`document.querySelector('h1')?.textContent.trim() + ' | ' + document.querySelector('nav.breadcrumbs').innerText.replace(/\\s+/g, ' ') + ' | cancelar: ' + document.querySelector('.subject-form__actions a')?.getAttribute('href')`));
  let loaded = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('.subject-form'))`);
  await loaded;
  await sleep(900);
  console.log('Errores sin JS:', JSON.stringify(await page.eval(`[...document.querySelectorAll('.field__error')].map((e) => e.textContent.trim())`)));
  await page.shot('left-2-crear-errores');
  loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('.subject-form'); f.elements.name.value = 'PRUEBA sin JS'; f.elements.code.value = 'SJS-1'; f.elements.institution.value = 'Pruebas'; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1200);
  const created = await page.eval(`({ url: location.pathname, h1: document.querySelector('h1')?.textContent.trim(), aviso: document.querySelector('main > .alert')?.innerText.trim() })`);
  console.log('Tras crear:', JSON.stringify(created));
  const id = created.url.match(/asignaturas\/(\d+)/)?.[1];

  await page.goto(`/profesor/asignaturas/${id}/editar`);
  await sleep(900);
  console.log('Página editar:', await page.eval(`document.querySelector('h1')?.textContent.trim() + ' | nombre: ' + document.querySelector('.subject-form').elements.name.value`));
  loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('.subject-form'); f.elements.code.value = 'SJS-2'; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1200);
  console.log('Tras editar:', JSON.stringify(await page.eval(`({ url: location.pathname, aviso: document.querySelector('main > .alert')?.innerText.trim(), detalles: document.querySelector('.teacher-subject__details')?.textContent.replace(/\\s+/g, ' ').trim() })`)));
  console.log('ID_PRUEBA=' + id);

  await page.viewport(375, 812, true);
  await page.goto(`/profesor/asignaturas/${id}/editar?m=1`);
  await sleep(900);
  console.log('Desborde a 375:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.shot('left-3-editar-movil');
  await page.viewport(1280, 900);
  await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
  console.log('axe editar:', JSON.stringify(await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')))`)));
}
