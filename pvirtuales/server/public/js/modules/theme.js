/*
|--------------------------------------------------------------------------
| Tema día / noche — SimulAI
|--------------------------------------------------------------------------
|
| Dos temas, claro y oscuro (decisión de Ismael, 02/12: fuera el modo
| "automático" como opción del botón).
|
|   Sin elección guardada → sin atributo; manda prefers-color-scheme del
|                           dispositivo, y se sigue si cambia.
|   Al pulsar el interruptor → <html data-theme="light|dark"> y se guarda
|                           en localStorage (clave simulai-theme).
|
| Este fichero NO evita el parpadeo del primer pintado: de eso se encarga
| el script en línea del <head> del layout, que aplica el tema guardado
| antes de que se pinte nada.
|
| Marcado esperado:  <button role="switch" aria-checked data-theme-switch>
| (componente <x-ui.theme-switch>). Puede haber varios en la página (la
| cabecera y el menú del móvil): todos se mantienen sincronizados.
|
| La tinta: al pulsar, el tema nuevo se extiende desde el interruptor como
| una mancha de borde irregular con salpicaduras. Es una transición de
| vista del navegador (View Transitions): la foto del tema nuevo se ve a
| través de una máscara que dibuja js/modules/ink-paint.js. Sin soporte o
| con "reducir movimiento", el cambio es instantáneo.
|
| Evento: cada vez que cambia el tema EFECTIVO (por el interruptor o
| porque el sistema cambia sin elección guardada) se emite en document:
|
|   simulai:themechange   detail: { mode: 'system'|'light'|'dark', scheme: 'light'|'dark' }
|
| Cualquier módulo que pinte con JS (un canvas, una gráfica) lo escucha
| para repintarse con los colores nuevos.
|
*/

(() => {
  'use strict';

  const STORAGE_KEY = 'simulai-theme';
  const INK_DURATION = 2700; // la velocidad que eligió Ismael (02/12)

  const root = document.documentElement;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // localStorage puede lanzar en modo privado o con cookies bloqueadas
  function readMode() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
      return 'system';
    }
  }

  function saveMode(mode) {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Sin almacenamiento el tema funciona igual, solo no se recuerda
    }
  }

  function isDark() {
    const chosen = root.getAttribute('data-theme');
    return chosen ? chosen === 'dark' : systemDark.matches;
  }

  // Los interruptores reflejan el tema que se está viendo
  function syncSwitches() {
    const dark = String(isDark());
    document.querySelectorAll('[data-theme-switch]').forEach((button) => {
      button.setAttribute('aria-checked', dark);
    });
  }

  function announce() {
    document.dispatchEvent(new CustomEvent('simulai:themechange', {
      detail: { mode: readMode(), scheme: isDark() ? 'dark' : 'light' },
    }));
  }

  function apply(dark) {
    const mode = dark ? 'dark' : 'light';
    root.setAttribute('data-theme', mode);
    saveMode(mode);
    syncSwitches();
    announce();
  }

  /* ----------------------------------------------------------------------
     La tinta: una máscara sobre la foto del tema nuevo
     (::view-transition-new(root)). La dibuja js/modules/ink-paint.js con
     la CSS Paint API y aquí solo se anima --ink-t de 0 a 1.

     NO se usa clip-path (02/12): animarlo y hacer clic mientras dura deja
     Chrome a punto de congelar la pestaña entera en la siguiente
     transición. Con una máscara no pasa.

     Sin CSS Paint API (Firefox, Safari) o mientras carga: un círculo que
     crece (también máscara: un degradado al que se le anima el tamaño).
     ---------------------------------------------------------------------- */

  let paintReady = false;
  const workletUrl = document.currentScript?.dataset.inkWorklet;
  if (workletUrl && window.CSS?.paintWorklet) {
    CSS.paintWorklet.addModule(workletUrl)
      .then(() => { paintReady = true; })
      .catch(() => { /* se queda el círculo */ });
  }

  function inkKeyframes(cx, cy, seed) {
    if (paintReady) {
      const mask = 'paint(simulai-ink)';
      return {
        maskImage: [mask, mask],
        '--ink-t': [0, 1],
        '--ink-x': [cx, cx],
        '--ink-y': [cy, cy],
        '--ink-seed': [seed, seed],
      };
    }

    // Círculo: lo bastante grande para cubrir la esquina más lejana
    const far = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(window.innerWidth - cx, cy),
      Math.hypot(cx, window.innerHeight - cy),
      Math.hypot(window.innerWidth - cx, window.innerHeight - cy),
    );
    const circle = 'radial-gradient(closest-side, #000 99%, transparent 100%)';
    const at = (r) => `${cx - r}px ${cy - r}px`;
    const size = (r) => `${r * 2}px ${r * 2}px`;
    return {
      maskImage: [circle, circle],
      maskRepeat: ['no-repeat', 'no-repeat'],
      maskPosition: [at(0), at(far + 20)],
      maskSize: [size(0), size(far + 20)],
      easing: ['cubic-bezier(0.65, 0, 0.35, 1)'],
    };
  }

  /* ----------------------------------------------------------------------
     Mientras dura la tinta (2,7 s), lo que se ve es una foto de la página:
     lo que queda fuera de la mancha se queda quieto (la gente del login
     deja de andar) y los clics no hacen nada. Ismael lo deja así a
     propósito (02/12, "bug gracioso"; PENDIENTES.md, E-23).

     Una tinta cada vez: si se vuelve a activar el interruptor con el
     teclado mientras corre, no pasa nada hasta que termina.
     ---------------------------------------------------------------------- */

  let inkTransition = null; // la tinta en marcha, si hay

  function runInk(cx, cy) {
    const dark = !isDark();
    const seed = Math.floor(Math.random() * 2147483646) + 1;

    const transition = document.startViewTransition(() => apply(dark));
    inkTransition = transition;
    const done = () => {
      if (inkTransition === transition) inkTransition = null;
    };
    transition.finished.then(done, done);

    transition.ready
      .then(() => {
        root.animate(inkKeyframes(cx, cy, seed), {
          duration: INK_DURATION,
          easing: 'linear',
          pseudoElement: '::view-transition-new(root)',
        });
      })
      // Si la transición se salta, el tema ya está aplicado
      .catch(() => {});
  }

  /* ---------------------------------------------------------------------- */

  // Delegación: funciona también con interruptores añadidos después
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-switch]');
    if (!button || inkTransition) return;

    if (!document.startViewTransition || reducedMotion.matches) {
      apply(!isDark());
      return;
    }

    // La mancha nace en el centro del interruptor pulsado
    const box = button.getBoundingClientRect();
    runInk(box.left + box.width / 2, box.top + box.height / 2);
  });

  // El sistema cambia de claro a oscuro: solo importa sin elección guardada
  systemDark.addEventListener('change', () => {
    if (readMode() !== 'system') return;
    syncSwitches();
    announce();
  });

  syncSwitches();
})();
