/*
|--------------------------------------------------------------------------
| Portada — SimulAI
|--------------------------------------------------------------------------
|
| 1. Sortea estilo y paleta de la multitud (distinto en cada carga).
| 2. Anima el título con GSAP + SplitText.
| 3. Cambia entre portada e inicio de sesión sin recargar: el marco del
|    formulario se dibuja desde el título con DrawSVG.
| 4. Arranca la multitud.
|
| GSAP, SplitText y DrawSVG llegan como globales desde js/vendor (v3.15.0).
| Referencia técnica: skills/gsap-docs.
|
*/

import { createCrowd } from '../modules/crowd.js';
import { initPasswordToggles } from '../modules/password-toggle.js';

const { gsap, SplitText, DrawSVGPlugin } = window;
gsap.registerPlugin(SplitText, DrawSVGPlugin);

const root = document.documentElement;
const hero = document.querySelector('[data-hero]');

/* ==========================================================================
   1. ESTILO Y PALETA
   ========================================================================== */

/*
 | Las cuatro paletas del diseño original de la portada. Se guardan los
 | NOMBRES de los tokens (css/01-settings/illustration.css), no los valores:
 | el color real se lee del CSS en el momento.
 */
const PALETTES = {
  pop: [
    '--ilu-pop-coral', '--ilu-pop-azul', '--ilu-pop-esmeralda', '--ilu-pop-ambar',
    '--ilu-pop-violeta', '--ilu-pop-fucsia', '--ilu-pop-turquesa', '--ilu-pop-mandarina',
  ],
  pastel: [
    '--ilu-pastel-salmon', '--ilu-pastel-celeste', '--ilu-pastel-menta', '--ilu-pastel-mantequilla',
    '--ilu-pastel-lavanda', '--ilu-pastel-rosa', '--ilu-pastel-melocoton',
  ],
  neon: [
    '--ilu-neon-cian', '--ilu-neon-verde', '--ilu-neon-magenta',
    '--ilu-neon-amarillo', '--ilu-neon-purpura', '--ilu-neon-naranja',
  ],
  editorial: [
    '--ilu-editorial-terracota', '--ilu-editorial-mostaza', '--ilu-editorial-azul',
    '--ilu-editorial-bosque', '--ilu-editorial-ciruela', '--ilu-editorial-cuero',
  ],
};

/*
 | Color de "Virtuales" y del botón para cada paleta: siempre el mismo para
 | los dos, en cualquier tema. Contrastes en illustration.css.
 | El texto del botón va en tinta oscura fija en las cuatro.
 */
const PALETTE_ACCENTS = {
  pop:       { accent: '--ilu-accent-pop',       ink: '--p-n-98' },
  pastel:    { accent: '--ilu-accent-pastel',    ink: '--p-n-98' },
  neon:      { accent: '--ilu-accent-neon',      ink: '--p-n-98' },
  editorial: { accent: '--ilu-accent-editorial', ink: '--p-n-98' },
};

/*
 | Combinaciones que se ven bien, y en qué tema.
 | Descartadas a propósito:
 |   neón en claro            → colores fosforito sobre blanco; el original
 |                              ya pasaba a fondo oscuro con esta paleta
 |   líneas + pastel (claro)  → líneas claras sobre fondo blanco, invisibles
 |   editorial en oscuro      → azul, verde bosque y ciruela se pierden sobre
 |   (líneas)                   el fondo oscuro
 |   silueta (cualquiera)     → descartada por diseño: se pierden las caras.
 |                              El motor (crowd.js) la sigue soportando.
 */
