// Solo mirar el cuestionario de pacientes con datos (QUIZ_IDS, por defecto
// 26 y 25: publicado y borrador). No cambia nada.
const IDS = (process.env.QUIZ_IDS ?? '26,25').split(',');
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(400);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  for (const id of IDS) {
    await page.goto(`/profesor/pacientes/${id}/test`);
    await sleep(900);
    console.log(id, JSON.stringify(await page.eval(`({
      titulo: document.querySelector('h1')?.textContent.trim(),
      quien: document.querySelector('.teacher-quiz__patient')?.textContent.trim(),
      publicado: !!document.querySelector('.alert--warning'),
      resumen: document.querySelector('.quiz-settings__text')?.textContent.trim(),
      tarjetas: [...document.querySelectorAll('[data-slot] .question')].map((c) => c.innerText.replace(/\s+/g, ' ').slice(0, 90)),
      errores: document.querySelectorAll('.exception, .trace').length,
    })`)));
    await page.shot(`tqv-${id}`);
  }
}
