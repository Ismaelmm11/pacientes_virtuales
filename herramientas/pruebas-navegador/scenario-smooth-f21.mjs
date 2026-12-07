// F-21 (02/12): movimiento suave en el formulario de paciente, los avisos de
// Mis pacientes, el cuestionario del alumno (copia _preview-quiz.html), las
// gráficas de resultados, el chat (copia _preview-chat-0.html) y el registro.
// En cada caso: que a mitad hay animación (altura a medias), cómo queda al
// final, el foco, "reducir movimiento" (al instante) y errores JS. No guarda
// nada (el formulario no se envía).
const t = (ms) => new Promise((r) => setTimeout(r, ms));
const mid = (sel) => `(() => { const e = document.querySelector('${sel}'); return e ? { alto: Math.round(e.getBoundingClientRect().height), animando: e.style.height !== '' || e.style.opacity !== '', oculto: e.hidden } : null; })()`;

async function login(page, sleep, email) {
  await page.goto('/login');
  await sleep(400);
  if (await page.eval(`location.pathname !== '/login'`)) {
    const out = page.waitLoad();
    await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
    await out;
    await sleep(400);
    await page.goto('/login');
    await sleep(400);
  }
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.email.value = ${JSON.stringify(email)}; f.password.value = 'password'; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(800);
}

