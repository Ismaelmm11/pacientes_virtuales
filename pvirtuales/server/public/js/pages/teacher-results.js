/*
|--------------------------------------------------------------------------
| Resultados — SimulAI
|--------------------------------------------------------------------------
|
| Lista (pages/teacher/results/index): "RESULTADOS" sube por palabras.
|
| Un paciente (pages/teacher/results/patient):
|   Pestañas    Notas · Sin entregar · Estadísticas (js/modules/tabs.js)
|   Publicar /  con confirmación. Publicar enseña las notas a los alumnos
|   Despublicar y además CIERRA el paciente (nadie más puede hacer la
|               consulta, D-06); despublicar las oculta y lo reabre. Se
|               envía el formulario normal y el servidor vuelve aquí con su
|               aviso. Sin JavaScript se envía sin confirmar
|
*/

import { revealTitle } from '../modules/title-reveal.js';
import { createTabs } from '../modules/tabs.js';
import { smoothDetails } from '../modules/smooth.js';

const list = document.querySelector('[data-teacher-results]');
if (list) {
  revealTitle(list.querySelector('[data-panel-title]'));
}

const page = document.querySelector('[data-patient-results]');
if (page) {
  createTabs(page, { key: 'simulai:results-tab' });

  const dialog = document.querySelector('[data-publish-dialog]');
  const title = dialog.querySelector('.dialog__title');
  const text = dialog.querySelector('.dialog__text');
  const confirm = dialog.querySelector('[data-dialog-confirm]');
  let pending = null;

  const MESSAGES = {
    publish: (name) => ({
      title: `¿Publicar los resultados de «${name}»?`,
      text: 'Tus alumnos verán su nota y las correcciones. Además, el paciente se cierra: nadie más podrá hacer la consulta. Puedes despublicarlos después.',
      confirm: 'Publicar',
      danger: false,
    }),
    unpublish: (name) => ({
      title: `¿Despublicar los resultados de «${name}»?`,
      text: 'Tus alumnos dejarán de ver su nota y el paciente vuelve a abrirse para hacer la consulta.',
      confirm: 'Despublicar',
      danger: true,
    }),
  };

  page.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-publish]');
    if (!form || form.dataset.confirmed) return;
    event.preventDefault();
    const message = MESSAGES[form.dataset.publish](form.dataset.caseTitle);
    title.textContent = message.title;
    text.textContent = message.text;
    confirm.textContent = message.confirm;
    confirm.classList.toggle('btn--danger', message.danger);
    confirm.classList.toggle('btn--primary', !message.danger);
    pending = form;
    dialog.showModal();
  });

  dialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (pending) pending.querySelector('button').focus();
    pending = null;
  });
  confirm.addEventListener('click', () => {
    const form = pending;
    pending = null;
    dialog.close();
    form.dataset.confirmed = 'true';
    // requestSubmit: pasa por la cortina entre páginas
    form.requestSubmit();
  });
}

/* --- "Ver los datos" de las gráficas: se despliega con suavidad (F-21) ---- */

document.querySelectorAll('details.chart__data').forEach((details) => {
  smoothDetails(details, details.querySelector('.chart__data-body'));
});
