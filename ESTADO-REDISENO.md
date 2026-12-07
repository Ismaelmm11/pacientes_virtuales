# Estado del rediseño

**Punto de partida de cada sesión de trabajo.** Resume qué se ha hecho, qué está decidido, cómo trabajamos y por dónde seguimos. Se actualiza al final de cada sesión.

> Última actualización: 25/11/2026. Hecho: sistema de diseño, portada, inicio de sesión, cabecera de la aplicación, transición entre pantallas, panel del alumno la simulación (chat) y **el cuestionario**. **Desde el 25/11 funcionan con datos reales** del backend actual: probadas una consulta de verdad con la IA y el envío de un cuestionario. **Antes de subir nada: mirar `CACHE_STORE` en producción (E-12) y borrar las copias de prueba (F-13).** **Área del alumno cerrada (25/11).** **Siguiente: área del profesor, pantalla a pantalla (Pacientes, Asignaturas, Por corregir y Resultados).** Hecho: su panel, Pacientes y Crear/Editar paciente (modo básico). Ismael hace las revisiones a mano del área del alumno; el servidor y la subida, más adelante.**

---

## 1. Antes de empezar una sesión

Leer, en este orden:

1. **Este documento**, completo.
2. [PENDIENTES.md](PENDIENTES.md): datos de prueba en uso y todo lo que queda para el futuro.
3. Según lo que se vaya a hacer:
   - [FRONTEND.md](pvirtuales/server/FRONTEND.md): normas del frontend. **Obligatorio antes de escribir código.**
   - [MAPA-NAVEGACION.md](MAPA-NAVEGACION.md): pantallas y cómo se navega entre ellas.
   - [CONTRATO-DATOS.md](CONTRATO-DATOS.md): qué datos recibe cada pantalla del backend.
   - [SEGURIDAD.md](SEGURIDAD.md): problemas abiertos y normas de seguridad.
   - [skills/gsap-docs/SKILL.md](skills/gsap-docs/SKILL.md): referencia de GSAP, antes de escribir cualquier animación.

---

## 2. Cómo trabajamos

Estas reglas mandan sobre cualquier otra costumbre.

### Reparto

- **Ismael** decide el diseño: qué pantallas hay, cómo se ven, colores, tipografías y estructura. Enseña cada pantalla con una referencia, un boceto o una descripción.
- **Claude** se encarga de que el código sea profesional: arquitectura, componentes, accesibilidad, rendimiento, seguridad y documentación. Propone y opina, pero no decide el diseño por su cuenta.

### Solo frontend

- **No se modifica el backend**: ni controladores, ni modelos, ni rutas, ni base de datos. Solo vistas Blade, CSS, JavaScript, iconos y recursos de `public/`.
- **Si una pantalla necesita un dato que el backend no da**, se usan **datos de prueba estáticos** (ver abajo) y se anota en [PENDIENTES.md](PENDIENTES.md) qué hace falta del backend.
- Excepción ya hecha **antes** de esta regla: los cambios del login y del helper de recursos (sección 5). No se deshacen.

### Datos de prueba (mocks)

- Van en `pvirtuales/server/resources/mocks/`, un fichero PHP por pantalla que devuelve un array:

```php
<?php
// MOCK — Panel del alumno: estado de cada paciente.
// Sustituir por: $patientsBySubject del controlador (ver PENDIENTES.md, M-01).
return [
    // …
];
```

- Se cargan desde la vista, marcados para encontrarlos con una búsqueda de `MOCK`:

```blade
@php
    // MOCK: ver PENDIENTES.md, M-01
    $patients = require resource_path('mocks/student-panel.php');
@endphp
```

- **Cada mock se registra en [PENDIENTES.md](PENDIENTES.md)** con su identificador (`M-01`, `M-02`…), qué simula y qué dato real lo sustituirá.
- Los mocks imitan la forma real de los datos (nombres de campo de `CONTRATO-DATOS.md`), para que cambiarlos por los reales sea trivial.

### Documentar siempre lo que queda para el futuro

**Todo lo que se mencione para hacer más adelante se anota en el documento que corresponde en ese mismo momento**, sin esperar a que se pida. Una idea que solo está en la conversación se pierde.

| Si es… | Va en… |
|---|---|
| Algo que falta del backend, un mock, un error, una tarea o una decisión pendiente | [PENDIENTES.md](PENDIENTES.md) |
| Un problema de seguridad | [SEGURIDAD.md](SEGURIDAD.md) (y su resumen en PENDIENTES) |
| Un cambio en la navegación entre pantallas | [MAPA-NAVEGACION.md](MAPA-NAVEGACION.md), sección "Registro de cambios" |
| Un dato nuevo o que deja de usarse | [CONTRATO-DATOS.md](CONTRATO-DATOS.md), sección 7 |
| Una norma o componente nuevo del frontend | [FRONTEND.md](pvirtuales/server/FRONTEND.md) y la guía de estilos |
| Lo hecho en la sesión | Este documento, al final de la sesión |

Al terminar algo pendiente, se marca como hecho en su documento: no se borra.

### Método para cada pantalla

1. Ismael enseña cómo la quiere.
2. Claude revisa qué datos llegan (`CONTRATO-DATOS.md`) y qué caminos de navegación debe conservar (`MAPA-NAVEGACION.md`).
3. **Antes de escribir código, Claude explica el plan** (qué ficheros, qué cambia y por qué) y espera el visto bueno. Las dudas que cambian el resultado se preguntan; las decisiones técnicas menores se toman y se explican.
4. Primero los componentes que falten, después la pantalla.
5. **Se comprueba antes de darla por terminada:** capturas en claro, oscuro y móvil; teclado; contraste AA; 320 px sin desbordar. La lista completa está al final de `FRONTEND.md`.
6. Se actualiza la documentación.

### Otras reglas

- **Accesibilidad WCAG 2.2 AA obligatoria.** Una pantalla que no la cumple no está terminada.
- **Nada se da por hecho sin verificarlo.** Si algo no se ha podido probar, se dice.
- **No se hace commit ni push sin que Ismael lo pida.** El CI despliega a producción en cada push a `main`, y ahora mismo `main` despliega la interfaz antigua.
- Código en inglés, comentarios y textos de la interfaz en español.

