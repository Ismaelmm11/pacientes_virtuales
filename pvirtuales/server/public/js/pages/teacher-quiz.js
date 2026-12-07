/*
|--------------------------------------------------------------------------
| Cuestionario del profesor — SimulAI
|--------------------------------------------------------------------------
|
| Página pages/patients/test. Sin este fichero se puede editar, añadir y
| cambiar todo con enlaces (el servidor pinta el formulario en su sitio),
| salvo borrar, añadir opciones y abrir los ajustes. Con él:
|
|   Editar / Añadir   el formulario se abre en el sitio, sin recargar.
|                     Solo uno abierto a la vez. Cancelar vuelve a la
|                     tarjeta
|   Tipo              al cambiarlo, el formulario se ajusta con suavidad
|   Opciones          añadir y quitar (2 a 6); el círculo "Correcta" lleva
|                     como valor el texto de su opción
|   Eliminar          con confirmación; la tarjeta se encoge y se envía
|   Ajustes           ventana con la frase de lo que pasará en vivo y las
|                     mismas comprobaciones que el servidor
|                     (Patient::validateRandomConfig), dichas en claro
|   Tras guardar      la página vuelve a la pregunta guardada
|
| Todo cambio de tamaño se anima con js/modules/smooth.js (GSAP).
| Todo texto se escribe con textContent.
|
*/

import { morph, grow, collapse, finish, smoothDetails } from '../modules/smooth.js';

const root = document.querySelector('[data-teacher-quiz]');

