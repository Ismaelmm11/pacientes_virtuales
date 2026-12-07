// Ajustes del 22/10: foto, botones de estado, "En corrección" y entrada escalonada.
export default async function (page, { sleep }) {
  const clickNth = (sel, n) => page.eval(`document.querySelectorAll(${JSON.stringify(sel)})[${n}].click()`);

  await page.viewport(1280, 1000);
  await page.scheme('light');
  await page.goto('/_preview-panel.html');
  await sleep(1500);

  await clickNth('.subject > summary', 0);
  await sleep(200);
  await page.shot('v2-subject-stagger-mid');
  await sleep(700);

  await clickNth('.patient > summary', 0);
  await sleep(260);
  await page.shot('v2-patient-stagger-mid');
  await sleep(900);
  await page.shot('v2-patient-open');

  // Cuestionario pendiente y En corrección abiertos a la vez
  await clickNth('.patient > summary', 0);
  await sleep(700);
  await clickNth('.patient > summary', 1);
  await sleep(1000);
  await page.eval(`document.querySelectorAll('.patient')[1].scrollIntoView({block:'start'})`);
  await page.shot('v2-quiz');
  await clickNth('.patient > summary', 1);
  await sleep(700);
  await clickNth('.patient > summary', 2);
  await sleep(1000);
  await page.eval(`document.querySelectorAll('.patient')[2].scrollIntoView({block:'start'})`);
  await page.shot('v2-grading');

  // El botón de "En corrección" no navega ni cambia nada al pulsarlo
  const before = await page.eval('location.href');
  await page.eval(`document.querySelector('.btn--review').click()`);
  await sleep(300);
  console.log('En corrección no navega:', before === await page.eval('location.href'));
  console.log('Descripción leída:', await page.eval(`document.getElementById(document.querySelector('.btn--review').getAttribute('aria-describedby')).textContent.trim()`));

  // Resultado publicado (Pediatría) en oscuro
  await page.scheme('dark');
  await clickNth('.subject > summary', 1);
  await sleep(800);
  await clickNth('.patient > summary', 3);
  await sleep(1000);
  await page.eval(`document.querySelectorAll('.patient')[3].scrollIntoView({block:'start'})`);
  await page.shot('v2-done-dark');
}
