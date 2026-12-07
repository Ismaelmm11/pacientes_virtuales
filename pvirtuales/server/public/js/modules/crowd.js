/*
|--------------------------------------------------------------------------
| Multitud de personajes — SimulAI
|--------------------------------------------------------------------------
|
| Pinta en un <canvas> una multitud de personajes que cruzan la pantalla
| caminando. Ilustraciones: Open Peeps, de Pablo Stanley (CC0).
| Basado en la demo "Crowd Canvas", reescrito para el proyecto.
|
| Depende de GSAP como global (window.gsap), cargado antes que este módulo.
|
| Uso:
|   const crowd = createCrowd(canvas, { spriteUrl });
|   await crowd.load();
|   crowd.setLook({ mode: 'fill', scheme: 'light', colors: ['oklch(…)', …] });
|   crowd.setMotion(true);   // false → personajes quietos (reducir movimiento)
|
| Cada personaje se pinta con DOS colores: uno para el cuerpo y otro para el
| contorno. Cada modo (look.mode) es una combinación distinta:
|
|                 claro                        oscuro
|   fill        cuerpo color, contorno tinta   cuerpo color, contorno = fondo
|   lines       cuerpo blanco, contorno color  cuerpo oscuro, contorno color
|   silhouette  todo del color                 todo del color
|   original    cuerpo blanco, contorno tinta  cuerpo gris, contorno = fondo
|
| En oscuro nunca hay contornos blancos: sobre fondo oscuro dan un aspecto
| fantasmal. El contorno toma el color del fondo y la figura se lee como
| un recorte de papel.
|
*/

const { gsap } = window;

/* Hoja de personajes: 15 columnas × 7 filas = 105 personajes */
const SHEET_COLS = 15;
const SHEET_ROWS = 7;

/* Un personaje por cada N píxeles de ancho: menos gente en móvil */
const PIXELS_PER_PEEP = 14;

/* El sprite mide 240×324 px. A partir de este ancho se pinta a tamaño
   real; por debajo se escala, con un mínimo para que se reconozcan. */
const FULL_SIZE_WIDTH = 1300;
const MIN_SCALE = 0.5;

/* Las pantallas de alta densidad se limitan a 2x: más no se aprecia y
   multiplica el trabajo de pintado en cada fotograma. */
const MAX_DPR = 2;

const RESIZE_DELAY = 200;

/* Neutros del proyecto (tokens.css) para cuerpos y contornos */
const NEUTRAL_TOKENS = {
  white: '--p-n-00',   // cuerpo en claro
  ink:   '--p-n-98',   // contorno en claro
  page:  '--p-n-99',   // contorno en oscuro: el mismo color que el fondo
  deep:  '--p-n-90',   // cuerpo del modo líneas en oscuro
  grey:  '--p-n-40',   // cuerpo del modo original en oscuro
};

function readNeutrals() {
  const styles = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    Object.entries(NEUTRAL_TOKENS).map(([key, token]) => [key, styles.getPropertyValue(token).trim()]),
  );
}

/* --- Utilidades ---------------------------------------------------------- */

const randomRange = (min, max) => min + Math.random() * (max - min);
const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

function removeFrom(list, item) {
  const index = list.indexOf(item);
  if (index !== -1) list.splice(index, 1);
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
    img.src = url;
  });
}

/* Copia de la hoja con los colores invertidos: los contornos pasan a ser
   blancos y el cuerpo negro. Sirve de máscara para colorear solo el
   contorno. Se genera una sola vez al cargar. */
function createInvertedSheet(img) {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
  ctx.putImageData(image, 0, 0);

  return canvas;
}

/* --- Motor ------------------------------------------------------------------ */

