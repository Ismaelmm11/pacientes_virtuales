/*
|--------------------------------------------------------------------------
| Crear y editar paciente — SimulAI
|--------------------------------------------------------------------------
|
| Formulario <x-patient.form>. Sin este fichero se puede rellenar y enviar
| todo (salvo añadir filas a las listas); con él:
|
|   Acompañante    sus datos solo se ven (y se envían) si habla un acompañante
|   Listas         añadir y quitar síntomas, medicación y hábitos;
|                  se renumeran solas y respetan el mínimo y el máximo
|   "Miente"       "¿Qué dice en su lugar?" solo aparece si se elige mentir
|   Rasgos         el texto que recibirá la IA cambia con la personalidad y
|                  con los deslizadores. "Escribir mi propio texto" lo
|                  sustituye; volver al automático pide confirmación si se
|                  ha escrito algo. Lo que no se usa, no se envía
|   Índice         marca la sección que se está viendo; en pantallas
|                  estrechas se pliega bajo la cabecera. Ir a una sección
|                  plegada (Configuración extra) la abre
|   Errores        si el servidor devuelve errores, el foco va a la lista
|
| Movimiento (F-21, 02/12): lo que aparece o desaparece crece o se encoge
| (js/modules/smooth.js); con "reducir movimiento", al instante. Al cargar
| la página no se anima nada.
|
| Los textos automáticos vienen del servidor en <script type="application/json">.
| Todo texto se escribe con textContent.
|
*/

import { reveal, appear, vanish, morph, smoothDetails } from '../modules/smooth.js';

const root = document.querySelector('[data-patient-form]');
const form = root?.querySelector('[data-patient-form-element]');

