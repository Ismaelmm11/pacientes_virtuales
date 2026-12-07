// Resultado del alumno sobre la copia de preview-result.php: claro, oscuro,
// 320 px, conversación abierta y axe-core.
export default async function (page, { sleep }) {
  for (const scheme of ['light', 'dark']) {
    await page.viewport(1280, 900);
    await page.scheme(scheme);
    await page.goto('/_preview-result.html');
    await sleep(600);
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 3000, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    await page.shot(`result-${scheme}`);
  }

  await page.viewport(320, 3600, true);
  await page.scheme('light');
  await page.goto('/_preview-result.html');
  await sleep(500);
  await page.eval(`document.querySelector('.result-transcript').open = true`);
  await sleep(500);
  await page.shot('result-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));

  await page.viewport(1280, 900);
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
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 140)), revisar: r.incomplete.map((v) => v.id + '(' + v.nodes.length + ')') }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
}
