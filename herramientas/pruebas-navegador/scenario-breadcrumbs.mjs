// Migas de pan (30/11) en las páginas del profesor y del alumno: la ruta en
// ordenador, solo "← la anterior" en móvil, la cortina con su nombre al
// pulsarlas y axe. Con profesor1 y alumno1 (PATIENT_ID 28, SUBJECT_ID 6).
// No cambia nada.
const PATIENT = process.env.PATIENT_ID ?? '28';
const SUBJECT = process.env.SUBJECT_ID ?? '6';

async function login(page, sleep, email) {
  await page.goto('/login');
  await sleep(500);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = ${JSON.stringify(email)}; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1200);
}

const crumbs = (page) => page.eval(`(() => {
  const nav = document.querySelector('nav.breadcrumbs');
  if (!nav) return 'SIN MIGAS';
  const visible = [...nav.querySelectorAll('.breadcrumbs__item')].filter((li) => getComputedStyle(li).display !== 'none');
  return visible.map((li) => li.innerText.replace(/\\s+/g, ' ').trim()).join(' ') + ' | actual: ' + (nav.querySelector('[aria-current=page]')?.textContent ?? '-');
})()`);

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await login(page, sleep, 'profesor1@test.com');

  const pages = {
    'Panel': '/profesor/dashboard',
    'Mis pacientes': '/profesor/pacientes',
    'Elegir modo': '/profesor/pacientes/crear',
    'Básico': '/profesor/pacientes/crear/basico',
    'Editar': `/profesor/pacientes/${PATIENT}/editar`,
    'Cuestionario': `/profesor/pacientes/${PATIENT}/test`,
    'Mis asignaturas': '/profesor/asignaturas',
    'Asignatura': `/profesor/asignaturas/${SUBJECT}`,
  };
  for (const [name, url] of Object.entries(pages)) {
    await page.goto(url);
    await sleep(900);
    console.log(name.padEnd(16), await crumbs(page));
  }
  await page.shot('bc-1-asignatura');

  // Pulsar una miga: la cortina lleva su nombre
  let loaded = page.waitLoad();
  await page.eval(`[...document.querySelectorAll('.breadcrumbs__link')].find((a) => a.textContent.includes('Mis asignaturas')).click()`);
  await sleep(300);
  console.log('Cortina:', await page.eval(`document.querySelector('#pt-title').textContent`));
  await loaded;
  await sleep(1200);
  console.log('Llegó a:', await page.eval(`location.pathname`));

  // axe en dos páginas, claro y oscuro
  await page.goto(`/profesor/pacientes/${PATIENT}/test`);
  await sleep(900);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(300);
    const r = await page.eval(`axe.run(document.querySelector('nav.breadcrumbs'), { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')))`);
    console.log(`axe migas (${scheme}):`, JSON.stringify(r));
  }
  await page.shot('bc-2-oscuro');
  await page.scheme('light');

  // Móvil: solo la anterior
  await page.viewport(375, 812, true);
  for (const url of [`/profesor/pacientes/${PATIENT}/test`, '/profesor/pacientes/crear/basico', `/profesor/asignaturas/${SUBJECT}`]) {
    await page.goto(url);
    await sleep(900);
    console.log('Móvil', url.padEnd(28), await crumbs(page), '| desborde:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  }
  await page.shot('bc-3-movil');

  // Alumno
  await page.viewport(1280, 900);
  await page.goto('/profesor/dashboard');
  await sleep(800);
  const out = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
  await out;
  await sleep(800);
  await login(page, sleep, 'alumno1@test.com');
  console.log('Alumno panel  ', await crumbs(page));
  await page.goto('/alumno/pacientes');
  await sleep(900);
  console.log('Alumno puente ', await crumbs(page));
  await page.shot('bc-4-alumno');
}
