/*
|--------------------------------------------------------------------------
| Una asignatura: alumnos y colaboradores — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/teacher/subjects/show. Sin este fichero se ven las dos
| secciones seguidas, se puede añadir un alumno (un email), importar un CSV,
| invitar y reenviar; no se puede quitar (no habría confirmación). Con él:
|
|   Pestañas      Alumnos / Profesores colaboradores (patrón ARIA de
|                 pestañas: flechas, Inicio y Fin). Abre la del #hash
|                 (#alumnos, #colaboradores), la del formulario que volvió
|                 con error o resultado, o la última usada
|   Pegar emails  cuenta los válidos mientras se escribe; al enviar, los
|                 convierte en un CSV y lo manda por la importación del
|                 servidor (bulk-enroll), que devuelve el resumen
|   Buscar        filtra la lista de alumnos (si hay más de 8)
|   Quitar        con confirmación; la fila se encoge y se envía
|
| Los cambios de tamaño se animan con js/modules/smooth.js.
| Todo texto se escribe con textContent.
|
*/

import { collapse, smoothDetails } from '../modules/smooth.js';
import { createTabs } from '../modules/tabs.js';
import { navigateWithTransition, currentPageName } from '../modules/page-transition.js';

const page = document.querySelector('[data-teacher-subject]');

