/*
|--------------------------------------------------------------------------
| Transición entre pantallas — SimulAI
|--------------------------------------------------------------------------
|
| La lámina que sube y baja (ver css/04-components/page-transition.css).
| Desde el 30/11 (Ismael: "tiene que estar siempre que cambiemos de
| página") actúa sola en TODA navegación a otra página:
|
|   - enlaces <a href> de esta misma web
|   - envíos de formulario que cargan otra página (los que la pantalla
|     no ha cancelado para hacerlos por detrás)
|   - lo que pida el código con navigateWithTransition() (recargas tras
|     guardar por detrás, envíos hechos con form.submit())
|
| No actúa: con "reducir movimiento", sin JavaScript, con teclas
| modificadoras (abrir en otra pestaña), en enlaces a otra web, de
| descarga, con target, en saltos dentro de la misma página (#ancla), si
| la pantalla ya canceló el clic o el envío, ni en lo marcado con
| data-no-transition.
|
| El nombre de la lámina (la página que se carga):
|   data-transition-title   en el enlace o el formulario, si se pone
|   el texto del enlace     si no (sin lo que es solo para el lector)
|   la página actual        en formularios sin nombre (suelen volver aquí)
|
|   data-transition-prefetch  pide la página por adelantado al pasar el
|                             ratón o tocar. SOLO en enlaces sin efectos:
|                             p. ej. NUNCA en "Simular", que crea el intento
|                             al abrirse (ver PENDIENTES.md, B-02).
|
| Salida: la lámina sube tapándolo todo (también la cabecera) y, cuando
| llega arriba, se navega. Arriba lleva el logotipo, en el mismo sitio que
| en la cabecera, y en el centro el nombre de la página que se carga.
|
| Llegada: el script del <head> pone .pt-arriving en <html> si se viene
| de una transición, así la página se pinta ya cubierta. Este módulo baja
| la lámina en cuanto las fuentes están listas y avisa con el evento
| "simulai:pagereveal" (la pantalla puede animar su título en ese momento).
|
| Uso desde otra pantalla:
|   import { navigateWithTransition } from '../modules/page-transition.js';
|   navigateWithTransition('Mis pacientes', () => location.reload());
|
*/

