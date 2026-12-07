/*
|--------------------------------------------------------------------------
| Simulación (chat) — SimulAI
|--------------------------------------------------------------------------
|
| La consulta con el paciente simulado (vista pages/simulation/chat):
|
|   Enviar       Enter o el botón (Mayús + Enter salta de línea). Se envía
|                por fetch a POST /simulacion/enviar con el token CSRF.
|   Pensar       mientras se espera, la forma de pensar del paciente
|                (<x-simulation.thinking>) y un texto que cambia si tarda.
|   Errores      siempre un mensaje propio y amable. NUNCA el texto que
|                devuelve el servidor, que puede llevar detalles internos de
|                la IA (SEGURIDAD.md, A1). El mensaje no enviado vuelve a la
|                caja para reintentarlo.
|   Finalizar    (alumno) ventana con la despedida; el paciente se despide
|                y aparece "Ir al cuestionario".
|   Salir        (alumno, antes de finalizar) cualquier enlace o formulario
|                de la página pide confirmación: se pierde el intento. Al
|                recargar o cerrar la pestaña avisa el propio navegador (no
|                deja poner un texto propio).
|
| Seguridad: todo texto entra en la página con textContent, nunca como
| HTML (SEGURIDAD.md, A5). La respuesta de la IA y el nombre del paciente
| no los controla el sistema.
|
| Accesibilidad: el foco se queda en la caja al enviar; las respuestas del
| paciente y "está pensando" se anuncian por una región role="status".
|
*/

// Ojo: este fichero tiene su propio finish() (finalizar la consulta): no
// importar el finish de smooth.js con ese nombre
import { reveal } from '../modules/smooth.js';

const consult = document.querySelector('[data-consult]');

