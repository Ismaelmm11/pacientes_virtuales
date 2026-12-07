/*
|--------------------------------------------------------------------------
| Movimiento suave de la interfaz — SimulAI
|--------------------------------------------------------------------------
|
| Que nada cambie de tamaño de golpe (Ismael, 26/11: "queremos que la
| aplicación sea suave"). Excepción aprobada al "GSAP solo para texto"
| (FRONTEND.md, GSAP). Tres piezas, con height, opacity y transform:
|
|   morph(caja, cambio, { out, incoming })
|       Cambia lo que hay dentro de una caja. Lo de "out" se desvanece,
|       se hace el cambio, la caja pasa con suavidad a su nueva altura y
|       lo que devuelve "incoming()" aparece subiendo un poco.
|   grow(elemento)
|       Un elemento recién añadido crece desde cero, con su margen.
|   collapse(elemento, alTerminar)
|       Un elemento se encoge hasta cero; después se llama a alTerminar
|       (normalmente para quitarlo).
|   fadeIn(elementos)
|       Un texto que cambia aparece con un fundido.
|   appear / vanish / reveal(bloque, ver)
|       Lo mismo que grow y collapse para bloques en contenedores con gap
|       (el hueco del gap también se anima). reveal cambia el atributo
|       hidden.
|   smoothDetails(details, contenido)
|       Un <details> que se abre y se cierra con suavidad.
|   finish(caja)
|       Termina de golpe lo que se esté animando en esa caja.
|
| Reglas:
|   - Si se pide otro cambio a mitad, el anterior se termina de golpe
|     primero: nunca queda nada a medias.
|   - Lo que aparece usa opacity, no autoAlpha: con visibility: hidden no
|     se le podría dar el foco en ese momento.
|   - Mientras cambia la altura, la caja recorta con overflow: clip y un
|     margen, para no cortar cantos ni sombras con relieve.
|   - Las listas que se animan separan sus elementos con margen (li + li),
|     no con gap: así el hueco también se anima al quitar el primero.
|   - Con "reducir movimiento" (gsap.matchMedia) o sin GSAP, los cambios
|     son instantáneos y todo funciona igual.
|
| Necesita GSAP cargado antes (<script defer> en la vista).
|
| Uso:
|   import { morph, grow, collapse } from '../modules/smooth.js';
|   morph(form, () => { bloque.hidden = false; }, { incoming: () => [bloque] });
|
*/

const DURATION = 0.32;
const FAST = 0.14;
const EASE = 'power2.out';
const CLIP = { overflow: 'clip', overflowClipMargin: '0.75rem' };

const gsap = window.gsap;
let motion = Boolean(gsap);

