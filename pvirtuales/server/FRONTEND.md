# Guía del frontend — SimulAI

Normas que sigue **todo** el frontend del proyecto: vistas Blade, CSS, JavaScript, iconos y animación.
Si algo de este documento choca con el código, manda este documento: o se corrige el código o se actualiza la guía, pero nunca se quedan en desacuerdo.

Documentos relacionados:

- [`public/guia-estilos.html`](public/guia-estilos.html): muestrario visual de colores, tipografía y componentes. Carga los CSS reales, así que siempre está al día.
- [`../../CONTRATO-DATOS.md`](../../CONTRATO-DATOS.md): qué datos recibe cada pantalla desde su controlador.
- [`../../MAPA-NAVEGACION.md`](../../MAPA-NAVEGACION.md): cómo se llega a cada pantalla, desde dónde y a dónde se vuelve.
- [`../../SEGURIDAD.md`](../../SEGURIDAD.md): problemas de seguridad abiertos y normas para desarrollar.
- [`../../ESTADO-REDISENO.md`](../../ESTADO-REDISENO.md) y [`../../PENDIENTES.md`](../../PENDIENTES.md): estado del rediseño, forma de trabajar, datos de prueba y pendientes.
- [`CLAUDE.md`](CLAUDE.md): guía general del proyecto (backend, base de datos, IA).

---

## 1. Principios