---

## 3. Decisiones cerradas

### Arquitectura del frontend

- **CSS puro, sin build ni Tailwind**, organizado en capas con `@layer`: settings, generic, elements, components, pages y utilities. Cada fichero va en su propio `<link>`, sin `@import`.
- **Tokens en dos niveles**: primitivos `--p-*` (la paleta en bruto) y semánticos (roles como `--ink` o `--action`). Los componentes solo usan los semánticos. Colores en **OKLCH**.
- **JavaScript sin frameworks**, en módulos nativos. Los módulos importados se registran en el *import map* del layout base.
- **Sin dependencias externas en producción:** fuentes, iconos y GSAP alojados en `public/`. Lucide se eliminó; los iconos son SVG propios en `resources/icons/`.
- **`versioned_asset()`** en todos los enlaces a `public/`, para que el navegador no use copias antiguas tras un despliegue por FTP.
- **La interfaz antigua (`resources/views_`, `public/css_`, `public/js_`) se borró el 03/12** (F-04). Estaba entera en git; se consulta de ahí si hace falta.

### Diseño

- **Tipografías:** Londrina Solid para titulares (**solo pesos 400 y 900**), Fleur De Leah para una o dos palabras destacadas y Roboto Mono para todo lo demás.
- **Paleta de la aplicación:** los 30 colores de Ismael. Acción en `#2b1eb5`, fondo blanco azulado (sin beige). El color va en los rellenos pastel y la tinta siempre es oscura.
- **Paletas de ilustración** (solo en la portada): las cuatro del diseño original (pop, pastel, neón, editorial), en `illustration.css`.
- **Tema claro y oscuro** completos, con interruptor día / noche (sin elección, el del sistema) y la mancha de tinta al cambiar. En oscuro, **nunca contornos ni bordes blancos llamativos**.
- **GSAP solo para animar texto**, con una excepción aprobada: el marco del login, dibujado con DrawSVG. **Animaciones simples (20/10):** cortas, sutiles y sin efectos llamativos.
- **Transición entre páginas (20/10):** Ismael quiere que cambiar de pantalla no sea una simple recarga. Idea de Ismael: una **ráfaga de color invasiva** que sale de la esquina inferior derecha, cubre la pantalla mientras carga la siguiente y se retira al llegar (referencia: transición de anime en rojo y negro). Prototipo hecho el 20/10 (HTML suelto, fuera del proyecto): bandas diagonales con picos en tres capas, solo con `transform`, sin GSAP. Segunda versión (20/10) con siete mejoras activables: cartel con el nombre del destino (GSAP SplitText), canto de tinta, dirección inversa al volver, color según destino, líneas de velocidad, trama de manga y enlace con la animación del título de la página. Ismael la guarda **como borrador** en `prototipos/transicion-rafaga.html`: le gusta, pero es demasiado agresiva para profesores y alumnos. El 22/10 se prepara una versión suave y profesional en `prototipos/transicion-suave.html`, con tres estilos (onda desde la esquina, círculo desde el botón pulsado, cortina desde abajo), colores calmados por destino y texto discreto. A Ismael le gustan las ondas y sobre todo **la cortina desde abajo**; se añaden tres variantes de esa familia: cortina ondulada, franjas y curva viva. No le convencen del todo; tras buscar referencias (Awwwards, Codrops, demos de View Transitions de Chrome y MDN) se añaden la lámina con relieve, el mosaico, el telón con el logo y la opción de cabecera fija. **A Ismael le gusta la lámina con relieve** y propone una variante (22/10): la lámina sube hasta la cabecera, se queda ahí mientras carga y luego baja descubriendo la página nueva. Añadida como "Lámina que sube y baja": cabecera siempre fija, baja acelerando para que no se lea como "deshacer" y no cambia de sentido al volver. **✅ Elegida (22/10): "Lámina que sube y baja", del mismo color que el fondo de la página.** El resto de estilos (ráfaga y los suaves) quedan como borradores en `prototipos/` por si se usan en el futuro. La carpeta `prototipos/` no se despliega (el CI solo sube `pvirtuales/server/`). **Solo entre las pantallas principales:** login, paneles (dashboards), simulación (chat) y cuestionario (test). El resto de navegaciones son normales.
- **Accesibilidad: WCAG 2.2 AA** en todo el proyecto.
- **Área del alumno:** se usa la paleta de la aplicación, no las aleatorias de la portada. Cada asignatura tiene un relleno pastel fijo y sus pacientes se pintan en ese color. Los estados se marcan con insignias y el botón principal va en el color de acción. El logotipo "Pacientes Virtuales" en la cabecera es el guiño a la portada.
- **Relieve (20/10):** los contenedores llevan el relieve del botón "Acceder" de la portada: canto de 2 px y sombra dura sin difuminar. La cabecera de una asignatura abierta lleva su propia sombra sobre la lista de pacientes.
- **Cabecera (20/10):** logotipo centrado, con la línea de la cabecera entre "PACIENTES" y "Virtuales". A la derecha, el botón de tema y, a su derecha, la píldora del usuario con menú desplegable (Cerrar sesión; Perfil llegará con B-15).
- **Menú en móvil (22/10):** en pantallas estrechas desaparece la píldora del usuario y en su lugar va un **botón de hamburguesa en la esquina derecha**. Al pulsarlo baja desde arriba un panel que ocupa la pantalla, con las opciones (Cerrar sesión y Perfil) centradas en horizontal y en vertical y el **borde de abajo en forma de nube** (referencia: menú de "Don't Board Me"). Es un `<dialog>` nativo. En móvil, el botón de tema va dentro del panel, bajo las opciones. Colores: el panel con el fondo de la página, las opciones en azul violáceo y la página de detrás oscurecida con tinta. "Perfil" aparece sin enlace hasta B-15.
- **Panel del alumno (20/10):** asignaturas en acordeón, todas cerradas al entrar. Dentro, cada paciente es una fila desplegable con su insignia de estado visible aunque esté cerrada. La ficha abierta muestra foto, nombre, edad, género, ocupación, nivel educativo y contexto personal.
- **Colores:** siempre de la paleta de Ismael, nunca inventados.
- **Ajustes del panel (22/10):** cada paciente se identifica por el **título del caso** (`case_title`). La insignia de estado es un **romboide** con relleno de color fuerte y el canto con relieve, a la derecha junto a la flecha. Al desplegar: una **línea horizontal del 80 % del ancho, centrada**, separa el título de los datos del caso (nombre, edad, género, ocupación, nivel educativo y contexto personal). Los desplegables se abren y se cierran **con movimiento suave**. La ✕ del menú de móvil va **plana, sin relieve**.
- **Más del panel del alumno (20/10):** `<h1>` "MIS PACIENTES" centrado bajo la cabecera, con el texto de ayuda "Abre una asignatura para ver tus pacientes" debajo. Cada asignatura muestra un resumen en su cabecera cerrada ("4 pacientes · 1 pendiente").
- **Relieve en todos los botones** de la aplicación, también en el login (20/10).
- **Eficiencia (20/10):** Ismael la pide expresamente. Las pantallas tienen que ser ligeras: sin JavaScript donde no haga falta, sin cargar lo que no se usa y comprobadas con Lighthouse.

