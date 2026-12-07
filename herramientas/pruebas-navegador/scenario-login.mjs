// Login real (F-07) → panel con la transición → cerrar sesión. Escritorio y móvil.
export default async function (page, { sleep }) {
  async function login(prefix) {
    await page.goto('/login');
    await sleep(2500);
    await page.eval(`(() => {
      document.querySelector('input[name="email"]').value = 'alumno1@test.com';
      document.querySelector('input[name="password"]').value = 'password';
    })()`);
    const arrived = page.waitLoad();
    await page.eval(`document.querySelector('.login__submit').click()`);
    await sleep(300);
    await page.shot(`${prefix}-login-leaving`);
    await arrived;
    await sleep(60);
    await page.shot(`${prefix}-panel-arriving`);
    await sleep(1600);
    console.log(`[${prefix}] Tras el login:`, await page.eval('location.pathname + " · " + document.title'));
    await page.shot(`${prefix}-panel-real`);
  }

  // --- Escritorio --------------------------------------------------------
  await page.viewport(1280, 900);
  await page.scheme('light');
  await login('d');

  await page.eval(`document.querySelector('.subject > summary').click()`);
  await sleep(900);
  await page.shot('d-panel-open');

  await page.eval(`document.querySelector('[data-user-menu]').open = true`);
  await sleep(200);
  const out = page.waitLoad();
  await page.eval(`document.querySelector('.user-menu form button').click()`);
  await sleep(350);
  await page.shot('d-logout-leaving');
  await out;
  await sleep(1600);
  console.log('[d] Tras cerrar sesión:', await page.eval('location.pathname'));

  // --- Móvil: cerrar sesión desde el panel con la nube ------------------
  await page.viewport(375, 760, true);
  await login('m');
  await page.eval(`document.querySelector('[data-mobile-menu-open]').click()`);
  await sleep(700);
  const out2 = page.waitLoad();
  await page.eval(`document.querySelector('#menu-movil form button').click()`);
  await sleep(350);
  await page.shot('m-logout-leaving');
  await out2;
  await sleep(1600);
  console.log('[m] Tras cerrar sesión:', await page.eval('location.pathname'));
}
