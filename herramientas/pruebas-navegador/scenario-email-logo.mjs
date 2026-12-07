// Saca el logotipo de los correos en PNG (doble resolución, fondo
// transparente) desde prototipos/correos/logo.html, servido por la
// configuración "prototipos" (:8123). Escribe public/images/email/logo.png
// y logo-dark.png.
import { writeFileSync } from 'node:fs';

const OUT = new URL('../../pvirtuales/server/public/images/email/', import.meta.url);

export default async function (page, { sleep }) {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 800, height: 400, deviceScaleFactor: 2, mobile: false });
  await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await page.goto('http://127.0.0.1:8123/prototipos/correos/logo.html');
  await page.eval('document.fonts.ready.then(() => true)');
  await sleep(500);
  for (const [id, file] of [['light', 'logo.png'], ['dark', 'logo-dark.png']]) {
    const box = await page.eval(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } });
    writeFileSync(new URL(file, OUT), Buffer.from(data, 'base64'));
    console.log(file, Math.round(box.width), 'x', Math.round(box.height), '(a 2x)');
  }
}
