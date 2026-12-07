// Solo mirar "Mis asignaturas" con otra cuenta (TEST_EMAIL; por defecto
// elena.sanz@simulai.es, colaboradora de "asdsads") y el texto de la ventana
// de eliminar de una asignatura con pacientes (se cancela). No cambia nada.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(400);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = ${JSON.stringify(process.env.TEST_EMAIL ?? 'elena.sanz@simulai.es')}; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await page.goto('/profesor/asignaturas');
  await sleep(1500);
  console.log(JSON.stringify(await page.eval(`({
    url: location.pathname,
    grupos: [...document.querySelectorAll('.teacher-subjects__group > h2')].map((h) => h.textContent.trim() + (h.classList.contains('sr-only') ? ' (oculto)' : '')),
    colabora: [...document.querySelectorAll('[aria-labelledby=collaborating-title] [data-subject-id]')].map((d) => ({
      nombre: d.dataset.subjectName,
      datos: [...d.querySelectorAll('.patient__data dd')].map((x) => x.textContent).join(' | '),
      botones: [...d.querySelectorAll('.subject-item__actions > :not([hidden])')].map((b) => b.textContent.trim()),
      eliminar: !!d.querySelector('[data-delete-subject]'),
    })),
  })`)));
  const withPatients = await page.eval(`[...document.querySelectorAll('[data-delete-subject]')].find((f) => f.dataset.patients > 0)?.closest('[data-subject-id]').dataset.subjectId`);
  if (withPatients) {
    await page.eval(`(() => { const d = document.querySelector('[data-subject-id="${withPatients}"]'); d.open = true; d.querySelector('[data-delete-subject]').requestSubmit(); })()`);
    await sleep(500);
    console.log('Texto eliminar:', await page.eval(`document.querySelector('[data-delete-text]').textContent`));
    await page.shot('tsv-eliminar');
    await page.eval(`document.querySelector('[data-delete-dialog] [data-dialog-cancel]').click()`);
  }
  await page.shot('tsv-lista');
}
