/*
|--------------------------------------------------------------------------
| Pestañas — SimulAI
|--------------------------------------------------------------------------
|
| Patrón ARIA de pestañas sobre marcado que funciona sin JavaScript (sin
| él se ven todos los paneles, uno debajo de otro, con su título). Lo usan
| la página de una asignatura, "Por corregir" y la corrección (en móvil).
|
| Marcado (estilos en 04-components/tabs.css):
|
|   <div class="tabs" role="tablist" aria-label="…" data-tabs hidden>
|     <button class="tabs__tab" type="button" role="tab" id="tab-alumnos"
|             aria-controls="alumnos" aria-selected="true" data-tab="alumnos">
|       Alumnos <span class="tabs__count">3</span>
|     </button>
|     …
|   </div>
|   <div data-panels>
|     <section id="alumnos" data-panel="alumnos">
|       <h2 class="tabs-panel__title">Alumnos</h2> …
|     </section>
|   </div>
|
| Uso:
|   import { createTabs } from '../modules/tabs.js';
|   const tabs = createTabs(raiz, { key: 'simulai:subject-tab', initial: ['alumnos'] });
|
|   raiz        el elemento que contiene la lista y los paneles; recibe
|               data-tabs-ready (y el CSS oculta los títulos de panel, que
|               ya dice la pestaña)
|   key         dónde recordar la última (sessionStorage); null = no
|   hash        true: abre la del #ancla y la escribe al cambiar
|   initial     preferencias por orden (tras el #ancla y antes de la
|               recordada); la primera que exista
|   media       solo actúa mientras se cumpla esta media query (p. ej.
|               pestañas solo en móvil); fuera de ella, todo a la vista
|
| Cambia con flechas, Inicio y Fin; el cambio de tamaño se anima
| (js/modules/smooth.js).
|
*/

import { morph } from './smooth.js';

export function createTabs(root, { key = null, hash = true, initial = [], media = null } = {}) {
  const tabList = root.querySelector('[data-tabs]');
  const panels = root.querySelector('[data-panels]');
  const tabs = [...tabList.querySelectorAll('[data-tab]')];
  const panelOf = (name) => panels.querySelector(`[data-panel="${name}"]`);
  const query = media ? window.matchMedia(media) : null;
  let current = null;

  const remember = (name) => {
    if (!key) return;
    try { sessionStorage.setItem(key, name); } catch { /* sin almacenamiento */ }
  };
  const stored = () => {
    if (!key) return null;
    try { return sessionStorage.getItem(key); } catch { return null; }
  };

  function paint(name) {
    tabs.forEach((tab) => {
      const on = tab.dataset.tab === name;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panelOf(tab.dataset.tab).hidden = !on;
    });
  }

  function select(name, { animate = true, focus = false, save = true } = {}) {
    if (!panelOf(name)) return;
    const previous = current;
    current = name;
    if (query && !query.matches) return;
    if (animate && previous && previous !== name) {
      morph(panels, () => paint(name), { out: [panelOf(previous)], incoming: () => [panelOf(name)] });
    } else {
      paint(name);
    }
    if (focus) tabs.find((tab) => tab.dataset.tab === name).focus();
    if (!save) return;
    remember(name);
    if (hash) history.replaceState(null, '', `#${name}`);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => select(tab.dataset.tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const next = {
        ArrowRight: tabs[(index + 1) % tabs.length],
        ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
        Home: tabs[0],
        End: tabs.at(-1),
      }[event.key];
      if (!next) return;
      event.preventDefault();
      select(next.dataset.tab, { focus: true });
    });
  });

  // Encender o apagar (con media query: al cruzar el límite)
  function activate(on) {
    tabList.hidden = !on;
    root.toggleAttribute('data-tabs-ready', on);
    panels.querySelectorAll('[data-panel]').forEach((panel) => {
      if (on) {
        panel.setAttribute('role', 'tabpanel');
        // Sin tabindex: el panel ya tiene controles dentro (patrón ARIA), y
        // así ir a un #ancla no le pone un anillo de foco a toda la sección
        panel.setAttribute('aria-labelledby', `tab-${panel.dataset.panel}`);
      } else {
        panel.removeAttribute('role');
        panel.removeAttribute('aria-labelledby');
        panel.hidden = false;
      }
    });
    if (on) paint(current);
  }

  const fromHash = hash ? location.hash.slice(1) : '';
  current = [fromHash, ...initial, stored()].find((name) => name && panelOf(name)) ?? tabs[0].dataset.tab;

  if (query) {
    activate(query.matches);
    query.addEventListener('change', (event) => activate(event.matches));
  } else {
    activate(true);
  }

  return { select, get current() { return current; } };
}