if (consult) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isStudent = consult.dataset.mode === 'student';
  const sendUrl = consult.dataset.sendUrl;
  const patientName = consult.dataset.patientName;
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content ?? '';

  const scroll = consult.querySelector('[data-consult-scroll]');
  const list = consult.querySelector('[data-consult-messages]');
  const thinking = consult.querySelector('[data-thinking]');
  const thinkingLabel = consult.querySelector('[data-thinking-label]');
  const hesitateText = consult.querySelector('[data-hesitate-text]');
  const announcer = consult.querySelector('[data-consult-announcer]');
  const errorBox = consult.querySelector('[data-consult-error]');
  const errorText = consult.querySelector('[data-consult-error-text]');
  const composer = consult.querySelector('[data-composer]');
  const input = consult.querySelector('[data-composer-input]');
  const sendButton = consult.querySelector('[data-composer-send]');
  const finishButton = consult.querySelector('[data-finish-open]');
  const goTest = consult.querySelector('[data-go-test]');

  const MESSAGES = {
    generic: `No se ha podido contactar con ${patientName}. Inténtalo de nuevo.`,
    expired: 'La sesión ha caducado. Recarga la página para seguir con la consulta.',
    tooMany: 'Has enviado muchos mensajes seguidos. Espera un momento y vuelve a intentarlo.',
    offline: 'No hay conexión. Comprueba tu conexión a internet y vuelve a intentarlo.',
    tooLong: 'El mensaje es demasiado largo: como máximo, 1000 caracteres.',
  };

  // Lo que se lee bajo la forma de pensar, según lo que tarde
  const THINKING_LABELS = [
    { after: 0,     text: `${patientName} está pensando…` },
    { after: 6000,  text: `${patientName} se lo está pensando bien…` },
    { after: 15000, text: 'Sigue pensando. A veces tarda un poco…' },
  ];

  const HESITATIONS = ['Mmm…', 'A ver…', 'Pues…', 'Es que…', '¿Cómo decirlo…?'];

  let busy = false;      // esperando una respuesta
  let finished = false;  // la consulta ha terminado (alumno)
  let labelTimers = [];

  /* --- Desplazamiento ----------------------------------------------------- */

  function scrollToEnd() {
    scroll.scrollTo({ top: scroll.scrollHeight, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }

  /* --- Mensajes: siempre como texto, nunca como HTML ----------------------- */

  function addMessage(text, role) {
    const item = document.createElement('li');
    item.className = `msg msg--${role === 'patient' ? 'patient' : 'student'} msg--new`;

    const author = document.createElement('span');
    if (role === 'patient') {
      author.className = 'msg__author';
      author.textContent = patientName;
    } else {
      author.className = 'sr-only';
      author.textContent = 'Tú:';
    }

    const body = document.createElement('p');
    body.className = 'msg__text';
    body.textContent = text;

    item.append(author, body);
    list.append(item);
    scrollToEnd();
    return item;
  }

  function announce(text) {
    // Se vacía antes para que un texto repetido se vuelva a anunciar
    announcer.textContent = '';
    requestAnimationFrame(() => { announcer.textContent = text; });
  }

  // El aviso crece y se encoge con suavidad (smooth.js, F-21)
  function showError(text) {
    errorText.textContent = text;
    reveal(errorBox, true);
  }

  function hideError() {
    reveal(errorBox, false);
  }

  /* --- Pensar ------------------------------------------------------------- */

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let hesitateRun = 0;

  // Forma C: escribe una duda, se la piensa y la borra, una y otra vez
  async function hesitate() {
    if (!hesitateText) return;
    const run = ++hesitateRun;
    hesitateText.textContent = HESITATIONS[0];
    if (reduceMotion.matches) return;

    let index = 0;
    while (run === hesitateRun) {
      const phrase = HESITATIONS[index++ % HESITATIONS.length];
      for (let i = 1; i <= phrase.length && run === hesitateRun; i++) {
        hesitateText.textContent = phrase.slice(0, i);
        await wait(75);
      }
      await wait(1000);
      for (let i = phrase.length; i >= 0 && run === hesitateRun; i--) {
        hesitateText.textContent = phrase.slice(0, i);
        await wait(30);
      }
      await wait(250);
    }
  }

  function startThinking() {
    thinking.hidden = false;
    thinkingLabel.textContent = THINKING_LABELS[0].text;
    labelTimers = THINKING_LABELS.slice(1).map(({ after, text }) =>
      setTimeout(() => { thinkingLabel.textContent = text; }, after)
    );
    hesitate();
    announce(`${patientName} está pensando`);
    scrollToEnd();
  }

  function stopThinking() {
    thinking.hidden = true;
    labelTimers.forEach(clearTimeout);
    labelTimers = [];
    hesitateRun++;
  }

  /* --- Hablar con el servidor --------------------------------------------- */

  // Devuelve la respuesta del paciente o lanza un Error con un texto propio
  async function requestReply(message, { farewell = false } = {}) {
    let response;
    try {
      response = await fetch(sendUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-TOKEN': csrfToken,
        },
        body: JSON.stringify(farewell ? { message, is_farewell: true } : { message }),
      });
    } catch {
      throw new Error(navigator.onLine ? MESSAGES.generic : MESSAGES.offline);
    }

    if (response.status === 419) throw new Error(MESSAGES.expired);
    if (response.status === 429) throw new Error(MESSAGES.tooMany);
    if (response.status === 422) throw new Error(MESSAGES.tooLong);
    if (!response.ok) throw new Error(MESSAGES.generic);

    const data = await response.json().catch(() => null);
    if (typeof data?.response !== 'string' || data.response.trim() === '') {
      throw new Error(MESSAGES.generic);
    }
    return data.response;
  }

  function setBusy(value) {
    busy = value;
    sendButton.setAttribute('aria-disabled', String(value));
    finishButton?.setAttribute('aria-disabled', String(value));
  }

  /* --- Enviar una pregunta ------------------------------------------------ */

  async function send() {
    const text = input.value.trim();
    if (!text || busy || finished) return;

    hideError();
    setBusy(true);
    const bubble = addMessage(text, 'student');
    input.value = '';
    resizeInput();
    startThinking();

    try {
      const reply = await requestReply(text);
      stopThinking();
      addMessage(reply, 'patient');
      announce(`${patientName}: ${reply}`);
    } catch (error) {
      stopThinking();
      // El servidor no guarda un mensaje sin respuesta: se quita de la
      // conversación y vuelve a la caja, para reintentarlo tal cual
      bubble.remove();
      if (!input.value) input.value = text;
      resizeInput();
      showError(error.message);
    } finally {
      setBusy(false);
    }
  }

  composer.addEventListener('submit', (event) => {
    event.preventDefault();
    send();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send();
    }
  });

  // La caja crece con el texto: donde field-sizing no existe, se hace aquí.
  // Se pasa la altura al CSS con una variable (norma: nada de estilos sueltos)
  const growsByItself = CSS.supports?.('field-sizing', 'content');
  function resizeInput() {
    if (growsByItself) return;
    input.style.removeProperty('--composer-height');
    input.style.setProperty('--composer-height', `${input.scrollHeight}px`);
  }
  input.addEventListener('input', resizeInput);

  /* --- Finalizar la consulta (alumno) ------------------------------------- */

  const finishDialog = document.querySelector('[data-finish-dialog]');
  const finishForm = document.querySelector('[data-finish-form]');
  const finishInput = document.querySelector('[data-finish-input]');
  const finishError = document.querySelector('[data-finish-error]');

  function setFarewellError(visible) {
    reveal(finishError, visible);
    finishInput.setAttribute('aria-invalid', String(visible));
  }

  async function finish(farewell) {
    finished = true;
    hideError();
    setBusy(true);
    input.disabled = true;
    input.placeholder = 'La consulta ha terminado';
    finishButton.hidden = true;

    addMessage(farewell, 'student');
    startThinking();

    try {
      const reply = await requestReply(farewell, { farewell: true });
      stopThinking();
      addMessage(reply, 'patient');
    } catch {
      // La conversación anterior ya está guardada: se puede seguir igual
      stopThinking();
      showError(`${patientName} no ha podido despedirse, pero la consulta ha terminado.`);
    }

    setBusy(false);
    // La caja ya no envía nada: el botón queda como no disponible
    sendButton.setAttribute('aria-disabled', 'true');
    reveal(goTest, true);
    goTest.focus({ preventScroll: true });
    // El botón nuevo quita sitio a la conversación: se vuelve al final, y
    // otra vez cuando ha terminado de crecer
    scrollToEnd();
    setTimeout(scrollToEnd, 400);
    announce('Consulta finalizada. Ya puedes ir al cuestionario.');
  }

  if (isStudent && finishDialog && finishButton) {
    finishButton.addEventListener('click', () => {
      if (busy) return;
      setFarewellError(false);
      finishDialog.showModal();
      finishInput.focus();
    });

    finishForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const farewell = finishInput.value.trim();
      if (!farewell) {
        setFarewellError(true);
        finishInput.focus();
        return;
      }
      finishDialog.close();
      finish(farewell);
    });

    // Enter en la despedida también envía (Mayús + Enter salta de línea)
    finishInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        finishForm.requestSubmit();
      }
    });
  }

  /* --- Salir sin finalizar (alumno) --------------------------------------- */

  const leaveDialog = document.querySelector('[data-leave-dialog]');
  let pendingExit = null;   // lo que se iba a hacer: seguir un enlace o enviar
  let exitConfirmed = false;

  const mustWarn = () => isStudent && !finished && !exitConfirmed;

  function askBeforeLeaving(exit) {
    pendingExit = exit;
    leaveDialog.showModal();
  }

  if (isStudent && leaveDialog) {
    // En fase de captura: llega antes que la transición entre pantallas
    // (page-transition.js), que respeta un clic ya cancelado
    document.addEventListener('click', (event) => {
      if (!mustWarn()) return;
      const link = event.target.closest('a[href]');
      if (!link || link.closest('dialog.dialog')) return;

      const url = new URL(link.href, location.href);
      // Los saltos dentro de la página (p. ej. "Saltar al contenido") no salen
      if (url.origin === location.origin && url.pathname === location.pathname && url.hash) return;

      event.preventDefault();
      askBeforeLeaving(() => link.click());
    }, true);

    // Formularios ajenos a la consulta: cerrar sesión
    document.addEventListener('submit', (event) => {
      if (!mustWarn()) return;
      const form = event.target;
      if (form === composer || form === finishForm) return;

      event.preventDefault();
      const submitter = event.submitter;
      askBeforeLeaving(() => form.requestSubmit(submitter ?? undefined));
    }, true);

    leaveDialog.querySelector('[data-leave-confirm]').addEventListener('click', () => {
      exitConfirmed = true;
      leaveDialog.close();
      const exit = pendingExit;
      pendingExit = null;
      exit?.();
    });

    leaveDialog.addEventListener('close', () => { pendingExit = null; });

    // Recargar, cerrar la pestaña o escribir otra dirección: aviso del navegador
    window.addEventListener('beforeunload', (event) => {
      if (!mustWarn()) return;
      event.preventDefault();
      event.returnValue = '';
    });
  }

  // "Seguir…" / "Cancelar" de cualquier ventana de esta pantalla
  document.querySelectorAll('dialog.dialog [data-dialog-cancel]').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });

  // Ir al cuestionario es el final previsto: no hay nada que avisar
  goTest?.addEventListener('click', () => { exitConfirmed = true; });

  /* --- Al abrir ----------------------------------------------------------- */

  // La conversación empieza vista por el final (si se recarga, lo último)
  scroll.scrollTop = scroll.scrollHeight;
}
