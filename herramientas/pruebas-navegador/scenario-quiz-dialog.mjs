// Mide los botones "Pregunta N" de la ventana de finalizar del cuestionario
// (para comprobar que quedan alineados) y la captura.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/_preview-quiz.html');
  await page.eval('sessionStorage.clear()');
  await page.goto('/_preview-quiz.html');
  await sleep(500);
  // Marca las tres primeras y responde la 1 y la 2
  for (let i = 0; i < 3; i++) {
    await page.eval(`document.querySelector('[data-quiz-goto="${i}"]').click()`);
    await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-flag]').click()`);
    if (i < 2) await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) .quiz-option__input')?.click()`);
  }
  await page.eval(`document.querySelector('.quiz-nav [data-quiz-finish]').click()`);
  await sleep(500);
  console.log(JSON.stringify(await page.eval(`[...document.querySelectorAll('.quiz-summary__jumps')].map((list) =>
    [...list.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); const li = b.parentElement.getBoundingClientRect();
      return { texto: b.textContent, top: Math.round(r.top), left: Math.round(r.left), ancho: Math.round(r.width), alto: Math.round(r.height), liTop: Math.round(li.top), liAlto: Math.round(li.height), transform: getComputedStyle(b).transform }; }))`)));
  await page.shot('quiz-ventana-alineada');

  // Limpiar respuesta: en la 1 (respondida) se ve; al pulsarlo se borra
  await page.eval(`document.querySelector('[data-quiz-dialog]').close()`);
  await page.eval(`document.querySelector('[data-quiz-goto="0"]').click()`);
  await sleep(200);
  await page.shot('quiz-limpiar-antes');
  const visibleClear = () => page.eval(`!document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-clear]').hidden`);
  console.log('Limpiar visible con respuesta:', await visibleClear());
  await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-clear]').click()`);
  await sleep(200);
  console.log('Tras limpiar:', JSON.stringify(await page.eval(`({
    marcada: !!document.querySelector('[data-quiz-question]:not([hidden]) :checked'),
    limpiarVisible: !document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-clear]').hidden,
    cuadradito: document.querySelector('[data-quiz-goto="0"]').getAttribute('aria-label'),
    foco: document.activeElement.value,
    guardado: JSON.parse(sessionStorage.getItem(document.querySelector('[data-quiz]').dataset.storageKey)).answers,
  })`)));
  // Pregunta abierta: escribir y limpiar
  await page.eval(`document.querySelector('[data-quiz-goto="3"]').click()`);
  await page.eval(`(() => { const area = document.querySelector('[data-quiz-question]:not([hidden]) textarea'); area.value = 'Algo'; area.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  console.log('Limpiar visible en abierta:', await visibleClear());
  await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) [data-quiz-clear]').click()`);
  console.log('Abierta tras limpiar:', JSON.stringify(await page.eval(`document.querySelector('[data-quiz-question]:not([hidden]) textarea').value`)));
}
