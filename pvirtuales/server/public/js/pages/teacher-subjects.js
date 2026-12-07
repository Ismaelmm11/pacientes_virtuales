/*
|--------------------------------------------------------------------------
| Asignaturas del profesor — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/teacher/subjects/index:
|
|   Entrada     "MIS ASIGNATURAS" sube por palabras y aparece "Crear"
|               (módulo title-reveal.js), como en Mis pacientes
|   Crear       el formulario crece arriba de la lista
|   Editar      la ficha de la asignatura se convierte en el formulario.
|               Solo un formulario abierto a la vez
|   Guardar     se envía por detrás con Accept: application/json. Si falta
|               algo, el servidor responde 422 y los errores (con nuestros
|               textos) se pintan sin recargar. Si va bien, no se sigue la
|               redirección (lleva al detalle, B-34) y la lista se recarga
|               con su aviso y la asignatura abierta
|   Eliminar    ventana con lo que se pierde (el servidor borra sus
|               pacientes en cascada, B-35) y hay que escribir el nombre
|
| Sin JavaScript, Crear y Editar llevan a sus páginas (subjects/create y
| edit) y Eliminar no aparece (no habría confirmación).
| Todo cambio de tamaño se anima con js/modules/smooth.js.
|
*/

import { revealTitle } from '../modules/title-reveal.js';
import { morph, grow, collapse } from '../modules/smooth.js';
import { navigateWithTransition, currentPageName } from '../modules/page-transition.js';

const page = document.querySelector('[data-teacher-subjects]');

