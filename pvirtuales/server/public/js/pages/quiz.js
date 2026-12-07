/*
|--------------------------------------------------------------------------
| Cuestionario — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/patients/test-take. Sin este fichero se ven todas las
| preguntas seguidas y se envía con el botón del final; con él:
|
|   Una pregunta cada vez   Anterior / Siguiente y los cuadraditos de la
|                           columna. Al cambiar, el foco va al enunciado
|                           para que el lector lo lea
|   Limpiar respuesta       bajo las opciones, solo si la pregunta tiene
|                           respuesta: desmarca la opción o vacía el texto
|   Estados                 respondida (raya verde) y marcada (ocre), en
|                           los cuadraditos y en su nombre accesible:
|                           "Pregunta 2, respondida, marcada"
|   Guardado                respuestas, marcas y pregunta actual se guardan
|                           en sessionStorage, por intento: recargar o
|                           volver al panel no las pierde. Si el envío falla
|                           (sesión caducada, error) siguen ahí; las borra el
|                           panel cuando el envío ha llegado
|   Abiertas en blanco      no se envían: cuentan como sin responder
|   Botón Atrás             si el navegador enseña la copia en memoria, se
|                           recarga: nunca se ve un cuestionario ya enviado
|   Finalizar               ventana que avisa de las preguntas sin responder
|                           y marcadas, con botones para ir a ellas. Si se
|                           confirma, se envía igual (decisión de Ismael)
|   Móvil                   la columna va arriba, plegada tras el botón
|                           "Preguntas · 2 de 5"
|   Movimiento (F-21)       al cambiar de pregunta la caja pasa con suavidad
|                           a la nueva altura y la pregunta entra con un
|                           fundido; "Limpiar respuesta" crece y se encoge
|                           (js/modules/smooth.js). Al abrir, nada se anima
|
| El envío lo hace el formulario (POST con CSRF) con la transición entre
| pantallas: page-transition.js respeta un envío cancelado aquí.
|
*/

import { morph, reveal } from '../modules/smooth.js';

const quiz = document.querySelector('[data-quiz]');
const form = quiz?.querySelector('[data-quiz-form]');

