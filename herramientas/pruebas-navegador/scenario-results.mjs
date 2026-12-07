// Resultados (30/11) con profesor1: la lista, los resultados de un paciente
// (cifras, pestañas, gráficos), publicar y despublicar (PUBLISH_ID, por
// defecto 30: queda como estaba, con resultados sin publicar y el paciente
// abierto), revisar desde Resultados, móvil y axe.
const DETAIL = process.env.DETAIL_ID ?? '25';
const PUBLISH = process.env.PUBLISH_ID ?? '30';

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(500);
  let loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1000);

  // --- Lista --------------------------------------------------------------
  await page.goto('/profesor/resultados');
  await sleep(1500);
  await page.eval(`document.querySelectorAll('details.subject').forEach((d) => { d.open = true; })`);
  await sleep(600);
  console.log('Lista:', JSON.stringify(await page.eval(`[...document.querySelectorAll('.results-row')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim())`)));
  await page.shot('res-1-lista');

  // --- Un paciente --------------------------------------------------------
  await page.goto(`/profesor/resultados/paciente/${DETAIL}`);
  await sleep(1500);
  console.log('Paciente:', JSON.stringify(await page.eval(`({
    migas: document.querySelector('nav.breadcrumbs').innerText.replace(/\\s+/g, ' '),
    cifras: [...document.querySelectorAll('.results-stat')].map((s) => s.innerText.replace(/\\s+/g, ' ').trim()),
    publicar: document.querySelector('.publish-card').innerText.replace(/\\s+/g, ' ').trim(),
    pestanas: [...document.querySelectorAll('[role=tab]')].map((t) => t.textContent.replace(/\\s+/g, ' ').trim()),
    notas: [...document.querySelectorAll('#notas .item-row')].map((r) => r.innerText.replace(/\\s+/g, ' ').trim()),
  })`)));
  await page.shot('res-2-notas');
  await page.eval(`document.querySelector('[data-tab=estadisticas]').click()`);
  await sleep(800);
  console.log('Gráficos:', JSON.stringify(await page.eval(`[...document.querySelectorAll('.chart')].map((c) => c.querySelector('.chart__title').textContent + ': ' + ([...c.querySelectorAll('.chart__table tbody tr')].map((tr) => tr.innerText.replace(/\\s+/g, ' ')).join(' / ') || c.querySelector('.chart__empty')?.textContent))`)));
  await page.shot('res-3-estadisticas');
  await page.scheme('dark');
  await sleep(300);
  await page.shot('res-4-oscuro');
  await page.scheme('light');

  // --- Revisar desde Resultados -------------------------------------------
  await page.eval(`document.querySelector('[data-tab=notas]').click()`);
  await sleep(500);
  const review = await page.eval(`[...document.querySelectorAll('#notas .item-row a')].find((a) => a.textContent.includes('Revisar'))?.getAttribute('href')`);
  if (review) {
    await page.goto(new URL(review).pathname + new URL(review).search);
    await sleep(1200);
    console.log('Revisar:', await page.eval(`document.querySelector('nav.breadcrumbs').innerText.replace(/\\s+/g, ' ') + ' | siguiente: ' + !!document.querySelector('[data-next]')`));
  }

  // --- Publicar y despublicar ---------------------------------------------
  await page.goto(`/profesor/resultados/paciente/${PUBLISH}`);
  await sleep(1200);
  console.log('Antes:', await page.eval(`document.querySelector('.publish-card').innerText.replace(/\\s+/g, ' ').trim()`));
  const canPublish = await page.eval(`!!document.querySelector('[data-publish=publish]')`);
  if (canPublish) {
    await page.eval(`document.querySelector('[data-publish=publish]').requestSubmit()`);
    await sleep(400);
    console.log('Ventana:', await page.eval(`document.querySelector('[data-publish-dialog] .dialog__title').textContent + ' | ' + document.querySelector('[data-publish-dialog] .dialog__text').textContent`));
    await page.shot('res-5-publicar');
    loaded = page.waitLoad();
    await page.eval(`document.querySelector('[data-publish-dialog] [data-dialog-confirm]').click()`);
    await loaded;
    await sleep(1500);
    console.log('Publicado:', await page.eval(`(document.querySelector('main > .alert')?.innerText.trim() ?? '') + ' | ' + document.querySelector('.publish-card').innerText.replace(/\\s+/g, ' ').trim()`));
    await page.eval(`document.querySelector('[data-publish=unpublish]').requestSubmit()`);
    await sleep(400);
    loaded = page.waitLoad();
    await page.eval(`document.querySelector('[data-publish-dialog] [data-dialog-confirm]').click()`);
    await loaded;
    await sleep(1500);
    console.log('Despublicado:', await page.eval(`(document.querySelector('main > .alert')?.innerText.trim() ?? '') + ' | ' + document.querySelector('.publish-card').innerText.replace(/\\s+/g, ' ').trim()`));
  }

  // --- Móvil y axe ---------------------------------------------------------
  await page.viewport(375, 812, true);
  for (const url of ['/profesor/resultados', `/profesor/resultados/paciente/${DETAIL}#estadisticas`]) {
    await page.goto(url);
    await sleep(1300);
    console.log('Móvil', url, 'desborde:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  }
  await page.shot('res-6-movil');
  await page.viewport(1280, 900);
  for (const url of ['/profesor/resultados', `/profesor/resultados/paciente/${DETAIL}?axe=1#estadisticas`]) {
    await page.goto(url);
    await sleep(1300);
    await page.eval(`document.querySelectorAll('details').forEach((d) => { d.open = true; })`);
    await page.eval(`new Promise((resolve) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js'; s.onload = resolve; document.head.append(s); })`);
    for (const scheme of ['light', 'dark']) {
      await page.scheme(scheme);
      await sleep(300);
      console.log(`axe ${url} (${scheme}):`, JSON.stringify(await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] } }).then((r) => r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 140)))`)));
    }
    await page.scheme('light');
  }
}