const COMBOS = [
  { mode: 'fill',       palette: 'pop',       schemes: ['light', 'dark'] },
  { mode: 'fill',       palette: 'pastel',    schemes: ['light', 'dark'] },
  { mode: 'fill',       palette: 'editorial', schemes: ['light', 'dark'] },
  { mode: 'fill',       palette: 'neon',      schemes: ['dark'] },
  { mode: 'lines',      palette: 'pop',       schemes: ['light', 'dark'] },
  { mode: 'lines',      palette: 'editorial', schemes: ['light'] },
  { mode: 'lines',      palette: 'pastel',    schemes: ['dark'] },
  { mode: 'lines',      palette: 'neon',      schemes: ['dark'] },
  { mode: 'original',   palette: null,        schemes: ['light', 'dark'] },
];

const LAST_COMBO_KEY = 'simulai-home-combo';

const comboKey = (combo) => `${combo.mode}:${combo.palette ?? 'none'}`;

function currentScheme() {
  const forced = root.getAttribute('data-theme');
  if (forced === 'light' || forced === 'dark') return forced;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readLastKey() {
  try { return localStorage.getItem(LAST_COMBO_KEY); } catch { return null; }
}

function saveLastKey(key) {
  try { localStorage.setItem(LAST_COMBO_KEY, key); } catch { /* sin memoria, igual funciona */ }
}

/* Sortea entre las combinaciones válidas para el tema, sin repetir la
   anterior: así cada recarga cambia de verdad. */
function pickCombo(scheme, excludeKey) {
  const valid = COMBOS.filter((c) => c.schemes.includes(scheme));
  const pool = valid.filter((c) => comboKey(c) !== excludeKey);
  const combo = { ...pool[Math.floor(Math.random() * pool.length)] };

  // El estilo original no colorea personajes, pero título y botón sí
  // necesitan una paleta: se sortea una
  const names = Object.keys(PALETTE_ACCENTS);
  combo.accentPalette = combo.palette ?? names[Math.floor(Math.random() * names.length)];

  saveLastKey(comboKey(combo));
  return combo;
}

/* Valor real de cada token de la paleta, tal como está en tokens.css */
function resolveColors(paletteName) {
  const styles = getComputedStyle(root);
  const tokens = PALETTES[paletteName] ?? PALETTES.pop;
  return tokens.map((token) => styles.getPropertyValue(token).trim());
}

/* Pasa al CSS el color de la paleta para "Virtuales" y el botón */
function applyAccents(combo) {
  const { accent, ink } = PALETTE_ACCENTS[combo.accentPalette];
  hero.style.setProperty('--hero-accent', `var(${accent})`);
  hero.style.setProperty('--hero-cta-ink', `var(${ink})`);
}

/* ==========================================================================
   2. ANIMACIÓN DEL TÍTULO
   ========================================================================== */

/*
 | "PACIENTES" entra letra a letra de izquierda a derecha: cada letra va en
 | su propia máscara y se desliza desde la izquierda.
 |
 | "Virtuales" sube desde abajo. Sin máscara: Fleur De Leah tiene florituras
 | que se salen de la caja de la línea y una máscara las recortaría.
 |
 | PENDIENTE (idea para más adelante): escribir "Virtuales" a mano con
 | DrawSVG. Ojo: DrawSVG dibuja TRAZOS, y una letra de fuente es un contorno
 | relleno; aplicado a la fuente convertida en SVG dibujaría el borde de
 | cada letra, no el gesto de escribirla. Hace falta un trazo único por la
 | línea central de la palabra, calcado en Illustrator o Figma. Se anima ese
 | trazo con drawSVG y al terminar se funde con la palabra real. Encaja en
 | esta misma timeline, sustituyendo al tween de "accent".
 */
const titleMain = hero.querySelector('[data-hero-main]');
const titleAccent = hero.querySelector('[data-hero-accent]');

function animateTitle() {
  const split = SplitText.create(titleMain, {
    type: 'chars',
    mask: 'chars',
    // El contenedor ya está oculto para lectores; el h1 lleva el texto real
    aria: 'none',
  });

  return gsap.timeline({ defaults: { ease: 'expo.out' } })
    .set(titleMain, { autoAlpha: 1 })
    .fromTo(split.chars,
      { xPercent: -110 },
      { xPercent: 0, duration: 0.9, stagger: 0.06 },
      0)
    .addLabel('accent', 0.7)
    .fromTo(titleAccent,
      { yPercent: 60, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 1.1 },
      'accent')
    .addLabel('content', 'accent+=0.5')
    // Las letras partidas ya no hacen falta: se devuelve el texto original
    .add(() => split.revert());
}

/* ==========================================================================
   3. PORTADA ↔ INICIO DE SESIÓN
   ========================================================================== */

/*
 | Dos estados en hero[data-state]: "intro" y "login". El título es común y
 | no se mueve; cambia lo que hay debajo.
 |
 | Cada cambio actualiza la URL (/ ↔ /login) con history.pushState, así que
 | el botón "atrás" del navegador deshace el cambio y recargar mantiene el
 | estado. El servidor pinta /login ya en modo formulario.
 */
const introItems = [...hero.querySelectorAll('[data-intro-item]')];
const loginItems = [...hero.querySelectorAll('[data-login-item]')];
const loginCard = hero.querySelector('[data-login]');
const frame = hero.querySelector('[data-frame]');
const frameFill = hero.querySelector('[data-frame-fill]');
const frameLines = [...hero.querySelectorAll('[data-frame-line]')];
const openLink = hero.querySelector('[data-open-login]');
const emailInput = hero.querySelector('#login-email');

const URLS = { intro: hero.dataset.homeUrl, login: hero.dataset.loginUrl };
const TITLES = { intro: 'Pacientes virtuales · SimulAI', login: 'Iniciar sesión · SimulAI' };

let reduceMotion = false;
let transition = null;   // animación de cambio de estado en curso

const currentState = () => hero.dataset.state;

function setState(state) {
  hero.dataset.state = state;
  document.title = TITLES[state];
}

/* --- Marco -----------------------------------------------------------------
   Dos líneas que nacen a los lados de "PACIENTES", a media altura de la
   palabra, bajan por los costados del formulario y se juntan en el centro
   del borde inferior.
   Se recalculan con el tamaño real del título: el hueco siempre encaja. */

const FRAME = {
  stroke: 2,        // grosor del trazo (debe coincidir con home.css)
  radius: 24,       // esquinas
  titleGap: 14,     // aire entre el título y el inicio de la línea
};

function drawFrame() {
  const box = hero.getBoundingClientRect();
  const card = loginCard.getBoundingClientRect();
  if (!card.width) return false;

  const rel = (rect) => ({
    left: rect.left - box.left,
    right: rect.right - box.left,
    top: rect.top - box.top,
    bottom: rect.bottom - box.top,
  });
  const main = rel(titleMain.getBoundingClientRect());
  const accent = rel(titleAccent.getBoundingClientRect());
  const c = rel(card);

  const half = FRAME.stroke / 2;
  const L = c.left + half;
  const R = c.right - half;
  const B = c.bottom - half;
  const y0 = (main.top + main.bottom) / 2;               // centro de "PACIENTES"
  const r = Math.min(FRAME.radius, (R - L) / 4, (B - y0) / 4);
  const cx = (L + R) / 2;

  // Si el título es más ancho que el formulario (móvil), la línea empieza
  // directamente en la esquina
  const gapL = Math.max(Math.min(main.left, accent.left) - FRAME.titleGap, L + r);
  const gapR = Math.min(Math.max(main.right, accent.right) + FRAME.titleGap, R - r);

  const right = `M ${gapR} ${y0} H ${R - r} A ${r} ${r} 0 0 1 ${R} ${y0 + r}`
    + ` V ${B - r} A ${r} ${r} 0 0 1 ${R - r} ${B} H ${cx}`;
  const left = `M ${gapL} ${y0} H ${L + r} A ${r} ${r} 0 0 0 ${L} ${y0 + r}`
    + ` V ${B - r} A ${r} ${r} 0 0 0 ${L + r} ${B} H ${cx}`;
  const fill = `M ${L + r} ${y0} H ${R - r} A ${r} ${r} 0 0 1 ${R} ${y0 + r}`
    + ` V ${B - r} A ${r} ${r} 0 0 1 ${R - r} ${B} H ${L + r}`
    + ` A ${r} ${r} 0 0 1 ${L} ${B - r} V ${y0 + r} A ${r} ${r} 0 0 1 ${L + r} ${y0} Z`;

  frame.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  frameLines[0].setAttribute('d', right);
  frameLines[1].setAttribute('d', left);
  frameFill.setAttribute('d', fill);
  return true;
}

/* Tras un cambio de tamaño se rehace el trazado y se deja completo. Si hay
   una animación en marcha se espera a que termine (cambiar el trazado a
   mitad de un drawSVG lo descuadra). */
function syncFrame() {
  if (currentState() !== 'login' || transition?.isActive()) return;
  if (drawFrame()) gsap.set(frameLines, { drawSVG: '100%' });
}

new ResizeObserver(syncFrame).observe(hero);

/* --- Mostrar cada estado -------------------------------------------------- */

function revealIntro(animate) {
  if (!animate) {
    gsap.set(introItems, { autoAlpha: 1, clearProps: 'transform' });
    return null;
  }
  return gsap.fromTo(introItems,
    { y: 16, autoAlpha: 0 },
    // clearProps: sin él GSAP deja un transform en línea que anula el
    // efecto hover del botón
    { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.12, ease: 'expo.out', clearProps: 'transform' });
}

function revealLogin(animate) {
  drawFrame();

  if (!animate) {
    gsap.set(frameLines, { drawSVG: '100%' });
    gsap.set(frameFill, { autoAlpha: 1 });
    gsap.set(loginItems, { autoAlpha: 1, clearProps: 'transform' });
    return null;
  }

  return gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(frameLines,
      { drawSVG: '0%' },
      { drawSVG: '100%', duration: 1.1, ease: 'power2.inOut' },
      0)
    .fromTo(frameFill,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.6, ease: 'power1.out' },
      0.25)
    .fromTo(loginItems,
      { y: 14, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.06, clearProps: 'transform' },
      0.45);
}