### Navegación

Detalle completo en [MAPA-NAVEGACION.md](MAPA-NAVEGACION.md).

- **Alumno:** un único panel con sus pacientes agrupados por asignatura. Al pulsar un paciente se despliega su ficha con un solo botón según el estado: Simular, Ir al cuestionario, En corrección (bloqueado) o Ver resultado. **Una consulta por paciente, sin intentos.** Una consulta abandonada a medias no cuenta.
- **Profesor:** panel con cuatro accesos, cada uno con un dato: Pacientes, Asignaturas, Por corregir y Resultados.
- **Administrador:** panel vacío por ahora.

---

## 4. Lo que está hecho

### Sistema de diseño

| Pieza | Dónde |
|---|---|
| Orden de capas | `public/css/layers.css` |
| Tokens (paleta, tipografía, espaciado, forma, movimiento, profundidad, doble tema) | `public/css/01-settings/tokens.css` |
| Paletas de la portada | `public/css/01-settings/illustration.css` |
| Fuentes (woff2) y reset | `public/css/02-generic/` y `public/fonts/` |
| Estilos de las etiquetas HTML | `public/css/03-elements/base.css` |
| Componentes: button, badge, chip, field, password-field, card, alert, data-list, avatar, theme-switch, skip-link | `public/css/04-components/` |
| **Relieve** (canto y sombra dura) en tokens y en todos los botones; insignia romboide `.badge--tag`; botones de estado; `.card--relief`; avatar `--round` y `--relief` (22/10) | `tokens.css`, `button.css`, `badge.css`, `card.css`, `avatar.css` |
| Componentes nuevos (22/10): disclosure (desplegable animado), app-header, user-menu, mobile-menu, page-transition | `public/css/04-components/` |
| Ventana de confirmación `.dialog` (25/11), con su Blade `<x-ui.dialog>` y su muestra en la guía de estilos | `public/css/04-components/dialog.css` |
| Utilidades (`.sr-only`, `.text-accent`, `[data-reveal]`…) | `public/css/06-utilities/utilities.css` |
| Guía de estilos visual (se publica a propósito) | `public/guia-estilos.html` |

### Vistas y JavaScript

| Pieza | Dónde |
|---|---|
| Layout base (`<head>`, CSS, tema, import map), de aplicación y público | `resources/views/components/layouts/` |
| Componentes Blade `<x-ui.icon>`, `<x-ui.alert>`, `<x-ui.theme-switch>`, `<x-ui.app-header>`, `<x-ui.user-menu>`, `<x-ui.mobile-menu>` | `resources/views/components/ui/` |
| Componente Blade `<x-student.patient-item>` | `resources/views/components/student/` |
| Componentes Blade `<x-ui.dialog>` y `<x-simulation.thinking>` (25/11) | `resources/views/components/ui/` y `components/simulation/` |
| Chat: envío, formas de pensar, errores, finalizar y aviso al salir (25/11) | `public/js/pages/simulation.js` y `public/css/05-pages/simulation.css` |
| Cuestionario: navegación, marcas, guardado y finalizar (25/11) | `public/js/pages/quiz.js` y `public/css/05-pages/quiz.css` |
| Formulario del paciente (25/11) | `components/patient/form.blade.php` (+ `partials/`), `components/form/field.blade.php` (campo completo reutilizable: etiqueta, control, ayuda y error enlazados), `05-pages/patient-form.css` y `js/pages/patient-form.js`. Iconos nuevos: file-text, lock, save |
| Fila del paciente compartida (25/11) | `<x-patient.item>` (`components/patient/item.blade.php`) y `04-components/patient-list.css`: la usan el panel del alumno (`<x-student.patient-item>`) y los pacientes del profesor. Antes estaba en el CSS del panel del alumno |
| Pacientes del profesor (25/11) | `pages/teacher/patients/index.blade.php`, `05-pages/teacher-patients.css` y `js/pages/teacher-patients.js`. Icono nuevo: pencil |
| Panel del profesor (25/11) | `pages/teacher/dashboard.blade.php`, `05-pages/teacher-dashboard.css` y `js/pages/teacher-dashboard.js`. La animación del título pasa al módulo compartido `js/modules/title-reveal.js` (también la usa el panel del alumno). Iconos nuevos: users, book-open, clipboard-check y chart-column |
| Resultado del alumno (25/11) | `pages/student/results/show.blade.php` y `public/css/05-pages/result.css`. Los mensajes pasan a ser el componente `04-components/message.css` |
| Copias de prueba del cuestionario y escenario `quiz` (25/11) | `herramientas/pruebas-navegador/preview-quiz.php` y `scenario-quiz.mjs` |
| Copias de prueba del chat y escenario `chat` (25/11) | `herramientas/pruebas-navegador/preview-chat.php` y `scenario-chat.mjs` |
| Iconos (nuevos el 22/10: chevron-down, menu, x, log-out, user) | `resources/icons/*.svg` |
| Tema día / noche y la tinta | `public/js/modules/theme.js` |
| Cabecera: menú del usuario y menú de móvil | `public/js/modules/app-header.js` |
| Desplegables con movimiento y entrada escalonada | `public/js/modules/disclosure.js` |
| Transición entre pantallas (lámina que sube y baja) | `public/js/modules/page-transition.js` |
| Datos de prueba del panel del alumno (M-01) | `resources/mocks/student-panel.php` |
| Mostrar u ocultar contraseña | `public/js/modules/password-toggle.js` |
| Multitud de personajes de la portada | `public/js/modules/crowd.js` |
| GSAP 3.15.0 con SplitText y DrawSVG | `public/js/vendor/` |

