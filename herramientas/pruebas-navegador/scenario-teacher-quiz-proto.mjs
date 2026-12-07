// Prototipo del cuestionario del profesor (prototipos/cuestionario-profesor.html,
// servido por la configuración "prototipos" en :8123): editar, añadir con
// errores, ajustes con su frase y su comprobación, borrar, temas, móvil y axe.
const URL = 'http://127.0.0.1:8123/prototipos/cuestionario-profesor.html';

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto(URL);
  await sleep(500);
  await page.shot('tq-1-lista');
  console.log('Resumen:', await page.eval(`document.querySelector('#settings-summary').textContent + ' | ' + document.querySelector('#settings-points').textContent`));

  // Editar la pregunta 1 en el sitio
  await page.eval(`document.querySelectorAll('.question__actions .btn')[0].click()`);
  await sleep(500);
  console.log('Editar:', JSON.stringify(await page.eval(`({
    foco: document.activeElement.textContent,
    opciones: [...document.querySelectorAll('.question-form [name="options[]"]')].map((i) => i.value),
    correcta: document.querySelector('.question-form .option-row input[type=radio]:checked')?.closest('li').querySelector('[name="options[]"]').value,
    explicacionAbierta: document.querySelector('.question-form details').open,
    anadirOculto: document.querySelector('#add-question').hidden,
  })`)));
  await page.shot('tq-2-editar');
  await page.eval(`document.querySelector('.question-form [data-cancel]').click()`);

  // Añadir vacía: errores
  await page.eval(`document.querySelector('#add-question').click()`);
  await sleep(700);
  await page.eval(`document.querySelector('.question-form').requestSubmit()`);
  await sleep(700);
  console.log('Errores:', JSON.stringify(await page.eval(`[...document.querySelectorAll('[data-form-error-list] a')].map((a) => a.textContent)`)));
  await page.shot('tq-3-errores');
  // Verdadero o falso
  await page.eval(`(() => {
    const f = document.querySelector('.question-form');
    f.querySelector('[name^=question_type][value=TRUE_FALSE]').click();
    f.querySelector('[name=question_text]').value = 'La paciente fuma.';
    f.querySelector('[name^=tf_answer][value=false]').click();
    f.requestSubmit();
  })()`);
  await sleep(700);
  console.log('Tras añadir:', await page.eval(`document.querySelector('#list-count').textContent + ' | foco: ' + document.activeElement.textContent.trim()`));

  // Ajustes
  await page.eval(`document.querySelector('#open-settings').click()`);
  await sleep(700);
  await page.shot('tq-4-ajustes');
  const set = async (n) => page.eval(`new Promise((resolve) => { const i = document.querySelector('#questions_per_test'); i.value = '${n}'; i.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => resolve(document.querySelector('#settings-error').hidden ? 'OK: ' + document.querySelector('#settings-preview').textContent : 'ERROR: ' + document.querySelector('#settings-error-text').textContent), 700); })`);
  for (const n of [5, 7, 9, 1, '']) console.log(`Ajustes ${n}:`, await set(n));
  await set(5);
  await page.eval(`document.querySelector('#settings-form').requestSubmit()`);
  await sleep(700);
  console.log('Guardado:', await page.eval(`document.querySelector('#settings-summary').textContent + ' | ' + document.querySelector('#settings-points').textContent + ' | foco: ' + document.activeElement.id`));

  // Borrar
  await page.eval(`document.querySelectorAll('.question__actions .btn')[1].click()`);
  await sleep(700);
  await page.shot('tq-5-borrar');
  await page.eval(`document.querySelector('#delete-confirm').click()`);
  await sleep(700);
  console.log('Tras borrar:', await page.eval(`document.querySelector('#list-count').textContent + ' | foco: ' + document.activeElement.textContent.trim()`));

  // Animaciones: cambiar de tipo anima la altura y no deja estilos sueltos
  await page.eval(`document.querySelectorAll('[data-edit]')[0].click()`);
  await sleep(700);
  console.log('Cambio de tipo:', JSON.stringify(await page.eval(`new Promise((resolve) => {
    const f = document.querySelector('.question-form');
    const h0 = f.offsetHeight;
    f.querySelector('[name^=question_type][value=OPEN_ENDED]').click();
    const samples = [];
    const t0 = performance.now();
    (function tick() {
      samples.push(Math.round(f.offsetHeight));
      if (performance.now() - t0 < 700) requestAnimationFrame(tick);
      else resolve({ antes: h0, despues: f.offsetHeight, intermedias: new Set(samples).size, estilosSueltos: f.getAttribute('style') || '', opcionesOcultas: f.querySelector('[data-when=MULTIPLE_CHOICE]').hidden });
    })();
  })`)));
  // Plegable y añadir/quitar opción
  console.log('Opciones:', JSON.stringify(await page.eval(`new Promise((resolve) => {
    const f = document.querySelector('.question-form');
    f.querySelector('[name^=question_type][value=MULTIPLE_CHOICE]').click();
    setTimeout(() => {
      f.querySelector('[data-add-option]').click();
      setTimeout(() => {
        const rows = f.querySelectorAll('[data-options] li');
        rows[rows.length - 1].querySelector('[data-remove-option]').click();
        setTimeout(() => resolve({ filas: f.querySelectorAll('[data-options] li').length, estilos: [...f.querySelectorAll('[style]')].map((n) => n.className + ':' + n.getAttribute('style')) }), 700);
      }, 700);
    }, 700);
  })`)));
  await page.eval(`document.querySelector('.question-form [data-cancel]').click()`);
  await sleep(700);
  console.log('Tras cancelar, estilos sueltos:', await page.eval(`JSON.stringify([...document.querySelectorAll('main [style]')].map((n) => n.tagName + '.' + n.className + ':' + n.getAttribute('style')))`));

  // Movimiento reducido: todo instantáneo
  await page.scheme('light', 'reduce');
  await page.goto(URL);
  await sleep(300);
  console.log('Reducido:', JSON.stringify(await page.eval(`(() => {
    document.querySelectorAll('[data-edit]')[0].click();
    const f = document.querySelector('.question-form');
    f.querySelector('[name^=question_type][value=OPEN_ENDED]').click();
    return { formAbierto: !!f, opcionesOcultas: f.querySelector('[data-when=MULTIPLE_CHOICE]').hidden, estilo: f.getAttribute('style') };
  })()`)));
  await page.scheme('light', 'no-preference');

  // Oscuro y móvil
  await page.scheme('dark');
  await sleep(700);
  await page.shot('tq-6-oscuro');
  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto(URL);
  await sleep(500);
  await page.shot('tq-7-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.eval(`document.querySelectorAll('.question__actions .btn')[0].click()`);
  await sleep(700);
  await page.shot('tq-8-movil-editar');
  console.log('Desborde editando a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));

  // axe, con el formulario abierto y con la ventana de ajustes
  await page.viewport(1280, 900);
  await page.goto(URL);
  await sleep(500);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  await page.eval(`document.querySelectorAll('.question__actions .btn')[0].click()`);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(700);
    const r = await page.eval(`axe.run(document, { exclude: ['.proto'], runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 160)), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
  await page.eval(`document.querySelector('.question-form [data-cancel]').click(); document.querySelector('#open-settings').click()`);
  await sleep(700);
  const r = await page.eval(`axe.run(document.querySelector('#settings-dialog'), { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')))`);
  console.log('axe ventana (dark):', JSON.stringify(r));
}
