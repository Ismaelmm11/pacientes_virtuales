/*
|--------------------------------------------------------------------------
| Pacientes del profesor — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/teacher/patients/index:
|
|   Entrada        "MIS PACIENTES" sube por palabras y aparece "Crear"
|                  (módulo title-reveal.js)
|   Elegir la IA   el menú de "Simular" es un <details>; aquí se cierra con
|                  Esc o al pulsar fuera
|   Publicar /     siempre con confirmación (decisión de Ismael). Se envía
|   Despublicar    por detrás (fetch, sin seguir la redirección: el servidor
|                  manda a la previsualización, que ya no existe, B-25) y se
|                  recarga la lista con un aviso y el paciente abierto.
|                  Publicar sin preguntas: se avisa antes y se ofrece ir al
|                  cuestionario (el servidor no lo permitiría)
|   Eliminar       con confirmación ("no se puede deshacer"); se envía el
|                  formulario normal y el servidor vuelve aquí con su aviso.
|                  Sin JavaScript el botón no se muestra
|
*/

import { revealTitle } from '../modules/title-reveal.js';
import { navigateWithTransition, currentPageName } from '../modules/page-transition.js';
import { morph } from '../modules/smooth.js';

const page = document.querySelector('[data-teacher-patients]');

if (page) {
  const FLASH_KEY = 'simulai-teacher-flash';
  const dialog = document.querySelector('[data-teacher-dialog]');
  const dialogTitle = dialog.querySelector('.dialog__title');
  const dialogText = dialog.querySelector('.dialog__text');
  const confirmButton = dialog.querySelector('[data-dialog-confirm]');
  const cancelButton = dialog.querySelector('[data-dialog-cancel]');
  const flashBox = page.querySelector('[data-teacher-flash]');

  revealTitle(document.querySelector('[data-panel-title]'), [document.querySelector('[data-panel-help]')]);

  /* --- Avisos ------------------------------------------------------------ */

  function showFlash(text, intent = 'success') {
    const template = page.querySelector(`[data-flash-template="${intent}"]`);
    const alert = template.content.firstElementChild.cloneNode(true);
    alert.querySelector('[data-flash-text]').textContent = text;
    // Aparece con suavidad, sin empujar la lista de golpe (F-21)
    morph(flashBox, () => flashBox.replaceChildren(alert), { incoming: () => [alert] });
  }

  // Después de recargar: el aviso guardado y el paciente abierto otra vez
  function restoreAfterReload() {
    let saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(FLASH_KEY) ?? 'null');
      sessionStorage.removeItem(FLASH_KEY);
    } catch { saved = null; }
    if (!saved) return;

    showFlash(saved.text, saved.intent);
    const patient = page.querySelector(`[data-patient-id="${saved.patientId}"]`);
    if (patient) {
      patient.closest('.subject').open = true;
      patient.open = true;
      patient.scrollIntoView({ block: 'center' });
    }
  }

  function reloadWith(text, intent, patientId) {
    try {
      sessionStorage.setItem(FLASH_KEY, JSON.stringify({ text, intent, patientId }));
    } catch {
      // Sin almacenamiento: se recarga sin aviso
    }
    navigateWithTransition(currentPageName(), () => window.location.reload());
  }

  /* --- Ventana de confirmación ------------------------------------------- */

  let resolveDialog = null;

  // Devuelve una promesa: true si se confirma
  function ask({ title, text, confirm, danger = false }) {
    dialogTitle.textContent = title;
    dialogText.textContent = text;
    confirmButton.textContent = confirm;
    confirmButton.classList.toggle('btn--danger', danger);
    confirmButton.classList.toggle('btn--primary', !danger);
    dialog.showModal();
    return new Promise((resolve) => { resolveDialog = resolve; });
  }

  function answer(value) {
    resolveDialog?.(value);
    resolveDialog = null;
    if (dialog.open) dialog.close();
  }

  confirmButton.addEventListener('click', () => answer(true));
  cancelButton.addEventListener('click', () => answer(false));
  dialog.addEventListener('close', () => answer(false));

  /* --- Publicar y despublicar -------------------------------------------- */

  async function publish(form) {
    const published = form.dataset.published === '1';
    const title = form.dataset.caseTitle;
    const patientId = form.closest('[data-patient-id]').dataset.patientId;

    if (!published && form.dataset.hasQuestions !== '1') {
      const goToQuiz = await ask({
        title: 'Falta el cuestionario',
        text: `Para publicar «${title}» necesita al menos una pregunta en su cuestionario.`,
        confirm: 'Ir al cuestionario',
      });
      if (goToQuiz) {
        const quizLink = form.closest('.patient__action').querySelector('a[href$="/test"]');
        if (quizLink) navigateWithTransition('Cuestionario', () => window.location.assign(quizLink.href));
      }
      return;
    }

    const confirmed = await ask(published
      ? {
          title: `¿Despublicar «${title}»?`,
          text: 'Los alumnos dejarán de verlo al momento. Lo que ya hayan hecho con él no se borra.',
          confirm: 'Despublicar',
          danger: true,
        }
      : {
          title: `¿Publicar «${title}»?`,
          text: 'Los alumnos de la asignatura podrán verlo y simular la consulta.',
          confirm: 'Publicar',
        });
    if (!confirmed) return;

    let response;
    try {
      response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        // No se sigue la redirección: lleva a una pantalla que ya no existe
        redirect: 'manual',
        headers: { Accept: 'text/html' },
      });
    } catch {
      showFlash('No se ha podido contactar con el servidor. Inténtalo de nuevo.', 'danger');
      return;
    }

    if (response.type === 'opaqueredirect' || response.ok) {
      reloadWith(published ? `«${title}» se ha despublicado.` : `«${title}» se ha publicado.`, 'success', patientId);
    } else if (response.status === 419) {
      showFlash('Tu sesión ha caducado. Recarga la página y vuelve a entrar.', 'danger');
    } else {
      showFlash('No se ha podido cambiar el estado del paciente. Inténtalo de nuevo.', 'danger');
    }
  }

  /* --- Eliminar ---------------------------------------------------------- */

  async function remove(form) {
    const confirmed = await ask({
      title: `¿Eliminar «${form.dataset.caseTitle}»?`,
      text: 'Se borrará el paciente con su cuestionario. No se puede deshacer.',
      confirm: 'Eliminar',
      danger: true,
    });
    if (confirmed) navigateWithTransition(currentPageName(), () => HTMLFormElement.prototype.submit.call(form));
  }

  page.addEventListener('submit', (event) => {
    const form = event.target;
    if (form.matches('[data-publish-form]')) {
      event.preventDefault();
      publish(form);
    } else if (form.matches('[data-delete-form]')) {
      event.preventDefault();
      remove(form);
    }
  });

  // Sin JavaScript no hay confirmación: el botón solo aparece con él
  page.querySelectorAll('[data-delete-form]').forEach((form) => { form.hidden = false; });

  /* --- Menú de la IA ----------------------------------------------------- */

  function closeMenus(except = null, { returnFocus = false } = {}) {
    page.querySelectorAll('[data-ai-menu][open]').forEach((menu) => {
      if (menu === except) return;
      menu.open = false;
      if (returnFocus) menu.querySelector('summary').focus();
    });
  }

  document.addEventListener('click', (event) => {
    closeMenus(event.target.closest('[data-ai-menu]'));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenus(null, { returnFocus: true });
  });

  page.addEventListener('focusout', (event) => {
    const menu = event.target.closest('[data-ai-menu]');
    if (menu && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });

  restoreAfterReload();
}
