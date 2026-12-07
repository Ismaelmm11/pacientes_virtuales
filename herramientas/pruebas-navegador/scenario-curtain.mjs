// La cortina entre páginas (30/11): sale en todo cambio de página, tapa la
// cabecera, lleva el logotipo en el mismo sitio que la cabecera y el
// nombre de la página que se carga. Con profesor1. No cambia nada.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  console.log('Abriendo /login');
  await page.goto('/login');
  await sleep(600);
  console.log('Login abierto:', await page.eval('location.pathname'));

  // Entrar: el formulario de acceso lleva la cortina con "Mi panel"
  let loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; f.requestSubmit(); })()`);
  await sleep(250);
  console.log('Entrando:', await page.eval(`document.querySelector('[data-page-transition]').classList.contains('is-active') + ' | ' + document.querySelector('#pt-title').textContent`));
  await loaded;
  await sleep(1200);

  const curtain = () => page.eval(`(() => {
    const o = document.querySelector('[data-page-transition]');
    const card = o.querySelector('.page-transition__card');
    const logo = o.querySelector('.app-header__logo');
    const header = document.querySelector('.app-header .app-header__logo');
    return {
      visible: getComputedStyle(o).display !== 'none',
      titulo: o.querySelector('#pt-title').textContent,
      arribaDeLaCard: Math.round(card.getBoundingClientRect().top),
      encimaDeCabecera: document.querySelector('.app-header') ? Number(getComputedStyle(o).zIndex) > Number(getComputedStyle(document.querySelector('.app-header')).zIndex) : 'sin cabecera aún',
      logoCortina: logo && [Math.round(logo.getBoundingClientRect().left), Math.round(logo.getBoundingClientRect().top), Math.round(logo.getBoundingClientRect().width)].join(','),
      logoCabecera: header && [Math.round(header.getBoundingClientRect().left), Math.round(header.getBoundingClientRect().top), Math.round(header.getBoundingClientRect().width)].join(','),
    };
  })()`);

  // Panel → Asignaturas (un enlace sin marcar: antes no tenía cortina)
  loaded = page.waitLoad();
  await page.eval(`[...document.querySelectorAll('.teacher-access')].find((a) => a.textContent.includes('Asignaturas')).click()`);
  await sleep(200);
  await page.shot('cur-1-subiendo');
  await sleep(230);
  console.log('Arriba del todo:', JSON.stringify(await curtain()));
  await page.shot('cur-2-arriba');
  await loaded;
  await sleep(60);
  console.log('Llegada:', JSON.stringify(await curtain()));
  await page.shot('cur-3-llegada');
  await sleep(1500);
  console.log('Tras bajar:', JSON.stringify(await page.eval(`({ cortina: getComputedStyle(document.querySelector('[data-page-transition]')).display, titulo: document.querySelector('h1').textContent.trim() })`)));

  // Un salto dentro de la página no tiene cortina
  await page.eval(`document.querySelector('.skip-link').click()`);
  await sleep(150);
  console.log('Saltar al contenido:', await page.eval(`getComputedStyle(document.querySelector('[data-page-transition]')).display`));

  // El nombre sale del texto del enlace: "← Mis asignaturas" en la asignatura
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('[data-subject-id]').open = true`);
  await sleep(400);
  await page.eval(`document.querySelector('[data-subject-id] a[href*="#alumnos"]').click()`);
  await sleep(400);
  console.log('Hacia la asignatura:', await page.eval(`document.querySelector('#pt-title').textContent`));
  await loaded;
  await sleep(1500);
  loaded = page.waitLoad();
  await page.eval(`[...document.querySelectorAll('nav.breadcrumbs a')].at(-1).click()`);
  await sleep(400);
  console.log('Volver:', await page.eval(`document.querySelector('#pt-title').textContent`));
  await loaded;
  await sleep(1500);

  // Oscuro y móvil, con la cortina arriba
  await page.scheme('dark');
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('.app-header a.app-header__logo').click()`);
  await sleep(450);
  await page.shot('cur-4-oscuro');
  console.log('Logo de la cabecera:', await page.eval(`document.querySelector('#pt-title').textContent`));
  await loaded;
  await sleep(1500);
  await page.scheme('light');
  await page.viewport(375, 812, true);
  await page.goto('/profesor/dashboard');
  await sleep(1200);
  loaded = page.waitLoad();
  await page.eval(`document.querySelectorAll('.teacher-access')[0].click()`);
  await sleep(450);
  console.log('Móvil arriba:', JSON.stringify(await curtain()));
  await page.shot('cur-5-movil');
  await loaded;
  await sleep(1500);

  // Reducir movimiento: sin cortina
  await page.viewport(1280, 900);
  await page.scheme('light', 'reduce');
  await page.goto('/profesor/dashboard');
  await sleep(800);
  loaded = page.waitLoad();
  await page.eval(`document.querySelectorAll('.teacher-access')[0].click()`);
  await sleep(150);
  console.log('Sin movimiento, cortina:', await page.eval(`document.querySelector('[data-page-transition]')?.classList.contains('is-active') ?? 'ya navegó'`));
  await loaded;
}