/* El foco acompaña al cambio: así quien usa teclado o lector de pantalla
   sabe qué ha cambiado y puede seguir sin buscar. Se llama cuando el
   elemento ya es visible: uno oculto no acepta el foco. */
function focusSoon(element) {
  element.focus({ preventScroll: true });
}

function focusLogin() {
  const invalid = loginCard.querySelector('[aria-invalid="true"]');
  focusSoon(invalid ?? emailInput);
}

/* --- Cambios de estado ---------------------------------------------------- */

function openLogin({ push = true } = {}) {
  if (currentState() === 'login') return;
  transition?.kill();
  if (push) history.pushState({ simulai: 'login', fromHome: true }, '', URLS.login);

  if (reduceMotion) {
    gsap.set(introItems, { autoAlpha: 0 });
    setState('login');
    revealLogin(false);
    focusLogin();
    return;
  }

  transition = gsap.timeline()
    .to(introItems, { y: 12, autoAlpha: 0, duration: 0.35, stagger: 0.04, ease: 'power2.in' })
    .add(() => {
      setState('login');
      transition = revealLogin(true).eventCallback('onComplete', () => {
        focusLogin();
        syncFrame();
      });
    });
}

function closeLogin({ push = true } = {}) {
  if (currentState() === 'intro') return;

  // Si se llegó desde la portada, "volver" es volver de verdad en el historial
  if (push && history.state?.fromHome) {
    history.back();
    return;
  }

  transition?.kill();
  if (push) history.pushState({ simulai: 'intro' }, '', URLS.intro);

  if (reduceMotion) {
    gsap.set([...loginItems, frameFill], { autoAlpha: 0 });
    gsap.set(frameLines, { drawSVG: '0%' });
    setState('intro');
    revealIntro(false);
    focusSoon(openLink);
    return;
  }

  transition = gsap.timeline()
    .to(loginItems, { y: 10, autoAlpha: 0, duration: 0.3, stagger: 0.03, ease: 'power2.in' }, 0)
    .to(frameLines, { drawSVG: '0%', duration: 0.6, ease: 'power2.inOut' }, 0.1)
    .to(frameFill, { autoAlpha: 0, duration: 0.4, ease: 'power1.in' }, 0.2)
    .add(() => {
      setState('intro');
      transition = revealIntro(true).eventCallback('onComplete', () => {
        focusSoon(openLink);
      });
    });
}