### Pantallas

| Pantalla | Estado |
|---|---|
| **Portada** (`pages/index`, estado `intro`) | ✅ Título animado con SplitText y multitud de personajes. En cada carga se sortea un estilo y una paleta, sin repetir la anterior. "Virtuales" y el botón comparten el color de la paleta |
| **Inicio de sesión** (`pages/index`, estado `login`) | ✅ Misma página que la portada: al pulsar "Acceder" el título se queda y el marco del formulario se dibuja desde él, sin recargar. Atrás y adelante del navegador, errores, reducción de movimiento y foco comprobados. Al enviar, sube la lámina de la transición; si los datos son incorrectos, la lámina baja y vuelve al login con el error visible (visto y aprobado por Ismael el 25/11). Login real probado el 22/10 con `CACHE_STORE=file` (E-12) |
| **Cabecera de la aplicación** | ✅ Logotipo centrado con "Virtuales" sobre la línea; tema y píldora con menú (Perfil sin destino, Cerrar sesión). En móvil, hamburguesa y panel a pantalla completa con borde de nube y la ✕ plana. Funciona sin JavaScript |
| **Panel del alumno** (`pages/student/dashboard`) | ✅ **Con datos reales desde el 25/11**: el estado de cada paciente se deduce en la vista de lo que ya envía el controlador (ver la cabecera de `dashboard.blade.php`). Limitaciones: solo cuenta los 5 últimos cuestionarios enviados (B-01) y un paciente desaparece entre finalizar la consulta y abrir el cuestionario (E-16). Los datos vacíos se ven como "Sin indicar" y los códigos ("sin_estudios") como texto. Asignaturas cerradas con color y resumen; pacientes con título del caso e insignia romboide; ficha con línea del 80 %, foto con relieve, seis datos y botón del color del estado ("En corrección" no pulsable). Desplegables con movimiento suave y entrada escalonada. "MIS PACIENTES" sube por palabras. Comprobado: escritorio y 320 px, claro y oscuro, teclado, axe-core sin violaciones WCAG 2.2 AA. Visto con sesión real el 22/10. **Falta: Lighthouse y NVDA (F-11)** |
| **Transición entre pantallas** | ✅ Lámina que sube y baja. **30/11 (Ismael): en todo cambio de página** (enlaces, formularios y recargas hechas por código con `navigateWithTransition`), **tapando también la cabecera**, con el logotipo arriba en el mismo sitio que en la cabecera (sin línea debajo, 30/11) y el nombre de la página que se carga en el centro. Arreglado de paso: pulsar un enlace mientras la lámina baja ya no deja la navegación colgada. Escenario `curtain` |
| **Repaso de la interfaz** | ✅ 02/12. Recorrido automático de todas las páginas (prueba `sweep`: axe en claro y oscuro, 320 px, errores, ficheros, títulos) y del teclado (`sweep-keys`). Arreglado: "Crear paciente avanzado" daba error 500 (ahora "Próximamente", E-04), el interruptor en alto contraste (E-21), las copias `_preview-*.html` fuera de git (E-22), el congelado al cambiar de tema (E-20). **F-21 hecho:** movimiento suave en el resto de pantallas (ver PENDIENTES.md). **03/12, limpieza:** borradas la interfaz antigua (81 ficheros, idénticos a git: F-04), Vite, Tailwind y `package.json` (F-05; `composer setup` y `composer dev` ya no llaman a npm); comprobado con el recorrido completo (28 páginas sin errores). Las copias temporales, ignoradas por git (F-13). Pendiente que salió: la paginación (B-53) |
| **Tema día / noche** | ✅ En la aplicación (02/12), desde `prototipos/tema-tinta.html`: solo Día y Noche (el del sistema si no se elige), el interruptor de Órbita (B02) con nuestros colores (`<x-ui.theme-switch>` en la cabecera, el menú del móvil y la portada) y, al cambiar, la mancha de tinta irregular que sale del interruptor y cubre la página (`js/modules/theme.js`). Probado: sigue al sistema, recuerda la elección, los interruptores sincronizados, "reducir movimiento", 375 px y axe sin fallos en los dos temas. **02/12, bloqueo arreglado (Ismael: "se bloquea la aplicación entera"):** la tinta animaba `clip-path` y un clic durante la tinta dejaba Chrome a punto de congelar la pestaña en el siguiente cambio; ahora es una máscara dibujada con la CSS Paint API (`js/modules/ink-paint.js`, misma forma). Durante la tinta la página no responde y lo de fuera queda quieto: se probó una tinta "viva" (prototipo `tinta-viva.js`) e Ismael decidió dejarlo así, como "bug gracioso" (E-23). En alto contraste de Windows, el sol / la luna se ve en su lado |
| **Migas de pan** | ✅ (30/11, plan aprobado). `<x-ui.breadcrumbs>` arriba del contenido: la ruta en ordenador (Mi panel › Mis pacientes › Cuestionario de «caso»…), solo "← la anterior" en móvil; al pulsarlas, la cortina lleva su nombre. En todas las páginas del profesor y del alumno menos los paneles de inicio, la consulta y el cuestionario del alumno. Sustituyen a los "← Mis pacientes" / "← Mis asignaturas" (fuera `back-link.css` y `.result__back`). Las rutas, en MAPA-NAVEGACION. Escenario `breadcrumbs` |
| **Simulación (chat)** (`pages/simulation/chat`) | ✅ (25/11). Pantalla completa bajo la cabecera, con la columna centrada. Nombre del paciente arriba, mensajes con relieve y sin foto, caja de escritura con relieve (Enter envía, Mayús + Enter salta de línea) y "Finalizar consulta" debajo. Seis formas de pensar, fija por paciente (B-18), con textos que cambian si tarda. Errores con un texto propio, y el mensaje vuelve a la caja. Despedida en una ventana → "Ir al cuestionario" con la transición. Aviso al salir sin finalizar ("perderás el intento"). Modo profesor con "Volver". Comprobado con copias de la vista y respuestas simuladas (claro y oscuro, sin movimiento, 320 px, teclado en las ventanas y axe-core sin violaciones) y con una consulta real (25/11). **Falta: Lighthouse y NVDA (F-12)** |
| **Cuestionario** (`pages/patients/test-take`) | ✅ (25/11, boceto de Ismael). Una pregunta cada vez: enunciado en una tarjeta con "Marcar para revisar" y las respuestas debajo como tarjetas con su letra (opción múltiple, V/F o texto libre). Columna fija a la derecha con un cuadradito por pregunta: raya verde si está respondida, relleno ocre si está marcada, borde de acción si es la actual; debajo, "Finalizar cuestionario" (también en la última pregunta). En pantallas estrechas (< 60rem) la columna va bajo la cabecera, plegada tras "Preguntas · 2 de 5". Bajo las respuestas, "Limpiar respuesta" (solo si la pregunta tiene respuesta; 25/11). Finalizar avisa de las sin responder y marcadas, con botones para ir a ellas alineados en columnas, y deja enviar igual. Las respuestas se guardan en el navegador por si recarga, y no se borran hasta que el envío llega bien (si caduca la sesión, siguen ahí). Las abiertas en blanco no se envían (evita el error B-23). Con el botón Atrás nunca se ve la copia en memoria del navegador: se recarga y, si ya estaba enviado, el servidor lleva a la vista puente. Sin JavaScript, todas seguidas con un botón de enviar. La respuesta correcta nunca llega al HTML. Comprobado con una copia de 6 preguntas (claro, oscuro, 320 px, sin JavaScript, axe-core sin violaciones) y con un envío real. **Falta: ver la lámina al enviar con la ventana visible, Lighthouse y NVDA (F-15)** |
| **Resultado del alumno** (`pages/student/results/show`) | ✅ (25/11, propuesta de Claude aprobada). "← Mis pacientes", "RESULTADO" y el título del caso; tarjeta de resumen con la nota grande, aciertos, duración y mensajes; una tarjeta por pregunta con insignia (Correcta, Incorrecta, Sin responder, Pendiente, Insuficiente, Suficiente), las opciones con "Tu respuesta" y "Correcta" (icono y texto) y el **comentario del profesor en un cuadro del color de la asignatura**, solo si lo hay; la conversación en un desplegable cerrado. Decisiones de Ismael: respuestas repetidas → solo la última; las preguntas sin responder también salen con la correcta marcada (abiertas, con el campo vacío). Comprobado con una copia de 7 preguntas (claro, oscuro, 320 px, axe-core sin violaciones) y con datos reales (`alumno3`, Nadia); el resultado de otro alumno da la página 403 propia. **Falta: Lighthouse y NVDA** |
| **Panel del profesor** (`pages/teacher/dashboard`) | ✅ (25/11). Como lo quiere Ismael, simple: "Hola, <nombre>" (sube por palabras) y cuatro botones gigantes en rejilla 2×2 (en móvil, uno debajo de otro), cada uno con su pastel, relieve, icono grande y nombre: Pacientes (lavanda), Asignaturas (menta), Por corregir (rosa) y Resultados (azul). Sin números (decisión de Ismael). "Por corregir" lleva de momento al historial de consultas (B-05). Las cuatro pantallas de destino aún no tienen vista nueva. Comprobado con `profesor1@test.com`: claro, oscuro, 320 px, orden del teclado y axe-core sin violaciones |
| **Pacientes del profesor** (`pages/teacher/patients/index`) | ✅ (25/11). Como el panel del alumno (idea de Ismael): "MIS PACIENTES", botón grande "Crear" y asignaturas en desplegables; cada paciente con insignia Publicado/Borrador, su ficha y cuatro botones en 2×2: Editar, Cuestionario, Simular (menú para elegir la IA: Claude, ChatGPT, Gemini, Grok, Mistral) y Publicar/Despublicar (siempre con confirmación; sin preguntas, avisa y ofrece ir al cuestionario). Debajo, "Eliminar paciente" con confirmación. Publicar se envía por detrás y la lista se recarga con un aviso y el paciente abierto (B-25). Comprobado con `profesor1`: publicar y despublicar de verdad (dejado como estaba), claro, oscuro, 320 px y axe-core sin violaciones. Crear, Editar y Cuestionario llevan a pantallas aún sin rediseñar |
| **Crear y editar paciente** (`select-mode`, `create-basic`, `edit-basic`, `preview`) | ✅ (25/11). "Crear" → elegir modo: Básico y **Avanzado bloqueado** con "Disponible más adelante" (decisión de Ismael). **Un solo formulario** para crear y editar (`<x-patient.form>`; editar llega relleno): una página con cinco secciones en tarjetas (El caso, Identidad, La consulta, Personalidad, Configuración extra) y un índice fijo a la derecha con "Crear paciente"/"Guardar cambios" (en estrecho, plegado arriba). Los campos de la versión anterior: acompañante, listas que crecen (síntomas, medicación, hábitos, frases), "¿qué dice en su lugar?" al mentir, personalidad en fichas y deslizadores con el texto que recibe la IA y la opción de escribir uno propio. Las burbujas "?" pasan a ayudas bajo cada campo. Errores del servidor en una lista con enlaces. Tras guardar, confirmación corta con "Cuestionario" y "Mis pacientes". **Repaso de campos con Ismael (25/11):** no se quita ninguno; "Título del caso" es un título que no debe desvelar el diagnóstico (B-16); "Diagnóstico real" sube a "El caso"; "Descripción del caso" pasa a "Resumen del personaje"; ayudas más claras para frase inicial, motivo y ejemplo de coherencia; "Configuración extra" (solo instrucciones especiales, opcional) empieza plegada. **Después, Ismael decide quitar del formulario "Frases cuando no sabe algo" y "Ejemplo de coherencia"**: casi nadie sabía usarlos. Se envían ocultos con valores genéricos al crear y con los del paciente al editar, hasta que el servidor los haga opcionales y refuerce las instrucciones de la IA (B-29). Comprobado con `profesor1`: errores, crear, editar relleno y guardar (paciente de prueba borrado), claro, oscuro, 320 px y axe-core sin violaciones |
| **Cuestionario del profesor** (`pages/patients/test`) | ✅ (26/11). Prototipo aprobado: `prototipos/cuestionario-profesor.html`: `prototipos/cuestionario-profesor.html`. Propuesta de Claude aprobada por Ismael: arriba una franja "Cómo lo verá cada alumno" con los ajustes en una frase y "Cambiar" (ventana con "Todas / Unas cuantas al azar", cuántas, orden y la frase en vivo, con las mismas comprobaciones que el servidor); debajo, las preguntas en tarjetas (tipo, "Siempre sale", la correcta marcada); editar y añadir con el mismo formulario **en el sitio**; en opción múltiple la correcta se marca con un círculo junto a cada opción; "Explicación para el alumno" plegada. **Decisión de Ismael (26/11): un solo intento por paciente**, el ajuste desaparece (B-30). Ver también B-31, B-32 y B-33. **26/11: a Ismael le encanta ("muy intuitivo")** y pide que **todo cambio de tamaño se anime con GSAP** (nueva excepción en FRONTEND.md; F-21). **En la aplicación (26/11):** `pages/patients/test.blade.php` con `<x-question.card>`, `<x-question.form>` (y su fila de opción), `05-pages/teacher-quiz.css` y `js/pages/teacher-quiz.js`; el movimiento en `js/modules/smooth.js`. Cada pregunta lleva sus dos vistas en `<template>` y el JS las cambia en el sitio; sin JavaScript, Editar y Añadir son enlaces (`?editar=<id>`, `?nueva=1`) y el servidor pinta el formulario. Los errores vuelven al mismo formulario gracias a `form_target` (oculto, el servidor no lo valida). `.form-choice` y `.form-back` pasan a ser componentes (`04-components/form-choice.css` y `back-link.css`). Probado con el servidor real (escenario `teacher-quiz`) |
| **Asignaturas del profesor** (`pages/teacher/subjects/index`) | ✅ (26/11). Idéntica a "Mis pacientes" (decisión de Ismael): "MIS ASIGNATURAS" que sube por palabras, "Crear" grande y cada asignatura en su desplegable de color; al abrirla, su ficha (iniciales grandes, código, institución, alumnos, colaboradores, pacientes) con **Alumnos**, **Profesores colaboradores** y **Editar**, y **Eliminar** aparte. "Colaboro en" va en sección aparte, sin Editar ni Eliminar y con el dueño. Crear y editar **en el sitio** (`<x-subject.form>`), enviados por detrás con `Accept: application/json` (B-34). Eliminar avisa de lo que se pierde y pide **escribir el nombre** (B-35: borra sus pacientes en cascada). Ficha en `<x-subject.item>` (reutiliza la ficha de `patient-list.css`), `05-pages/teacher-subjects.css`, `js/pages/teacher-subjects.js`. Alumnos y Profesores colaboradores llevan a su página (abajo) |
| **Asignatura: alumnos y colaboradores** (`pages/teacher/subjects/show`) | ✅ (30/11, plan aprobado). Dos **pestañas** (Alumnos / Profesores colaboradores, patrón ARIA con flechas; abre la del `#hash`, la del formulario que volvió o la última usada). **Alumnos:** pegar uno o varios emails (cuenta válidos y no válidos en vivo; el JS los convierte en un CSV y usa la importación del servidor, así el resumen sirve para las dos formas) o subir un CSV; resumen "inscritos · invitados · ya estaban · fallidos" con los emails plegados; lista con **Quitar** (confirmación) y buscador si hay más de 8; **Invitados sin cuenta** (última invitación por email, "Caducada" a las 24 h, **Reenviar**; más de 5, plegados). **Colaboradores:** el dueño invita, quita y reenvía; quien colabora solo ve la lista. `<x-subject.person>`, `<x-subject.invitation>`, `05-pages/teacher-subject.css`, `js/pages/teacher-subject.js`. **Ojo: inscribir a quien no tiene cuenta e invitar profesores fallan en local porque faltan las plantillas de correo (E-01, E-19): F-03 antes de subir** |
| **Por corregir y corrección** (`pages/teacher/consultations/index`, `pages/teacher/results/show`) | ✅ (30/11, plan aprobado). **Bandeja:** "POR CORREGIR" que sube por palabras, migas y dos pestañas: *Por corregir* (asignatura en desplegable de color → paciente → alumno, el más antiguo primero, "Corregir") y *Corregidos* (agrupados igual, con las asignaturas cerradas; cada uno con su nota y "Revisar"). **Corrección:** el alumno, el caso y unos datos; barra pegada arriba **solo con la nota final** ("pendiente" mientras quede alguna abierta; Ismael no quiere el "n de m corregidas") y, si se llegó a corregir un pendiente, al acabar, **"Siguiente por corregir"** (revisando uno ya corregido no sale); en ordenador, la conversación a la izquierda con su scroll y las respuestas a la derecha; en móvil, pestañas. Las abiertas con un **deslizador de 0 a la nota máxima en 10 pasos** (idea de Ismael; "Sin corregir" hasta tocarlo) y el comentario para el alumno; **se guarda solo** (la nota al soltar, el comentario al dejar de escribir, siempre con la nota) con "Guardado ✓" y "Reintentar" si falla. Las copias antiguas de una respuesta (B-23) reciben la misma nota (todas a la vez y la buena al final, que es la que dice si ya hay nota final). Piezas nuevas compartidas: `js/modules/tabs.js` + `04-components/tabs.css` (también la asignatura), `<x-result.transcript>` y `views/support/result-rows.php` (también el resultado del alumno). B-40 a B-43 |
| **Resultados** (`pages/teacher/results/index`, `patient`) | ✅ (30/11, plan aprobado). **Lista** como "Mis pacientes": asignaturas en desplegable de color y cada paciente con su nota media en un círculo, "n de m alumnos han entregado" (alumnos distintos: los datos antiguos tienen varios intentos), una insignia (Sin entregas · Por corregir (n) · Listo para publicar · Publicado) y "Ver resultados". **Un paciente:** migas, cuatro cifras (entregas, nota media, aprobados, duración media sin las consultas de más de 3 h), tarjeta de **Publicar / Despublicar** con confirmación que avisa de que publicar **cierra el paciente** (D-06) y, si queda algo por corregir, "Ir a corregir" en su lugar; pestañas **Notas** (Revisar / Corregir, que abren la corrección con migas *Resultados › caso › alumno* y sin "Siguiente") · **Sin entregar** · **Estadísticas**. Gráficos propios, sin librería ni `style` (SVG con medidas en %): distribución de notas, aciertos por pregunta, nota por alumno (raya del aprobado), mensajes y tiempo frente a nota; cada uno con "Ver los datos" en tabla. Se ven siempre, también sin publicar (B-44). Piezas nuevas: `<x-chart.bars>`, `<x-chart.scatter>` + `04-components/chart.css`; las filas de lista pasan a `04-components/item-row.css` (también Por corregir) |
| **Correos** (`emails/*`, `components/mail/*`) | ✅ (30/11, aprobado por Ismael): las cuatro plantillas de verdad (alumno inscrito, alumno invitado, profesor colaborador, profesor invitado) con `<x-mail.layout>`: fondo de la aplicación, logotipo en PNG, tarjeta blanca con el relieve hecho de bordes, titular grande en mayúsculas, la asignatura en una tarjeta de su color, botón con relieve y el enlace escrito, letra pequeña abajo; tema oscuro en Apple Mail. Textos nuevos, sin emojis. Vistas previas en `prototipos/correos/` (generador `preview-emails.php`, sin enviar nada). Arregla E-01 en local y E-19 (nombre de la plantilla). F-03 cerrado: los correos ya no impiden subir (E-01). Para el futuro, comprobar con un correo real que los enlaces llevan el dominio de producción (B-48) |
| **Registro por invitación** (`pages/auth/register`, `invalid-token`) | ✅ (30/11, plan aprobado). "Crea tu cuenta" con el aspecto de la entrada (título PACIENTES Virtuales y tarjeta con el borde de acción, sin la animación), quién invita y a qué asignatura (B-49), email fijo, nombre y apellidos, fecha de nacimiento y género (obligatorios en el servidor, D-03), contraseña con el ojo y avisos en vivo (menos de 8, no coinciden), errores del servidor en lista con enlaces. Al crearla, cortina "Mi panel" y al panel ya inscrito. "Esta invitación ya no sirve" con el diseño de las páginas de error (`<x-layouts.error :is-error="false">`, sin "Error" para el lector) y "Iniciar sesión". `05-pages/auth.css`, `js/pages/register.js`. Probado de principio a fin con una invitación de prueba (borrada después) |
| **Administración** (`pages/admin/*`) | ✅ (02/12, Ismael): "Próximamente" en el panel y en sus páginas (pacientes, asignaturas, usuarios), con `<x-page.notice>` (tarjeta de aviso con la cabecera y las migas). Los fragmentos `_table` dicen "Próximamente". D-04 |
| **Páginas antiguas del alumno** (`student/subjects`, `consultations`, `results`) | ✅ (02/12): páginas puente con `<x-page.notice>` que llevan al panel (la consulta se ve en el resultado, Ismael). Se borran cuando el servidor quite las rutas (B-51). `consultation.dashboard` no tiene ruta: no se hace |
| **Crear y editar asignatura sin JavaScript** (`teacher/subjects/create`, `edit`) | ✅ (02/12, Ismael): páginas sencillas con el mismo `<x-subject.form>` (título h1 y "Cancelar" como enlace) y envío normal; "Crear" y "Editar" de la lista son ya enlaces a ellas que el JavaScript abre en el sitio. Errores en español con `error-text` (B-52) |
| **Páginas de error propias** (`resources/views/errors/`) | ✅ (25/11). 403, 404, 419 (sesión caducada → "Volver a entrar"), 429, 500, 503 y las genéricas 4xx y 5xx, con `<x-layouts.error>`: logotipo, número grande, qué ha pasado, qué hacer y un botón al inicio. No usan la cabecera ni la base de datos, para salir aunque algo esté roto. En local, con `APP_DEBUG=true`, los 500 siguen saliendo con la pantalla técnica de Laravel |
| **Vista puente de la lista antigua** (`pages/student/patients`) | Provisional (25/11): el servidor aún manda ahí cuando no hay cuestionario pendiente (B-21, B-22), sobre todo con el botón Atrás tras enviarlo. Dice "Este cuestionario ya no está disponible. Puede que ya lo hayas enviado" con un botón al panel, y no pinta el aviso engañoso del servidor (`<x-layouts.app :flash="false">`). Se borra con F-16 |
| Resto | Pendientes. Sin vista nueva, dan error al abrirlas en local |

