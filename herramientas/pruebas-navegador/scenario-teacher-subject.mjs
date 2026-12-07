// Página de una asignatura (alumnos y colaboradores) con sesión real
// (profesor1, asignatura SUBJECT_ID, por defecto 6).
// ⚠ Inscribir e invitar ENVÍA EMAILS: usar un servidor con MAIL_MAILER=log
// (ver README) y solo direcciones @example.test.
// Deja invitaciones @example.test y quita a un alumno (REMOVE_ID, por
// defecto 11): limpiar y volver a inscribirlo desde tinker después.
const ID = process.env.SUBJECT_ID ?? '6';
const REMOVE_ID = process.env.REMOVE_ID ?? '11';
const URL = `/profesor/asignaturas/${ID}`;

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  await page.goto('/login');
  await sleep(400);
  let loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = 'profesor1@test.com'; f.querySelector('[name=password]').value = ${JSON.stringify(process.env.TEST_PASSWORD ?? 'password')}; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;

  const state = () => page.eval(`({
    url: location.pathname + location.hash,
    pestana: document.querySelector('[role=tab][aria-selected=true]')?.dataset.tab,
    aviso: document.querySelector('main > .alert')?.innerText.trim(),
    resultado: document.querySelector('[data-bulk-result]')?.innerText.replace(/\\n+/g, ' | ').trim(),
    error: document.querySelector('[data-form-error]')?.textContent.trim(),
    foco: (document.activeElement.innerText || document.activeElement.id || '').replace(/\\n+/g, ' ').slice(0, 50),
  })`);

  await page.goto(URL + '#colaboradores');
  await sleep(900);
  console.log('Desde #colaboradores:', JSON.stringify(await state()));
  await page.goto(URL + '?vista=1#alumnos');
  await sleep(900);
  console.log('Página:', JSON.stringify(await page.eval(`({
    titulo: document.querySelector('h1').textContent.trim(),
    detalles: document.querySelector('.teacher-subject__details')?.textContent.replace(/\\s+/g, ' ').trim(),
    pestanas: [...document.querySelectorAll('[role=tab]')].map((t) => t.textContent.replace(/\\s+/g, ' ').trim() + (t.getAttribute('aria-selected') === 'true' ? ' (activa)' : '')),
    alumnos: [...document.querySelectorAll('#alumnos [data-person]')].map((p) => p.querySelector('.person__name').textContent),
    invitados: document.querySelectorAll('#alumnos .person--invited').length,
    colaboradoresOculto: document.querySelector('#colaboradores').hidden,
  })`)));
  await page.shot('tsj-1-alumnos');

  // Teclado: flecha derecha cambia de pestaña
  await page.eval(`document.querySelector('[data-tab=alumnos]').focus(); document.querySelector('[data-tab=alumnos]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`);
  await sleep(700);
  console.log('Flecha:', JSON.stringify(await state()));
  await page.shot('tsj-2-colaboradores');
  await page.eval(`document.querySelector('[data-tab=alumnos]').click()`);
  await sleep(700);

  // Pegar: cuenta en vivo y envío vacío
  await page.eval(`(() => { const t = document.querySelector('[data-paste-input]'); t.value = 'Nuevo Uno <nuevo1@example.test>, nuevo2@example.test\\nalumno1@test.com; pepe@ nuevo2@example.test'; t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  console.log('Cuenta:', await page.eval(`document.querySelector('[data-paste-count]').textContent`));
  await page.shot('tsj-3-pegar');
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('[data-paste]').requestSubmit()`);
  await loaded;
  await sleep(1000);
  console.log('Tras pegar:', JSON.stringify(await state()));
  await page.shot('tsj-4-resultado');

  await page.eval(`(() => { const t = document.querySelector('[data-paste-input]'); t.value = 'hola'; t.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-paste]').requestSubmit(); })()`);
  await sleep(300);
  console.log('Pegar sin emails:', await page.eval(`document.querySelector('[data-paste-count]').textContent + ' | foco: ' + document.activeElement.id`));

  // Invitar colaborador: mal y bien
  await page.eval(`document.querySelector('[data-tab=colaboradores]').click()`);
  await sleep(600);
  loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('[data-invite]'); f.elements.email.value = 'abc'; f.requestSubmit(); })()`);
  await loaded;
  await sleep(900);
  console.log('Invitar mal:', JSON.stringify(await state()));
  // Invitar bien: desactivado mientras falten las plantillas de correo (E-01, E-19: hoy da 500)
  if (process.env.WITH_INVITE) {
  loaded = page.waitLoad();
    await page.eval(`(() => { const f = document.querySelector('[data-invite]'); f.elements.email.value = 'colab@example.test'; f.requestSubmit(); })()`);
    await loaded;
    await sleep(900);
    console.log('Invitar bien:', JSON.stringify(await state()), await page.eval(`document.querySelectorAll('#colaboradores .person--invited').length + ' invitados'`));

  }

  // Reenviar la invitación de nuevo1
  await page.eval(`document.querySelector('[data-tab=alumnos]').click()`);
  await sleep(500);
  loaded = page.waitLoad();
  await page.eval(`[...document.querySelectorAll('#alumnos .person--invited')].find((p) => p.textContent.includes('nuevo1@example.test')).querySelector('form').requestSubmit()`);
  await loaded;
  await sleep(900);
  console.log('Reenviar:', JSON.stringify(await state()));

  // Quitar a un alumno
  await page.eval(`[...document.querySelectorAll('#alumnos [data-remove-person]')].find((f) => f.action.endsWith('/alumnos/${REMOVE_ID}')).requestSubmit()`);
  await sleep(500);
  console.log('Confirmar:', await page.eval(`document.querySelector('[data-remove-dialog] .dialog__title').textContent + ' | ' + document.querySelector('[data-remove-dialog] .dialog__text').textContent`));
  await page.shot('tsj-5-quitar');
  loaded = page.waitLoad();
  await page.eval(`document.querySelector('[data-remove-dialog] [data-dialog-confirm]').click()`);
  await loaded;
  await sleep(900);
  console.log('Tras quitar:', JSON.stringify(await state()), await page.eval(`document.querySelectorAll('#alumnos [data-person]').length + ' alumnos'`));

  // Oscuro, móvil y axe
  await page.scheme('dark');
  await sleep(300);
  await page.shot('tsj-6-oscuro');
  await page.viewport(320, 900, true);
  await page.scheme('light');
  await page.goto(URL + '#alumnos');
  await sleep(900);
  await page.shot('tsj-7-movil');
  console.log('Desborde a 320 px:', await page.eval('document.documentElement.scrollWidth > innerWidth'));
  await page.viewport(1280, 900);
  await page.goto(URL + '?axe=1#alumnos');
  await sleep(900);
  await page.eval(`new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
    s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
    document.head.append(s);
  })`);
  for (const tab of ['alumnos', 'colaboradores']) {
    await page.eval(`document.querySelector('[data-tab=${tab}]').click()`);
    await sleep(600);
    for (const scheme of ['light', 'dark']) {
      await page.scheme(scheme);
      await sleep(300);
      const r = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] } })
        .then((r) => ({ violaciones: r.violations.map((v) => v.id + ' ' + v.nodes.length + ' ' + v.nodes[0].target.join(' ') + ' | ' + (v.nodes[0].failureSummary || '').slice(0, 160)), revisar: r.incomplete.map((v) => v.id) }))`);
      console.log(`axe ${tab} (${scheme}):`, JSON.stringify(r));
    }
  }
}