if (page) {
  const TAB_KEY = 'simulai:subject-tab';

  /* --- Pestañas (js/modules/tabs.js) ------------------------------------ */

  // Abre la del #ancla, la del formulario que volvió o la última usada
  createTabs(page, { key: TAB_KEY, initial: [page.dataset.initialTab] });

  /* --- Pegar emails -------------------------------------------------------- */

  const pasteForm = page.querySelector('[data-paste]');
  const pasteInput = pasteForm?.querySelector('[data-paste-input]');
  const pasteCount = pasteForm?.querySelector('[data-paste-count]');
  const csvForm = page.querySelector('[data-paste-form]');
  const EMAIL = /^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]+$/;

  // "Laura <laura@uni.es>, pablo@uni.es; ..." → válidos (sin repetir) y no válidos
  function parse(text) {
    const valid = [];
    const invalid = [];
    text.split(/[\s,;]+/)
      .map((piece) => piece.replace(/^[<("']+|[>)"'.]+$/g, '').trim())
      .filter(Boolean)
      .forEach((piece) => {
        const email = piece.toLowerCase();
        if (EMAIL.test(email)) {
          if (!valid.includes(email)) valid.push(email);
        } else if (piece.includes('@')) {
          invalid.push(piece);
        }
      });
    return { valid, invalid };
  }

  function updateCount() {
    const { valid, invalid } = parse(pasteInput.value);
    if (!valid.length && !invalid.length) {
      pasteCount.textContent = '';
      return { valid, invalid };
    }
    const parts = [`${valid.length} ${valid.length === 1 ? 'email válido' : 'emails válidos'}`];
    if (invalid.length) {
      const shown = invalid.slice(0, 3).join(', ') + (invalid.length > 3 ? '…' : '');
      parts.push(`${invalid.length} no ${invalid.length === 1 ? 'válido' : 'válidos'} (${shown})`);
    }
    pasteCount.textContent = parts.join(' · ');
    return { valid, invalid };
  }

  if (pasteForm && csvForm) {
    pasteInput.addEventListener('input', updateCount);
    updateCount();

    let sending = false;
    pasteForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (sending) return;
      const { valid, invalid } = updateCount();
      if (!valid.length) {
        pasteCount.textContent = invalid.length
          ? 'Ninguno de los emails es válido. Revísalos.'
          : 'Escribe o pega al menos un email.';
        pasteInput.setAttribute('aria-invalid', 'true');
        pasteInput.focus();
        return;
      }
      // Un CSV con una columna: la importación del servidor lee cualquier email
      const file = new File([`email\n${valid.join('\n')}\n`], 'emails.csv', { type: 'text/csv' });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      csvForm.querySelector('input[type="file"]').files = transfer.files;
      sending = true;
      pasteForm.querySelector('button[type="submit"]').setAttribute('aria-disabled', 'true');
      try { sessionStorage.setItem(TAB_KEY, 'alumnos'); } catch { /* sin almacenamiento */ }
      navigateWithTransition(currentPageName(), () => HTMLFormElement.prototype.submit.call(csvForm));
    });
  }

  // Al volver con un error o un resultado, el foco va a él
  // (tras la carga: el navegador mueve el foco al #ancla al terminar)
  const returned = page.querySelector('[data-form-error], [data-bulk-result]');
  if (returned) {
    const focusReturned = () => {
      returned.scrollIntoView({ block: 'center' });
      returned.focus({ preventScroll: true });
    };
    if (document.readyState === 'complete') requestAnimationFrame(focusReturned);
    else window.addEventListener('load', () => requestAnimationFrame(focusReturned), { once: true });
  }

  /* --- Buscar alumnos ---------------------------------------------------- */

  const filter = page.querySelector('[data-filter]');
  if (filter) {
    const list = page.querySelector('[data-filter-list]');
    const people = [...list.querySelectorAll('[data-person]')];
    const empty = page.querySelector('[data-filter-empty]');
    const count = page.querySelector('[data-filter-count]');
    const total = count.textContent;

    filter.addEventListener('input', () => {
      const query = filter.value.trim().toLowerCase();
      let shown = 0;
      people.forEach((person) => {
        const match = !query || person.dataset.search.includes(query);
        person.hidden = !match;
        if (match) shown += 1;
      });
      empty.hidden = shown > 0;
      list.hidden = shown === 0;
      count.textContent = query ? `${shown} de ${total}` : total;
    });
  }

  /* --- Quitar ------------------------------------------------------------ */

  const dialog = document.querySelector('[data-remove-dialog]');
  const dialogTitle = dialog.querySelector('.dialog__title');
  const dialogText = dialog.querySelector('.dialog__text');
  const subjectName = page.querySelector('.teacher-subject__title').textContent.trim();
  let pending = null;

  page.querySelectorAll('[data-remove-person]').forEach((form) => { form.hidden = false; });

  page.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-remove-person]');
    if (!form) {
      // Reenviar o invitar: volver a esta pestaña
      const panel = event.target.closest('[data-panel]');
      if (panel) {
        try { sessionStorage.setItem(TAB_KEY, panel.dataset.panel); } catch { /* sin almacenamiento */ }
      }
      return;
    }
    event.preventDefault();
    pending = form;
    const name = form.dataset.name;
    dialogTitle.textContent = `¿Quitar a ${name}?`;
    dialogText.textContent = form.dataset.what === 'profesor'
      ? `Dejará de colaborar en «${subjectName}»: ya no podrá crear pacientes en ella. Los que creó se quedan.`
      : `Dejará de ver los pacientes de «${subjectName}». Sus consultas y notas no se borran.`;
    dialog.showModal();
  });

  dialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (pending) pending.querySelector('button').focus();
    pending = null;
  });
  dialog.querySelector('[data-dialog-confirm]').addEventListener('click', () => {
    const form = pending;
    pending = null;
    dialog.close();
    try { sessionStorage.setItem(TAB_KEY, form.closest('[data-panel]').dataset.panel); } catch { /* sin almacenamiento */ }
    collapse(form.closest('[data-person]'), () => navigateWithTransition(currentPageName(), () => HTMLFormElement.prototype.submit.call(form)));
  });
}

/* --- Desplegables "Ver los emails" y "Ver N más": con suavidad (F-21) ----- */

document.querySelectorAll('details.subject-bulk').forEach((details) => {
  smoothDetails(details, details.querySelector('.subject-bulk__list'));
});
document.querySelectorAll('details.subject-more').forEach((details) => {
  smoothDetails(details, details.querySelector(':scope > .person-list'));
});