### Documentación creada

`ESTADO-REDISENO.md` (este documento), `PENDIENTES.md`, `CONTRATO-DATOS.md`, `MAPA-NAVEGACION.md`, `SEGURIDAD.md`, `pvirtuales/server/FRONTEND.md` y `resources/icons/README.md`. Actualizados: `pvirtuales/server/CLAUDE.md` y `CLAUDE_GUIDELINES.md`.

El 22/10: `prototipos/README.md` (prototipos de la transición, que no se despliegan) y `herramientas/pruebas-navegador/README.md` (scripts de prueba en Chrome). FRONTEND.md amplía el relieve, los componentes nuevos, la animación y la transición, y suma una sección de rendimiento.

---

## 5. Cambios de backend ya hechos

Son anteriores a la regla de "solo frontend". Se mantienen.

| Fichero | Cambio |
|---|---|
| `app/Http/Controllers/Auth/LoginController.php` | Devuelve la vista de la portada en estado login. Valida a mano y, si hay error, vuelve **siempre** a `/login` (con `back()` el error quedaba escondido). Límite de 5 intentos por email e IP, con 60 s de espera |
| `app/helpers.php` y `composer.json` | Helper `versioned_asset()`, cargado con `autoload.files` |

---

## 6. Cómo probar en local

```bash
cd pvirtuales/server
php artisan serve          # http://127.0.0.1:8000
```

