// Interruptor día/noche con tinta en la aplicación (02/12), con profesor1:
// sigue al sistema sin elección, la tinta a mitad, se recuerda al recargar,
// el del menú del móvil va sincronizado, portada, "reducir movimiento" y axe.
async function login(page, sleep, email) {
  await page.goto('/login');
  await sleep(500);
  if (await page.eval(`location.pathname !== '/login'`)) return;
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = ${JSON.stringify(email)}; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1000);
}

const state = `(() => { const s = [...document.querySelectorAll('[data-theme-switch]')]; return 'data-theme=' + (document.documentElement.dataset.theme ?? '(sistema)') + ' | guardado=' + localStorage.getItem('simulai-theme') + ' | interruptores=' + s.map((b) => b.getAttribute('aria-checked')).join(',') + ' | fondo=' + getComputedStyle(document.body).backgroundColor; })()`;

export default async function (page, { sleep }) {
  await page.viewport(1280, 800);
  await page.scheme('dark');
  await login(page, sleep, 'profesor1@test.com');
  await page.eval(`localStorage.removeItem('simulai-theme')`);
  await page.goto('/profesor/dashboard?a=1');
  await sleep(900);
  console.log('Sistema oscuro, sin elección:', await page.eval('location.pathname + " " + ' + state));

  await page.scheme('light');
  await sleep(300);
  console.log('Sistema pasa a claro:', await page.eval(state));
  await page.shot('app-ink-0');

  await page.eval(`document.querySelector('.app-header__theme').click()`);
  for (const [wait, name] of [[800, 'app-ink-1'], [700, 'app-ink-2']]) {
    await sleep(wait);
    await page.shot(name);
  }
  await sleep(1600);
  console.log('Tras pulsar:', await page.eval(state));
  await page.shot('app-ink-3');

  await page.goto('/profesor/dashboard?b=1');
  await sleep(800);
  console.log('Al recargar:', await page.eval(state));

  // Móvil: el interruptor del menú
  await page.viewport(375, 812, true);
  await page.goto('/profesor/dashboard?c=1');
  await sleep(800);
  await page.eval(`document.querySelector('[data-mobile-menu-open]').click()`);
  await sleep(600);
  await page.eval(`document.querySelector('.mobile-menu__theme').click()`);
  await sleep(1200);
  await page.shot('app-ink-4-movil');
  await sleep(1800);
  console.log('Móvil tras pulsar:', await page.eval(state));
  console.log('Desborde a 375:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.viewport(1280, 800);

  // Reducir movimiento: instantáneo y sin animaciones de la tinta
  await page.scheme('light', 'reduce');
  await page.goto('/profesor/dashboard?d=1');
  await sleep(600);
  await page.eval(`document.querySelector('.app-header__theme').click()`);
  await sleep(50);
  console.log('Reducido:', await page.eval(`document.documentElement.dataset.theme + ' | animaciones: ' + document.getAnimations().filter((a) => a.effect?.pseudoElement).length`));
  await page.scheme('light', 'no-preference');

  // axe de la cabecera en los dos temas
  await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
  for (const theme of ['light', 'dark']) {
    await page.eval(`document.documentElement.dataset.theme = '${theme}'; document.querySelectorAll('[data-theme-switch]').forEach((b) => b.setAttribute('aria-checked', '${theme === 'dark'}'))`);
    await sleep(800);
    console.log(`axe (${theme}):`, JSON.stringify(await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')))`)));
  }

  // Portada (sin sesión no se ve: se comprueba con la sesión cerrada)
  const out = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
  await out;
  await sleep(800);
  await page.goto('/');
  await sleep(1000);
  console.log('Portada:', await page.eval(state));
  await page.shot('app-ink-5-portada');
  await page.eval(`localStorage.removeItem('simulai-theme')`);
}