const KEY = 'simulai-pt';
const root = document.documentElement;
const overlay = document.querySelector('[data-page-transition]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const css = getComputedStyle(root);
const DURATION = parseFloat(css.getPropertyValue('--duration-slow')) || 500;
const EASE_ARRIVE = css.getPropertyValue('--ease-out-quint').trim() || 'ease-out';
const EASE_LEAVE  = css.getPropertyValue('--ease-in-quart').trim() || 'ease-in';

// Si la navegación no llega a producirse (una descarga, un error de red),
// la lámina se retira sola pasado este tiempo
const GIVE_UP_AFTER = 10000;
// A partir de aquí se anuncia que está cargando
const SLOW_AFTER = 1000;

// Lo que piden otras pantallas: con lámina si se puede, si no directamente
let leaveWith = null;
export function navigateWithTransition(label, navigate) {
  if (leaveWith && !reduceMotion.matches) leaveWith(label, navigate);
  else navigate();
}

// Nombre de la página actual: el <title> sin " · SimulAI"
export function currentPageName() {
  return document.title.replace(/\s*·\s*SimulAI$/, '').trim();
}

if (overlay) {
  const card   = overlay.querySelector('.page-transition__card');
  const dim    = overlay.querySelector('.page-transition__dim');
  const title  = overlay.querySelector('.page-transition__title');
  const status = document.querySelector('[data-page-transition-status]');
  let busy = false;
  let timers = [];

  const remember = (value) => {
    try { sessionStorage.setItem(KEY, value); } catch { /* sin almacenamiento: llegada normal */ }
  };
  const forget = () => {
    try { sessionStorage.removeItem(KEY); } catch { /* nada que limpiar */ }
  };

  function animatedParts() {
    return [card, dim, title, document.querySelector('main')].filter(Boolean);
  }

  // Deja todo como si no hubiera pasado nada
  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    animatedParts().forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    overlay.classList.remove('is-active');
    root.classList.remove('pt-arriving');
    delete root.dataset.ptRevealing;
    if (status) status.textContent = '';
    busy = false;
  }

  /* --- Salida ---------------------------------------------------------- */

  async function leave(label, navigate) {
    if (busy) return;
    busy = true;

    // Si esta página aún se estaba descubriendo (se pulsa algo mientras la
    // lámina baja), se para donde va y sube desde ahí: sin saltos y sin que
    // el final de la bajada deshaga la subida
    const covering = root.classList.contains('pt-arriving');
    const current = getComputedStyle(card).transform;
    const start = !covering ? 'translateY(100%)' : (current === 'none' ? 'translateY(0)' : current);
    [card, title].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    root.classList.remove('pt-arriving');
    delete root.dataset.ptRevealing;

    title.textContent = label;
    remember(label);
    overlay.classList.add('is-active');

    document.querySelector('main')?.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(0.97)' }],
      { duration: DURATION, easing: EASE_ARRIVE, fill: 'forwards' }
    );
    dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURATION, fill: 'forwards' });

    timers.push(setTimeout(() => { if (status) status.textContent = 'Cargando…'; }, SLOW_AFTER));
    timers.push(setTimeout(() => { forget(); reset(); }, GIVE_UP_AFTER));

    try {
      await card.animate(
        [{ transform: start }, { transform: 'translateY(0)' }],
        { duration: DURATION * 1.1, easing: EASE_ARRIVE, fill: 'forwards' }
      ).finished;
    } catch {
      return; // cancelada (Atrás del navegador): no se navega
    }

    navigate();
  }

  leaveWith = leave;

  function isPlainClick(event) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }

  // El texto visible del enlace, sin iconos ni lo que es solo para el lector
  function nameOf(element) {
    if (element.dataset.transitionTitle) return element.dataset.transitionTitle;
    if (element.tagName !== 'A') return currentPageName();
    const copy = element.cloneNode(true);
    copy.querySelectorAll('.sr-only, svg, [aria-hidden="true"]').forEach((node) => node.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim() || element.getAttribute('aria-label') || '';
  }

  const optedOut = (element) => Boolean(element.closest('[data-no-transition]'));

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || !isPlainClick(event) || reduceMotion.matches || optedOut(link)) return;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    // Un salto dentro de la misma página no es cambiar de página
    if (url.hash && url.pathname === location.pathname && url.search === location.search) return;

    event.preventDefault();
    leave(nameOf(link), () => location.assign(url.href));
  });

  // Los manejadores del propio formulario (validaciones) ya han corrido:
  // si alguno canceló el envío, aquí llega con defaultPrevented
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (event.defaultPrevented || reduceMotion.matches || optedOut(form)) return;
    const target = event.submitter?.getAttribute('formtarget') ?? form.target;
    if (target && target !== '_self') return;

    event.preventDefault();

    // submit() no envía el botón pulsado: si tiene nombre, se añade a mano
    const submitter = event.submitter;
    if (submitter?.name) {
      const field = Object.assign(document.createElement('input'), {
        type: 'hidden', name: submitter.name, value: submitter.value,
      });
      form.append(field);
    }

    leave(nameOf(form), () => HTMLFormElement.prototype.submit.call(form));
  });

  /* --- Petición adelantada ---------------------------------------------- */

  const prefetched = new Set();

  function prefetch(event) {
    const link = event.target.closest?.('a[data-transition-prefetch]');
    if (!link || prefetched.has(link.href)) return;
    prefetched.add(link.href);
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: link.href }));
  }

  ['pointerover', 'focusin', 'touchstart'].forEach((type) => {
    document.addEventListener(type, prefetch, { passive: true });
  });

  /* --- Llegada ---------------------------------------------------------- */

  if (root.classList.contains('pt-arriving')) {
    forget();

    // Se espera a que hayan corrido todos los scripts de la pantalla, para
    // que los que escuchan "simulai:pagereveal" ya estén escuchando
    const scriptsReady = document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));

    // Las fuentes, como mucho 400 ms: mejor descubrir con la de reserva que esperar
    const fontsReady = Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 400)),
    ]);

    Promise.all([scriptsReady, fontsReady]).then(async () => {
      // Ya se ha pulsado otro enlace antes de descubrir: no se baja
      if (busy) return;
      // Marca para quien llegue tarde al aviso: ya se está descubriendo
      root.dataset.ptRevealing = '';
      document.dispatchEvent(new CustomEvent('simulai:pagereveal'));
      title.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
      try {
        await card.animate(
          [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }],
          { duration: DURATION * 0.9, easing: EASE_LEAVE, fill: 'forwards' }
        ).finished;
      } catch {
        return; // se pulsó otro enlace a mitad: la salida se encarga
      }
      if (!busy) reset();
    });
  }

  // Botón Atrás: el navegador puede devolver esta página tal como se dejó,
  // con la lámina arriba. Se quita al instante.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) reset();
  });
}