if (quiz && form) {
  const questions = [...form.querySelectorAll('[data-quiz-question]')];
  const total = questions.length;
  const nav = quiz.querySelector('[data-quiz-nav]');
  const navItems = [...nav.querySelectorAll('[data-quiz-goto]')];
  const toggle = nav.querySelector('[data-quiz-nav-toggle]');
  const position = nav.querySelector('[data-quiz-position]');
  const dialog = document.querySelector('[data-quiz-dialog]');
  const summary = dialog.querySelector('[data-quiz-summary]');
  const announcer = quiz.querySelector('[data-quiz-announcer]');
  const storageKey = quiz.dataset.storageKey;
  const narrow = window.matchMedia('(width < 60rem)');

  let current = 0;
  let shown = -1; // la pregunta que se ve ahora mismo
  const flagged = new Set();
  let submitting = false;

  /* --- Estado de cada pregunta ------------------------------------------- */

  const idOf = (index) => questions[index].dataset.questionId;

  function answerOf(index) {
    const inputs = questions[index].querySelectorAll('[data-quiz-input]');
    for (const input of inputs) {
      if (input.type === 'radio' && input.checked) return input.value;
      if (input.tagName === 'TEXTAREA' && input.value.trim() !== '') return input.value;
    }
    return null;
  }

  const isAnswered = (index) => answerOf(index) !== null;
  const isFlagged = (index) => flagged.has(idOf(index));

  function describe(index) {
    const parts = [`Pregunta ${index + 1}`];
    parts.push(isAnswered(index) ? 'respondida' : 'sin responder');
    if (isFlagged(index)) parts.push('marcada para revisar');
    return parts.join(', ');
  }

  /* --- Pintar ------------------------------------------------------------ */

  // animate: false al abrir (el estado inicial no se anima)
  function render({ animate = true } = {}) {
    const showCurrent = () => questions.forEach((question, index) => { question.hidden = index !== current; });
    if (animate && shown !== -1 && shown !== current) {
      morph(questions[current].parentElement, showCurrent, { incoming: () => [questions[current]] });
    } else {
      showCurrent();
    }
    shown = current;

    questions.forEach((question, index) => {
      // El texto no cambia: el estado lo dicen aria-pressed y el relleno ocre
      question.querySelector('[data-quiz-flag]').setAttribute('aria-pressed', String(isFlagged(index)));
      // "Limpiar respuesta" solo cuando hay algo que limpiar
      const clear = question.querySelector('[data-quiz-clear]');
      if (animate && index === current) reveal(clear, isAnswered(index));
      else clear.hidden = !isAnswered(index);
    });

    navItems.forEach((item, index) => {
      item.classList.toggle('is-answered', isAnswered(index));
      item.classList.toggle('is-flagged', isFlagged(index));
      item.setAttribute('aria-label', describe(index));
      if (index === current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });

    position.textContent = `${current + 1} de ${total}`;
  }

  function goTo(index, { focus = true } = {}) {
    current = Math.max(0, Math.min(total - 1, index));
    render();
    save();
    if (narrow.matches) setNavOpen(false);
    if (focus) {
      const title = questions[current].querySelector('.quiz-question__text');
      title.focus({ preventScroll: true });
      // El enunciado, a la vista (en móvil queda bajo la columna plegada)
      questions[current].scrollIntoView({ block: 'nearest' });
      if (window.scrollY > 0 && questions[current].getBoundingClientRect().top < 0) {
        questions[current].scrollIntoView({ block: 'start' });
      }
    }
  }

  function announce(text) {
    announcer.textContent = '';
    requestAnimationFrame(() => { announcer.textContent = text; });
  }

  /* --- Guardado en el navegador ------------------------------------------ */

  // sent: se ha confirmado el envío. Si al volver aquí sigue puesto, el envío
  // no llegó (sesión caducada, error): se recupera todo. Si llega bien, lo
  // borra el panel del alumno (student-dashboard.js)
  function save({ sent = false } = {}) {
    const answers = {};
    questions.forEach((_, index) => {
      const value = answerOf(index);
      if (value !== null) answers[idOf(index)] = value;
    });
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ answers, flagged: [...flagged], current, sent }));
    } catch {
      // Sin almacenamiento (modo privado): el cuestionario funciona igual
    }
  }

  function restore() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null'); } catch { saved = null; }
    if (!saved) return;

    questions.forEach((question, index) => {
      const value = saved.answers?.[idOf(index)];
      if (value === undefined) return;
      question.querySelectorAll('[data-quiz-input]').forEach((input) => {
        if (input.type === 'radio') input.checked = input.value === value;
        else input.value = value;
      });
    });
    // Solo las marcas de preguntas que siguen en el cuestionario (el servidor
    // puede elegir otras al recargar)
    (saved.flagged ?? []).forEach((id) => {
      if (questions.some((question) => question.dataset.questionId === id)) flagged.add(id);
    });
    if (Number.isInteger(saved.current)) current = Math.min(saved.current, total - 1);
  }


  /* --- Columna en pantallas estrechas ------------------------------------ */

  function setNavOpen(open) {
    nav.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', () => setNavOpen(!nav.hasAttribute('data-open')));

  /* --- Finalizar --------------------------------------------------------- */

  function jumpButton(index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn--sm btn--soft';
    button.textContent = `Pregunta ${index + 1}`;
    button.addEventListener('click', () => {
      dialog.close();
      goTo(index);
    });
    const item = document.createElement('li');
    item.append(button);
    return item;
  }

  function summaryRow(label, indexes) {
    const row = document.createElement('div');
    row.className = 'quiz-summary__row';
    const text = document.createElement('p');
    text.className = 'quiz-summary__label';
    text.textContent = label;
    const list = document.createElement('ul');
    list.className = 'quiz-summary__jumps';
    indexes.forEach((index) => list.append(jumpButton(index)));
    row.append(text, list);
    return row;
  }

  function openFinish() {
    const unanswered = questions.map((_, i) => i).filter((i) => !isAnswered(i));
    const marked = questions.map((_, i) => i).filter((i) => isFlagged(i));

    summary.replaceChildren();
    const done = document.createElement('p');
    done.textContent = `Has respondido ${total - unanswered.length} de ${total} ${total === 1 ? 'pregunta' : 'preguntas'}.`;
    summary.append(done);

    if (unanswered.length) {
      summary.append(summaryRow(
        unanswered.length === 1 ? 'Te queda 1 sin responder (contará como fallada):' : `Te quedan ${unanswered.length} sin responder (contarán como falladas):`,
        unanswered
      ));
    }
    if (marked.length) {
      summary.append(summaryRow(
        marked.length === 1 ? 'Tienes 1 marcada para revisar:' : `Tienes ${marked.length} marcadas para revisar:`,
        marked
      ));
    }

    dialog.showModal();
  }

  quiz.querySelectorAll('[data-quiz-finish]').forEach((button) => button.addEventListener('click', openFinish));

  dialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => dialog.close());

  dialog.querySelector('[data-quiz-confirm]').addEventListener('click', () => {
    submitting = true;
    // La ventana va por encima de todo: se cierra antes de que suba la lámina
    dialog.close();
    // Lo guardado no se borra hasta saber que el envío ha llegado
    save({ sent: true });
    // Una pregunta abierta en blanco no se envía: cuenta como sin responder,
    // igual que una de opciones. (El servidor falla si recibe una respuesta
    // vacía: PENDIENTES.md, B-23)
    form.querySelectorAll('textarea[data-quiz-input]').forEach((area) => {
      if (area.value.trim() === '') area.disabled = true;
    });
    form.requestSubmit();
  });

  // Botón Atrás: el navegador puede enseñar la copia que guardó en memoria,
  // sin preguntar al servidor, aunque el cuestionario ya se haya enviado.
  // Nunca se muestra esa copia: se recarga y decide el servidor (si ya está
  // enviado, manda al panel por la vista puente pages/student/patients). Si
  // no se había enviado, las respuestas vuelven desde sessionStorage
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
  });

  // Enter sobre una opción: siguiente pregunta (el navegador enviaría el
  // formulario entero). En la última, la ventana de finalizar
  form.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.target.type !== 'radio') return;
    event.preventDefault();
    if (current < total - 1) goTo(current + 1);
    else openFinish();
  });

  // Cualquier otro envío pasa antes por la ventana
  form.addEventListener('submit', (event) => {
    if (submitting) return;
    event.preventDefault();
    openFinish();
  });

  /* --- Navegar, responder y marcar --------------------------------------- */

  form.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;

    if (target.matches('[data-quiz-next]')) goTo(current + 1);
    else if (target.matches('[data-quiz-prev]')) goTo(current - 1);
    else if (target.matches('[data-quiz-goto]')) goTo(Number(target.dataset.quizGoto));
    else if (target.matches('[data-quiz-clear]')) {
      const inputs = [...questions[current].querySelectorAll('[data-quiz-input]')];
      inputs.forEach((input) => {
        if (input.type === 'radio') input.checked = false;
        else input.value = '';
      });
      render();
      save();
      // El botón desaparece: el foco pasa a la primera respuesta
      inputs[0]?.focus();
      announce(`Respuesta de la pregunta ${current + 1} borrada`);
    }
    else if (target.matches('[data-quiz-flag]')) {
      const id = idOf(current);
      if (flagged.has(id)) flagged.delete(id);
      else flagged.add(id);
      render();
      save();
      announce(isFlagged(current) ? `Pregunta ${current + 1} marcada para revisar` : `Pregunta ${current + 1} desmarcada`);
    }
  });

  form.addEventListener('change', () => { render(); save(); });
  form.addEventListener('input', (event) => {
    if (event.target.tagName === 'TEXTAREA') { render(); save(); }
  });

  /* --- Al abrir ---------------------------------------------------------- */

  restore();
  save();  // quita la marca de "enviado" si el envío anterior no llegó
  nav.hidden = false;
  questions.forEach((question) => {
    question.querySelector('[data-quiz-flag]').hidden = false;
    question.querySelector('[data-quiz-step]').hidden = false;
  });
  render({ animate: false });
}
