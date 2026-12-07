// Páginas de error propias y envío del cuestionario que falla.
//
// 1. Cuestionario (copia sin sesión): se responde la 1 y se deja en blanco
//    la abierta. Al confirmar, la abierta no se envía. El servidor rechaza
//    el envío (419, no hay sesión detrás) → sale la página 419 propia → al
//    volver al cuestionario, las respuestas siguen ahí.
// 2. 404 y 405 (4xx) reales, en claro, oscuro y 320 px.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');

  // --- 1. Envío que falla ----------------------------------------------
  await page.goto('/_preview-quiz.html');
  await page.eval('sessionStorage.clear()');
  await page.goto('/_preview-quiz.html');
  await sleep(400);
  await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) .quiz-option__input').click()`);
  await page.eval(`document.querySelector('.quiz-nav [data-quiz-finish]').click()`);
  await sleep(300);
  // Qué se enviaría: se mira justo después de confirmar, antes de salir
  const sent = await page.eval(`new Promise((resolve) => {
    const form = document.querySelector('[data-quiz-form]');
    document.addEventListener('submit', () => resolve([...new FormData(form).keys()].filter((k) => k.startsWith('answers'))), { capture: true, once: true });
    document.querySelector('[data-quiz-confirm]').click();
  })`);
  console.log('Campos enviados (la abierta en blanco no debe estar):', JSON.stringify(sent));
  const loaded = page.waitLoad();
  await loaded.catch(() => {});
  await sleep(2500);
  console.log('Tras enviar:', JSON.stringify(await page.eval(`({ titulo: document.title, h1: document.querySelector('h1')?.textContent.trim() })`)));
  await page.shot('error-419');

  await page.goto('/_preview-quiz.html');
  await sleep(500);
  console.log('Al volver al cuestionario:', JSON.stringify(await page.eval(`({
    primera: [...document.querySelectorAll('[data-quiz-goto]')][0].getAttribute('aria-label'),
    guardado: JSON.parse(sessionStorage.getItem(document.querySelector('[data-quiz]').dataset.storageKey)),
    abiertaActiva: !document.querySelector('textarea[data-quiz-input]').disabled,
  })`)));

  // --- 2. 404 y 405 reales ---------------------------------------------
  for (const [path, name] of [['/esta-pagina-no-existe', '404'], ['/simulacion/enviar', '405']]) {
    await page.goto(path);
    await sleep(500);
    console.log(`${name}:`, JSON.stringify(await page.eval(`({ titulo: document.title, h1: document.querySelector('h1')?.innerText.trim(), boton: document.querySelector('.btn')?.getAttribute('href') })`)));
    await page.shot(`error-${name}`);
  }

  await page.scheme('dark');
  await page.goto('/esta-pagina-no-existe');
  await sleep(400);
  await page.shot('error-404-oscuro');

  await page.viewport(320, 640, true);
  await page.scheme('light');
  await page.goto('/esta-pagina-no-existe');
  await sleep(400);
  await page.shot('error-404-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));

  // axe
  await page.viewport(1280, 900);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(300);
    const r = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe 404 (${scheme}):`, JSON.stringify(r));
  }
}
