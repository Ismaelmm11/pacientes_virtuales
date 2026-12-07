// Prototipo del interruptor día/noche con tinta (prototipos/tema-tinta.html,
// configuración "prototipos" en :8123): estados del interruptor, la mancha a
// mitad de camino y "reducir movimiento".
const URL = 'http://127.0.0.1:8123/prototipos/tema-tinta.html';

export default async function (page, { sleep }) {
  await page.viewport(1280, 800);
  await page.scheme('light');
  await page.goto(URL);
  await page.eval(`localStorage.removeItem('proto-tema')`);
  await page.goto(URL + '?a=1');
  await sleep(800);
  console.log('Al entrar:', await page.eval(`document.getElementById('proto-state').textContent + ' | switch: ' + document.querySelector('[data-theme-switch]').getAttribute('aria-checked')`));
  await page.shot('ink-0-dia');

  // Pulsar: la tinta a cámara lenta para poder verla
  await page.eval(`document.getElementById('proto-slow').checked = false; document.querySelector('[data-theme-switch]').click()`);
  for (const [wait, name] of [[900, 'ink-1'], [500, 'ink-2'], [500, 'ink-3']]) {
    await sleep(wait);
    await page.shot(name);
  }
  await sleep(1400);
  console.log('Tras el cambio:', await page.eval(`document.getElementById('proto-state').textContent + ' | data-theme=' + document.documentElement.dataset.theme + ' | switch: ' + document.querySelector('[data-theme-switch]').getAttribute('aria-checked')`));
  await page.shot('ink-4-noche');

  // Volver a día (velocidad normal)
  await page.eval(`document.getElementById('proto-slow').checked = true; document.querySelector('[data-theme-switch]').click()`);
  await sleep(300);
  await page.shot('ink-5-vuelta');
  await sleep(900);

  // Recordar la elección al recargar
  await page.goto(URL + '?b=1');
  await sleep(600);
  console.log('Al recargar:', await page.eval(`document.getElementById('proto-state').textContent`));

  // Reducir movimiento: cambio instantáneo
  await page.scheme('light', 'reduce');
  await page.goto(URL + '?c=1');
  await sleep(500);
  await page.eval(`document.querySelector('[data-theme-switch]').click()`);
  await sleep(50);
  console.log('Reducido:', await page.eval(`document.documentElement.dataset.theme + ' | animaciones: ' + document.getAnimations().length`));

  // Accesibilidad del interruptor
  await page.scheme('light', 'no-preference');
  await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
  for (const theme of ['light', 'dark']) {
    await page.eval(`document.documentElement.dataset.theme = '${theme}'`);
    await sleep(700);
    console.log(`axe (${theme}):`, JSON.stringify(await page.eval(`axe.run(document.querySelector('.app-header'), { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 120)))`)));
  }
  await page.eval(`localStorage.removeItem('proto-tema')`);
}