- **MySQL tiene que estar arrancado** para el login y para cualquier pantalla con datos.
- La guía de estilos está en `/guia-estilos.html`.
- **El Windows de Ismael tiene desactivados los efectos de animación.** Chrome lo traduce en "reducir movimiento" y las animaciones no se ven. Para verlas: *Configuración → Accesibilidad → Efectos visuales → Efectos de animación*.
- Para las capturas automáticas con Chrome sin ventana: las animaciones de GSAP no avanzan solas en ese modo. Hay que avanzar el reloj a mano (`gsap.globalTimeline.totalTime(…)`) y forzar el movimiento con `--force-prefers-no-reduced-motion`.
- **Mejor, desde el 22/10:** los scripts de `herramientas/pruebas-navegador/` controlan Chrome por su protocolo de depuración. Fijan el ancho exacto (también 320 px), el tema y la reducción de movimiento, pulsan, usan el teclado, capturan a mitad de animación y pasan axe-core. Ver su README.
- **Panel del alumno sin iniciar sesión:** `herramientas/pruebas-navegador/preview-panel.php` genera `public/_preview-panel.html`. **Es temporal: borrarlo antes de cualquier commit.**
- Contraseña de las cuentas de prueba: `password` (alumno: `alumno1@test.com`).
- El `.env` local usa `CACHE_STORE=file` desde el 22/10: con `database` el login da error 500 porque no existe la tabla `cache` (E-12).
- Los botones del panel del alumno llevan a ids inventados (M-01) y dan "Not Found". Si se pulsan sin sesión, al entrar el login lleva allí: entrar por `/alumno/dashboard`.

