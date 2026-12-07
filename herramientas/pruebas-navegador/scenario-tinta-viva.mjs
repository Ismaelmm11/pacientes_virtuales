// Prototipo de la tinta "viva" (public/_preview-tinta.html, de
// preview-tinta.php): en cada versión, ¿la gente sigue andando durante la
// tinta? ¿los clics funcionan sin cortarla? Capturas a mitad. No cambia nada.
const click = async (page, [x, y]) => {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
};
const center = (sel) => `(() => { const b = document.querySelector('${sel}').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`;
// Foto de la pantalla en una franja de la multitud (abajo a la izquierda,
// donde la tinta tarda en llegar) para ver si se mueve
const strip = async (page) => {
  const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 620, width: 400, height: 180, scale: 0.25 } });
  return data;
};

export default async function (page, { sleep }) {
  await page.viewport(1280, 800);
  await page.scheme('light');
  for (const version of ['actual', 'a', 'b']) {
    await page.goto('/_preview-tinta.html');
    await page.eval(`localStorage.removeItem('simulai-theme'); localStorage.setItem('proto-tinta-version', '${version}')`);
    await page.goto('/_preview-tinta.html?v=' + version);
    await sleep(4000);
    await page.eval(`document.querySelector('[name=remember]').checked = false`);

    await click(page, await page.eval(center('[data-theme-switch]')));
    await sleep(500);
    const s1 = await strip(page);
    await sleep(300);
    const s2 = await strip(page);
    await page.shot(`viva-${version}-1`);
    await click(page, await page.eval(center('[name=remember]')));
    await sleep(150);
    const r = await page.eval(`({ casilla: document.querySelector('[name=remember]').checked, fotoNavegador: document.documentElement.matches(':active-view-transition'), tema: document.documentElement.dataset.theme })`);
    await sleep(500);
    await page.shot(`viva-${version}-2`);
    await sleep(2500);
    const end = await page.eval(`({ tema: document.documentElement.dataset.theme, capas: document.querySelectorAll('.proto-ink-cover').length })`);
    await page.shot(`viva-${version}-3`);
    console.log(`${version}: la gente se mueve durante la tinta: ${s1 !== s2} | tras clic a mitad: ${JSON.stringify(r)} | al final: ${JSON.stringify(end)}`);
  }
  await page.eval(`localStorage.removeItem('simulai-theme'); localStorage.removeItem('proto-tinta-version')`);
}