/* Enlaces "Acceder" y "Volver". Ctrl/Cmd + clic o clic central siguen
   abriendo en otra pestaña con normalidad. */
function intercept(selector, action) {
  hero.querySelectorAll(selector).forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      action();
    });
  });
}

intercept('[data-open-login]', () => openLogin());
intercept('[data-close-login]', () => closeLogin());

// Botones atrás / adelante del navegador
window.addEventListener('popstate', () => {
  const loginPath = new URL(URLS.login, location.href).pathname;
  if (location.pathname === loginPath) openLogin({ push: false });
  else closeLogin({ push: false });
});

history.replaceState({ simulai: currentState(), fromHome: history.state?.fromHome ?? false }, '');

initPasswordToggles(hero);

/* ==========================================================================
   4. ARRANQUE
   ========================================================================== */

let combo = pickCombo(currentScheme(), readLastKey());
applyAccents(combo);

const canvas = document.querySelector('[data-crowd]');
const crowd = createCrowd(canvas, { spriteUrl: canvas.dataset.sprite });

const crowdReady = crowd.load()
  .then(() => {
    crowd.setLook({ mode: combo.mode, scheme: currentScheme(), colors: resolveColors(combo.palette) });
    canvas.classList.add('is-ready');
  })
  .catch((error) => {
    // Sin personajes la portada sigue funcionando: solo se pierde el adorno
    console.warn(error);
  });

