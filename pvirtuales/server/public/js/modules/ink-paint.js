/*
|--------------------------------------------------------------------------
| La mancha de tinta del cambio de tema — "paint worklet" (CSS Paint API)
|--------------------------------------------------------------------------
|
| Dibuja la máscara con la que el tema nuevo se descubre al cambiar de día
| a noche (ver js/modules/theme.js). Lo carga theme.js con
| CSS.paintWorklet.addModule(); se usa como mask-image: paint(simulai-ink)
| sobre ::view-transition-new(root).
|
| Por qué así y no con clip-path (02/12): animar clip-path en la transición
| y hacer clic mientras dura deja Chrome en un estado en el que la
| siguiente transición congela la pestaña entera ("se bloquea la
| aplicación", Ismael). Con una máscara no pasa.
|
| Propiedades (registradas en theme-switch.css con @property):
|   --ink-t     avance de 0 a 1 (lo anima theme.js, lineal, 2,7 s)
|   --ink-x/y   centro: el interruptor pulsado, en píxeles
|   --ink-seed  semilla: cada mancha es distinta, pero la misma en todos
|               sus fotogramas
|
| La forma es la del prototipo aprobado (prototipos/tema-tinta.html): casi
| redonda, lóbulos suaves, borde ondulado y ~30 salpicaduras que el borde
| se traga. Aquí se calcula para cada fotograma, no en 28 pasos.
|
| Corre en un "worklet": sin document ni window, solo este fichero.
|
*/

const TAU = Math.PI * 2;
const POINTS = 120; // puntos del borde
const DROPS = 30;   // salpicaduras por delante del borde

// Una "onda" alrededor del círculo: suma de senos con fases y fuerzas al
// azar. Es periódica (no deja costura al dar la vuelta)
function wave(rand, from, to, strength) {
  const parts = [];
  for (let n = from; n <= to; n++) {
    parts.push({
      n,
      amp: (rand() * strength) / Math.sqrt(n),
      phase: rand() * TAU,
      drift: (rand() - 0.5) * 2,
    });
  }
  return (a, t) => {
    let sum = 0;
    for (const p of parts) sum += p.amp * Math.sin(p.n * a + p.phase + p.drift * t * 3);
    return sum;
  };
}

// Curva cerrada suave por los puntos (cuadráticas por los puntos medios)
function closedCurve(ctx, points) {
  const last = points[points.length - 1];
  ctx.moveTo((last[0] + points[0][0]) / 2, (last[1] + points[0][1]) / 2);
  points.forEach((p, i) => {
    const next = points[(i + 1) % points.length];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + next[0]) / 2, (p[1] + next[1]) / 2);
  });
  ctx.closePath();
}

const number = (props, name, fallback) => {
  const value = parseFloat(String(props.get(name)));
  return Number.isFinite(value) ? value : fallback;
};

registerPaint('simulai-ink', class {
  static get inputProperties() {
    return ['--ink-t', '--ink-x', '--ink-y', '--ink-seed'];
  }

  paint(ctx, size, props) {
    const t = Math.min(1, Math.max(0, number(props, '--ink-t', 0)));
    const cx = number(props, '--ink-x', size.width);
    const cy = number(props, '--ink-y', 0);
    let state = Math.max(1, Math.round(number(props, '--ink-seed', 1)));

    // Azar repetible para esta mancha (el mismo en todos sus fotogramas)
    const rand = () => {
      state = (state * 16807 + 11) % 2147483647;
      return state / 2147483647;
    };

    // Lo bastante grande para cubrir la esquina más lejana con el borde
    // metido: al final los lóbulos se deshacen y el radio la sobrepasa
    const far = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(size.width - cx, cy),
      Math.hypot(cx, size.height - cy),
      Math.hypot(size.width - cx, size.height - cy),
    );
    const R = far * 1.15 + 40;

    // Casi redonda (sin lenguas disparadas): cada dirección crece a un
    // ritmo algo distinto, lóbulos suaves y el borde ondulado
    const speed = wave(rand, 2, 5, 0.25);
    const lobes = wave(rand, 3, 8, 0.16);
    const ripples = wave(rand, 10, 22, 1.6);

    const drops = [];
    for (let i = 0; i < DROPS; i++) {
      drops.push({
        angle: rand() * TAU,
        start: 0.05 + rand() * 0.55,          // cuándo salpica
        ahead: 18 + rand() * 85,              // píxeles por delante del borde
        size: 4 + Math.pow(rand(), 2) * 22,   // radio en píxeles
      });
    }

    // Arranca despacio (se ve la mancha formarse) y acelera hasta cubrirlo todo
    const ease = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
    const radiusAt = (a, at) => {
      const p = Math.min(1.2, Math.max(0.85, 1 + speed(a, 0) * 0.5));
      const grow = Math.pow(ease(at), p);
      const shape = 1 + lobes(a, at) * (1 - at);
      const edge = ripples(a, at) * 14 * Math.min(1, at * 5) * (1 - at * 0.5);
      return Math.max(1, R * grow * shape + edge);
    };

    ctx.fillStyle = '#000';
    ctx.beginPath();

    const edge = [];
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * TAU;
      const r = radiusAt(a, t);
      edge.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    closedCurve(ctx, edge);

    // Gotas: salpican por delante del borde, crecen un poco y el borde
    // las alcanza y se las traga
    for (const drop of drops) {
      const life = Math.max(0, Math.min(1, (t - drop.start) * 6));
      if (life === 0) continue;
      const r = drop.size * life;
      const dist = radiusAt(drop.angle, Math.min(1, drop.start + 0.08)) + drop.ahead;
      const dx = cx + Math.cos(drop.angle) * dist;
      const dy = cy + Math.sin(drop.angle) * dist;
      const ring = [];
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * TAU;
        const wobble = 1 + Math.sin(j * 2.3 + drop.angle * 5) * 0.18;
        ring.push([dx + Math.cos(a) * r * wobble, dy + Math.sin(a) * r * wobble]);
      }
      closedCurve(ctx, ring);
    }

    ctx.fill();
  }
});
