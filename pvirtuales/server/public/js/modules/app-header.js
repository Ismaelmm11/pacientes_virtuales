/*
|--------------------------------------------------------------------------
| Cabecera de la aplicación — SimulAI
|--------------------------------------------------------------------------
|
| Dos piezas de resources/views/components/ui/app-header.blade.php:
|
|   Menú del usuario (escritorio)  <details data-user-menu>
|     Se abre y se cierra solo, sin JS. Aquí se añade cerrarlo con Esc
|     (el foco vuelve a la píldora) y al pulsar o enfocar fuera.
|
|   Menú de móvil  <button data-mobile-menu-open> + <dialog data-mobile-menu>
|     El <dialog> con showModal() ya mantiene el foco dentro, se cierra con
|     Esc y bloquea lo de detrás. Aquí se añaden la entrada desde arriba,
|     la salida (antes de cerrar de verdad) y cerrarlo al tocar fuera del
|     panel. La hamburguesa empieza oculta: sin este fichero se queda la
|     píldora, que funciona sin JavaScript.
|
| Con "reducir movimiento" el panel aparece y desaparece sin desplazarse.
|
*/

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* --- Menú del usuario --------------------------------------------------- */

function closeUserMenu(menu, { returnFocus = false } = {}) {
  menu.open = false;
  if (returnFocus) menu.querySelector('summary').focus();
}

document.addEventListener('click', (event) => {
  document.querySelectorAll('[data-user-menu][open]').forEach((menu) => {
    if (!menu.contains(event.target)) closeUserMenu(menu);
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const menu = document.querySelector('[data-user-menu][open]');
  if (menu) closeUserMenu(menu, { returnFocus: true });
});

// Con Tab fuera del menú también se cierra: si no, quedaría abierto detrás
document.querySelectorAll('[data-user-menu]').forEach((menu) => {
  menu.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) closeUserMenu(menu);
  });
});

/* --- Menú de móvil ------------------------------------------------------ */

const dialog   = document.querySelector('[data-mobile-menu]');
const openBtn  = document.querySelector('[data-mobile-menu-open]');
const closeBtn = document.querySelector('[data-mobile-menu-close]');

if (dialog && openBtn && closeBtn && typeof dialog.showModal === 'function') {
  const sheet = dialog.querySelector('.mobile-menu__sheet');
  // El panel sale entero por arriba, nube incluida
  const HIDDEN = 'translateY(calc(-100% - 6.5rem))';
  let closing = false;

  // No todos los navegadores animan ::backdrop: si no, el velo aparece sin más
  function fadeBackdrop(from, to, duration) {
    try {
      dialog.animate([{ opacity: from }, { opacity: to }], { duration, pseudoElement: '::backdrop', fill: 'forwards' });
    } catch {
      // Sin fundido del velo; el menú funciona igual
    }
  }

  function open() {
    dialog.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
    if (reduceMotion.matches) return;

    sheet.animate(
      [{ transform: HIDDEN }, { transform: 'translateY(0)' }],
      { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }  // --ease-out-quint
    );
    fadeBackdrop(0, 1, 200);
  }

  async function close() {
    if (closing || !dialog.open) return;
    closing = true;

    if (!reduceMotion.matches) {
      fadeBackdrop(1, 0, 260);
      await sheet.animate(
        [{ transform: 'translateY(0)' }, { transform: HIDDEN }],
        { duration: 280, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' }  // sale acelerando
      ).finished;
    }

    dialog.close();
    dialog.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.focus();
    closing = false;
  }

  openBtn.hidden = false;
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);

  // Esc: se anima la salida en lugar del cierre seco del navegador
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  // Tocar debajo de la nube (el propio <dialog>, fuera del panel) cierra
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  // Cerrar sesión desde aquí: el <dialog> abierto está por encima de todo
  // y taparía la lámina de la transición. Se cierra en seco antes de que
  // page-transition.js (que escucha en document) la suba.
  dialog.addEventListener('submit', () => {
    dialog.close();
    openBtn.setAttribute('aria-expanded', 'false');
  });

  // Si la pantalla se ensancha con el menú abierto, deja de tener sentido
  window.matchMedia('(width >= 40rem)').addEventListener('change', (event) => {
    if (event.matches && dialog.open) {
      dialog.close();
      openBtn.setAttribute('aria-expanded', 'false');
    }
  });
}