/*
 | Entrada de la página. Se respeta "reducir movimiento" del sistema: todo
 | aparece en su estado final. Tras un error de validación (data-instant)
 | tampoco se anima: repetir la entrada en cada intento fallido cansa.
 | gsap.matchMedia revierte solo lo creado dentro si la preferencia cambia.
 */
const mm = gsap.matchMedia();

// Partir el texto antes de que carguen las fuentes daría letras mal medidas
document.fonts.ready.then(() => {
  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      reduce: '(prefers-reduced-motion: reduce)',
    },
    (context) => {
      const { reduce } = context.conditions;
      reduceMotion = reduce;
      const instant = reduce || hero.hasAttribute('data-instant');
      const state = currentState();

      if (instant) {
        gsap.set([titleMain, titleAccent], { autoAlpha: 1 });
        if (state === 'login') {
          revealLogin(false);
          focusLogin();
        } else {
          revealIntro(false);
        }
      } else {
        const tl = animateTitle();
        if (state === 'login') {
          tl.add(() => {
            transition = revealLogin(true).eventCallback('onComplete', () => {
              focusLogin();
              syncFrame();
            });
          }, 'content');
        } else {
          tl.add(revealIntro(true), 'content');
        }
      }

      crowdReady.then(() => crowd.setMotion(!reduce));
    },
  );
});

/* Cambio de tema con la página abierta: se repinta la multitud y, si la
   combinación actual no sirve para el nuevo tema, se sortea otra. */
document.addEventListener('simulai:themechange', ({ detail }) => {
  if (!combo.schemes.includes(detail.scheme)) {
    combo = pickCombo(detail.scheme, comboKey(combo));
    applyAccents(combo);
  }

  crowdReady.then(() => {
    crowd.setLook({ mode: combo.mode, scheme: detail.scheme, colors: resolveColors(combo.palette) });
  });
});
