// Guía de estilos, auditoría axe del panel y peso de la página.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');

  // --- Guía de estilos -------------------------------------------------
  await page.goto('/guia-estilos.html');
  await sleep(1500);
  await page.eval(`document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.querySelector('#botones .sg-panel').getBoundingClientRect().top + scrollY - 100)`);
  await sleep(500);
  await page.shot('g-botones');
  await page.eval(`document.querySelector('#desplegables details').open = true; document.querySelector('#desplegables details details').open = true; scrollTo(0, document.getElementById('desplegables').getBoundingClientRect().top + scrollY - 80)`);
  await sleep(500);
  await page.shot('g-desplegables');
  if (process.env.ONLY_GUIDE) return;

  // --- Panel: peso y pintado -------------------------------------------
  await page.send('Network.enable');
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.goto('/_preview-panel.html');
  await sleep(2500);
  const perf = await page.eval(`(async () => {
    const res = performance.getEntriesByType('resource');
    const nav = performance.getEntriesByType('navigation')[0];
    const lcp = await new Promise((r) => {
      new PerformanceObserver((list) => { const e = list.getEntries(); r(e[e.length - 1]?.startTime ?? null); })
        .observe({ type: 'largest-contentful-paint', buffered: true });
      setTimeout(() => r(null), 1000);
    });
    const kb = (n) => Math.round(n / 1024) + ' KB';
    const byType = {};
    res.forEach((e) => { const t = e.initiatorType; byType[t] = (byType[t] || 0) + e.transferSize; });
    return {
      peticiones: res.length + 1,
      total: kb(res.reduce((s, e) => s + e.transferSize, 0) + nav.transferSize),
      html: kb(nav.transferSize),
      porTipo: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, kb(v)])),
      LCP: lcp && Math.round(lcp) + ' ms',
      DOMContentLoaded: Math.round(nav.domContentLoadedEventEnd) + ' ms',
    };
  })()`);
  console.log('Rendimiento del panel (sin caché, servidor local):', JSON.stringify(perf, null, 2));
  await page.send('Network.setCacheDisabled', { cacheDisabled: false });

  // --- axe con todo abierto, en claro y en oscuro ------------------------
  await page.eval(`document.querySelectorAll('details').forEach((d) => d.open = true)`);
  await sleep(400);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(300);
    const result = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      .then((r) => ({
        violaciones: r.violations.map((v) => ({ regla: v.id, impacto: v.impact, nodos: v.nodes.length, ejemplo: v.nodes[0]?.target.join(' '), detalle: v.nodes[0]?.failureSummary?.split('\\n').slice(0, 3).join(' | ') })),
        pasan: r.passes.length,
        revisarAMano: r.incomplete.map((v) => v.id + ' (' + v.nodes.length + ')'),
      }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(result, null, 2));
  }
}
