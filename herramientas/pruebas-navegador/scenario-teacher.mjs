// Panel del profesor con sesión real: profesor1@test.com (cuenta de prueba
// local; contraseña de las cuentas de prueba, ver ESTADO-REDISENO.md §6).
// Claro, oscuro, 320 px, orden del teclado y axe-core.
const EMAIL = 'profesor1@test.com';
const PASSWORD = process.env.TEST_PASSWORD ?? 'password';

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light', 'reduce');

  // Entrar: el formulario se envía sin la transición (reducir movimiento)
  await page.goto('/login');
  await sleep(500);
  const loaded = page.waitLoad();
  await page.eval(`(() => {
    const form = document.querySelector('form[action*="login"]');
    form.querySelector('[name=email]').value = ${JSON.stringify(EMAIL)};
    form.querySelector('[name=password]').value = ${JSON.stringify(PASSWORD)};
    HTMLFormElement.prototype.submit.call(form);
  })()`);
  await loaded;
  await sleep(800);
  console.log('Tras entrar:', await page.eval('location.pathname'));

  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme, 'no-preference');
    await page.goto('/profesor/dashboard');
    await sleep(2000);
    await page.shot(`teacher-${scheme}`);
  }

  console.log('Contenido:', JSON.stringify(await page.eval(`({
    h1: document.querySelector('h1').textContent.trim(),
    accesos: [...document.querySelectorAll('.teacher-access')].map((a) => a.textContent.trim() + ' → ' + new URL(a.href).pathname),
  })`)));

  // Teclado: los elementos que recibe el foco con Tab, en el orden del DOM
  // (sin tabindex positivos, el orden del Tab es este)
  const order = await page.eval(`[...document.querySelectorAll('a[href], button, summary, [tabindex]')]
    .filter((e) => e.tabIndex >= 0 && e.offsetParent !== null)
    .map((e) => (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 30))`);
  console.log('Orden del Tab:', JSON.stringify(order));
  await page.shot('teacher-foco');

  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto('/profesor/dashboard');
  await sleep(2000);
  await page.shot('teacher-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));

  await page.viewport(1280, 900);
  await page.goto('/profesor/dashboard');
  await sleep(2000);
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
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ')), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
}
