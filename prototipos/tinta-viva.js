/*
|--------------------------------------------------------------------------
| Prototipo · tinta "viva" (02/12)
|--------------------------------------------------------------------------
|
| Ismael: con la tinta actual (foto del navegador) todo lo que está fuera de
| la mancha se queda quieto (la gente del login deja de andar) y un clic la
| termina de golpe. Aquí, dos formas en las que la página sigue viva todo el
| rato: nada se para y los clics funcionan mientras corre la tinta.
|
|   Actual  la de la aplicación (foto + máscara), para comparar
|   A       tinta de color: una mancha del color del fondo del tema nuevo
|           cubre la página (que sigue viva debajo), el tema cambia por
|           debajo y la mancha se desvanece
|   B       tinta "lente": dentro de la mancha se ve la página viva con los
|           colores transformados al vuelo (filtro); al cubrirlo todo se
|           cambia al tema de verdad
|
| Se inyecta en la copia del login que genera
| herramientas/pruebas-navegador/preview-tinta.php. Usa la máscara de la
| aplicación (js/modules/ink-paint.js, que ya carga theme.js).
|
*/
(() => {
  const root = document.documentElement;
  const KEY = 'proto-tinta-version';
  const THEME_KEY = 'simulai-theme';

  // Fondo de cada tema (--surface-page en tokens.css)
  const PAGE = { light: 'oklch(0.984 0.005 250)', dark: 'oklch(0.194 0.026 298)' };

  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches);

  function apply(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch {}
    document.querySelectorAll('[data-theme-switch]').forEach((b) => b.setAttribute('aria-checked', String(dark)));
    document.dispatchEvent(new CustomEvent('simulai:themechange', {
      detail: { mode: root.dataset.theme, scheme: root.dataset.theme },
    }));
  }

  /* --- Panel de control del prototipo -------------------------------- */

  const panel = document.createElement('div');
  panel.className = 'proto-ink';
  panel.innerHTML = `
    <style>
      .proto-ink { position: fixed; left: 1rem; bottom: 1rem; z-index: 99999; display: grid; gap: .4rem;
        padding: .75rem 1rem; font: 600 .8rem/1.3 system-ui, sans-serif; color: #111; background: #fff;
        border: 2px solid #111; border-radius: .75rem; box-shadow: 4px 4px 0 #111; }
      .proto-ink fieldset { display: flex; gap: .75rem; border: 0; padding: 0; margin: 0; }
      .proto-ink legend { padding: 0 0 .3rem; }
      .proto-ink label { display: inline-flex; gap: .3rem; align-items: center; cursor: pointer; }
      .proto-ink small { font-weight: 400; max-width: 22rem; }
      .proto-ink-cover { position: fixed; inset: 0; z-index: 9999; pointer-events: none; }
    </style>
    <fieldset>
      <legend>Prototipo · tinta</legend>
      <label><input type="radio" name="proto-ink" value="actual"> Actual</label>
      <label><input type="radio" name="proto-ink" value="a"> A · color</label>
      <label><input type="radio" name="proto-ink" value="b"> B · lente</label>
    </fieldset>
    <small data-proto-help></small>`;
  document.body.append(panel);

  const HELP = {
    actual: 'La de ahora: fuera de la mancha todo se queda quieto y un clic la termina.',
    a: 'La mancha es del color del tema nuevo y tapa la página un momento; debajo todo sigue vivo.',
    b: 'Dentro de la mancha, la página viva con los colores transformados; al final, el tema de verdad.',
  };

  let version = 'b';
  try { version = localStorage.getItem(KEY) || 'b'; } catch {}
  const radios = [...panel.querySelectorAll('input')];
  const sync = () => {
    radios.forEach((r) => { r.checked = r.value === version; });
    panel.querySelector('[data-proto-help]').textContent = HELP[version];
  };
  radios.forEach((r) => r.addEventListener('change', () => {
    version = r.value;
    try { localStorage.setItem(KEY, version); } catch {}
    sync();
  }));
  sync();

  /* --- La mancha sobre una capa que no se queda los clics ---------------- */

  const seed = () => Math.floor(Math.random() * 2147483646) + 1;

  function cover(styles) {
    const layer = document.createElement('div');
    layer.className = 'proto-ink-cover';
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, styles);
    document.body.append(layer);
    return layer;
  }

  function spread(layer, cx, cy, duration) {
    const mask = 'paint(simulai-ink)';
    const s = seed();
    return layer.animate({
      maskImage: [mask, mask],
      '--ink-t': [0, 1],
      '--ink-x': [cx, cx],
      '--ink-y': [cy, cy],
      '--ink-seed': [s, s],
    }, { duration, easing: 'linear', fill: 'forwards' }).finished;
  }

  let busy = false;

  async function versionA(dark, cx, cy) {
    const layer = cover({ backgroundColor: PAGE[dark ? 'dark' : 'light'] });
    await spread(layer, cx, cy, 1500);
    apply(dark);                       // por debajo, ya del mismo color
    await layer.animate({ opacity: [1, 0] }, { duration: 700, easing: 'ease-out', fill: 'forwards' }).finished;
    layer.remove();
  }

  async function versionB(dark, cx, cy) {
    // Aproximación del tema nuevo: invertir la luz y devolver los tonos
    const filter = dark
      ? 'invert(1) hue-rotate(180deg) saturate(1.1) brightness(0.95)'
      : 'invert(1) hue-rotate(180deg) saturate(0.9) brightness(1.05)';
    const layer = cover({ backdropFilter: filter, webkitBackdropFilter: filter });
    await spread(layer, cx, cy, 2700);
    apply(dark);
    layer.remove();
  }

  // Antes que theme.js: en A y B el clic del interruptor es nuestro
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-switch]');
    if (!button || version === 'actual') return;
    event.stopImmediatePropagation();
    if (busy) return;                 // una tinta cada vez
    busy = true;
    const box = button.getBoundingClientRect();
    const run = version === 'a' ? versionA : versionB;
    run(!isDark(), box.left + box.width / 2, box.top + box.height / 2)
      .finally(() => { busy = false; });
  }, true);
})();
