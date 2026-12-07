// Cuestionario del profesor con sesión real (profesor1@test.com) sobre un
// paciente sin preguntas (QUIZ_ID, por defecto 29): añadir con errores,
// añadir de los tres tipos, editar, cancelar, ajustes, borrar, temas, 320 px
// y axe. Deja preguntas creadas: limpiar después desde tinker (README).
const EMAIL = 'profesor1@test.com';
const PASSWORD = process.env.TEST_PASSWORD ?? 'password';
const ID = process.env.QUIZ_ID ?? '29';
const URL = `/profesor/pacientes/${ID}/test`;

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

  const submit = async (selector) => {
    const done = page.waitLoad();
    await page.eval(`document.querySelector(${JSON.stringify(selector)}).requestSubmit()`);
    await done;
    await sleep(900);
  };
  const state = () => page.eval(`({
    url: location.pathname + location.search,
    aviso: document.querySelector('main > .alert')?.innerText.trim(),
    resumen: document.querySelector('.quiz-settings__text')?.textContent.trim(),
    puntos: document.querySelector('.quiz-settings__points')?.textContent.trim(),
    total: document.querySelector('.quiz-list__count')?.textContent.trim(),
    foco: (document.activeElement.textContent || document.activeElement.id).trim().slice(0, 40),
  })`);

  // --- Vacío -------------------------------------------------------------
  await page.goto(URL);
  await sleep(900);
  await page.shot('tqr-1-vacio');
  console.log('Vacío:', JSON.stringify(await page.eval(`({
    vacio: !document.querySelector('[data-quiz-empty]').hidden,
    anadir: document.querySelector('[data-add-question]').textContent.trim(),
    cambiar: !document.querySelector('[data-open-settings]').hidden,
  })`)));

  // --- Añadir vacía: errores del servidor ---------------------------------
  await page.eval(`document.querySelector('[data-add-question]').click()`);
  await sleep(700);
  console.log('Formulario nuevo:', JSON.stringify(await page.eval(`({
    abierto: !!document.querySelector('#nueva-pregunta [data-question-form]'),
    foco: document.activeElement.textContent.trim(),
    vacioOculto: document.querySelector('[data-quiz-empty]').hidden,
    anadirOculto: document.querySelector('[data-add-question]').hidden,
  })`)));
  await submit('#nueva-pregunta [data-question-form]');
  console.log('Errores:', JSON.stringify(await page.eval(`({
    abierto: !!document.querySelector('#nueva-pregunta [data-question-form]'),
    errores: [...document.querySelectorAll('.question-form__error-list li')].map((li) => li.textContent.trim() + ' → ' + (li.querySelector('a')?.getAttribute('href') ?? '')),
    foco: document.activeElement.matches('[data-form-errors]'),
  })`)));
  await page.shot('tqr-2-errores');

  // --- Opción múltiple ---------------------------------------------------
  await page.eval(`(() => {
    const f = document.querySelector('#nueva-pregunta [data-question-form]');
    const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    set(f.querySelector('[name=question_text]'), '¿Cuál es el diagnóstico más probable?');
    const texts = f.querySelectorAll('[data-option-text]');
    set(texts[0], 'EPOC');
    set(texts[1], 'Cáncer de pulmón');
    f.querySelector('[data-add-option]').click();
  })()`);
  await sleep(500);
  await page.eval(`(() => {
    const f = document.querySelector('#nueva-pregunta [data-question-form]');
    const texts = f.querySelectorAll('[data-option-text]');
    texts[2].value = 'Neumonía'; texts[2].dispatchEvent(new Event('input', { bubbles: true }));
    f.querySelectorAll('[data-option-correct]')[1].click();
    f.querySelector('[name=feedback_incorrect]').value = 'Fíjate en el humo y la pérdida de peso.';
  })()`);
  await page.shot('tqr-3-relleno');
  await submit('#nueva-pregunta [data-question-form]');
  console.log('Tras añadir MC:', JSON.stringify(await state()));

  // --- Verdadero o falso y abierta ----------------------------------------
  for (const [type, text, extra] of [
    ['TRUE_FALSE', 'El paciente fuma.', `f.querySelector('#qnew-tf-true').click();`],
    ['OPEN_ENDED', '¿Qué pruebas pedirías y por qué?', ''],
  ]) {
    await page.eval(`document.querySelector('[data-add-question]').click()`);
    await sleep(700);
    await page.eval(`(() => {
      const f = document.querySelector('#nueva-pregunta [data-question-form]');
      f.querySelector('[data-question-type][value=${type}]').click();
      f.querySelector('[name=question_text]').value = ${JSON.stringify(text)};
      ${extra}
    })()`);
    await sleep(700);
    await submit('#nueva-pregunta [data-question-form]');
  }
  console.log('Tras añadir TF y abierta:', JSON.stringify(await state()));
  await page.shot('tqr-4-lista');

  // --- Editar: cancelar y guardar ----------------------------------------
  await page.eval(`document.querySelector('[data-question] [data-edit]').click()`);
  await sleep(700);
  console.log('Editar:', JSON.stringify(await page.eval(`(() => {
    const f = document.querySelector('[data-question] [data-question-form]');
    return {
      titulo: f.querySelector('[data-form-title]').textContent,
      opciones: [...f.querySelectorAll('[data-option-text]')].map((i) => i.value),
      correcta: f.querySelector('[data-option-correct]:checked')?.value,
      quitarVisible: [...f.querySelectorAll('[data-remove-option]')].filter((b) => !b.hidden).length,
      explicacionAbierta: f.querySelector('details').open,
      foco: document.activeElement.textContent,
    };
  })()`)));
  await page.eval(`document.querySelector('[data-question] [data-cancel]').click()`);
  await sleep(700);
  console.log('Cancelar:', JSON.stringify(await page.eval(`({ tarjeta: !!document.querySelector('[data-question] .question'), foco: document.activeElement.textContent.trim(), anadir: !document.querySelector('[data-add-question]').hidden })`)));
  await page.eval(`document.querySelector('[data-question] [data-edit]').click()`);
  await sleep(700);
  await page.eval(`(() => {
    const f = document.querySelector('[data-question] [data-question-form]');
    f.querySelector('[name=question_text]').value = '¿Cuál es el diagnóstico más probable? (editada)';
    // Quitar la opción correcta y marcar otra
    f.querySelectorAll('[data-remove-option]')[2].click();
  })()`);
  await sleep(600);
  await page.eval(`document.querySelector('[data-question] [data-question-form] [data-option-correct]').click()`);
  await submit('[data-question] [data-question-form]');
  console.log('Tras editar:', JSON.stringify(await state()));
  console.log('Primera tarjeta:', await page.eval(`document.querySelector('[data-question] .question').innerText.replace(/\\s+/g, ' ').slice(0, 160)`));

  // --- Ajustes -------------------------------------------------------------
  await page.eval(`document.querySelector('[data-open-settings]').click()`);
  await sleep(500);
  await page.eval(`document.querySelector('[name=randomize_questions][value="1"]').click()`);
  await sleep(600);
  const setCount = (n) => page.eval(`new Promise((resolve) => {
    const i = document.querySelector('#questions_per_test');
    i.value = '${n}'; i.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(() => resolve(document.querySelector('[data-settings-error]').hidden
      ? 'OK: ' + document.querySelector('[data-settings-preview]').textContent
      : 'ERROR: ' + document.querySelector('[data-settings-error-text]').textContent), 700);
  })`);
  for (const n of [3, 5, 2]) console.log(`Ajustes ${n}:`, await setCount(n));
  await page.eval(`document.querySelector('[name=randomize_order][value="1"]').click()`);
  await page.shot('tqr-5-ajustes');
  await submit('[data-settings-form]');
  console.log('Tras ajustes:', JSON.stringify(await state()));

  // --- Borrar la última ----------------------------------------------------
  await page.eval(`[...document.querySelectorAll('[data-delete-form] button')].at(-1).click()`);
  await sleep(500);
  console.log('Confirmar borrado:', await page.eval(`document.querySelector('[data-delete-dialog] .dialog__text').textContent`));
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('[data-delete-dialog] [data-dialog-confirm]').click()`);
  await loaded;
  await sleep(900);
  console.log('Tras borrar:', JSON.stringify(await state()));

  // --- Oscuro, móvil y axe -------------------------------------------------
  await page.eval(`document.querySelector('[data-question] [data-edit]').click()`);
  await sleep(700);
  await page.scheme('dark');
  await sleep(300);
  await page.shot('tqr-6-oscuro');
  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto(URL);
  await sleep(900);
  await page.shot('tqr-7-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.eval(`document.querySelector('[data-question] [data-edit]').click()`);
  await sleep(700);
  console.log('Desborde editando:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.shot('tqr-8-movil-editar');

  await page.viewport(1280, 900);
  await page.goto(URL);
  await sleep(900);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  await page.eval(`document.querySelector('[data-question] [data-edit]').click()`);
  await sleep(700);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(300);
    const r = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 160)), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
  await page.eval(`document.querySelector('[data-open-settings]').click()`);
  await sleep(500);
  console.log('axe ventana:', JSON.stringify(await page.eval(`axe.run(document.querySelector('[data-settings-dialog]'), { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')))`)));
}