if (root) {
  const list = root.querySelector('[data-question-list]');
  const addButton = root.querySelector('[data-add-question]');
  const emptyState = root.querySelector('[data-quiz-empty]');
  const newTemplate = root.querySelector('[data-new-form]');
  const RETURN_KEY = 'simulai:teacher-quiz:return';

  const slotOf = (item) => item.querySelector(':scope > [data-slot]');
  const openItem = () => [...list.children].find((item) => slotOf(item)?.querySelector('[data-question-form]'));
  const clone = (template) => template.content.firstElementChild.cloneNode(true);

  function setAddVisible(visible) {
    addButton.hidden = !visible;
  }

  /* --- Un formulario de pregunta ----------------------------------------- */

  function setupForm(form) {
    if (form.dataset.ready) return;
    form.dataset.ready = 'true';

    const options = form.querySelector('[data-options]');
    const optionTemplate = form.querySelector('[data-option-template]');
    const addOption = form.querySelector('[data-add-option]');
    let nextIndex = options.children.length;

    // Tipo: lo que sobra se desvanece, el formulario se ajusta, lo nuevo aparece
    const blocks = [...form.querySelectorAll('[data-when]')];
    form.addEventListener('change', (event) => {
      if (!event.target.matches('[data-question-type]')) return;
      const type = event.target.value;
      const visible = blocks.filter((block) => block.dataset.when.split(' ').includes(type));
      const appearing = visible.filter((block) => block.hidden);
      morph(form, () => blocks.forEach((block) => { block.hidden = !visible.includes(block); }), {
        out: blocks.filter((block) => !visible.includes(block)),
        incoming: () => appearing,
      });
    });

    // Opciones: letras, mínimo 2 y máximo 6
    function renumber() {
      const rows = [...options.children].filter((row) => !row.dataset.leaving);
      rows.forEach((row, i) => {
        const letter = String.fromCharCode(65 + i);
        const text = row.querySelector('[data-option-text]');
        text.placeholder = `Opción ${letter}`;
        text.setAttribute('aria-label', `Opción ${letter}`);
        row.querySelector('[data-option-correct]').setAttribute('aria-label', `Opción ${letter} es la correcta`);
        const remove = row.querySelector('[data-remove-option]');
        remove.setAttribute('aria-label', `Quitar la opción ${letter}`);
        remove.hidden = rows.length <= 2;
      });
      addOption.hidden = rows.length >= 6;
    }

    // El círculo "Correcta" envía el texto de su opción
    options.addEventListener('input', (event) => {
      if (!event.target.matches('[data-option-text]')) return;
      event.target.closest('[data-option]').querySelector('[data-option-correct]').value = event.target.value.trim();
    });

    addOption.addEventListener('click', () => {
      const index = String(nextIndex++);
      const html = optionTemplate.innerHTML.replaceAll('__INDEX__', index).replaceAll('__LETTER__', '');
      const row = document.createRange().createContextualFragment(html).querySelector('[data-option]');
      options.append(row);
      renumber();
      grow(row);
      row.querySelector('[data-option-text]').focus();
    });

    options.addEventListener('click', (event) => {
      const button = event.target.closest('[data-remove-option]');
      const row = button?.closest('[data-option]');
      if (!row || row.dataset.leaving) return;
      row.dataset.leaving = 'true';
      // Si era la correcta, deja de serlo; y el foco no se pierde
      const radio = row.querySelector('[data-option-correct]');
      radio.checked = false;
      row.querySelectorAll('input').forEach((input) => { input.disabled = true; });
      const neighbour = row.previousElementSibling ?? row.nextElementSibling;
      neighbour?.querySelector('[data-option-text]').focus();
      renumber();
      collapse(row, () => row.remove());
    });

    renumber();

    const fold = form.querySelector('.question-form__fold');
    smoothDetails(fold, fold.querySelector('.question-form__fold-body'));

    // Los enlaces de la lista de errores llevan a su campo (y abren la explicación)
    form.querySelector('[data-form-errors]')?.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const field = form.querySelector(link.getAttribute('href'));
      if (!field) return;
      event.preventDefault();
      const details = field.closest('details');
      if (details) details.open = true;
      field.focus();
    });

    form.querySelector('[data-cancel]').addEventListener('click', (event) => {
      event.preventDefault();
      closeForm(form.closest('[data-question]'), true);
    });

    // Al guardar: no dos envíos, y recordar a qué pregunta volver
    let sending = false;
    form.addEventListener('submit', (event) => {
      if (sending) {
        event.preventDefault();
        return;
      }
      sending = true;
      form.querySelector('button[type="submit"]').setAttribute('aria-disabled', 'true');
      sessionStorage.setItem(RETURN_KEY, form.closest('[data-question]').dataset.question);
    });
  }

  function focusTitle(form) {
    form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    form.querySelector('[data-form-title]').focus({ preventScroll: true });
  }

  /* --- Abrir y cerrar en el sitio ---------------------------------------- */

  function openForm(item) {
    const current = openItem();
    if (current && current !== item) closeForm(current, false);

    if (item.dataset.question === 'new') {
      const form = slotOf(item).firstElementChild;
      setupForm(form);
      list.append(item);
      setAddVisible(false);
      emptyState.hidden = true;
      grow(item);
      focusTitle(form);
      return;
    }

    const slot = slotOf(item);
    const form = clone(item.querySelector('template[data-view="form"]'));
    setupForm(form);
    setAddVisible(false);
    morph(item, () => {
      slot.replaceChildren(form);
      focusTitle(form);
    }, { out: [slot.firstElementChild], incoming: () => [form] });
  }

  function closeForm(item, focus) {
    setAddVisible(true);

    if (item.dataset.question === 'new') {
      if (focus) addButton.focus({ preventScroll: true });
      collapse(item, () => {
        item.remove();
        if (!list.querySelector('[data-question]')) emptyState.hidden = false;
      });
      return;
    }

    const slot = slotOf(item);
    const article = clone(item.querySelector('template[data-view="card"]'));
    setupCard(article);
    morph(item, () => {
      slot.replaceChildren(article);
      if (focus) article.querySelector('[data-edit]').focus({ preventScroll: true });
    }, { out: [slot.firstElementChild], incoming: () => [article] });
  }

  function newItem() {
    const item = document.createElement('li');
    item.id = 'nueva-pregunta';
    item.dataset.question = 'new';
    const slot = document.createElement('div');
    slot.dataset.slot = '';
    slot.append(clone(newTemplate));
    item.append(slot);
    return item;
  }

  addButton.addEventListener('click', (event) => {
    event.preventDefault();
    openForm(newItem());
  });

  /* --- Tarjetas: editar y eliminar --------------------------------------- */

  const deleteDialog = document.querySelector('[data-delete-dialog]');
  let pendingDelete = null;

  function setupCard(article) {
    article.querySelector('[data-delete-form]').hidden = false;
  }

  list.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit]');
    if (edit) {
      event.preventDefault();
      openForm(edit.closest('[data-question]'));
    }
  });

  list.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-delete-form]');
    if (!form || form.dataset.confirmed) return;
    event.preventDefault();
    pendingDelete = form;
    deleteDialog.querySelector('.dialog__text').textContent =
      `"${form.dataset.questionText}" desaparecerá del cuestionario. No se puede deshacer.`;
    deleteDialog.showModal();
  });

  deleteDialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => deleteDialog.close());
  deleteDialog.addEventListener('close', () => {
    if (pendingDelete) pendingDelete.querySelector('button').focus();
    pendingDelete = null;
  });
  deleteDialog.querySelector('[data-dialog-confirm]').addEventListener('click', () => {
    const form = pendingDelete;
    pendingDelete = null;
    deleteDialog.close();
    form.dataset.confirmed = 'true';
    // La tarjeta se encoge y después se envía (el servidor recarga la lista)
    collapse(form.closest('[data-question]'), () => form.requestSubmit());
  });

  /* --- Ajustes ----------------------------------------------------------- */

  const settingsDialog = document.querySelector('[data-settings-dialog]');
  const settingsForm = settingsDialog.querySelector('[data-settings-form]');
  const openSettings = root.querySelector('[data-open-settings]');
  const perTest = settingsForm.querySelector('[name="questions_per_test"]');
  const countField = settingsForm.querySelector('[data-count-field]');
  const preview = settingsForm.querySelector('[data-settings-preview]');
  const errorBox = settingsForm.querySelector('[data-settings-error]');
  const errorText = settingsForm.querySelector('[data-settings-error-text]');
  const total = Number(settingsForm.dataset.total);
  const required = Number(settingsForm.dataset.required);
  const initial = new FormData(settingsForm);

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function readSettings() {
    return {
      random: settingsForm.querySelector('[name="randomize_questions"]:checked')?.value === '1',
      perTest: Number(perTest.value) || 0,
      mixed: settingsForm.querySelector('[name="randomize_order"]:checked')?.value === '1',
    };
  }

  // La misma frase que pinta el servidor en la tarjeta de ajustes
  function describe({ random, perTest: count, mixed }) {
    const order = mixed ? 'en orden mezclado' : 'en el orden de la lista';
    if (!total) return 'Todavía no hay preguntas.';
    if (!random) return `Cada alumno responde ${total === 1 ? 'la única pregunta' : `las ${total} preguntas`}, ${order}.`;
    let text = `Cada alumno responde ${count} de las ${total} preguntas, elegidas al azar`;
    if (required > 0) {
      text += required >= count
        ? ` (son las ${required} que siempre salen)`
        : ` (${required === 1 ? 'la que siempre sale' : `las ${required} que siempre salen`} y ${count - required} más)`;
    }
    return `${text}, ${order}.`;
  }

  // Las comprobaciones del servidor (Patient::validateRandomConfig), en claro
  function check({ random, perTest: count }) {
    if (!random) return null;
    if (!count || count < 1) return 'Indica cuántas preguntas recibe cada alumno.';
    if (count > total) return `Solo hay ${plural(total, 'pregunta', 'preguntas')}: cada alumno no puede recibir ${count}.`;
    if (required > count) return `Has marcado ${required} como "Siempre sale": cada alumno tiene que recibir al menos ${required}.`;
    if (total - required <= count - required) return `Así no se sortea nada: todos recibirían las mismas ${count}. Baja el número o añade más preguntas.`;
    return null;
  }

  function updateSettings(animate) {
    const config = readSettings();
    const error = check(config);
    if (error) errorText.textContent = error;
    else preview.textContent = describe(config);

    perTest.setAttribute('aria-invalid', String(Boolean(error) && config.random));
    perTest.setAttribute('aria-describedby', error ? 'questions_per_test-hint quiz-settings-error' : 'questions_per_test-hint');

    const wanted = [[countField, !config.random], [preview, Boolean(error)], [errorBox, !error]];
    const changes = wanted.filter(([node, hidden]) => node.hidden !== hidden);
    const apply = () => changes.forEach(([node, hidden]) => { node.hidden = hidden; });
    if (animate && changes.length) {
      morph(settingsForm, apply, {
        out: changes.filter(([, hidden]) => hidden).map(([node]) => node),
        incoming: () => changes.filter(([, hidden]) => !hidden).map(([node]) => node),
      });
    } else {
      apply();
    }
    return error;
  }

  // Al abrir: lo guardado (salvo si vuelve con errores del servidor)
  function resetSettings() {
    for (const [name, value] of initial) {
      const fields = settingsForm.querySelectorAll(`[name="${name}"]`);
      fields.forEach((field) => {
        if (field.type === 'radio') field.checked = field.value === value;
        else if (field.type !== 'hidden') field.value = value;
      });
    }
  }

  openSettings.hidden = false;
  openSettings.addEventListener('click', () => {
    finish(settingsForm);
    resetSettings();
    updateSettings(false);
    settingsDialog.showModal();
  });
  settingsForm.addEventListener('input', () => updateSettings(true));
  settingsDialog.querySelector('[data-settings-cancel]').addEventListener('click', () => settingsDialog.close());
  settingsDialog.addEventListener('close', () => openSettings.focus());

  let savingSettings = false;
  settingsForm.addEventListener('submit', (event) => {
    finish(settingsForm);
    if (savingSettings || updateSettings(true)) {
      event.preventDefault();
      if (!savingSettings) perTest.focus();
      return;
    }
    savingSettings = true;
    sessionStorage.setItem(RETURN_KEY, 'settings');
  });

  // Vuelve del servidor con un error en los ajustes: la ventana, abierta
  if (settingsDialog.hasAttribute('data-open-on-load')) {
    updateSettings(false);
    if (!errorBox.hidden || errorText.textContent) errorBox.hidden = false;
    settingsDialog.showModal();
  }

  /* --- Al cargar ---------------------------------------------------------- */

  list.querySelectorAll('[data-delete-form]').forEach((form) => { form.hidden = false; });
  list.querySelectorAll('[data-question-form]').forEach(setupForm);

  // Un formulario abierto por el servidor: con errores, el foco a la lista;
  // si no (enlace "Editar" sin JavaScript), a su título
  const serverForm = list.querySelector('[data-question-form]');
  if (serverForm) {
    const errors = serverForm.querySelector('[data-form-errors]');
    if (errors) {
      errors.scrollIntoView({ block: 'center' });
      errors.focus({ preventScroll: true });
    } else {
      focusTitle(serverForm);
    }
    sessionStorage.removeItem(RETURN_KEY);
  } else {
    // Tras guardar, de vuelta a la pregunta (una nueva es la última)
    const back = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    if (back === 'settings') openSettings.focus({ preventScroll: true });
    const items = [...list.querySelectorAll('[data-question]')];
    const item = back === 'new' ? items.at(-1) : items.find((li) => li.dataset.question === back);
    if (item) {
      item.scrollIntoView({ block: 'center' });
      item.querySelector('[data-edit]')?.focus({ preventScroll: true });
    }
  }
}
