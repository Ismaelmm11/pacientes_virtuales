// Asignaturas del profesor con sesión real (profesor1@test.com): la lista,
// crear con errores, crear "PRUEBA asignatura", editarla y eliminarla
// escribiendo su nombre. No deja nada creado si termina bien.
const EMAIL = process.env.TEST_EMAIL ?? 'profesor1@test.com';
const PASSWORD = process.env.TEST_PASSWORD ?? 'password';
const URL = '/profesor/asignaturas';

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(400);
  let loaded = page.waitLoad();
  await page.eval(`(() => {
    const form = document.querySelector('form[action*="login"]');
    form.querySelector('[name=email]').value = ${JSON.stringify(EMAIL)};
    form.querySelector('[name=password]').value = ${JSON.stringify(PASSWORD)};
    HTMLFormElement.prototype.submit.call(form);
  })()`);
  await loaded;

  await page.goto(URL);
  await sleep(1500);
  console.log('Lista:', JSON.stringify(await page.eval(`({
    titulo: document.querySelector('h1').textContent.trim(),
    crear: !document.querySelector('[data-create-subject]').hidden,
    grupos: [...document.querySelectorAll('.teacher-subjects__group > h2')].map((h) => h.textContent.trim() + (h.classList.contains('sr-only') ? ' (oculto)' : '')),
    asignaturas: [...document.querySelectorAll('[data-subject-id]')].map((d) => d.querySelector('summary').innerText.replace(/\\n+/g, ' | ').trim()),
  })`)));
  await page.eval(`document.querySelector('[data-subject-id] summary').click()`);
  await sleep(900);
  console.log('Ficha:', JSON.stringify(await page.eval(`(() => {
    const d = document.querySelector('[data-subject-id]');
    return {
      datos: [...d.querySelectorAll('.patient__data > div')].map((x) => x.querySelector('dt').textContent + ': ' + x.querySelector('dd').textContent),
      botones: [...d.querySelectorAll('.subject-item__actions > :not([hidden])')].map((b) => b.textContent.trim()),
      eliminar: !d.querySelector('[data-delete-subject]').hidden,
    };
  })()`)));
  await page.shot('ts-1-lista');

  // --- Crear: errores --------------------------------------------------
  await page.eval(`document.querySelector('[data-create-subject]').click()`);
  await sleep(700);
  console.log('Crear abierto:', await page.eval(`document.activeElement.textContent.trim() + ' | crear oculto: ' + document.querySelector('[data-create-subject]').hidden`));
  await page.eval(`document.querySelector('[data-create-slot] form').requestSubmit()`);
  await sleep(700);
  console.log('Errores:', JSON.stringify(await page.eval(`({
    lista: [...document.querySelectorAll('[data-create-slot] [data-form-error-list] a')].map((a) => a.textContent + ' → ' + a.getAttribute('href')),
    invalidos: document.querySelectorAll('[data-create-slot] [aria-invalid="true"]').length,
    foco: document.activeElement.matches('[data-form-errors]'),
  })`)));
  await page.shot('ts-2-errores');

  // --- Crear de verdad ---------------------------------------------------
  loaded = page.waitLoad();
  await page.eval(`(() => {
    const f = document.querySelector('[data-create-slot] form');
    f.elements.name.value = 'PRUEBA asignatura';
    f.elements.code.value = 'PRU-101';
    f.elements.institution.value = 'Universidad de prueba';
    f.requestSubmit();
  })()`);
  await loaded;
  await sleep(1500);
  console.log('Tras crear:', JSON.stringify(await page.eval(`({
    aviso: document.querySelector('[data-subjects-flash]').innerText.trim(),
    abierta: document.querySelector('details[open][data-subject-id] .subject__name')?.textContent,
    foco: document.activeElement.innerText?.replace(/\\n+/g, ' ').slice(0, 40),
  })`)));
  const id = await page.eval(`[...document.querySelectorAll('[data-subject-id]')].find((d) => d.dataset.subjectName === 'PRUEBA asignatura')?.dataset.subjectId`);
  console.log('ID_PRUEBA=' + id);

  // --- Editar ------------------------------------------------------------
  const sel = `[data-subject-id="${id}"]`;
  await page.eval(`document.querySelector('${sel}').open = true`);
  await sleep(500);
  await page.eval(`document.querySelector('${sel} [data-edit-subject]').click()`);
  await sleep(800);
  console.log('Editar:', JSON.stringify(await page.eval(`(() => {
    const f = document.querySelector('${sel} form.subject-form');
    return { nombre: f.elements.name.value, codigo: f.elements.code.value, foco: document.activeElement.textContent.trim() };
  })()`)));
  await page.shot('ts-3-editar');
  await page.eval(`document.querySelector('${sel} form.subject-form [data-cancel]').click()`);
  await sleep(800);
  console.log('Cancelar:', await page.eval(`!!document.querySelector('${sel} [data-subject-view]') + ' | foco: ' + document.activeElement.textContent.trim()`));
  await page.eval(`document.querySelector('${sel} [data-edit-subject]').click()`);
  await sleep(800);
  loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('${sel} form.subject-form'); f.elements.code.value = 'PRU-202'; f.requestSubmit(); })()`);
  await loaded;
  await sleep(1500);
  console.log('Tras editar:', JSON.stringify(await page.eval(`({
    aviso: document.querySelector('[data-subjects-flash]').innerText.trim(),
    abierta: document.querySelector('details[open][data-subject-id]')?.dataset.subjectName,
    codigo: [...document.querySelectorAll('${sel} .patient__data > div')].find((x) => x.querySelector('dt').textContent === 'Código')?.querySelector('dd').textContent,
  })`)));

  // --- Oscuro, móvil y axe ----------------------------------------------
  await page.scheme('dark');
  await sleep(300);
  await page.shot('ts-4-oscuro');
  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto(URL);
  await sleep(1500);
  await page.eval(`document.querySelector('${sel}').open = true`);
  await sleep(600);
  await page.eval(`document.querySelector('${sel}').scrollIntoView()`);
  await page.shot('ts-5-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.viewport(1280, 900);
  await page.goto(URL);
  await sleep(1500);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  await page.eval(`document.querySelector('${sel}').open = true`);
  await sleep(600);
  await page.eval(`document.querySelector('${sel} [data-edit-subject]').click()`);
  await sleep(800);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(300);
    const r = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 160)), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
  await page.scheme('light');
  await page.eval(`document.querySelector('${sel} form.subject-form [data-cancel]').click()`);
  await sleep(800);

  // --- Eliminar escribiendo el nombre ------------------------------------
  await page.eval(`document.querySelector('${sel} [data-delete-subject]').requestSubmit()`);
  await sleep(500);
  console.log('Ventana:', JSON.stringify(await page.eval(`({
    titulo: document.querySelector('[data-delete-title]').textContent,
    texto: document.querySelector('[data-delete-text]').textContent,
    bloqueado: document.querySelector('[data-delete-dialog] [data-dialog-confirm]').getAttribute('aria-disabled'),
    foco: document.activeElement.id,
  })`)));
  const axeDialog = await page.eval(`axe.run(document.querySelector('[data-delete-dialog]'), { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id))`);
  console.log('axe ventana:', JSON.stringify(axeDialog));
  await page.eval(`(() => { const i = document.querySelector('[data-delete-input]'); i.value = 'prueba'; i.dispatchEvent(new Event('input')); document.querySelector('[data-delete-dialog] [data-dialog-confirm]').click(); })()`);
  await sleep(300);
  console.log('Nombre mal:', await page.eval(`document.querySelector('[data-delete-dialog]').open + ' | ' + document.querySelector('[data-delete-dialog] [data-dialog-confirm]').getAttribute('aria-disabled')`));
  await page.shot('ts-6-eliminar');
  loaded = page.waitLoad();
  await page.eval(`(() => { const i = document.querySelector('[data-delete-input]'); i.value = '  prueba   ASIGNATURA '; i.dispatchEvent(new Event('input')); document.querySelector('[data-delete-dialog] [data-dialog-confirm]').click(); })()`);
  await loaded;
  await sleep(1200);
  console.log('Tras eliminar:', JSON.stringify(await page.eval(`({
    aviso: document.querySelector('main > .alert')?.innerText.trim(),
    sigue: !!document.querySelector('${sel}'),
  })`)));
}
