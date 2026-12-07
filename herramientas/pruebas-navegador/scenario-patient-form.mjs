// Crear y editar paciente con sesión real (profesor1@test.com):
// elegir modo, errores de validación, crear un paciente de prueba
// ("PRUEBA formulario"), editarlo y comprobar que se guarda. El paciente de
// prueba se borra después desde tinker (ver el README).
const EMAIL = 'profesor1@test.com';
const PASSWORD = process.env.TEST_PASSWORD ?? 'password';

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light', 'reduce');
  await page.goto('/login');
  await sleep(400);
  let loaded = page.waitLoad();
  await page.eval(`(() => {
    const form = document.querySelector('form[action*="login"]');
    form.querySelector('[name=email]').value = ${JSON.stringify(EMAIL)};
    form.querySelector('[name=password]').value = ${JSON.stringify(PASSWORD)};
    HTMLFormElement.prototype.submit.call(form);
  })()`);
  await loaded;

  // --- Elegir modo ------------------------------------------------------
  await page.scheme('light', 'no-preference');
  await page.goto('/profesor/pacientes/crear');
  await sleep(600);
  await page.shot('pf-1-modo');
  console.log('Modo:', JSON.stringify(await page.eval(`({
    basico: document.querySelector('a.mode-card')?.getAttribute('href'),
    avanzadoEsEnlace: !!document.querySelector('.mode-card--locked')?.closest('a'),
    avanzadoTexto: document.querySelector('.mode-card__note')?.textContent,
  })`)));

  // --- Formulario vacío: errores ---------------------------------------
  await page.goto('/profesor/pacientes/crear/basico');
  await sleep(800);
  await page.shot('pf-2-formulario');
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('#patient-form').requestSubmit()`);
  await loaded;
  await sleep(800);
  console.log('Errores:', JSON.stringify(await page.eval(`({
    titulo: document.querySelector('[data-form-errors] .alert__title')?.textContent.trim(),
    primeros: [...document.querySelectorAll('.patient-form__error-list a')].slice(0, 4).map((a) => a.textContent + ' → ' + a.getAttribute('href')),
    foco: document.activeElement.matches('[data-form-errors]'),
    invalidos: document.querySelectorAll('[aria-invalid="true"]').length,
  })`)));
  await page.shot('pf-3-errores');

  // --- Rellenar y crear ------------------------------------------------
  await page.eval(`(() => {
    const set = (name, value) => { const el = document.querySelector('[name="' + name + '"]'); el.value = value; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); };
    set('subject_id', document.querySelector('[name=subject_id] option:nth-child(2)').value);
    set('case_title', 'PRUEBA formulario');
    set('patient_description', 'Paciente de prueba del formulario nuevo');
    set('patient_name', 'Rosa Prieto');
    set('patient_age', '58');
    set('patient_gender', 'femenino');
    set('education_level', 'sin_estudios');
    set('frase_inicial', 'Buenas, doctor. Vengo porque me ahogo al subir las escaleras.');
    set('motivo_consulta', 'Me falta el aire desde hace dos semanas.');
    set('real_diagnosis', 'Insuficiencia cardíaca');
    set('symptoms[0][name]', 'Disnea de esfuerzo');
    set('symptoms[0][reveal]', 'miente');
    set('symptoms[0][lie_text]', 'Dice que es por la edad');
    document.querySelector('[name=personality_type][value=ansioso]').click();
    set('verbosity_level', '4');
    // Una medicación, con el botón de añadir
    document.querySelector('[data-list="medications"] [data-list-add]').click();
  })()`);
  await sleep(200);
  await page.eval(`(() => {
    const med = document.querySelector('[data-list="medications"] [data-list-item] input');
    med.value = 'Furosemida 40 mg';
    // Texto propio para la verbosidad
    document.querySelector('[data-trait="verbosity"] [data-trait-toggle]').click();
    document.querySelector('[name="verbosity_custom"]').value = 'Habla mucho y se va por las ramas (texto propio).';
  })()`);
  console.log('Antes de enviar:', JSON.stringify(await page.eval(`({
    acompanante: document.querySelector('[data-companion-fields]').hidden,
    mentiraVisible: !document.querySelector('[data-list="symptoms"] [data-lie-field]').hidden,
    textoPersonalidad: document.querySelector('[data-trait="personality"] [data-trait-auto]').textContent.slice(0, 50),
    verbosidad: document.querySelector('[data-trait="verbosity"] [data-range-output]').textContent,
    frasesOcultas: [...document.querySelectorAll('input[type=hidden][name^="frases_limite"]')].map((i) => i.value),
    coherenciaOculta: document.querySelector('input[type=hidden][name="ejemplo_coherencia[pregunta]"]')?.value,
  })`)));
  await page.shot('pf-4-relleno');
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('#patient-form').requestSubmit()`);
  await loaded;
  await sleep(800);
  const created = await page.eval(`({ url: location.pathname, h1: document.querySelector('h1')?.textContent.trim(), aviso: document.querySelector('.alert')?.innerText.trim() })`);
  console.log('Tras crear:', JSON.stringify(created));
  await page.shot('pf-5-guardado');
  const id = created.url.match(/pacientes\/(\d+)/)?.[1];

  // --- Editar: vuelve relleno ------------------------------------------
  await page.goto(`/profesor/pacientes/${id}/editar`);
  await sleep(800);
  console.log('Editar relleno:', JSON.stringify(await page.eval(`({
    titulo: document.querySelector('h1').textContent.trim(),
    caso: document.querySelector('[name=case_title]').value,
    sintoma: document.querySelector('[name="symptoms[0][name]"]')?.value,
    revela: document.querySelector('[name="symptoms[0][reveal]"]')?.value,
    mentira: document.querySelector('[name="symptoms[0][lie_text]"]')?.value,
    medicacion: document.querySelector('[name^="medications"][name$="[name]"]')?.value,
    personalidad: document.querySelector('[name=personality_type]:checked')?.value,
    verbosidad: document.querySelector('[name=verbosity_level]').value,
    textoPropioAbierto: document.querySelector('[data-trait="verbosity"] [data-trait-toggle]').getAttribute('aria-expanded'),
    frasesOcultas: [...document.querySelectorAll('[name^="frases_limite"]')].map((i) => i.value),
    coherencia: document.querySelector('[name="ejemplo_coherencia[pregunta]"]')?.value,
  })`)));
  await page.shot('pf-6-editar');
  await page.eval(`document.querySelector('[name=case_title]').value = 'PRUEBA formulario editado'`);
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('#patient-form').requestSubmit()`);
  await loaded;
  await sleep(800);
  console.log('Tras editar:', JSON.stringify(await page.eval(`({ url: location.pathname, h1: document.querySelector('h1')?.textContent.trim(), aviso: document.querySelector('.alert')?.innerText.trim() })`)));
  console.log('ID_PRUEBA=' + id);

  // --- Oscuro, móvil y axe ---------------------------------------------
  await page.goto(`/profesor/pacientes/${id}/editar`);
  await sleep(800);
  await page.scheme('dark');
  await sleep(300);
  await page.shot('pf-7-oscuro');
  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto(`/profesor/pacientes/${id}/editar`);
  await sleep(800);
  await page.shot('pf-8-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.viewport(1280, 900);
  await page.goto(`/profesor/pacientes/${id}/editar`);
  await sleep(800);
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
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 140)), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
}