---

## 7. Siguiente paso: área del alumno

Orden acordado:

1. ✅ **Cabecera común de la aplicación** (22/10).
2. ✅ **Panel del alumno**, con datos de prueba M-01 (22/10).
3. ✅ **Login real** (22/10), tras pasar el `.env` local a `CACHE_STORE=file` (E-12). **Antes de subir el cambio del login, mirar `CACHE_STORE` en producción.**
4. ✅ **Simulación (chat)** (25/11). Nace sin A1 ni A5 en el frontend, y preparada para el límite de mensajes de A4 (muestra un aviso si el servidor responde 429). Ojo con B-02: abrir la simulación crea el intento. Probada con una IA de verdad el 25/11 (F-12).
5. ✅ **Cuestionario** (25/11).
6. ✅ **Detalle del resultado** (25/11).

**Diseño del chat según Ismael (22/10):**

- **Ocupa toda la pantalla**, con márgenes invisibles en escritorio para que nada quede pegado a los bordes. Estilo de los chats de IA (ChatGPT, Gemini, Claude).
- **Mensajes sin foto, pero con relieve** (canto y sombra dura): es muy importante.
- **Del paciente, solo su nombre visible en la consulta.** Nada más especial.
- **Caja de escritura abajo, con relieve.** Se envía con Enter o con un botón de enviar.
- **Mientras el paciente piensa:** algo propio, con personalidad, pero que se note claramente que está pensando. Claude propone opciones (mejor con prototipo). **✅ Decidido (25/11), prototipo `prototipos/chat-pensando.html`:** se quedan **seis formas de pensar**: A · Bocadillo, B · Carita, B1 · Carita con la mano en la barbilla (gesto 🤔), B2 · Carita con mirada arriba, ceja levantada y boca torcida, B3 · Carita con las dos cosas, y C · Titubeo. Las caritas tienen la piel del color de la asignatura del paciente y una pose fija con reducción de movimiento. Ismael quiere que **el profesor elija** la de cada paciente; eso necesita backend (B-18). **Mientras tanto, cada paciente tiene siempre la misma**, sacada de su id, así que cada uno conserva su "personalidad". Al lector de pantalla se le anuncia igual en todas: "<nombre> está pensando".
- **"Finalizar consulta": un botón debajo del chat, con confirmación** antes de ir al cuestionario. **✅ Decidido (25/11):** la confirmación pide una **despedida**; el paciente se despide y aparece "Ir al cuestionario".
- **Si intenta salir sin terminar: aviso de que perderá el progreso y el intento.** **✅ Decidido (25/11):** texto *"Si sales ahora sin finalizar la consulta, perderás el intento con este paciente"*. Cambia la regla del mapa ("la consulta abandonada no cuenta"); el servidor tiene que aplicarla (B-20).
- **✅ Cabecera (25/11): completa también en el chat** (logotipo, tema y menú del usuario).
- El resto, como está anotado (abajo).

