// Solo mirar "Por corregir" (las dos pestañas). No cambia nada.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(500);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(1000);
  await page.goto('/profesor/consultas');
  await sleep(1300);
  console.log(JSON.stringify(await page.eval(`({
    filas: [...document.querySelectorAll('#pendientes .item-row')].map((r) => getComputedStyle(r).display + ' ' + r.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)),
    vacia: !!document.querySelector('.empty-state'),
  })`)));
  await page.shot('inbox-view');
}
