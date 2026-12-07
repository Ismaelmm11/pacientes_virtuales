/*
|--------------------------------------------------------------------------
| Desplegables con movimiento — .disclosure
|--------------------------------------------------------------------------
|
| Los <details class="disclosure"> se abren y se cierran solos, sin JS.
| Este módulo solo añade el movimiento: la altura crece o encoge con una
| curva suave en lugar de saltar. Se anima la altura del propio <details>
| con la Web Animations API, que funciona en todos los navegadores (la vía
| solo con CSS, interpolate-size, de momento solo existe en Chrome).
|
| Duración y curvas salen de los tokens (--duration-slow, --ease-out-cubic,
| --ease-out-quint): un solo sitio para cambiarlas.
|
| Al abrir, lo marcado con [data-disclosure-item] dentro del contenido
| entra escalonado: sube un poco y aparece, uno detrás de otro. Una <hr>
| marcada crece desde el centro. Solo cuenta lo que pertenece a ESTE
| desplegable, no lo de otros anidados dentro.
|
| Con "reducir movimiento" no se intercepta nada: se abren al instante.
|
| Mientras se cierra, el <details> lleva .is-closing para que la flecha
| gire a la vez que encoge (el atributo open se quita al final).
|
*/

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const rootStyle = getComputedStyle(document.documentElement);
const DURATION = parseFloat(rootStyle.getPropertyValue('--duration-slow')) || 500;
const EASING = rootStyle.getPropertyValue('--ease-out-cubic').trim() || 'ease-out';
const EASING_ITEMS = rootStyle.getPropertyValue('--ease-out-quint').trim() || 'ease-out';

// Entrada escalonada de los elementos del contenido
const ITEM_DURATION = 460;
const ITEM_FIRST_DELAY = 90;
const ITEM_STAGGER = 55;

// Estado de la animación en curso de cada desplegable
const running = new WeakMap();

function finish(details, open) {
  details.open = open;
  details.classList.remove('is-closing');
  details.style.height = '';
  details.style.overflow = '';
  running.delete(details);
}

// La altura de partida se mide ANTES de cancelar la animación en curso:
// así, si se pulsa a mitad de movimiento, sigue desde donde estaba
function stopRunning(details) {
  const from = details.offsetHeight;
  running.get(details)?.cancel();
  running.delete(details);
  return from;
}

function animateHeight(details, from, to, open) {
  details.style.overflow = 'clip';

  const animation = details.animate(
    { height: [`${from}px`, `${to}px`] },
    { duration: DURATION, easing: EASING }
  );
  running.set(details, animation);
  animation.onfinish = () => finish(details, open);
}

// Los elementos marcados que son de este desplegable (no de uno anidado)
function ownItems(details) {
  return [...details.querySelectorAll('[data-disclosure-item]')]
    .filter((item) => item.parentElement.closest('details') === details);
}

function revealItems(details) {
  ownItems(details).forEach((item, index) => {
    const keyframes = item.matches('hr')
      ? [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }]
      : [{ opacity: 0, transform: 'translateY(0.5rem)' }, { opacity: 1, transform: 'none' }];

    // fill "backwards": invisible desde el primer momento, aunque espere su turno
    item.animate(keyframes, {
      duration: ITEM_DURATION,
      delay: ITEM_FIRST_DELAY + index * ITEM_STAGGER,
      easing: EASING_ITEMS,
      fill: 'backwards',
    });
  });
}

function expand(details) {
  const from = stopRunning(details);
  details.classList.remove('is-closing');
  details.open = true;
  details.style.height = '';
  const to = details.offsetHeight;
  animateHeight(details, from, to, true);
  revealItems(details);
}

function collapse(details, summary) {
  const from = stopRunning(details);
  // La clase va antes de medir: cambia el aspecto de la cabecera y su alto
  details.classList.add('is-closing');
  const borders = details.offsetHeight - details.clientHeight;
  const to = summary.offsetHeight + borders;
  animateHeight(details, from, to, false);
}

document.addEventListener('click', (event) => {
  const summary = event.target.closest('.disclosure > .disclosure__summary');
  if (!summary || reduceMotion.matches) return;

  // Un clic dentro de la cabecera sobre algo interactivo propio no la abre
  if (event.target.closest('a, button, input, select, textarea') && !event.target.isSameNode(summary)) return;

  const details = summary.parentElement;
  event.preventDefault();

  const closing = details.classList.contains('is-closing');
  if (!details.open || closing) {
    expand(details);
  } else {
    collapse(details, summary);
  }
});
