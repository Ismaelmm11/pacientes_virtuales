// Editar un paciente antiguo (id en PF_ID) sin tocar nada: sus frases y su
// ejemplo de coherencia propios tienen que ir ocultos en el formulario tal
// cual, no los genéricos. Solo lee: no envía nada.
export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.goto('/login');
  await sleep(400);
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await page.goto(`/profesor/pacientes/${process.env.PF_ID}/editar`);
  await sleep(600);
  console.log(JSON.stringify(await page.eval(`({
    frases: [...document.querySelectorAll('input[type=hidden][name^="frases_limite"]')].map((i) => i.value),
    coherencia: [...document.querySelectorAll('input[type=hidden][name^="ejemplo_coherencia"]')].map((i) => i.value),
  })`)));
}