**~~Duda a aclarar al empezar:~~ Resuelta el 25/11 (ver arriba).** el mapa dice que una consulta abandonada no cuenta (el paciente sigue "Disponible"), pero Ismael quiere avisar de que se pierde "el intento". Hoy el backend crea el intento al abrir la simulación (B-02). Confirmar el texto del aviso con él. Recordar también que el navegador no deja personalizar el aviso al cerrar la pestaña o recargar (`beforeunload` muestra su propio texto); el aviso propio sirve para los enlaces y botones de la aplicación.

Por parte de Claude, el chat nacerá con: mensajes insertados como texto y nunca como HTML (S-A5), errores de la IA con un mensaje amable (S-A1, el servidor queda pendiente), mensajes nuevos anunciados al lector de pantalla, foco estable al enviar, móvil y la transición al entrar y salir.

**Cuestionario según Ismael (25/11):** pregunta arriba y respuestas abajo; columna a la derecha con las preguntas, si están respondidas (raya verde) y la opción de marcarlas (relleno de color: ocre); "Finalizar cuestionario" en esa columna y en la última pregunta. Decidido también: con preguntas sin responder se **avisa y se deja enviar**; en móvil, **un botón bajo la cabecera** despliega el panel con las casillas y "Finalizar".

Tareas sueltas que se pueden intercalar: **E-12 en producción** (lo más urgente antes de cualquier push), F-09 (recortar fuentes), F-11 (Lighthouse y NVDA). Antes del primer commit, preparar un resumen de cambios: **cada push a `main` despliega a producción.**