export function createCrowd(canvas, { spriteUrl }) {
  const ctx = canvas.getContext('2d');
  const stage = { width: 0, height: 0, scale: 1, dpr: 1 };

  let sheet = null;
  let invertedSheet = null;
  let allPeeps = [];
  let available = [];
  let crowd = [];

  let look = { mode: 'fill', scheme: 'light', colors: ['#888'] };
  let moving = true;
  let ticking = false;
  let resizeTimer = null;

  /* --- Teñido --------------------------------------------------------------
     Cada personaje tiene su propio canvas con el dibujo ya teñido. Así en
     cada fotograma solo se copia una imagen, sin recalcular el color.

     El dibujo original es negro (contorno) sobre blanco (cuerpo). Se pinta
     en dos capas que luego se suman:
       capa cuerpo    = hoja × color de cuerpo        → contorno negro
       capa contorno  = hoja invertida × color línea  → cuerpo negro
     Sumar las dos deja cada zona con su color, y el negro no aporta nada. */

  const bodyLayer = document.createElement('canvas');
  const lineLayer = document.createElement('canvas');
  let neutrals = null;

  function colorsFor(peep) {
    const dark = look.scheme === 'dark';
    const n = neutrals;
    const c = peep.color;

    switch (look.mode) {
      case 'lines':      return dark ? [n.deep, c] : [n.white, c];
      case 'silhouette': return [c, c];
      case 'original':   return dark ? [n.grey, n.page] : [n.white, n.ink];
      case 'fill':
      default:           return dark ? [c, n.page] : [c, n.ink];
    }
  }

  /* Dibuja el personaje desde `source` multiplicado por `color`, recortado
     a la silueta del personaje */
  function paintLayer(layer, source, color, peep) {
    const { w, h } = peep;
    layer.width = w;
    layer.height = h;

    const lctx = layer.getContext('2d');
    lctx.drawImage(source, peep.sx, peep.sy, w, h, 0, 0, w, h);
    lctx.globalCompositeOperation = 'multiply';
    lctx.fillStyle = color;
    lctx.fillRect(0, 0, w, h);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(sheet, peep.sx, peep.sy, w, h, 0, 0, w, h);
  }

  function tint(peep) {
    if (!neutrals) neutrals = readNeutrals();

    const [bodyColor, lineColor] = colorsFor(peep);
    paintLayer(bodyLayer, sheet, bodyColor, peep);
    paintLayer(lineLayer, invertedSheet, lineColor, peep);

    const pctx = peep.ctx;
    pctx.globalCompositeOperation = 'source-over';
    pctx.clearRect(0, 0, peep.w, peep.h);
    pctx.drawImage(bodyLayer, 0, 0);
    pctx.globalCompositeOperation = 'lighter';
    pctx.drawImage(lineLayer, 0, 0);
    pctx.globalCompositeOperation = 'source-over';
  }

  function recolor(peep) {
    peep.color = randomItem(look.colors);
    tint(peep);
  }

  /* --- Personajes --------------------------------------------------------- */

  function createPeeps() {
    const w = sheet.naturalWidth / SHEET_COLS;
    const h = sheet.naturalHeight / SHEET_ROWS;

    allPeeps = Array.from({ length: SHEET_COLS * SHEET_ROWS }, (_, i) => {
      const peepCanvas = document.createElement('canvas');
      peepCanvas.width = w;
      peepCanvas.height = h;

      return {
        sx: (i % SHEET_COLS) * w,
        sy: Math.floor(i / SHEET_COLS) * h,
        w,
        h,
        canvas: peepCanvas,
        ctx: peepCanvas.getContext('2d'),
        color: null,
        x: 0,
        y: 0,
        anchorY: 0,
        flip: 1,
        walk: null,
      };
    });
  }

  /* Coloca al personaje fuera de la pantalla por un lado u otro.
     La altura se reparte con más gente cerca del borde inferior. */
  function placeAtEdge(peep) {
    const s = stage.scale;
    const pw = peep.w * s;
    const ph = peep.h * s;
    const direction = Math.random() > 0.5 ? 1 : -1;
    const offsetY = (120 - 280 * gsap.parseEase('power2.in')(Math.random())) * s;
    const startY = stage.height - ph + offsetY;

    peep.flip = direction;
    peep.x = direction === 1 ? -pw - 20 : stage.width + pw + 20;
    peep.y = startY;
    peep.anchorY = startY;

    const endX = direction === 1 ? stage.width + 20 : -pw - 20;
    return { startY, endX };
  }

  /* --- Caminatas ------------------------------------------------------------ */

  function normalWalk(peep, { startY, endX }) {
    const s = stage.scale;
    const xDuration = randomRange(8, 13);
    const yDuration = randomRange(0.22, 0.28);

    return gsap.timeline()
      .timeScale(randomRange(0.7, 1.4))
      .to(peep, { duration: xDuration, x: endX, ease: 'none' }, 0)
      .to(peep, {
        duration: yDuration,
        repeat: Math.round(xDuration / yDuration),
        yoyo: true,
        y: startY - randomRange(8, 14) * s,
        ease: 'power1.inOut',
      }, 0);
  }

  function happyWalk(peep, { startY, endX }) {
    const s = stage.scale;
    const xDuration = randomRange(7, 11);
    const stepDuration = 0.35;

    return gsap.timeline()
      .timeScale(randomRange(0.8, 1.3))
      .to(peep, { duration: xDuration, x: endX, ease: 'none' }, 0)
      .to(peep, {
        duration: stepDuration,
        repeat: Math.round(xDuration / stepDuration),
        yoyo: true,
        y: startY - 18 * s,
        ease: 'power2.out',
      }, 0);
  }

  /* Dos de cada tres caminan normal; uno, contento */
  const walks = [normalWalk, normalWalk, happyWalk];

  /* --- Gestión de la multitud --------------------------------------------- */

  function sortByDepth() {
    crowd.sort((a, b) => a.anchorY - b.anchorY);
  }

  function addWalkingPeep() {
    if (!available.length) return null;

    const peep = available.splice(Math.floor(Math.random() * available.length), 1)[0];
    recolor(peep);

    peep.walk = randomItem(walks)(peep, placeAtEdge(peep))
      .eventCallback('onComplete', () => {
        removeFrom(crowd, peep);
        available.push(peep);
        addWalkingPeep();
      });

    crowd.push(peep);
    sortByDepth();
    return peep;
  }

  /* Versión quieta: cada personaje en un punto al azar, sin tweens */
  function addStandingPeep() {
    if (!available.length) return;

    const peep = available.splice(Math.floor(Math.random() * available.length), 1)[0];
    recolor(peep);
    placeAtEdge(peep);

    // Los que miran a la izquierda se dibujan hacia la izquierda de su x
    const pw = peep.w * stage.scale;
    peep.x = randomRange(-pw * 0.5, stage.width - pw * 0.5) + (peep.flip === -1 ? pw : 0);

    crowd.push(peep);
  }

  function clearCrowd() {
    crowd.forEach((peep) => peep.walk && peep.walk.kill());
    crowd = [];
  }

  function populate() {
    clearCrowd();

    const capacity = Math.min(allPeeps.length, Math.round(stage.width / PIXELS_PER_PEEP));
    available = [...allPeeps].sort(() => Math.random() - 0.5).slice(0, capacity);

    if (moving) {
      while (available.length) {
        const peep = addWalkingPeep();
        // Arrancan repartidos por la pantalla, no todos desde el borde
        if (peep) peep.walk.progress(Math.random());
      }
    } else {
      while (available.length) addStandingPeep();
      sortByDepth();
    }

    syncTicker();
    render();
  }

  /* --- Pintado ---------------------------------------------------------------- */

  function render() {
    const s = stage.scale;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);

    for (const peep of crowd) {
      ctx.save();
      ctx.translate(peep.x, peep.y);
      ctx.scale(peep.flip, 1);
      ctx.drawImage(peep.canvas, 0, 0, peep.w * s, peep.h * s);
      ctx.restore();
    }
  }

  /* El bucle de pintado solo corre si hay movimiento */
  function syncTicker() {
    if (moving && !ticking) {
      gsap.ticker.add(render);
      ticking = true;
    } else if (!moving && ticking) {
      gsap.ticker.remove(render);
      ticking = false;
    }
  }

  function measure() {
    stage.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    stage.width = canvas.clientWidth;
    stage.height = canvas.clientHeight;
    stage.scale = Math.min(1, Math.max(MIN_SCALE, stage.width / FULL_SIZE_WIDTH));

    canvas.width = Math.round(stage.width * stage.dpr);
    canvas.height = Math.round(stage.height * stage.dpr);
  }

  /* Espera a que termine el redimensionado: rehacer la multitud en cada
     píxel de cambio de tamaño bloquearía el navegador. */
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const previousWidth = stage.width;
      measure();
      // En móvil la barra del navegador cambia la altura al hacer scroll:
      // si el ancho no cambia, basta con repintar.
      if (stage.width !== previousWidth) populate();
      else render();
    }, RESIZE_DELAY);
  }

  /* --- API pública -------------------------------------------------------- */

  return {
    async load() {
      sheet = await loadImage(spriteUrl);
      invertedSheet = createInvertedSheet(sheet);
      createPeeps();
      measure();
      window.addEventListener('resize', onResize);
    },

    /* Cambia estilo, tema y colores. Repinta a todos sin reiniciar el paseo. */
    setLook(next) {
      const paletteChanged = String(next.colors) !== String(look.colors);
      look = { ...look, ...next };

      if (!sheet) return;

      allPeeps.forEach((peep) => {
        if (paletteChanged || !peep.color) peep.color = randomItem(look.colors);
        tint(peep);
      });

      if (!crowd.length) populate();
      else render();
    },

    setMotion(enabled) {
      if (moving === enabled && crowd.length) return;
      moving = enabled;
      if (sheet) populate();
    },

    destroy() {
      clearCrowd();
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      if (ticking) gsap.ticker.remove(render);
      ticking = false;
    },
  };
}