if (root && form) {
  const texts = JSON.parse(root.querySelector('[data-form-texts]')?.textContent || '{}');

  /* --- Mostrar u ocultar un bloque, sin enviar sus campos ---------------- */

  // animate: false al cargar la página (el estado inicial no se anima)
  function setActive(block, active, animate = true) {
    if (animate) reveal(block, active);
    else block.hidden = !active;
    block.querySelectorAll('input, select, textarea').forEach((control) => { control.disabled = !active; });
  }

  /* --- Paciente o acompañante -------------------------------------------- */

  const companion = form.querySelector('[data-companion-fields]');
  const updateAttendee = (animate = true) => {
    const checked = form.querySelector('[data-attendee]:checked');
    setActive(companion, checked?.value === 'companion', animate);
  };
  form.querySelectorAll('[data-attendee]').forEach((radio) => radio.addEventListener('change', () => updateAttendee()));
  updateAttendee(false);

  /* --- "Miente": qué dice en su lugar ------------------------------------ */

  function updateLie(select, animate = true) {
    const field = select.closest('[data-list-item]')?.querySelector('[data-lie-field]');
    if (field) setActive(field, select.value === 'miente', animate);
  }

  form.addEventListener('change', (event) => {
    if (event.target.matches('[data-reveal-select]')) updateLie(event.target);
  });
  form.querySelectorAll('[data-reveal-select]').forEach((select) => updateLie(select, false));

  /* --- Listas que crecen ------------------------------------------------- */

  function setupList(list) {
    const items = list.querySelector('[data-list-items]');
    const template = list.querySelector('[data-list-template]');
    const addButton = list.querySelector('[data-list-add]');
    const max = Number(list.dataset.listMax) || Infinity;
    const min = Number(list.dataset.listMin) || 0;
    // Los índices nuevos siguen al mayor que haya: nunca se repite un nombre
    let nextIndex = items.children.length;

    // Las filas que se están encogiendo ya no cuentan
    const liveItems = () => [...items.children].filter((item) => !item.hasAttribute('data-leaving'));

    function renumber() {
      liveItems().forEach((item, position) => {
        const number = String(position + 1);
        item.querySelectorAll('[data-list-number]').forEach((el) => { el.textContent = number; });
        item.querySelectorAll('[data-list-remove]').forEach((button) => {
          button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/\d+$/, number));
        });
      });
      const count = liveItems().length;
      addButton.hidden = count >= max;
      liveItems().forEach((item) => item.querySelectorAll('[data-list-remove]').forEach((button) => {
        button.hidden = count <= min;
      }));
    }

    addButton.addEventListener('click', () => {
      const html = template.innerHTML
        .replaceAll('__INDEX__', String(nextIndex++))
        .replaceAll('__NUMBER__', String(liveItems().length + 1));
      const fragment = document.createRange().createContextualFragment(html);
      const item = fragment.querySelector('[data-list-item]');
      items.append(item);
      item.querySelectorAll('[data-reveal-select]').forEach((select) => updateLie(select, false));
      renumber();
      appear(item);
      item.querySelector('input, select, textarea')?.focus();
    });

    items.addEventListener('click', (event) => {
      const button = event.target.closest('[data-list-remove]');
      if (!button) return;
      const item = button.closest('[data-list-item]');
      if (item.hasAttribute('data-leaving')) return;
      const live = liveItems();
      const previous = live[live.indexOf(item) - 1];
      // Mientras se encoge ya no cuenta: no se envía ni se puede volver a quitar
      item.setAttribute('data-leaving', '');
      item.querySelectorAll('input, select, textarea, button').forEach((control) => { control.disabled = true; });
      // El foco no se pierde: a la fila anterior o a "Añadir"
      const focusTarget = previous?.querySelector('input, select, textarea') ?? addButton;
      renumber();
      focusTarget.focus();
      vanish(item, () => item.remove());
    });

    renumber();
  }

  form.querySelectorAll('[data-list]').forEach(setupList);

  /* --- Rasgos: texto automático o propio --------------------------------- */

  const revertDialog = document.querySelector('[data-revert-dialog]');
  let revertResolve = null;
  const askRevert = () => {
    revertDialog.showModal();
    return new Promise((resolve) => { revertResolve = resolve; });
  };
  const answerRevert = (value) => {
    revertResolve?.(value);
    revertResolve = null;
    if (revertDialog.open) revertDialog.close();
  };
  revertDialog.querySelector('[data-dialog-confirm]').addEventListener('click', () => answerRevert(true));
  revertDialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => answerRevert(false));
  revertDialog.addEventListener('close', () => answerRevert(false));

  function setupTrait(trait) {
    const key = trait.dataset.trait;
    const box = trait.querySelector('[data-trait-text]');
    const autoBox = box.querySelector('[data-trait-auto-box]');
    const autoText = box.querySelector('[data-trait-auto]');
    const custom = box.querySelector('[data-trait-custom]');
    const textarea = custom.querySelector('textarea');
    const toggle = box.querySelector('[data-trait-toggle]');
    const inputs = [...trait.querySelectorAll('[data-trait-input]')];
    const range = inputs.find((input) => input.type === 'range');
    const labels = range ? JSON.parse(range.dataset.rangeLabels) : [];
    const output = trait.querySelector('[data-range-output]');

    const currentValue = () => (range ? range.value : inputs.find((input) => input.checked)?.value);
    const currentText = () => texts[key]?.[currentValue()] ?? '';

    function update() {
      const text = currentText();
      if (text) autoText.textContent = text;
      if (range) {
        const label = labels[Number(range.value) - 1] ?? '';
        output.textContent = `${range.value} · ${label}`;
        range.setAttribute('aria-valuetext', `${range.value}, ${label}`);
      }
    }

    function setCustom(on, animate = true) {
      const change = () => {
        setActive(custom, on, false);
        autoBox.hidden = on;
        toggle.setAttribute('aria-expanded', String(on));
        toggle.textContent = on ? 'Usar el texto automático' : 'Escribir mi propio texto';
      };
      // Sin fundido de salida: el cambio tiene que ser inmediato para poder
      // llevar el foco al cuadro de texto (o al botón) justo después
      if (animate) morph(box, change, { incoming: () => [on ? custom : autoBox] });
      else change();
    }

    toggle.addEventListener('click', async () => {
      const on = toggle.getAttribute('aria-expanded') === 'true';
      if (!on) {
        if (!textarea.value.trim()) textarea.value = currentText();
        setCustom(true);
        textarea.focus();
        return;
      }
      const edited = textarea.value.trim() && textarea.value.trim() !== currentText().trim();
      if (edited && !(await askRevert())) return;
      textarea.value = '';
      setCustom(false);
      toggle.focus();
    });

    inputs.forEach((input) => input.addEventListener(range ? 'input' : 'change', update));
    toggle.hidden = false;
    setCustom(toggle.getAttribute('aria-expanded') === 'true', false);
    update();
  }

  form.querySelectorAll('[data-trait]').forEach(setupTrait);

  /* --- Configuración extra: se pliega con suavidad ------------------------ */

  form.querySelectorAll('details.form-section--fold').forEach((details) => {
    smoothDetails(details, details.querySelector('.form-section__body'));
  });

  /* --- Índice de secciones ----------------------------------------------- */

  const index = root.querySelector('[data-form-index]');
  const indexToggle = index.querySelector('[data-form-index-toggle]');
  const indexCurrent = index.querySelector('[data-form-index-current]');
  const links = [...index.querySelectorAll('[data-form-index-link]')];
  const narrow = window.matchMedia('(width < 60rem)');

  function setIndexOpen(open) {
    index.toggleAttribute('data-open', open);
    indexToggle.setAttribute('aria-expanded', String(open));
  }

  indexToggle.hidden = false;
  indexToggle.addEventListener('click', () => setIndexOpen(!index.hasAttribute('data-open')));
  links.forEach((link) => link.addEventListener('click', () => {
    if (narrow.matches) setIndexOpen(false);
    // Una sección plegada (Configuración extra) se abre al ir a ella
    const target = document.querySelector(link.hash);
    if (target?.matches('details')) target.open = true;
  }));

  function markCurrent(key) {
    links.forEach((link) => {
      if (link.dataset.formIndexLink === key) {
        link.setAttribute('aria-current', 'true');
        indexCurrent.textContent = link.textContent;
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // La sección actual es la que ocupa la franja alta de la pantalla
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => markCurrent(entry.target.dataset.formSection));
  }, { rootMargin: '-30% 0px -60% 0px' });
  form.querySelectorAll('[data-form-section]').forEach((section) => observer.observe(section));
  markCurrent('case');

  /* --- Errores del servidor y doble envío -------------------------------- */

  const errors = root.querySelector('[data-form-errors]');
  if (errors) {
    errors.focus();
    errors.scrollIntoView({ block: 'center' });
  }

  let sending = false;
  form.addEventListener('submit', (event) => {
    if (sending) {
      event.preventDefault();
      return;
    }
    sending = true;
    document.querySelectorAll('button[type="submit"][form="patient-form"], #patient-form button[type="submit"]')
      .forEach((button) => button.setAttribute('aria-disabled', 'true'));
  });
}
