// Cuestionario sobre la copia de preview-quiz.php (6 preguntas inventadas de
// los tres tipos): responder, marcar, columna, guardado al recargar, ventana
// de finalizar, móvil a 320 px, sin JavaScript y axe-core.

const STATE = `({
  actual: document.querySelector('[data-quiz-question]:not([hidden]) .quiz-question__count')?.textContent.trim(),
  cuadraditos: [...document.querySelectorAll('[data-quiz-goto]')].map((b) => b.getAttribute('aria-label')),
  foco: document.activeElement?.textContent?.trim().slice(0, 40),
})`;

const click = (selector) => `document.querySelector(${JSON.stringify(selector)}).click()`;
const visible = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.offsetParent !== null).click()`;

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/_preview-quiz.html');
  await page.eval('sessionStorage.clear()');
  await page.goto('/_preview-quiz.html');
  await sleep(800);
  await page.shot('quiz-1-inicio');

  console.log('Sin secretos en el HTML:', !(await page.eval(`document.documentElement.outerHTML.includes('SECRETA')`)));

  // Responder la 1, marcar la 2 sin responder, responder la 3 y marcarla
  await page.eval(click('[data-quiz-question]:not([hidden]) .quiz-option__input'));
  await page.eval(visible('[data-quiz-next]'));
  await page.eval(visible('[data-quiz-flag]'));
  await page.eval(visible('[data-quiz-next]'));
  await page.eval(click('[data-quiz-question]:not([hidden]) .quiz-option__input'));
  await page.eval(visible('[data-quiz-flag]'));
  await sleep(300);
  await page.shot('quiz-2-marcada');
  console.log('Estado tras responder y marcar:', JSON.stringify(await page.eval(STATE)));

  // Recargar: lo guardado vuelve
  await page.goto('/_preview-quiz.html');
  await sleep(600);
  console.log('Tras recargar:', JSON.stringify(await page.eval(STATE)));

  // Pregunta abierta y última pregunta
  await page.eval(click('[data-quiz-goto="3"]'));
  await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) textarea').value = 'Fuma, sedentario.'; document.querySelector('[data-quiz-question]:not([hidden]) textarea').dispatchEvent(new Event('input', { bubbles: true }))`);
  await sleep(200);
  await page.shot('quiz-3-abierta');
  await page.eval(click('[data-quiz-goto="5"]'));
  await sleep(200);
  await page.shot('quiz-4-ultima');

  // Ventana de finalizar
  await page.eval(visible('[data-quiz-finish]'));
  await sleep(500);
  await page.shot('quiz-5-finalizar');
  console.log('Resumen:', await page.eval(`document.querySelector('[data-quiz-summary]').innerText.replace(/\\s+/g, ' ')`));
  // Ir a una sin responder desde la ventana
  await page.eval(`document.querySelector('.quiz-summary__jumps button').click()`);
  await sleep(300);
  console.log('Tras saltar desde la ventana:', JSON.stringify(await page.eval(STATE)));

  // Oscuro
  await page.scheme('dark');
  await sleep(300);
  await page.shot('quiz-6-oscuro');

  // axe
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(300);
    for (const state of ['pregunta', 'ventana']) {
      if (state === 'ventana') { await page.eval(visible('[data-quiz-finish]')); await sleep(400); }
      const r = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
        .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.impact + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ')), revisar: r.incomplete.map((v) => v.id + '(' + v.nodes.length + ')') }))`);
      console.log(`axe (${scheme}, ${state}):`, JSON.stringify(r));
      if (state === 'ventana') await page.eval(`document.querySelector('[data-quiz-dialog]').close()`);
    }
  }

  // Móvil a 320 px, claro: plegada y desplegada
  await page.viewport(320, 700, true);
  await page.scheme('light');
  await page.goto('/_preview-quiz.html');
  await sleep(600);
  await page.shot('quiz-7-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.eval(click('[data-quiz-nav-toggle]'));
  await sleep(500);
  await page.shot('quiz-8-movil-panel');
  await page.eval(click('[data-quiz-goto="5"]'));
  await sleep(400);
  await page.shot('quiz-9-movil-ultima');

  // Sin JavaScript: todas seguidas y el botón de enviar
  await page.viewport(1280, 900);
  await page.send('Emulation.setScriptExecutionDisabled', { value: true });
  await page.goto('/_preview-quiz.html');
  await sleep(500);
  await page.shot('quiz-10-sin-js');
  await page.send('Emulation.setScriptExecutionDisabled', { value: false });
}
