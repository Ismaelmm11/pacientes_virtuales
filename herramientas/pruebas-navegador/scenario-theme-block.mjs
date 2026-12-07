// "Se bloquea al cambiar de tema" (Ismael, 02/12). En /login (sin sesión):
// a mitad de la tinta los clics, la rueda y el teclado no hacen nada (Ismael
// lo deja así, E-23); al terminar todo responde y otro cambio no congela la
// pestaña (E-20). Además, alto contraste y la página "Próximamente" del modo
// avanzado (con profesor1). Deja el tema como estaba.
const click = async (page, [x, y]) => {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
};
const center = (sel) => `(() => { const b = document.querySelector('${sel}').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`;
const inInk = `document.documentElement.matches(':active-view-transition')`;

export default async function (page, { sleep }) {
  await page.viewport(1280, 800);
  await page.scheme('light');
  await page.goto('/login');
  await page.eval(`localStorage.removeItem('simulai-theme')`);
  await page.goto('/login?a=1');
  await sleep(3500);

  // Clic a mitad de la tinta: no hace nada y la tinta sigue (Ismael lo
  // deja así, E-23)
  const remember = await page.eval(center('[name=remember]'));
  const swAt = await page.eval(center('[data-theme-switch]'));
  await click(page, swAt);
  await sleep(500);
  console.log('Tinta en marcha:', await page.eval(inInk));
  await click(page, remember);
  await click(page, swAt);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 400, deltaX: 0, deltaY: 100 });
  await sleep(200);
  console.log('Clics a mitad:', JSON.stringify(await page.eval(`({ tinta: ${inInk}, casilla: document.querySelector('[name=remember]').checked, tema: document.documentElement.dataset.theme })`)));

  // Teclado sobre el interruptor con la tinta en marcha: se ignora
  await page.eval(`document.querySelector('[data-theme-switch]').focus()`);
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(200);
  console.log('Enter a mitad:', JSON.stringify(await page.eval(`({ tinta: ${inInk}, tema: document.documentElement.dataset.theme })`)));

  // Al terminar: todo responde y otro cambio NO congela la pestaña (E-20)
  await sleep(2500);
  await click(page, remember);
  await sleep(100);
  await click(page, swAt);
  await sleep(500);
  const alive = await Promise.race([
    page.eval(`({ tinta: ${inInk}, casilla: document.querySelector('[name=remember]').checked, tema: document.documentElement.dataset.theme })`),
    sleep(4000).then(() => 'CONGELADA'),
  ]);
  console.log('Después:', JSON.stringify(alive));
  await sleep(2800);

  // Alto contraste: el sol / la luna se ve en su lado
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'dark' }] });
  await page.eval(`localStorage.removeItem('simulai-theme')`);
  await page.goto('/login?b=1');
  await sleep(3000);
  const sw = await page.eval(`(() => { const b = document.querySelector('[data-theme-switch]').getBoundingClientRect(); return [b.left - 10, b.top - 10, b.right + 10, b.bottom + 10]; })()`);
  const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: sw[0], y: sw[1], width: sw[2] - sw[0], height: sw[3] - sw[1], scale: 4 } });
  (await import('node:fs')).writeFileSync(new URL('./shots/theme-forced-noche.png', import.meta.url), Buffer.from(data, 'base64'));
  await page.scheme('light');
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
  await sleep(500);
  const day = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: sw[0], y: sw[1], width: sw[2] - sw[0], height: sw[3] - sw[1], scale: 4 } });
  (await import('node:fs')).writeFileSync(new URL('./shots/theme-forced-dia.png', import.meta.url), Buffer.from(day.data, 'base64'));
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'none' }] });

  // Modo avanzado: "Próximamente" en vez del error 500
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.email.value = 'profesor1@test.com'; f.password.value = 'password'; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(800);
  await page.goto('/profesor/pacientes/crear/avanzado');
  await sleep(1200);
  console.log('Avanzado:', await page.eval(`performance.getEntriesByType('navigation')[0].responseStatus + ' | ' + document.title + ' | ' + document.querySelector('nav.breadcrumbs')?.innerText.replace(/\\s+/g, ' ') + ' | botón → ' + document.querySelector('.error-page__card .btn')?.getAttribute('href')`));
  await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
  console.log('axe avanzado:', JSON.stringify(await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id))`)));
  await page.shot('advanced-soon');
  const out = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
  await out;
  await page.eval(`localStorage.removeItem('simulai-theme')`);
}