async function patientForm(page, sleep, label) {
  await page.goto('/profesor/pacientes/crear/basico?f=' + label);
  await sleep(1500);
  const log = (...a) => console.log(`  [${label}]`, ...a);

  // Acompañante
  await page.eval(`document.querySelector('[data-attendee][value=companion]').click()`);
  await t(120);
  log('acompañante a mitad:', JSON.stringify(await page.eval(mid('[data-companion-fields]'))));
  await sleep(500);
  log('acompañante al final:', JSON.stringify(await page.eval(`(() => { const e = document.querySelector('[data-companion-fields]'); return { oculto: e.hidden, estilo: e.getAttribute('style') ?? '', alto: Math.round(e.getBoundingClientRect().height), activos: [...e.querySelectorAll('input,select,textarea')].every((c) => !c.disabled) }; })()`)));
  await page.eval(`document.querySelector('[data-attendee][value=patient]').click()`);
  await sleep(500);
  log('acompañante quitado:', JSON.stringify(await page.eval(`(() => { const e = document.querySelector('[data-companion-fields]'); return { oculto: e.hidden, estilo: e.getAttribute('style') ?? '', desactivados: [...e.querySelectorAll('input,select,textarea')].every((c) => c.disabled) }; })()`)));

  // Listas: añadir y quitar un síntoma
  const symptoms = `document.querySelector('[data-list=symptoms]')`;
  const before = await page.eval(`${symptoms}.querySelectorAll('[data-list-item]').length`);
  await page.eval(`${symptoms}.querySelector('[data-list-add]').click()`);
  await t(120);
  log('fila nueva a mitad:', JSON.stringify(await page.eval(`(() => { const items = ${symptoms}.querySelectorAll('[data-list-item]'); const e = items[items.length - 1]; return { filas: items.length, alto: Math.round(e.getBoundingClientRect().height), animando: e.style.height !== '', foco: document.activeElement.closest('[data-list-item]') === e }; })()`)));
  await sleep(500);
  // "Miente" en la fila nueva
  await page.eval(`(() => { const items = ${symptoms}.querySelectorAll('[data-list-item]'); const s = items[items.length - 1].querySelector('[data-reveal-select]'); s.value = 'miente'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await t(120);
  log('"miente" a mitad:', JSON.stringify(await page.eval(`(() => { const items = ${symptoms}.querySelectorAll('[data-list-item]'); const e = items[items.length - 1].querySelector('[data-lie-field]'); return { oculto: e.hidden, animando: e.style.height !== '' }; })()`)));
  await sleep(500);
  await page.eval(`(() => { const items = ${symptoms}.querySelectorAll('[data-list-item]'); items[items.length - 1].querySelector('[data-list-remove]').click(); })()`);
  await t(120);
  log('quitar a mitad:', JSON.stringify(await page.eval(`({ filas: ${symptoms}.querySelectorAll('[data-list-item]').length, saliendo: ${symptoms}.querySelectorAll('[data-leaving]').length, foco: document.activeElement.tagName + '.' + document.activeElement.name })`)));
  await sleep(500);
  log('quitar al final:', JSON.stringify(await page.eval(`({ filas: ${symptoms}.querySelectorAll('[data-list-item]').length, antes: ${before}, numeros: [...${symptoms}.querySelectorAll('[data-list-number]')].map((e) => e.textContent).join(',') })`)));

  // Rasgos: escribir mi propio texto
  await page.eval(`document.querySelector('[data-trait-toggle]').click()`);
  await t(120);
  log('texto propio a mitad:', JSON.stringify(await page.eval(mid('[data-trait-text]'))));
  await sleep(500);
  log('texto propio al final:', JSON.stringify(await page.eval(`(() => { const b = document.querySelector('[data-trait-text]'); return { propio: !b.querySelector('[data-trait-custom]').hidden, auto: !b.querySelector('[data-trait-auto-box]').hidden, foco: document.activeElement.tagName, estilo: b.getAttribute('style') ?? '' }; })()`)));

  // Configuración extra
  await page.eval(`document.querySelector('#section-extra > summary').click()`);
  await t(120);
  log('extra a mitad:', JSON.stringify(await page.eval(mid('#section-extra .form-section__body')) ), 'abierto:', await page.eval(`document.querySelector('#section-extra').open`));
  await sleep(500);
  await page.eval(`document.querySelector('#section-extra > summary').click()`);
  await sleep(500);
  log('extra cerrado:', await page.eval(`!document.querySelector('#section-extra').open && (document.querySelector('#section-extra .form-section__body').getAttribute('style') ?? '') === ''`));
}

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await login(page, sleep, 'profesor1@test.com');

  console.log('Formulario de paciente:');
  await patientForm(page, sleep, 'normal');
  await page.shot('f21-form');
  await page.scheme('light', 'reduce');
  await patientForm(page, sleep, 'reducido');
  await page.scheme('light', 'no-preference');

  console.log('Mis pacientes, aviso tras recargar:');
  await page.goto('/profesor/pacientes');
  await sleep(600);
  await page.eval(`sessionStorage.setItem('simulai-teacher-flash', JSON.stringify({ text: 'Prueba de aviso', intent: 'success', patientId: 26 }))`);
  await page.goto('/profesor/pacientes?f=1');
  await t(1150);
  console.log('  aviso:', JSON.stringify(await page.eval(`(() => { const b = document.querySelector('[data-teacher-flash]'); return { texto: b.innerText.trim(), alto: Math.round(b.getBoundingClientRect().height) }; })()`)));

  console.log('Gráficas, "Ver los datos":');
  await page.goto('/profesor/resultados/paciente/26');
  await sleep(1200);
  const hasCharts = await page.eval(`document.querySelectorAll('details.chart__data').length`);
  if (hasCharts) {
    await page.eval(`(() => { const d = document.querySelector('details.chart__data'); d.closest('[hidden]')?.removeAttribute('hidden'); d.scrollIntoView(); d.querySelector('summary').click(); })()`);
    await t(120);
    console.log('  a mitad:', JSON.stringify(await page.eval(mid('details.chart__data .chart__data-body'))));
    await sleep(500);
    console.log('  al final:', await page.eval(`document.querySelector('details.chart__data').open`), JSON.stringify(await page.eval(mid('details.chart__data .chart__data-body'))));
  } else console.log('  (este paciente no tiene gráficas)');

  console.log('Cuestionario del alumno (copia):');
  await page.goto('/_preview-quiz.html');
  await page.eval(`sessionStorage.clear()`);
  await page.goto('/_preview-quiz.html?f=1');
  await sleep(1200);
  await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-input]').click()`);
  await t(120);
  console.log('  "Limpiar" a mitad:', JSON.stringify(await page.eval(mid('[data-quiz-question]:not([hidden]) [data-quiz-clear]'))));
  await sleep(500);
  await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-next]').click()`);
  await t(120);
  console.log('  cambio de pregunta a mitad:', JSON.stringify(await page.eval(`(() => { const box = document.querySelector('[data-quiz-question]').parentElement; const q = document.querySelector('[data-quiz-question]:not([hidden])'); return { caja: box.style.height !== '', pregunta: q.dataset.questionId, foco: document.activeElement.className }; })()`)));
  await sleep(500);
  await page.eval(`sessionStorage.clear()`);

  console.log('Chat (copia): error al enviar (la copia no tiene sesión):');
  await page.goto('/_preview-chat-0.html');
  await sleep(1200);
  await page.eval(`(() => { const i = document.querySelector('[data-composer-input]'); i.value = 'Hola'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-composer-send]').click(); })()`);
  let shown = false;
  for (let i = 0; i < 40 && !shown; i++) {
    await t(100);
    shown = await page.eval(`!document.querySelector('[data-consult-error]').hidden`);
  }
  await t(100);
  console.log('  error a mitad:', JSON.stringify(await page.eval(mid('[data-consult-error]'))));
  await sleep(500);
  console.log('  error al final:', JSON.stringify(await page.eval(mid('[data-consult-error]'))), await page.eval(`document.querySelector('[data-consult-error-text]').textContent.slice(0, 50)`));

  console.log('Registro: aviso en vivo de la contraseña:');
  // El registro solo se ve sin sesión
  await page.goto('/profesor/dashboard');
  await sleep(600);
  const out = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
  await out;
  await sleep(500);
  await page.goto('/registro/TOKEN-REGISTRO-ISMAEL');
  await sleep(1500);
  await page.eval(`(() => { const p = document.querySelector('[data-password="password"]'); p.focus(); p.value = 'abc'; p.dispatchEvent(new Event('input', { bubbles: true })); p.blur(); p.dispatchEvent(new Event('blur')); p.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); })()`);
  await t(120);
  console.log('  aviso a mitad:', JSON.stringify(await page.eval(mid('[data-password-live]'))));
  await sleep(500);
  console.log('  aviso al final:', await page.eval(`document.querySelector('[data-password-live]').textContent`));
  await page.eval(`(() => { const p = document.querySelector('[data-password="password"]'); p.value = 'abcdefghij'; p.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(500);
  console.log('  corregido:', JSON.stringify(await page.eval(mid('[data-password-live]'))));
}