if (gsap) {
  // Las dos condiciones: GSAP solo avisa cuando se cumple alguna
  gsap.matchMedia().add(
    { full: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' },
    (context) => { motion = context.conditions.full; },
  );
}

const running = new WeakMap();

function unclip(node) {
  ['height', 'overflow', 'overflow-clip-margin'].forEach((property) => node.style.removeProperty(property));
}

export function animates() {
  return motion;
}

export function finish(box) {
  // Un fundido pendiente lanza, al terminar, el cambio de altura: por eso
  // se repite hasta que no quede nada
  for (let i = 0; i < 3 && running.has(box); i++) {
    const animation = running.get(box);
    running.delete(box);
    animation.progress(1);
  }
}

export function morph(box, change, { out = [], incoming = () => [] } = {}) {
  finish(box);
  const leaving = out.filter((node) => node && !node.hidden);
  if (!motion) {
    change();
    return;
  }

  const run = () => {
    const from = box.offsetHeight;
    change();
    const to = box.offsetHeight;
    const items = incoming().filter((node) => node && !node.hidden);
    const timeline = gsap.timeline({
      onComplete: () => {
        unclip(box);
        if (running.get(box) === timeline) running.delete(box);
      },
    });
    if (from !== to) {
      timeline.fromTo(box, { height: from, ...CLIP }, { height: to, duration: DURATION, ease: EASE }, 0);
    }
    if (items.length) {
      timeline.from(items, { opacity: 0, y: 10, duration: DURATION, ease: EASE, stagger: 0.04, clearProps: 'opacity,transform' }, 0.05);
    }
    running.set(box, timeline);
  };

  if (!leaving.length) {
    run();
    return;
  }
  running.set(box, gsap.to(leaving, {
    opacity: 0,
    duration: FAST,
    ease: 'power1.in',
    onComplete: () => {
      gsap.set(leaving, { clearProps: 'opacity' });
      run();
    },
  }));
}

export function grow(node) {
  if (!motion) return;
  gsap.from(node, {
    height: 0,
    marginTop: 0,
    paddingTop: 0,
    paddingBottom: 0,
    opacity: 0,
    ...CLIP,
    duration: DURATION,
    ease: EASE,
    clearProps: 'height,marginTop,paddingTop,paddingBottom,opacity,overflow,overflowClipMargin',
  });
}

export function collapse(node, done = () => {}) {
  if (!motion) {
    done();
    return;
  }
  // El hueco que deja: su propio margen o, si es el primero, el del siguiente
  const gapOwner = node.previousElementSibling ? node : node.nextElementSibling;
  const timeline = gsap.timeline({
    onComplete: () => {
      if (gapOwner && gapOwner !== node) gsap.set(gapOwner, { clearProps: 'marginTop' });
      done();
    },
  });
  timeline.to(node, { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: 'hidden', duration: DURATION, ease: 'power2.inOut' }, 0);
  if (gapOwner) timeline.to(gapOwner, { marginTop: 0, duration: DURATION, ease: 'power2.inOut' }, 0);
}

/*
| Para bloques dentro de un contenedor con gap (grid o flex en columna),
| como el formulario de paciente (F-21, 02/12). Al aparecer o desaparecer
| un bloque, el hueco del gap también aparece o desaparece: se compensa con
| un margen negativo del mismo tamaño que se anima a la vez, para que nada
| salte al final.
|
|   appear(bloque)          un bloque recién mostrado o añadido crece
|   vanish(bloque, después) un bloque se encoge; después se llama a "después"
|   reveal(bloque, ver)     muestra u oculta (atributo hidden) con suavidad
*/
const GAP_PROPS = 'height,paddingTop,paddingBottom,marginTop,marginBottom,opacity,overflow,overflowClipMargin';
const leaving = new WeakSet(); // bloques que se están encogiendo

function gapOf(node) {
  const parent = node.parentElement;
  if (!parent) return { size: 0, side: null };
  const style = getComputedStyle(parent);
  const column = style.display.includes('grid')
    || (style.display.includes('flex') && style.flexDirection.startsWith('column'));
  const size = column ? parseFloat(style.rowGap) || 0 : 0;
  const shown = (el) => el !== node && !el.hidden && getComputedStyle(el).display !== 'none';
  const siblings = [...parent.children];
  const index = siblings.indexOf(node);
  const before = siblings.slice(0, index).some(shown);
  const after = siblings.slice(index + 1).some(shown);
  // El gap que este bloque añade: el de encima o, si es el primero, el de debajo
  const side = before ? 'marginTop' : after ? 'marginBottom' : null;
  return { size, side };
}

export function appear(node) {
  finish(node);
  if (!motion) return;
  const { size, side } = gapOf(node);
  const from = { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, ...CLIP };
  if (size && side) from[side] = -size;
  const tween = gsap.from(node, {
    ...from,
    duration: DURATION,
    ease: EASE,
    clearProps: GAP_PROPS,
    onComplete: () => { if (running.get(node) === tween) running.delete(node); },
  });
  running.set(node, tween);
}

export function vanish(node, done = () => {}) {
  finish(node);
  if (!motion) {
    done();
    return;
  }
  const { size, side } = gapOf(node);
  const to = { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: 'hidden' };
  if (size && side) to[side] = -size;
  leaving.add(node);
  const tween = gsap.to(node, {
    ...to,
    duration: DURATION,
    ease: 'power2.inOut',
    onComplete: () => {
      if (running.get(node) === tween) running.delete(node);
      leaving.delete(node);
      done();
      gsap.set(node, { clearProps: GAP_PROPS });
    },
  });
  running.set(node, tween);
}

export function reveal(node, show) {
  if (show) {
    // Ya visible (o entrando): no se toca, para no cortar su entrada
    if (!node.hidden && !leaving.has(node)) return;
    finish(node); // si se estaba encogiendo, termina (queda oculto)
    node.hidden = false;
    appear(node);
    return;
  }
  if (node.hidden || leaving.has(node)) return;
  vanish(node, () => { node.hidden = true; });
}

export function fadeIn(nodes) {
  if (motion) gsap.from(nodes, { opacity: 0, duration: DURATION, ease: EASE, clearProps: 'opacity' });
}

// Hueco encima del contenido de un <details>: "from" es plegado (sin
// hueco) y "to", desplegado (el que pone el CSS)
function spacing(body) {
  const gap = gapOf(body);
  if (gap.size && gap.side) {
    return { from: { [gap.side]: -gap.size }, to: { [gap.side]: parseFloat(getComputedStyle(body)[gap.side]) || 0 } };
  }
  const margin = parseFloat(getComputedStyle(body).marginTop) || 0;
  return margin ? { from: { marginTop: 0 }, to: { marginTop: margin } } : { from: {}, to: {} };
}

/*
| Un <details> que se abre y se cierra con suavidad. "body" es lo que hay
| bajo el <summary>. Si se pulsa a mitad, vuelve desde donde iba.
*/
export function smoothDetails(details, body) {
  const summary = details.querySelector(':scope > summary');
  let closing = false;

  summary.addEventListener('click', (event) => {
    if (!motion) return;
    event.preventDefault();
    gsap.killTweensOf(body);
    const opening = !details.open || closing;
    const start = closing ? body.offsetHeight : 0;
    closing = false;

    if (opening) {
      details.open = true;
      // El hueco de encima también crece, en vez de aparecer de golpe: el
      // gap del <details> (con un margen negativo) o el margen del contenido
      const { from: marginFrom, to: marginTo } = spacing(body);
      gsap.fromTo(body,
        { height: start, opacity: start ? gsap.getProperty(body, 'opacity') : 0, overflow: 'hidden', ...(start ? {} : marginFrom) },
        { height: 'auto', opacity: 1, ...marginTo, duration: DURATION, ease: EASE, clearProps: 'height,opacity,overflow,marginTop,marginBottom' });
      return;
    }

    closing = true;
    gsap.to(body, {
      height: 0,
      opacity: 0,
      overflow: 'hidden',
      ...spacing(body).from,
      duration: 0.22,
      ease: 'power1.in',
      onComplete: () => {
        closing = false;
        details.open = false;
        gsap.set(body, { clearProps: 'height,opacity,overflow,marginTop,marginBottom' });
      },
    });
  });
}
