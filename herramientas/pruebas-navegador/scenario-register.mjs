// Registro por invitación (30/11) sin sesión: la invitación de prueba
// REGISTER_TOKEN (crearla antes desde tinker, ver README), errores del
// servidor, avisos de la contraseña, crear la cuenta (llega al panel),
// reusar el enlace (invitación ya no sirve), oscuro, móvil y axe.
// Después hay que borrar la cuenta creada (registro-prueba@example.test).
const TOKEN = process.env.REGISTER_TOKEN ?? 'TOKEN-REGISTRO-PRUEBA';

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');

  // Sin sesión: si la hay, se cierra
  await page.goto('/login');
  await sleep(500);
  console.log('Al empezar:', await page.eval(`location.pathname + ' · formularios de salida: ' + document.querySelectorAll('form[action*="logout"]').length`));
  if (!(await page.eval(`location.pathname === '/login'`))) {
    const out = page.waitLoad();
    await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
    await out;
    await sleep(500);
  }

  await page.goto(`/registro/${TOKEN}`);
  await sleep(900);
  console.log('Página:', JSON.stringify(await page.eval(`({
    titulo: document.querySelector('h1')?.textContent.trim(),
    invita: document.querySelector('.auth-card__invite')?.textContent.replace(/\\s+/g, ' ').trim(),
    email: document.querySelector('#register-email')?.value,
    campos: [...document.querySelectorAll('[data-register] [name]')].map((i) => i.name).join(', '),
  })`)));
  await page.shot('reg-1');

  // Enviar vacío: errores del servidor
  let loaded = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('[data-register]'))`);
  await loaded;
  await sleep(800);
  console.log('Errores:', JSON.stringify(await page.eval(`({
    lista: [...document.querySelectorAll('.auth-card__errors a')].map((a) => a.textContent + ' → ' + a.getAttribute('href')),
    foco: document.activeElement.matches('[data-register-errors]'),
    invalidos: document.querySelectorAll('[aria-invalid="true"]').length,
  })`)));
  await page.shot('reg-2-errores');

  // Avisos de la contraseña
  await page.eval(`(() => {
    const p = document.querySelector('#register-password'), c = document.querySelector('#register-password-confirmation');
    p.value = 'abc'; p.dispatchEvent(new Event('input')); p.dispatchEvent(new Event('blur'));
    c.value = 'abd'; c.dispatchEvent(new Event('input')); c.dispatchEvent(new Event('blur'));
  })()`);
  await sleep(200);
  console.log('Avisos:', JSON.stringify(await page.eval(`[...document.querySelectorAll('[data-password-live]')].map((p) => p.hidden ? '(nada)' : p.textContent)`)));

  // Rellenar bien y crear
  await page.eval(`(() => {
    const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input')); };
    set('register-first-name', 'Prueba');
    set('register-last-name', 'Registro Nuevo');
    set('register-birth-date', '2003-05-14');
    set('register-gender', 'other');
    set('register-password', 'contrasena-segura');
    set('register-password-confirmation', 'contrasena-segura');
  })()`);
  await sleep(200);
  console.log('Avisos tras corregir:', JSON.stringify(await page.eval(`[...document.querySelectorAll('[data-password-live]')].map((p) => p.hidden ? '(nada)' : p.textContent)`)));
  await page.shot('reg-3-relleno');
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('[data-register]').requestSubmit()`);
  await sleep(250);
  console.log('Cortina:', await page.eval(`document.querySelector('#pt-title').textContent`));
  await loaded;
  await sleep(1500);
  console.log('Tras crear:', JSON.stringify(await page.eval(`({ url: location.pathname, h1: document.querySelector('h1')?.textContent.trim(), usuario: document.querySelector('.user-menu')?.innerText.replace(/\\s+/g, ' ').trim() })`)));

  // Cerrar sesión y reusar el enlace
  loaded = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
  await loaded;
  await sleep(600);
  await page.goto(`/registro/${TOKEN}`);
  await sleep(900);
  console.log('Reusar enlace:', await page.eval(`document.querySelector('h1')?.innerText.replace(/\\s+/g, ' ') + ' | ' + document.querySelector('.error-page__message')?.textContent.trim()`));
  await page.shot('reg-4-no-sirve');

  // Oscuro, móvil y axe (con otra invitación: la de prueba ya se usó)
  if (process.env.REGISTER_TOKEN_2) {
    await page.goto(`/registro/${process.env.REGISTER_TOKEN_2}`);
    await sleep(900);
    await page.scheme('dark');
    await sleep(300);
    await page.shot('reg-5-oscuro');
    await page.viewport(375, 812, true);
    await page.scheme('light');
    await page.goto(`/registro/${process.env.REGISTER_TOKEN_2}?m=1`);
    await sleep(900);
    console.log('Desborde a 375:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
    await page.shot('reg-6-movil');
    await page.viewport(1280, 900);
    await page.goto(`/registro/${process.env.REGISTER_TOKEN_2}?a=1`);
    await sleep(900);
    await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
    for (const scheme of ['light', 'dark']) {
      await page.scheme(scheme);
      await sleep(300);
      console.log(`axe registro (${scheme}):`, JSON.stringify(await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 140)))`)));
    }
  }
}
