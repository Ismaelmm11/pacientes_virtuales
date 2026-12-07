// Panel del alumno: escritorio y móvil, claro y oscuro, desplegables y transición.
export default async function (page, { sleep }) {
  const click = (sel) => page.eval(`document.querySelector(${JSON.stringify(sel)}).click()`);

  // --- Escritorio, claro -------------------------------------------------
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/_preview-panel.html');
  await sleep(1500);
  await page.shot('p-desk-closed');

  await click('.subject > summary');
  await sleep(140);
  await page.shot('p-desk-opening-mid');
  await sleep(500);
  await page.shot('p-desk-subject-open');

  await click('.patient > summary');
  await sleep(700);
  await page.shot('p-desk-patient-open');

  // Cerrar el paciente: a mitad de movimiento
  await click('.patient > summary');
  await sleep(140);
  await page.shot('p-desk-closing-mid');
  await sleep(600);

  // --- Escritorio, oscuro ------------------------------------------------
  await page.scheme('dark');
  await click('.patient > summary');
  await sleep(700);
  await page.shot('p-desk-dark');

  // --- Transición: Simular → (sin sesión, el servidor manda a /login) ----
  await page.scheme('light');
  await page.eval(`document.querySelector('.patient a[data-transition]').scrollIntoView({block:'center'})`);
  await sleep(300);
  await click('.patient a[data-transition]');
  await sleep(250);
  await page.shot('t-leave-mid');
  const arrived = page.waitLoad();
  await arrived;
  await sleep(80);
  await page.shot('t-arrive-covered');
  await sleep(1400);
  await page.shot('t-arrive-done');

  // --- Móvil 320, claro y oscuro ----------------------------------------
  await page.viewport(320, 700, true);
  await page.scheme('light');
  await page.goto('/_preview-panel.html');
  await sleep(1500);
  await page.shot('m320-closed');
  await click('.subject > summary');
  await sleep(600);
  await click('.patient > summary');
  await sleep(700);
  await page.shot('m320-open');
  const overflow = await page.eval('document.documentElement.scrollWidth > window.innerWidth');
  console.log('Desborda a 320 px:', overflow);

  await page.scheme('dark');
  await sleep(300);
  await page.shot('m320-dark');

  // Menú de móvil con la X plana
  await click('[data-mobile-menu-open]');
  await sleep(700);
  await page.shot('m320-menu');
}
