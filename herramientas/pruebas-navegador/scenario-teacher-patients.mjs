// Pacientes del profesor con sesión real (profesor1@test.com).
// Publicar y despublicar se prueban de verdad sobre "ads" (id 28, borrador
// con preguntas) y se deja como estaba. Eliminar solo hasta la ventana.
const EMAIL = 'profesor1@test.com';
const PASSWORD = process.env.TEST_PASSWORD ?? 'password';
const DRAFT = 28;          // "ads": borrador con preguntas
const NO_QUESTIONS = 29;   // "Cáncer de pulmón": borrador sin preguntas

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light', 'reduce');
  await page.goto('/login');
  await sleep(400);
  const loaded = page.waitLoad();
  await page.eval(`(() => {
    const form = document.querySelector('form[action*="login"]');
    form.querySelector('[name=email]').value = ${JSON.stringify(EMAIL)};
    form.querySelector('[name=password]').value = ${JSON.stringify(PASSWORD)};
    HTMLFormElement.prototype.submit.call(form);
  })()`);
  await loaded;

  const open = (id) => `(() => { const p = document.querySelector('[data-patient-id="${id}"]'); p.closest('.subject').open = true; p.open = true; p.scrollIntoView({ block: 'center' }); })()`;
  const state = (id) => page.eval(`(() => {
    const p = document.querySelector('[data-patient-id="${id}"]');
    return { insignia: p.querySelector('.badge__text').textContent.trim(), boton: p.querySelector('[data-publish-form] button').textContent.trim(), aviso: document.querySelector('[data-teacher-flash]').innerText.trim(), abierto: p.open };
  })()`);

  await page.scheme('light', 'no-preference');
  await page.goto('/profesor/pacientes');
  await sleep(1500);
  console.log('Lista:', JSON.stringify(await page.eval(`[...document.querySelectorAll('.subject')].map((s) => s.querySelector('.subject__summary').innerText.replace(/\\s+/g, ' ').trim() + ' → ' + [...s.querySelectorAll('.patient__summary')].map((p) => p.innerText.replace(/\\s+/g, ' ').trim()).join(' | '))`)));
  await page.eval(open(DRAFT));
  await sleep(600);
  await page.shot('tp-1-abierto');

  // Menú de la IA
  await page.eval(`document.querySelector('[data-patient-id="${DRAFT}"] [data-ai-menu] summary').click()`);
  await sleep(300);
  console.log('IA:', JSON.stringify(await page.eval(`[...document.querySelectorAll('[data-patient-id="${DRAFT}"] .ai-menu__item')].map((a) => a.textContent.trim() + ' → ' + new URL(a.href).pathname)`)));
  await page.shot('tp-2-menu-ia');
  await page.eval(`document.body.click()`);

  // Publicar sin preguntas
  await page.eval(open(NO_QUESTIONS));
  await page.eval(`document.querySelector('[data-patient-id="${NO_QUESTIONS}"] [data-publish-form] button').click()`);
  await sleep(400);
  console.log('Sin preguntas:', JSON.stringify(await page.eval(`({ titulo: document.querySelector('[data-teacher-dialog] .dialog__title').textContent, boton: document.querySelector('[data-dialog-confirm]').textContent })`)));
  await page.shot('tp-3-sin-preguntas');
  await page.eval(`document.querySelector('[data-dialog-cancel]').click()`);

  // Publicar de verdad y despublicar (vuelve a como estaba)
  await page.eval(open(DRAFT));
  console.log('Antes:', JSON.stringify(await state(DRAFT)));
  for (const step of ['publicar', 'despublicar']) {
    await page.eval(`document.querySelector('[data-patient-id="${DRAFT}"] [data-publish-form] button').click()`);
    await sleep(400);
    if (step === 'publicar') await page.shot('tp-4-confirmar');
    const reloaded = page.waitLoad();
    await page.eval(`document.querySelector('[data-dialog-confirm]').click()`);
    await reloaded;
    await sleep(800);
    console.log(`Tras ${step}:`, JSON.stringify(await state(DRAFT)));
    if (step === 'publicar') await page.shot('tp-5-publicado');
  }

  // Eliminar: solo la ventana
  await page.eval(`document.querySelector('[data-patient-id="${DRAFT}"] [data-delete-form] button').click()`);
  await sleep(400);
  console.log('Eliminar:', JSON.stringify(await page.eval(`({ titulo: document.querySelector('[data-teacher-dialog] .dialog__title').textContent, texto: document.querySelector('[data-teacher-dialog] .dialog__text').textContent })`)));
  await page.shot('tp-6-eliminar');
  await page.eval(`document.querySelector('[data-dialog-cancel]').click()`);

  // Oscuro y móvil
  await page.scheme('dark');
  await sleep(300);
  await page.shot('tp-7-oscuro');
  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto('/profesor/pacientes');
  await sleep(1500);
  await page.eval(open(DRAFT));
  await sleep(600);
  await page.shot('tp-8-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));

  // axe con un paciente abierto y el menú de la IA desplegado
  await page.viewport(1280, 900);
  await page.goto('/profesor/pacientes');
  await sleep(1500);
  await page.eval(open(DRAFT));
  await page.eval(`document.querySelector('[data-patient-id="${DRAFT}"] [data-ai-menu]').open = true`);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await sleep(400);
    const r = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
      .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 120)), revisar: r.incomplete.map((v) => v.id) }))`);
    console.log(`axe (${scheme}):`, JSON.stringify(r));
  }
}