1. **Accesible por norma: WCAG 2.2 nivel AA en todo.** No es una mejora opcional ni una fase final; una pantalla que no cumple AA no está terminada. Ver [sección 9](#9-accesibilidad-wcag-22-aa).
2. **CSS puro, sin build.** Ni Tailwind, ni Bootstrap, ni preprocesadores. El servidor recibe exactamente los ficheros de `public/` por FTP.
3. **Sin dependencias externas en producción.** Fuentes, iconos y librerías JS viven en el proyecto. Nada se carga desde un CDN.
4. **Un solo sitio para cada decisión.** Los colores están en los tokens, los componentes en su fichero y los iconos en su carpeta. Nada se repite a mano en las vistas.
5. **Móvil incluido.** Alumnos y profesores usan portátil y móvil. Toda pantalla se comprueba a 320 px de ancho.

---

## 2. Estructura de carpetas

```
resources/
├── icons/                     un SVG por icono (ver sección 7)
└── views/
    ├── components/
    │   ├── layouts/
    │   │   ├── base.blade.php     <html>, <head>, CSS del sistema, tema, import map
    │   │   ├── app.blade.php      pantallas autenticadas (alumno, profesor, admin)
    │   │   └── landing.blade.php  parte pública (portada)
    │   └── ui/                    componentes Blade: <x-ui.icon>, <x-ui.alert>…
    ├── pages/                     una vista por pantalla
    └── emails/                    plantillas de correo (subsistema aparte, sección 12)

public/
├── css/
│   ├── layers.css             orden de las capas (siempre el primero)
│   ├── 01-settings/           tokens: variables, no generan CSS
│   ├── 02-generic/            reset y @font-face
│   ├── 03-elements/           etiquetas HTML sin clase
│   ├── 04-components/         componentes reutilizables
│   ├── 05-pages/              lo propio de una sola pantalla
│   └── 06-utilities/          utilidades de una sola propiedad
├── js/
│   ├── vendor/                librerías de terceros (GSAP), con su fichero .VERSION
│   ├── modules/               módulos reutilizables (theme.js, crowd.js)
│   └── pages/                 el JS de cada pantalla
├── fonts/                     woff2 autoalojadas
├── img/
│   ├── brand/  icons/  illustrations/  avatars/  social/
└── guia-estilos.html
```

**La interfaz antigua ya no está en el proyecto** (borrada el 03/12, F-04). Si hace falta consultar cómo trataba un dato, está en git: el último commit antes del rediseño la tiene en `resources/views`, `public/css` y `public/js` (por ejemplo, `git show HEAD:pvirtuales/server/resources/views/pages/patients/index.blade.php` mientras no se haga commit del rediseño).

**Archivos que suben los usuarios** (adjuntos de casos, etc.) nunca van en `public/`: van en `storage/app/private/` y se sirven por una ruta de Laravel que compruebe permisos. El despliegue por FTP sincroniza `public/` y podría borrarlos.

---

## 3. CSS

### Capas

El orden de la cascada lo fija `layers.css` con `@layer`:

```css
@layer settings, generic, elements, components, pages, utilities;
```

Una capa posterior gana siempre a una anterior, sea cual sea la especificidad. Por eso:

- **Nunca se usa `!important`** (la única excepción es el bloque de reducción de movimiento del reset).
- Todo fichero CSS envuelve su contenido en su capa: `@layer components { … }`.

Cada hoja va en su propio `<link>` y se descargan en paralelo. **No se usa `@import`**, que encadena las descargas.

### Dónde va cada cosa

| Si es… | Va en… |
|---|---|
| Un color, tamaño, radio, sombra o duración | `01-settings/tokens.css` |
| Una etiqueta HTML sin clase (`h1`, `a`, `table`) | `03-elements/base.css` |
| Una pieza que aparece en más de una pantalla | `04-components/<nombre>.css` |
| Algo que solo existe en una pantalla | `05-pages/<pantalla>.css` |
| Una sola propiedad (`.sr-only`, `.text-muted`) | `06-utilities/utilities.css` |

Un estilo que se copia en una segunda pantalla deja de ser de página: se convierte en componente.

### Registrar un fichero nuevo

- **Componente o utilidad:** añadirlo a `$stylesheets` en `components/layouts/base.blade.php`, en el orden de las capas.
- **CSS de una pantalla:** cargarlo desde la propia vista, en el slot `styles`:

```blade
<x-slot:styles>
    <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patients.css') }}">
</x-slot:styles>
```

### Reglas

- **Nunca `style=""` en las vistas Blade.** Siempre clases. La única excepción es que el JavaScript asigne **variables CSS** (`element.style.setProperty('--x', …)`) para pasar un dato al CSS, como hace la portada con el color sorteado.
- **Nunca un color, tamaño o duración literal** en un componente o página: siempre un token. Ver sección 4.
- Nombres de clase tipo BEM: `.card`, `.card__title`, `.card--blue`.
- Unidades relativas (`rem`, `em`, `%`, `ch`) para que el texto escale con la configuración del usuario. `px` solo en bordes y sombras.
- Las variantes de un componente redefinen variables locales, no reescriben la regla:

```css
.btn--primary {
  --btn-bg: var(--action);
  --btn-ink: var(--action-ink);
}
```

- `overflow: hidden` recorta tooltips y anillos de foco: usar `overflow: clip` con cuidado o redondear los hijos.
- En rejillas, columnas con `minmax(0, 1fr)`: sin el `0`, un contenido que no se parte ensancha la columna y desborda la pantalla.

---

## 4. Tokens de diseño

Están en `public/css/01-settings/tokens.css`, en dos niveles:

| Nivel | Prefijo | Qué es | Quién lo usa |
|---|---|---|---|
| Primitivos | `--p-*` | La paleta en bruto: los 30 colores, los neutros y las familias tipográficas | **Solo** `tokens.css` |
| Semánticos | sin prefijo | Un **rol**: `--ink`, `--action`, `--surface-card`, `--danger`… | Componentes y páginas |

**Los componentes y las páginas nunca usan un `--p-*`.** Cambiar la identidad visual consiste en reescribir los primitivos y el bloque semántico; ningún otro fichero tiene que tocarse.

Los colores van en **OKLCH**, que permite predecir el contraste. Cada pareja de color de `tokens.css` lleva anotado su contraste medido.

### Roles principales

| Rol | Tokens |
|---|---|
| Superficies | `--surface-page`, `--surface-card`, `--surface-sunken`, `--surface-overlay`, `--surface-scrim` (velo tras un panel a pantalla completa) |
| Bordes | `--border-subtle` (decorativo), `--border-strong`, `--border-control` (campos de formulario), `--border-focus`, `--border-rule` (línea separadora marcada) |
| Texto | `--ink`, `--ink-muted`, `--ink-subtle`, `--ink-inverse` |
| Acción | `--action`, `--action-hover`, `--action-ink`, `--action-soft`, `--action-soft-ink` |
| Logotipo | `--brand-accent` ("Virtuales" de la cabecera) |
| Botón oscuro | `--solid`, `--solid-hover`, `--solid-ink` |
| Rellenos de tarjeta | `--fill-rose`, `--fill-lavender`, `--fill-blue`, `--fill-mint`, `--fill-aqua`, `--fill-cyan`, y `--fill-ink` para el texto encima |
| Personajes (caritas del chat) | `--character-rose` … `--character-cyan`: el pastel de cada asignatura, **igual en los dos temas**. El canto y los trazos se derivan de la piel en `simulation.css` (en oscuro, un tono apagado del mismo color, nunca blanco) |
| Estados | `--success`, `--danger`, `--warning`, `--info` con su `-fill` |
| Estado de un paciente | `--status-available`, `--status-progress`, `--status-review`, `--status-done`, cada uno con su `-ink`. Rellenos fuertes, iguales en los dos temas |
| Relieve | `--relief-width`, `--relief-edge`, `--relief-offset-sm` / `-md`, `--relief-sm`, `--relief-md`, `--relief-hover` (ver abajo) |
| Gráficas | `--chart-1` … `--chart-8` |

### Relieve

La seña de identidad de la aplicación, sacada del botón "Acceder" de la portada: **canto de 2 px y sombra dura, sin difuminar**.

- Lo llevan **todos los botones** (`.btn`) y los contenedores principales: `.card--relief`, `.disclosure`, `.avatar--relief`, la insignia `.badge--tag`, el menú del usuario y la lámina de la transición.
- Un elemento que se pulsa **se hunde**: se desplaza hacia su sombra y la sombra encoge. Lo que no se pulsa no se mueve.
- **El anillo de foco se suma a la sombra**, nunca la sustituye: `box-shadow: var(--relief-sm), var(--focus-ring)`.
- En oscuro el canto es un violeta casi negro, **nunca claro**.
- Única excepción aprobada: la ✕ del menú de móvil va plana.

**Regla de color del sistema:** el color va en los rellenos, nunca en el texto. Sobre un relleno de color se escribe siempre con `--fill-ink`. El token `*-fill` de un estado es solo para fondos; el token sin sufijo es para texto e iconos.

### Escalas

- **Espaciado** de 4 en 4 px: `--space-3xs` (4) … `--space-3xl` (96). Margen lateral de página: `--gutter`.
- **Radios:** `--radius-sm` (8) … `--radius-2xl` (32), `--radius-full`.
- **Sombras:** `--shadow-xs` … `--shadow-lg`, tintadas hacia el violeta, nunca negro puro.
- **Profundidad:** `--z-base` … `--z-tooltip`. Nunca un `z-index` numérico suelto.
- **Movimiento:** curvas `--ease-out-cubic` (la más suave: desplegables), `--ease-out-quart`, `--ease-out-quint`, `--ease-out-expo`, `--ease-in-out` y `--ease-in-quart` (para lo que sale de la pantalla); duraciones `--duration-instant` (120 ms) … `--duration-slow` (500 ms). El JavaScript que anima lee estos mismos tokens con `getComputedStyle`.

### Añadir un color

1. Añadirlo como primitivo `--p-*` en `tokens.css`.
2. Crear o reasignar un token semántico que lo use, en claro **y** en oscuro.
3. Medir el contraste de cada pareja en la que aparezca (sección 9) y anotarlo en el comentario.
4. Si no llega al mínimo, se crea una versión derivada, como `--p-ocre-oscuro` o `--p-petroleo-oscuro`.

### Paletas de ilustración

`01-settings/illustration.css` (`--ilu-*`) contiene las paletas de la multitud de la portada. No forman parte de la paleta de la aplicación y solo se cargan en la portada.

---

## 5. Tipografía

| Rol | Fuente | Token | Pesos disponibles |
|---|---|---|---|
| Títulos y encabezados (`h1`–`h4`) | Londrina Solid | `--font-heading` | **solo 400 y 900** |
| Una o dos palabras destacadas | Fleur De Leah | `--font-accent` (clase `.text-accent`) | 400 |
| Todo lo demás | Roboto Mono (variable) | `--font-text` | 100–700 |

- **Londrina Solid no tiene 500, 600 ni 700.** Pedirlos hace que el navegador invente una negrita deformada. Usar siempre `--weight-heading` (900) o `--weight-heading-soft` (400), nunca un número.
- **Fleur De Leah:** una o dos palabras como máximo, nunca en mayúsculas, nunca en párrafos. Es decorativa y cuesta leerla.
- **Roboto Mono** es monoespaciada: alinea las cifras sola y es ideal para datos, pero ocupa más ancho. Por eso la medida de línea es `--measure` (62ch) y la base es 15 px.
- Tamaños: `--text-2xs` … `--text-xl` para texto; `--display-sm` … `--display-xl` (fluidos) para titulares; `--script-md`, `--script-lg` para la ornamental.
- Las tres fuentes son woff2 autoalojadas en `public/fonts/` (también por RGPD: servirlas desde Google transmite la IP del visitante). Se declaran en `02-generic/fonts.css` con `font-display: swap`.

---

## 6. Temas claro y oscuro

- Dos temas, **día** y **noche** (Ismael, 02/12). Sin elección guardada se ve el del sistema operativo, y se sigue si cambia. El interruptor `<x-ui.theme-switch />` (`role="switch"`, "Modo oscuro") cambia al otro y guarda la elección en `localStorage` (`simulai-theme`). No hay forma de volver a "automático" desde la interfaz.
- Al cambiar, el tema nuevo se extiende desde el interruptor como una **mancha de tinta** (2,7 s): View Transitions: `::view-transition-new(root)` se ve a través de una máscara `mask-image: paint(simulai-ink)` que dibuja `js/modules/ink-paint.js` (CSS Paint API) y `theme.js` anima `--ink-t` de 0 a 1. Sin CSS Paint API (Firefox, Safari) la máscara es un círculo que crece. Sin View Transitions o con "reducir movimiento", el cambio es instantáneo.
- **Nunca animar `clip-path` en una transición de vista:** si se hace clic mientras dura, Chrome congela la pestaña entera en la siguiente transición (comprobado el 02/12 sin nada de nuestro código). Con `mask-image` no pasa.
- Mientras dura la tinta (2,7 s), lo de fuera de la mancha es una foto quieta y los clics no hacen nada. Se deja así a propósito (Ismael, 02/12; E-23 en PENDIENTES.md). Una tinta cada vez: el interruptor no responde hasta que termina. No se usa `startViewTransition` en ningún otro sitio: si hiciera falta, tener en cuenta que las reglas de `::view-transition-*(root)` de `theme-switch.css` quitan el fundido por defecto.
- El tema forzado se marca con `<html data-theme="light|dark">`. Sin atributo, manda `prefers-color-scheme`.
- **En CSS solo se redefinen tokens semánticos** para el oscuro, y siempre en los dos sitios:

```css
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --x: …; }
}
:root[data-theme="dark"] { --x: …; }
```

- Un componente que solo usa tokens semánticos funciona en oscuro sin una sola línea extra.
- **En oscuro no se usan contornos ni bordes blancos llamativos**: sobre fondo oscuro resultan fantasmales. Se usa el color del fondo o una versión profunda del acento.
- El JavaScript que pinta con colores (canvas, gráficas) escucha el evento `simulai:themechange` (`detail.scheme` = `light|dark`) y se repinta.
- Todo se comprueba en los dos temas antes de darlo por terminado.

---

## 7. Componentes e iconos

### Componentes disponibles

Su muestra y sus variantes están en la guía de estilos. Cada fichero explica su uso en la cabecera.

| Componente | CSS | Blade |
|---|---|---|
| Botón | `.btn` + `--primary` `--solid` `--soft` `--ghost` `--danger`, de estado `--available` `--progress` `--review` `--done`, `--sm` `--lg` `--block` `--icon` `--pill`. Con relieve. No pulsable: `aria-disabled="true"` + `aria-describedby` | |
| Insignia de estado | `.badge` + `--success` `--warning` `--danger` `--info` `--action`, `--dot`. Romboide con relieve y color fuerte: `.badge--tag` (texto en `.badge__text`), también con `--danger` ("Incorrecta") | |
| Fila de paciente por asignatura | `.subject` y `.patient` (`04-components/patient-list.css`), `.patient__action--many` para varios botones en 2×2 y `.patient__danger` para Eliminar. Panel del alumno y pacientes del profesor | `<x-patient.item :patient fill status badge>` con los botones en el slot (y `danger`) |
| Opciones grandes | `.form-choice` con `__options`, `__option`, `__label`, `__text` (`04-components/form-choice.css`): radios con forma de tarjeta. Formulario de paciente y cuestionario del profesor | |
| Pestañas | `.tabs`, `.tabs__tab`, `.tabs__count` y `.tabs-panel__title` (`04-components/tabs.css`) + `js/modules/tabs.js` (`createTabs(raiz, { key, hash, initial, media })`): patrón ARIA, flechas, recuerda la última, abre la del `#ancla`, cambio animado; con `media`, solo en pantallas estrechas. Sin JavaScript, los paneles van seguidos con su título. Asignatura, Por corregir y la corrección | `data-tabs` (lista), `data-tab` (pestaña), `data-panels` y `data-panel` |
| Conversación de una consulta | `<x-result.transcript :attempt :patient-name :student-label>` sobre `.msg-list` / `.msg`. Resultado del alumno y corrección | Las filas de respuestas de un intento, en `resources/views/support/result-rows.php` (devuelve una función) |
| Gráficos | `.chart` (`04-components/chart.css`) con `<x-chart.bars>` (barras horizontales, opción de raya de referencia) y `<x-chart.scatter>` (nube de puntos). Propios, sin librería ni CDN; sin atributo `style` (SVG con medidas en %); una serie en el color de acción, texto en tinta, guías de 1px, puntos de 8px con anillo; el dibujo es `aria-hidden` y los datos van en una tabla "Ver los datos". Siguen la skill de gráficos. Resultados de un paciente | Cargar `chart.css` en la vista que los usa |
| Filas de lista | `.item-group`, `.item-list` (`--card`), `.item-row` (`__avatar`, `__score`, `__text`, `__name`, `__meta`, `__action`) y `.empty-state` (`04-components/item-row.css`). Por corregir y Resultados | |
| Aviso de página | `<x-page.notice title message action href breadcrumbs flash>`: la tarjeta centrada de las páginas de error, dentro de la aplicación (cabecera y migas). Para "Próximamente" y las páginas puente | Estilos de `05-pages/error.css` |
| Migas de pan | `.breadcrumbs` (`04-components/breadcrumbs.css`): la ruta en ordenador (Mi panel › Mis pacientes › …) y solo "← la anterior" en móvil. Arriba del contenido, en todas las páginas menos los paneles de inicio, la consulta y el cuestionario del alumno (decisión de Ismael, 30/11). Sustituyen a los antiguos "← Volver" | `<x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => …], …, ['label' => 'Actual']]">`; `standalone` en páginas de tarjeta centrada |
| Mensajes de una conversación | `.msg-list` y `.msg` + `--patient` `--student` `--new`, `__author`, `__text` (`04-components/message.css`). Chat y resultado del alumno | |
| Chip seleccionable | `.chip`, `.chip-group` | |
| Campo de formulario | `.field`, `.input`, `.select` (en `.select-wrap`), `.textarea`, `.check`, `.field__optional` | `<x-form.field name label type hint required optional options placeholder>`: etiqueta, control, ayuda y error ya enlazados (aria-describedby, aria-invalid). Admite nombres con corchetes y rellena con `old()` |
| Campo de contraseña | `.password-field` con botón mostrar/ocultar (JS: `modules/password-toggle.js`) | |
| Tarjeta | `.card` + `--raised`, `--relief`, `--rose` … `--cyan`, `--link` | |
| Desplegable | `.disclosure` (sobre `<details>`) + `--flat`, `--rose` … `--cyan`. Movimiento suave y entrada escalonada de lo marcado con `[data-disclosure-item]` (JS: `modules/disclosure.js`) | |
| Aviso | `.alert` + `--success` `--warning` `--danger` `--info` | `<x-ui.alert intent="…">` |
| Listado de datos | `.data-list` dentro de `.data-list-wrap` | |
| Avatar | `.avatar` + tamaños, rellenos, `--round`, `--relief` | |
| Interruptor día / noche | `.theme-switch` (oculto sin JavaScript) | `<x-ui.theme-switch />` |
| Cabecera de la aplicación | `.app-header`: logotipo centrado, tema y menú del usuario; hueco `nav` para cada rol (JS: `modules/app-header.js`) | `<x-ui.app-header />` (ya incluida en `x-layouts.app`) |
| Menú del usuario | `.user-menu`, píldora con desplegable (escritorio) | `<x-ui.user-menu :user="…" />` |
| Menú de móvil | `.mobile-menu`, hamburguesa y `<dialog>` a pantalla completa con borde de nube (< 40rem) | `<x-ui.mobile-menu />` |
| Transición entre pantallas | `.page-transition` (ver sección 10) | Ya incluida en `x-layouts.base` |
| Ventana de confirmación | `.dialog` sobre `<dialog>` nativo con `showModal()`, con relieve: `__title`, `__text`, `__body`, `__actions`. **El botón principal va el último** (a la derecha en escritorio, arriba en móvil). La abre y cierra el JS de la pantalla | `<x-ui.dialog id="…" title="…" text="…">` con slot `actions` |
| Página de error | `05-pages/error.css`. Una vista por código en `resources/views/errors/` (y `4xx`/`5xx` para el resto). Sin cabecera ni consultas: tiene que salir aunque falle la base de datos | `<x-layouts.error code="404" title="…" message="…" />` |
| "Está pensando" (chat) | Seis formas: bocadillo, cuatro caritas y titubeo. Estilos en `05-pages/simulation.css` (de momento solo existe en el chat) | `<x-simulation.thinking :variant="…" :name="…" />` |
| Icono | | `<x-ui.icon name="…" />` |
| Enlace de salto | `.skip-link` (ya incluido en el layout) | |
| Oculto hasta animarse | `[data-reveal]` con red de seguridad de 4 s (`06-utilities`) | |

**Estados de un intento de simulación** (aparecen en varias pantallas y siempre se pintan igual): en curso → `.badge--info`, pendiente de corrección → `.badge--warning`, corregido → `.badge--success`.

**Estado de un paciente para el alumno** (insignia romboide y botón del mismo color):

| Estado | Insignia | Botón |
|---|---|---|
| Disponible | `.badge--tag.badge--action` | `.btn--available` "Simular" |
| Cuestionario pendiente | `.badge--tag.badge--info` | `.btn--progress` "Ir al cuestionario" |
| En corrección | `.badge--tag.badge--warning` | `.btn--review` "En corrección", no pulsable |
| Resultado publicado | `.badge--tag.badge--success` | `.btn--done` "Ver resultado" |

**Pantallas estrechas:** el corte está en **40rem** (640 px). Por debajo de **56rem** la píldora del usuario enseña solo el icono, para no tapar el logotipo (E-15). Excepción: el cuestionario pasa de dos columnas a una en **60rem**, porque la columna de preguntas necesita más sitio que la cabecera. Por debajo, la cabecera cambia la píldora por la hamburguesa y las filas pasan a una columna. Las *media queries* no admiten variables, así que el valor va escrito; usar siempre este.

**Listados:** para datos tabulares se usa `.data-list`, que es una tabla en escritorio y una pila de tarjetas en pantallas estrechas. Cada `<td>` lleva `data-label` con el nombre de su columna.

### Crear un componente nuevo

1. CSS en `04-components/<nombre>.css`, dentro de `@layer components`, solo con tokens semánticos.
2. Cabecera del fichero: para qué sirve, variantes y un ejemplo de uso.
3. Si tiene marcado repetitivo o lógica, componente Blade en `resources/views/components/ui/`.
4. Registrar el CSS en `base.blade.php`.
5. Añadirlo a `guia-estilos.html` y a la tabla de arriba.
6. Revisar la lista de accesibilidad de la sección 9, en claro y oscuro.

### Iconos

- Un SVG por icono en `resources/icons/`, en kebab-case: `circle-check.svg`.
- `viewBox="0 0 24 24"`, sin `width` ni `height`, con `stroke="currentColor"` o `fill="currentColor"`.
- Se insertan con `<x-ui.icon name="circle-check" />`, que los incrusta en el HTML sin JavaScript.
- **Decorativo por defecto** (`aria-hidden`), que es lo correcto si va junto a un texto. Si el icono va solo y significa algo, lleva nombre: `<x-ui.icon name="search" aria-label="Buscar" />`. Un botón solo con icono lleva el `aria-label` en el botón.
- No se usan librerías de iconos. Los trazos actuales proceden de Lucide (licencia ISC).

---

## 8. Vistas Blade y JavaScript

### Crear una pantalla

```blade
<x-layouts.app>
    <x-slot:title>Mis pacientes</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patients.css') }}">
    </x-slot:styles>

    <h1>Mis pacientes</h1>
    …

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/pages/patients.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
```

- `x-layouts.app` para pantallas autenticadas; `x-layouts.landing` para la parte pública.
- Los avisos de sesión `success` y `error` ya los pinta `x-layouts.app`.
- Antes de diseñar, mirar en `CONTRATO-DATOS.md` qué datos llegan y en `MAPA-NAVEGACION.md` qué caminos de entrada y salida tiene que conservar la pantalla.
- **Todo fichero de `public/` se enlaza con `versioned_asset()`**, que añade su fecha de modificación a la URL. Sin eso, tras un despliegue por FTP el navegador seguiría usando la versión antigua de su caché.

### JavaScript

- JavaScript sin frameworks, en **módulos nativos** (`type="module"`).
- `js/modules/`: código reutilizable. `js/pages/`: el de una pantalla, que importa módulos.
- **Todo módulo que otro importa se registra en `$importedModules`** de `base.blade.php`. El import map le pone versión igual que `versioned_asset()`.
- Las librerías de `js/vendor/` se cargan como `<script defer>` antes del módulo de la página y se usan como globales (`window.gsap`).
- `localStorage` siempre dentro de `try/catch`: en modo privado puede fallar, y la página tiene que funcionar igual.
- La página tiene que ser **usable sin JavaScript**. Lo que se oculta para animarlo usa la clase `.js` de `<html>` y tiene una red de seguridad (ver `home.css`).
- Comentarios en español, código en inglés (ver `CLAUDE.md`).
- **Texto que viene de fuera** (respuestas de la IA, nombres escritos por el profesor): siempre con `textContent` o `createTextNode`, **nunca** con `innerHTML` (SEGURIDAD.md, A5). Ejemplo: `js/pages/simulation.js`.
- **Errores de una petición**: el usuario ve siempre un texto propio y amable, nunca el que devuelve el servidor, que puede llevar detalles internos (SEGURIDAD.md, A1).
- **Datos para el JS**: en atributos `data-*` del marcado, no en un `<script>` en línea (lo complicaría la Content-Security-Policy, F-06).
- **Avisar antes de salir de una pantalla**: escuchar `click` y `submit` en **fase de captura** en `document`. Así se llega antes que la transición entre pantallas, que respeta un clic ya cancelado (ver `simulation.js`).

---

## 9. Accesibilidad: WCAG 2.2 AA

Nivel obligatorio en todo el proyecto, el que exige la norma europea EN 301 549 a universidades y sector público. **Una pantalla no está terminada hasta que pasa esta lista.**

### Color y contraste

| Qué | Mínimo | Criterio |
|---|---|---|
| Texto normal | **4.5:1** | 1.4.3 |
| Texto grande (≥ 24 px, o ≥ 18,7 px en negrita) | **3:1** | 1.4.3 |
| Bordes que identifican un control (campos), iconos con significado, anillo de foco | **3:1** | 1.4.11 |
| Texto deshabilitado, decoración, logotipos | sin mínimo | |

- Se mide **siempre en claro y en oscuro**, contra el fondo real que tendrá debajo.
- **El color nunca es la única señal** (1.4.1): un error lleva icono y texto; un estado, su palabra; un enlace dentro de un párrafo, subrayado.
- Los campos usan `--border-control` (3:1). `--border-subtle` y `--border-strong` son decorativos y no valen como único contorno de un campo.
- Texto sobre una imagen o ilustración: debe mantener el contraste sobre la peor zona. La portada lo resuelve con un halo del color del fondo detrás de las letras.

### Teclado y foco

- **Todo se puede hacer con teclado** (2.1.1), en un orden lógico que sigue al visual (2.4.3), y sin trampas de foco (2.1.2).
- **El foco siempre se ve** (2.4.7). El anillo `--focus-ring` lo aplica el reset con `:focus-visible`. Nunca `outline: none` sin sustituto.
- **El foco no queda tapado** por cabeceras fijas ni elementos superpuestos (2.4.11). `scroll-padding-top` ya lo reserva para la cabecera.
- Primer elemento enfocable de cada página: el enlace "Saltar al contenido" (ya incluido en los layouts).
- Cada acción es un `<button>` y cada navegación un `<a href>`. Nunca un `<div>` con `onclick`.

### Tamaño y adaptación

- **Zona táctil mínima de 24 × 24 px** (2.5.8). Los botones del sistema miden 36–52 px.
- **Sin desplazamiento horizontal a 320 px** de ancho (1.4.10), que equivale a un zoom del 400 %. Excepción: tablas y diagramas, dentro de su propio contenedor con desplazamiento.
- El texto se puede ampliar al 200 % sin perder contenido (1.4.4): unidades `rem`, nunca alturas fijas en contenedores de texto.
- Se tolera más espaciado de letras, líneas y párrafos sin que se corte el texto (1.4.12).
- No se bloquea la orientación del dispositivo (1.3.4).

### Estructura y lectores de pantalla

- `<html lang="es">` y un `<title>` único por pantalla (2.4.2). El layout ya lo hace con el slot `title`.
- **Un `<h1>` por pantalla** y titulares en orden, sin saltar niveles para conseguir un tamaño: el tamaño se cambia con CSS.
- Zonas con etiqueta: `<main>`, `<nav>`, `<header>`, `<footer>`.
- **Imágenes:** `alt` que describa su función; `alt=""` si son decorativas. Canvas e ilustraciones decorativas, `aria-hidden="true"`.
- **Formularios:** cada control con su `<label for>` (3.3.2). La ayuda y los errores se enlazan con `aria-describedby`. El error se marca con `aria-invalid="true"` y se explica en texto con su solución (3.3.1, 3.3.3). Los grupos de opciones van en `<fieldset>` con `<legend>`. Los campos personales llevan `autocomplete` (1.3.5).
- **Avisos dinámicos:** `role="status"` para resultados y `role="alert"` para errores (4.1.3). `<x-ui.alert>` ya lo hace.
- **Texto troceado para animar** (SplitText): el contenido real va en un `.sr-only` y las piezas animadas con `aria-hidden`. Si no, el lector lo deletrea.
- **No se pide escribir dos veces** lo mismo en un mismo proceso (3.3.7), y el acceso no exige resolver pruebas cognitivas como copiar códigos (3.3.8).
- La ayuda o contacto, si existe, está en el mismo sitio en todas las pantallas (3.2.6).

### Movimiento

- **Se respeta `prefers-reduced-motion`.** El reset pone a **0 s** (no 0,01 ms) transiciones y animaciones CSS, para que ningún elemento quede un instante oculto y sin poder recibir el foco. GSAP usa `gsap.matchMedia()`: con reducción activa, todo aparece directamente en su estado final.
- Nada parpadea más de 3 veces por segundo (2.3.1).
- Ninguna animación bloquea la interacción ni oculta contenido si el JavaScript falla.
- La multitud de la portada es decorativa: con reducción de movimiento queda quieta.

### Cómo se comprueba

1. Recorrer la pantalla **solo con teclado** (Tab, Mayús+Tab, Enter, Espacio, Esc).
2. Probar a **320 px** de ancho y con **zoom del 200 %**.
3. Revisar en **tema claro y oscuro**.
4. Medir el **contraste** de cada color nuevo y anotarlo en `tokens.css`.
5. Pasar **axe DevTools** o **Lighthouse** (accesibilidad). Ninguno de los dos detecta todos los problemas, así que nunca sustituyen los pasos anteriores.
6. Para pantallas clave (chat, test, formularios), una pasada con lector de pantalla: **NVDA** en Windows o **VoiceOver** en móvil.

---

## 10. Animación

**Animaciones simples** (decisión de diseño): cortas, sutiles y sin efectos llamativos.

### GSAP: solo texto

- **GSAP 3.15.0** local en `js/vendor/`, con los plugins SplitText y DrawSVG. Gratuito, incluidos los plugins.
- **Uso: animar texto**, de forma elegante. Las transiciones de interfaz (hover, apertura de paneles, la transición entre pantallas) se hacen con CSS o con la Web Animations API (`element.animate()`) y los tokens de movimiento.
- **Dónde se carga:** solo en las pantallas que animan texto (portada y panel del alumno), con `<script defer>` antes del módulo de la pantalla.
- **Excepciones aprobadas:**
  - el marco del formulario de acceso, que se dibuja desde el título con DrawSVG (portada → login, en `js/pages/home.js`).
  - **Cambios de tamaño de la interfaz (26/11, Ismael: "queremos que la aplicación sea suave").** Cuando un bloque cambia lo que contiene (elegir el tipo de pregunta, añadir o quitar una fila, abrir un formulario en el sitio, mostrar errores, un aviso nuevo, un plegable), no salta: lo que se va se desvanece, la caja pasa a su nueva altura y lo que llega aparece subiendo un poco. Tres piezas: `morph(caja, cambio, { out, incoming })`, `grow(elemento)` y `collapse(elemento, alTerminar)`. Duración 0,32 s (`power2.out`) y 0,14 s para desvanecer. Solo `height`, `opacity` y transform; durante el cambio de altura la caja recorta con `overflow: clip` y `overflow-clip-margin` para no cortar cantos ni sombras. Si llega otro cambio a mitad, el anterior se termina de golpe. Lo que aparece usa `opacity`, no `autoAlpha`: con `visibility: hidden` no se le podría dar el foco. Las listas que se animan separan sus elementos con margen (`li + li`), no con `gap`, para que el hueco también se anime. Módulo compartido: `js/modules/smooth.js` (también `fadeIn` y `smoothDetails` para un `<details>`). **Contenedores con `gap`** (02/12, F-21): `appear(bloque)`, `vanish(bloque, después)` y `reveal(bloque, ver)` (cambia `hidden`) animan además el hueco del gap con un margen negativo, para que no salte al final; `smoothDetails` también anima el hueco de encima (gap o margen). Un `<table>` no se puede encoger: va dentro de un `<div>` (ej. `.chart__data-body`). Lo usan el cuestionario del profesor, asignaturas, corrección, formulario de paciente, Mis pacientes (avisos), cuestionario del alumno, resultados ("Ver los datos"), chat (aviso de error, "Ir al cuestionario") y registro (aviso de la contraseña). **Al importar, cuidado con los nombres:** `simulation.js` tiene su propio `finish()` (finalizar la consulta) y un `finish` importado de `smooth.js` con ese nombre quedaría tapado y provocaría un bucle (pasó el 02/12). Cada pantalla que lo use carga `js/vendor/gsap.min.js` con `defer` antes de su módulo; con "reducir movimiento" o sin GSAP, todo es instantáneo
  - Cualquier otro uso de GSAP fuera del texto se consulta antes.
- **Títulos de pantalla:** suben **por palabras** desde una máscara (`SplitText` con `type: 'lines, words'` y `mask: 'lines'`), no letra a letra. Se hace con el módulo compartido `js/modules/title-reveal.js` (`revealTitle(titulo, [lo que aparece después])`), que ya espera a la transición y respeta la reducción de movimiento. Lo usan los paneles del alumno y del profesor.
- Referencia técnica obligatoria antes de escribir código GSAP: la skill `skills/gsap-docs`.
- Normas:
  - `gsap.registerPlugin()` de cada plugin antes de usarlo.
  - Timelines con etiquetas en lugar de cadenas de `delay`.
  - `gsap.matchMedia()` para la reducción de movimiento (sección 9).
  - Partir texto con SplitText **después** de `document.fonts.ready`, y deshacerlo con `split.revert()` al terminar.
  - Quitar `text-wrap: balance` y el kerning del texto que se trocea.
- **Pendiente:** "Virtuales" escrita a mano con DrawSVG. Requiere un trazo central calcado; no sirve la fuente convertida a SVG (detalle en `js/pages/home.js`).

### Desplegables

`js/modules/disclosure.js` anima la altura de cualquier `.disclosure` al abrir y al cerrar (`--duration-slow`, `--ease-out-cubic`). Lo marcado con `[data-disclosure-item]` dentro del contenido entra escalonado: sube un poco y aparece, uno detrás de otro, y una `<hr>` marcada crece desde el centro. Solo cuenta lo del propio desplegable, no lo de otros anidados.

### Transición entre pantallas

La **"lámina que sube y baja"** (borradores de otras ideas en `prototipos/`). **Desde el 30/11 (Ismael): en todo cambio de página.**

1. **Al salir**, una lámina del color del fondo, con el canto del relieve, sube hasta arriba del todo, **tapando también la cabecera** (`--z-overlay`), y la página de antes se aleja y se oscurece. Arriba lleva el logotipo "Pacientes Virtuales" en el mismo píxel que en la cabecera (`.page-transition__bar` copia su rejilla y su altura) y en el centro, el **nombre de la página que se carga**. Cuando llega arriba, empieza la navegación.
2. **Al llegar**, el script del `<head>` marca `.pt-arriving` y la página se pinta ya cubierta. En cuanto la página y las fuentes están listas, la lámina baja acelerando y la descubre. Se emite `simulai:pagereveal` en `document` para que la pantalla anime su título en ese momento. Si se pulsa otro enlace mientras baja, se para donde va y vuelve a subir desde ahí.

Sin marcar nada: actúa sola en **todo enlace `<a href>` de la web y todo envío de formulario** que cargue otra página. Se queda fuera:

- lo que la pantalla cancela para hacerlo en el sitio (`preventDefault` en el elemento o en captura): formularios en el sitio, pestañas, ventanas…;
- saltos dentro de la misma página (`#ancla`), enlaces a otra web, de descarga o con `target`;
- teclas modificadoras (abrir en otra pestaña), reducción de movimiento y sin JavaScript;
- lo marcado con `data-no-transition` (en el elemento o un antepasado).

El nombre de la lámina:

- `data-transition-title` en el enlace o el formulario, si se pone (p. ej. "Editar" lleva `data-transition-title="Editar paciente"`);
- si no, el texto visible del enlace (sin iconos ni `.sr-only`);
- en formularios sin nombre, el de la página actual (`<title>` sin " · SimulAI"): suelen volver a ella.

Navegaciones hechas por código (recargar tras guardar por detrás, `form.submit()`):

```js
import { navigateWithTransition, currentPageName } from '../modules/page-transition.js';
navigateWithTransition(currentPageName(), () => window.location.reload());
```

- `data-transition-prefetch`: pide la página por adelantado al pasar el ratón o al tocarla. **Solo en enlaces sin efectos en el servidor.** Nunca en "Simular": abrir la simulación crea el intento (`PENDIENTES.md`, B-02).
- Un `<dialog>` abierto queda por encima de todo: si un formulario que navega está dentro de uno, se cierra antes (ver `app-header.js`).
- Si la navegación no llega a producirse, la lámina se retira sola a los 10 s; si la página vuelve desde la caché del botón Atrás, se quita al instante.
- Código: `css/04-components/page-transition.css` y `js/modules/page-transition.js`.

---

## 11. Rendimiento

Las pantallas tienen que ser ligeras (lo pidió Ismael expresamente):

- **Sin JavaScript donde no hace falta.** Desplegables con `<details>`, menú del usuario con `<details>`, menú de móvil con `<dialog>`: el navegador hace el trabajo y el JS solo añade movimiento.
- **Cargar solo lo que se usa.** El CSS y el JS de una pantalla van en su vista; GSAP solo donde se anima texto.
- **Animar solo `transform` y `opacity`** siempre que se pueda: no obligan al navegador a recolocar la página. La altura de los desplegables es la excepción, y anima un único elemento cada vez.
- **Fuentes:** se adelanta la descarga de las que se ven nada más cargar (`<link rel="preload">` en el layout que corresponda).
- **Imágenes** (cuando las haya, como la foto del paciente, B-14): con `width` y `height`, en WebP o AVIF, al tamaño al que se muestran y con `loading="lazy"` si no se ven al cargar.
- **El backend no debe hacer una consulta por elemento** de un listado (N+1): anotarlo en `PENDIENTES.md` cuando una pantalla lo necesite (ver B-01).
- **Medir con Lighthouse** en móvil antes de dar una pantalla por terminada.

---

## 12. Correos electrónicos

Los correos son un subsistema aparte. **Rediseñados el 30/11** con la estética de la aplicación: plantilla `<x-mail.layout>` y piezas `<x-mail.title>`, `<x-mail.text>`, `<x-mail.button>` y `<x-mail.subject>` (en `resources/views/components/mail/`); los correos, en `resources/views/emails/` con el nombre exacto que pide cada clase `Mail`. Vista previa sin enviar: `herramientas/pruebas-navegador/preview-emails.php` → `prototipos/correos/`. Los clientes de correo no cargan CSS externo ni casi nunca fuentes web, así que:

- Estilos en línea en cada elemento (es el único sitio donde se permite `style=""`).
- Pilas de fuentes del sistema; las tres fuentes del proyecto no llegan.
- Colores de la paleta copiados como hexadecimal (no hay variables CSS).
- Sin `box-shadow` ni capas. **El relieve se hace con bordes**: 2px de canto y los bordes derecho e inferior más gruesos (6px la tarjeta, 5px el botón, 4px la asignatura), que se ven como la sombra dura en todos los programas.
- Maquetación con tablas (`role="presentation"`), 600px de ancho máximo; botón "a prueba de balas" (celda con color + enlace con relleno) y el enlace escrito debajo.
- Londrina Solid y Roboto Mono con `@font-face` (las cargan Apple Mail y el iPhone); en el resto, Arial Black / Trebuchet MS y Menlo / Consolas.
- Logotipo en PNG a doble resolución (`public/images/email/logo.png` y `logo-dark.png`), sacado de las fuentes reales con el escenario `email-logo`, y con texto alternativo.
- Tema oscuro con `prefers-color-scheme` (Apple Mail) usando los hexadecimales de los tokens oscuros; Gmail y Outlook aplican el suyo.
- La asignatura lleva su color de la aplicación (`fills[(id - 1) % 6]`).
- **Nunca `$subject` como propiedad en clases Mail** (colisiona con Mailable): usar `$asignatura`.

---

## 13. Lista de comprobación de una pantalla nueva

- [ ] Usa `x-layouts.app` o `x-layouts.landing`, con `title` propio.
- [ ] Solo tokens semánticos; ningún color ni tamaño literal.
- [ ] Reutiliza componentes; lo nuevo y repetible está en `04-components`.
- [ ] CSS y JS enlazados con `versioned_asset()`; módulos importados registrados.
- [ ] Sin `style=""` en el Blade.
- [ ] Un `<h1>`, titulares en orden, zonas con etiqueta.
- [ ] Teclado completo, foco visible y orden lógico.
- [ ] Contraste AA medido en claro y oscuro.
- [ ] Sin desplazamiento horizontal a 320 px; correcta con zoom del 200 %.
- [ ] Formularios con `label`, ayuda y errores enlazados.
- [ ] Reducción de movimiento respetada.
- [ ] Funciona si el JavaScript falla.
- [ ] Rendimiento (sección 11): solo carga lo que usa y pasa Lighthouse en móvil.
- [ ] Los enlaces que llevan a otra página dicen su nombre (texto claro o `data-transition-title`), y lo que se recarga por código pasa por `navigateWithTransition()`.
- [ ] Datos nuevos o sobrantes anotados en `CONTRATO-DATOS.md`.
- [ ] Conserva los caminos de `MAPA-NAVEGACION.md` (entradas, salidas y "volver"); los cambios anotados en su registro de cambios (sección 7).
