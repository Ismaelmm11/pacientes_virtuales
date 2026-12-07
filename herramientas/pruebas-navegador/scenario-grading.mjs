// "Por corregir" y la corrección de un intento (30/11) con profesor1.
// ⚠ Pone notas de verdad al intento pendiente más antiguo: guardar antes
// su estado y devolverlo después desde tinker (ver README).
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(500);
  let loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1000);

  // --- Bandeja ------------------------------------------------------------
  await page.goto('/profesor/consultas');
  await sleep(1500);
  console.log('Bandeja:', JSON.stringify(await page.eval(`({
    migas: document.querySelector('nav.breadcrumbs')?.innerText.replace(/\\s+/g, ' '),
    pestanas: [...document.querySelectorAll('[role=tab]')].map((t) => t.textContent.replace(/\\s+/g, ' ').trim() + (t.getAttribute('aria-selected') === 'true' ? ' (activa)' : '')),
    asignaturas: [...document.querySelectorAll('#pendientes .subject')].map((d) => d.querySelector('summary').innerText.replace(/\\s+/g, ' ').trim()),
    filas: [...document.querySelectorAll('#pendientes .inbox-row')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim()),
    corregidos: document.querySelectorAll('#corregidos .inbox-row').length,
  })`)));
  await page.shot('gr-1-bandeja');
  await page.eval(`document.querySelector('[data-tab=corregidos]').click()`);
  await sleep(700);
  await page.shot('gr-2-corregidos');
  console.log('Corregidos:', await page.eval(`[...document.querySelectorAll('#corregidos .subject')].map((d) => d.querySelector('summary').innerText.replace(/\\s+/g, ' ').trim() + (d.open ? ' (abierta)' : ' (cerrada)')).join(' | ')`));
  const reviewUrl = await page.eval(`new URL(document.querySelector('#corregidos .inbox-row a').href).pathname`);
  await page.eval(`document.querySelector('[data-tab=pendientes]').click()`);
  await sleep(600);

  // --- Corregir el primero -----------------------------------------------
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('#pendientes .inbox-row a').click()`);
  await loaded;
  await sleep(1500);
  const url = await page.eval('location.pathname');
  console.log('Corrección:', JSON.stringify(await page.eval(`({
    url: location.pathname,
    migas: document.querySelector('nav.breadcrumbs')?.innerText.replace(/\\s+/g, ' '),
    titulo: document.querySelector('h1').textContent.trim(),
    barra: document.querySelector('.grading-bar__final').textContent.replace(/\\s+/g, ' ').trim(),
    abiertas: [...document.querySelectorAll('[data-grade]')].map((g) => g.querySelector('[data-grade-output]').textContent.trim()),
    pestanasVisibles: !document.querySelector('[data-tabs]').hidden,
    columnas: getComputedStyle(document.querySelector('.grading__columns')).gridTemplateColumns,
  })`)));
  await page.shot('gr-3-correccion');

  // Comentario antes de la nota
  await page.eval(`(() => { const c = document.querySelector('[data-grade] [data-grade-comment]'); c.value = 'Bien encaminado, pero te faltó preguntar por la medicación.'; c.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(200);
  console.log('Comentario sin nota:', await page.eval(`document.querySelector('[data-grade] [data-grade-status]').textContent`));

  // Nota con el deslizador en todas las abiertas
  const grades = await page.eval(`document.querySelectorAll('[data-grade]').length`);
  for (let i = 0; i < grades; i++) {
    await page.eval(`(() => { const s = document.querySelectorAll('[data-grade] [data-grade-slider]')[${i}]; s.value = '${7 - i}'; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    // El servidor de pruebas atiende una petición cada vez: con copias antiguas tarda
    await sleep(5000);
    console.log(`Abierta ${i + 1}:`, await page.eval(`(() => { const g = document.querySelectorAll('[data-grade]')[${i}]; return g.querySelector('[data-grade-output]').textContent + ' | ' + g.querySelector('[data-grade-status]').textContent + ' | ' + g.closest('.grading-question').querySelector('[data-grade-badge]').textContent.trim(); })()`));
  }
  console.log('Al acabar:', JSON.stringify(await page.eval(`({
    barra: document.querySelector('.grading-bar__final').textContent.replace(/\\s+/g, ' ').trim(),
    siguienteExiste: !!document.querySelector('[data-next]'), final: document.querySelector('.grading-bar__final').textContent.replace(/\\s+/g, ' ').trim(),
    siguiente: !document.querySelector('[data-next]') || document.querySelector('[data-next]').hidden ? 'oculto' : document.querySelector('[data-next] a').textContent.trim() + ' → ' + document.querySelector('[data-next] a').getAttribute('href'),
  })`)));
  await page.shot('gr-4-corregido');

  // Recargar: se ha guardado
  await page.goto(url + '?otra=1');
  await sleep(1200);
  console.log('Tras recargar:', JSON.stringify(await page.eval(`({
    abiertas: [...document.querySelectorAll('[data-grade]')].map((g) => g.querySelector('[data-grade-output]').textContent.trim()),
    comentario: document.querySelector('[data-grade] [data-grade-comment]').value,
    final: document.querySelector('.grading-bar__final').textContent.replace(/\\s+/g, ' ').trim(),
  })`)));

  // Revisar uno ya corregido: la nota, sin "Siguiente"
  await page.goto(reviewUrl);
  await sleep(1200);
  console.log('Revisando corregido:', await page.eval(`document.querySelector('.grading-bar__final').textContent.replace(/\\s+/g, ' ').trim() + ' | siguiente: ' + !!document.querySelector('[data-next]')`));
  await page.shot('gr-7-revisar');

  // Oscuro, móvil y axe
  await page.scheme('dark');
  await sleep(300);
  await page.shot('gr-5-oscuro');
  await page.scheme('light');
  await page.viewport(375, 812, true);
  await page.goto(url + '?movil=1');
  await sleep(1200);
  console.log('Móvil:', JSON.stringify(await page.eval(`({
    pestanas: !document.querySelector('[data-tabs]').hidden,
    conversacionOculta: document.querySelector('#conversacion').hidden,
    desborde: document.documentElement.scrollWidth > innerWidth,
  })`)));
  await page.eval(`document.querySelector('[data-tab=conversacion]').click()`);
  await sleep(700);
  await page.shot('gr-6-movil-conversacion');
  await page.viewport(1280, 900);
  await page.goto(url + '?axe=1');
  await sleep(1200);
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
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 160)), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe corrección (${scheme}):`, JSON.stringify(r));
  }
  await page.scheme('light');
  await page.goto('/profesor/consultas');
  await sleep(1200);
  await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
  console.log('axe bandeja:', JSON.stringify(await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes[0].target.join(' ')))`)));
}
