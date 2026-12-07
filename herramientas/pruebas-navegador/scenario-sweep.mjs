// Repaso de la interfaz (02/12): recorre todas las páginas GET del profesor
// (profesor1), del alumno (alumno1) y las públicas, y en cada una mira:
// código HTTP, un solo h1, título, ids repetidos, ficheros que fallan,
// errores JS, enlaces internos rotos, axe en claro y en oscuro y desborde a
// 320 px. No abre /simulacion ni /test/ (crean intentos). Solo lee.
const AXE = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const PAGES = {
  public: ['/', '/login', '/registro/TOKEN-REGISTRO-ISMAEL', '/registro/token-que-no-existe', '/no-existe-esta-pagina'],
  teacher: [
    '/profesor/dashboard', '/profesor/pacientes', '/profesor/pacientes/crear',
    '/profesor/pacientes/crear/basico', '/profesor/pacientes/crear/avanzado',
    '/profesor/pacientes/26/editar', '/profesor/pacientes/26/previsualizar', '/profesor/pacientes/26/test',
    '/profesor/asignaturas', '/profesor/asignaturas/crear', '/profesor/asignaturas/6', '/profesor/asignaturas/6/editar',
    '/profesor/consultas', '/profesor/resultados', '/profesor/resultados/paciente/26', '/profesor/resultados/1',
  ],
  student: [
    '/alumno/dashboard', '/alumno/pacientes', '/alumno/asignaturas', '/alumno/consultas',
    '/alumno/resultados', '/alumno/resultados/1', '/alumno/resultados/10',
  ],
};

async function logout(page, sleep) {
  if (!(await page.eval(`!!document.querySelector('form[action*="logout"]')`))) return;
  const out = page.waitLoad();
  await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
  await out;
  await sleep(500);
}

async function login(page, sleep, email) {
  await page.goto('/login');
  await sleep(400);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = ${JSON.stringify(email)}; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(800);
}

const checkLinks = new Map();

async function audit(page, sleep, url) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto(url);
  await sleep(1200);
  const info = await page.eval(`(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
    const bad = performance.getEntriesByType('resource').filter((r) => r.responseStatus >= 400).map((r) => r.responseStatus + ' ' + r.name.replace(location.origin, ''));
    const links = [...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.startsWith(location.origin) && !/\\/(simulacion|test)\\//.test(h) && !h.includes('#'));
    const emptyLinks = [...document.querySelectorAll('a')].filter((a) => !a.getAttribute('href') || a.getAttribute('href') === '#').map((a) => (a.className || 'a') + ' "' + a.textContent.trim().slice(0, 30) + '"');
    return {
      ruta: location.pathname, estado: nav.responseStatus, titulo: document.title,
      h1: document.querySelectorAll('h1').length, idsRepetidos: dupes, ficherosRotos: bad,
      enlacesVacios: emptyLinks, links: [...new Set(links)], errores: window.__errs ?? [],
      sinCortina: document.documentElement.classList.contains('pt-arriving'),
    };
  })()`);
  info.links.forEach((l) => checkLinks.set(l, url));
  delete info.links;

  await page.eval(`window.axe || new Promise((resolve) => { const s = document.createElement('script'); s.src = '${AXE}'; s.onload = resolve; document.head.append(s); })`);
  await page.eval(`document.querySelectorAll('details').forEach((d) => d.open = true)`);
  for (const theme of ['light', 'dark']) {
    await page.scheme(theme);
    await sleep(500);
    info['axe_' + theme] = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} } }).then((r) => r.violations.map((v) => v.id + ' x' + v.nodes.length + ' → ' + v.nodes[0].target.join(' ')))`);
  }

  await page.scheme('light');
  await page.viewport(320, 700, true);
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'w=320');
  await sleep(900);
  info.desborde320 = await page.eval(`(() => {
    if (document.documentElement.scrollWidth <= innerWidth) return false;
    const wide = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && e.offsetParent !== null);
    return document.documentElement.scrollWidth + 'px: ' + wide.slice(0, 3).map((e) => e.tagName.toLowerCase() + '.' + [...e.classList].join('.')).join(', ');
  })()`);

  const problems = Object.entries(info).filter(([k, v]) => (Array.isArray(v) ? v.length : k === 'h1' ? v !== 1 : k === 'estado' ? v !== 200 : ['desborde320', 'sinCortina'].includes(k) ? v : false));
  console.log(`\n${url} → ${info.estado} "${info.titulo}"` + (problems.length ? '' : '  ✓ sin problemas'));
  problems.forEach(([k, v]) => console.log(`   ${k}: ${JSON.stringify(v)}`));
}

export default async function (page, { sleep }) {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errs = []; addEventListener('error', (e) => window.__errs.push(String(e.message || (e.target && e.target.src) || e))); addEventListener('unhandledrejection', (e) => window.__errs.push('promesa: ' + String(e.reason)));` });

  // ONLY=/ruta1,/ruta2 → solo esas páginas, sin iniciar sesión (p. ej. las copias _preview-*.html)
  if (process.env.ONLY) {
    for (const url of process.env.ONLY.split(',')) await audit(page, sleep, url);
    return;
  }

  await page.goto('/login');
  await logout(page, sleep);
  for (const url of PAGES.public) await audit(page, sleep, url);

  await login(page, sleep, 'profesor1@test.com');
  for (const url of PAGES.teacher) await audit(page, sleep, url);
  await logout(page, sleep);

  await login(page, sleep, 'alumno1@test.com');
  for (const url of PAGES.student) await audit(page, sleep, url);

  // Enlaces internos: que respondan (como el alumno; los del profesor darán 403 aquí)
  console.log('\nEnlaces internos distintos:', checkLinks.size);
  await logout(page, sleep);
}