if (page) {
  const FLASH_KEY = 'simulai-subjects-flash';
  const createButton = page.querySelector('[data-create-subject]');
  const createSlot = page.querySelector('[data-create-slot]');
  const createTemplate = page.querySelector('[data-create-template]');
  const flashBox = page.querySelector('[data-subjects-flash]');

  // Lo que solo funciona con JavaScript
  page.querySelectorAll('[data-delete-subject]').forEach((node) => { node.hidden = false; });

  revealTitle(page.querySelector('[data-panel-title]'), [createButton]);

  /* --- Avisos ------------------------------------------------------------ */

  function showFlash(text, intent = 'success') {
    const alert = page.querySelector(`[data-flash-template="${intent}"]`).content.firstElementChild.cloneNode(true);
    alert.querySelector('[data-flash-text]').textContent = text;
    morph(flashBox, () => flashBox.replaceChildren(alert), { incoming: () => [alert] });
  }

  function reloadWith(text, subjectId) {
    try {
      sessionStorage.setItem(FLASH_KEY, JSON.stringify({ text, subjectId }));
    } catch {
      // Sin almacenamiento: se recarga sin aviso
    }
    navigateWithTransition(currentPageName(), () => window.location.reload());
  }

  // Después de recargar: el aviso y la asignatura abierta (una nueva es la
  // primera de las suyas: el servidor las ordena de la más reciente)
  function restoreAfterReload() {
    let saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(FLASH_KEY) ?? 'null');
      sessionStorage.removeItem(FLASH_KEY);
    } catch { saved = null; }
    if (!saved) return;

    flashBox.replaceChildren();
    showFlash(saved.text);
    const subject = saved.subjectId === 'newest'
      ? page.querySelector('[data-subject-id]')
      : page.querySelector(`[data-subject-id="${saved.subjectId}"]`);
    if (subject) {
      subject.open = true;
      subject.scrollIntoView({ block: 'center' });
      subject.querySelector('summary').focus({ preventScroll: true });
    }
  }

  /* --- Formularios en el sitio ------------------------------------------- */

  const MESSAGES = {
    name: { required: 'Escribe el nombre de la asignatura.', max: 'El nombre no puede pasar de 100 caracteres.' },
    code: { required: 'Escribe el código de la asignatura.' },
    institution: { required: 'Escribe la institución.' },
  };

  let open = null; // { form, close }

  function focusTitle(form) {
    form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    form.querySelector('[data-form-title]').focus({ preventScroll: true });
  }

  // Comprobación previa, con los mismos límites que el servidor
  function check(form) {
    const errors = {};
    ['name', 'code', 'institution'].forEach((name) => {
      const value = form.elements[name].value.trim();
      if (!value) errors[name] = MESSAGES[name].required;
      else if (name === 'name' && value.length > 100) errors[name] = MESSAGES.name.max;
    });
    return errors;
  }

  function showErrors(form, errors, title = 'Falta algo para guardar') {
    const box = form.querySelector('[data-form-errors]');
    const wasHidden = box.hidden;

    morph(form, () => {
      // Limpia los anteriores
      form.querySelectorAll('.field__error[data-js-error]').forEach((node) => node.remove());
      form.querySelectorAll('[data-field]').forEach((control) => {
        control.removeAttribute('aria-invalid');
        const describedBy = (control.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && !id.endsWith('-error'));
        if (describedBy.length) control.setAttribute('aria-describedby', describedBy.join(' '));
        else control.removeAttribute('aria-describedby');
      });

      const list = form.querySelector('[data-form-error-list]');
      list.replaceChildren();
      Object.entries(errors).forEach(([name, message]) => {
        const control = form.elements[name];
        const error = document.createElement('p');
        error.className = 'field__error';
        error.id = `${control.id}-error`;
        error.dataset.jsError = '';
        error.textContent = message;
        control.closest('.field').append(error);
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', [control.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));

        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `#${control.id}`;
        link.textContent = message;
        link.addEventListener('click', (event) => {
          event.preventDefault();
          control.focus();
        });
        item.append(link);
        list.append(item);
      });

      form.querySelector('[data-form-errors-title]').textContent = title;
      box.hidden = list.children.length === 0 && title === 'Falta algo para guardar';
      if (!box.hidden) box.focus();
    }, { incoming: () => (wasHidden ? [box] : []) });
  }

  async function send(form, subjectId) {
    let response;
    try {
      response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        redirect: 'manual',
        headers: { Accept: 'application/json' },
      });
    } catch {
      return { problem: 'No se ha podido contactar con el servidor. Inténtalo de nuevo.' };
    }

    if (response.type === 'opaqueredirect' || response.ok) return { ok: true };
    if (response.status === 419) return { problem: 'Tu sesión ha caducado. Recarga la página y vuelve a entrar.' };
    if (response.status === 422) {
      const data = await response.json().catch(() => ({}));
      const errors = {};
      // Nuestros textos, no los del servidor; el único límite es el de 100
      Object.entries(data.errors ?? {}).forEach(([name, messages]) => {
        if (!MESSAGES[name]) return;
        const tooLong = MESSAGES[name].max && messages.some((message) => message.includes('100'));
        errors[name] = tooLong ? MESSAGES[name].max : MESSAGES[name].required;
      });
      return { errors };
    }
    return { problem: subjectId ? 'No se han podido guardar los cambios. Inténtalo de nuevo.' : 'No se ha podido crear la asignatura. Inténtalo de nuevo.' };
  }

  function setupForm(form, { subjectId = null, close }) {
    let sending = false;
    const submit = form.querySelector('button[type="submit"]');

    form.querySelector('[data-cancel]').addEventListener('click', () => close(true));

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (sending) return;

      const errors = check(form);
      if (Object.keys(errors).length) {
        showErrors(form, errors);
        return;
      }

      sending = true;
      submit.setAttribute('aria-disabled', 'true');
      const result = await send(form, subjectId);
      if (result.ok) {
        reloadWith(subjectId ? 'Asignatura guardada.' : 'Asignatura creada.', subjectId ?? 'newest');
        return;
      }
      sending = false;
      submit.removeAttribute('aria-disabled');
      if (result.errors) showErrors(form, result.errors);
      else showErrors(form, {}, result.problem);
    });
  }

  function closeOpen() {
    open?.close(false);
    open = null;
  }

  // Crear: crece arriba de la lista
  // Crear y Editar son enlaces a sus páginas (sin JavaScript); aquí se
  // abren en el sitio
  createButton.addEventListener('click', (event) => {
    event.preventDefault();
    closeOpen();
    const form = createTemplate.content.firstElementChild.cloneNode(true);
    const close = (focus) => {
      open = null;
      createButton.hidden = false;
      if (focus) createButton.focus({ preventScroll: true });
      collapse(form, () => form.remove());
    };
    setupForm(form, { close });
    open = { form, close };
    createButton.hidden = true;
    createSlot.append(form);
    grow(form);
    focusTitle(form);
  });

  // Editar: la ficha se convierte en el formulario
  page.addEventListener('click', (event) => {
    const button = event.target.closest('[data-edit-subject]');
    if (!button) return;
    event.preventDefault();
    closeOpen();

    const subject = button.closest('[data-subject-id]');
    const body = subject.querySelector('[data-subject-body]');
    const view = body.querySelector('[data-subject-view]');
    const form = body.querySelector('template[data-subject-form]').content.firstElementChild.cloneNode(true);

    const close = (focus) => {
      open = null;
      morph(body, () => {
        form.replaceWith(view);
        if (focus) view.querySelector('[data-edit-subject]').focus({ preventScroll: true });
      }, { out: [form], incoming: () => [view] });
    };
    setupForm(form, { subjectId: subject.dataset.subjectId, close });
    open = { form, close };

    morph(body, () => {
      view.replaceWith(form);
      focusTitle(form);
    }, { out: [view], incoming: () => [form] });
  });

  /* --- Eliminar ---------------------------------------------------------- */

  const dialog = document.querySelector('[data-delete-dialog]');
  const dialogTitle = dialog.querySelector('[data-delete-title]');
  const dialogText = dialog.querySelector('[data-delete-text]');
  const nameInput = dialog.querySelector('[data-delete-input]');
  const confirmButton = dialog.querySelector('[data-dialog-confirm]');
  let pending = null;

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const normalize = (text) => text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
  const matches = () => pending && normalize(nameInput.value) === normalize(pending.dataset.name);

  page.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-delete-subject]');
    if (!form) return;
    event.preventDefault();
    pending = form;

    const patients = Number(form.dataset.patients);
    const students = Number(form.dataset.students);
    dialogTitle.textContent = `¿Eliminar «${form.dataset.name}»?`;
    dialogText.textContent = patients
      ? `Se borrarán también sus ${plural(patients, 'paciente', 'pacientes')}, con todo lo que ${students ? `hicieron con ${patients === 1 ? 'él' : 'ellos'} sus ${plural(students, 'alumno', 'alumnos')}` : 'tengan'}: consultas, respuestas y notas. No se puede deshacer.`
      : `No tiene pacientes.${students ? ` ${students === 1 ? 'Su alumno dejará' : `Sus ${students} alumnos dejarán`} de estar inscritos.` : ''} No se puede deshacer.`;
    nameInput.value = '';
    confirmButton.setAttribute('aria-disabled', 'true');
    dialog.showModal();
    nameInput.focus();
  });

  nameInput.addEventListener('input', () => {
    confirmButton.setAttribute('aria-disabled', String(!matches()));
  });

  // Enter en el campo confirma (si el nombre coincide)
  nameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      confirmButton.click();
    }
  });

  confirmButton.addEventListener('click', () => {
    if (!matches()) {
      nameInput.focus();
      return;
    }
    const form = pending;
    pending = null;
    dialog.close();
    const subject = form.closest('[data-subject-id]');
    collapse(subject, () => navigateWithTransition(currentPageName(), () => HTMLFormElement.prototype.submit.call(form)));
  });

  dialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (pending) pending.querySelector('button').focus();
    pending = null;
  });

  restoreAfterReload();
}
