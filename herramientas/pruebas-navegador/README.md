# Pruebas en el navegador

Scripts para comprobar pantallas en Chrome sin ventana: navegar, pulsar, usar el teclado, sacar capturas en un momento exacto y pasar axe-core. **No se despliegan** (el CI solo sube `pvirtuales/server/`) y no tienen dependencias: solo Node 22 o superior, que trae `WebSocket` y `fetch`.

## Uso

Con el servidor local arrancado (`php artisan serve`, en `http://127.0.0.1:8000`):

```bash
cd herramientas/pruebas-navegador
node cdp.mjs panel     # ejecuta scenario-panel.mjs
```

Las capturas quedan en `shots/` (ignorada por git). Los errores de JavaScript de la página salen al final por consola.

## Escenarios

| Escenario | Qué prueba |
|---|---|
| `panel` | Panel del alumno: escritorio y móvil a 320 px, claro y oscuro, desplegables a mitad de movimiento, transición y menú de móvil |
| `v2` | Foto, botones de estado, "En corrección" no pulsable y entrada escalonada |
| `keys` | Orden del foco con Tab y apertura con Enter y Espacio |
| `audit` | Guía de estilos, peso del panel y auditoría axe-core (WCAG 2.2 AA, claro y oscuro). Carga axe desde cdnjs **solo en el navegador de pruebas** |
| `login` | Login real con `alumno1@test.com` → panel con la transición → cerrar sesión, en escritorio y en móvil (F-07; bloqueado por E-12) |
| `quiz` | Cuestionario sobre la copia de `preview-quiz.php` (6 preguntas inventadas de los tres tipos): responder, marcar, guardado al recargar, ventana de finalizar, móvil a 320 px, sin JavaScript y axe-core. Comprueba que la respuesta correcta no llega al HTML |
| `errors` | Envío del cuestionario que falla (la copia no tiene sesión: 419) con una abierta en blanco: no se envía, sale la página 419 propia y al volver las respuestas siguen. Páginas 404 y 405 reales en claro, oscuro, 320 px y axe-core |
| `quiz-dialog` | Alineación de los botones de la ventana de finalizar y "Limpiar respuesta" |
| `result` | Resultado del alumno sobre la copia de `preview-result.php` (7 preguntas con todos los casos: acertada, fallada, sin responder, abierta corregida y pendiente, respuesta repetida, comentarios): claro, oscuro, 320 px con la conversación abierta y axe-core |
| `quiz-back` | Botón Atrás al cuestionario: comprueba que vuelve desde la memoria del navegador y se recarga solo |
| `teacher` | Panel del profesor con sesión real (`profesor1@test.com`): claro, oscuro, 320 px, orden del teclado y axe-core |
| `header` | Cabecera en anchos de 320 a 1280 px: comprueba que la píldora del usuario no tapa el logotipo (E-15) |
| `teacher-patients` | Pacientes del profesor con sesión real: lista, menú de la IA, aviso sin preguntas, **publicar y despublicar de verdad** el paciente 28 (se deja como estaba), ventana de eliminar (sin borrar), oscuro, 320 px y axe-core |
| `patient-form` | Crear y editar paciente con sesión real: elegir modo (Avanzado bloqueado), errores de validación, crear "PRUEBA formulario", editarlo relleno y guardar, oscuro, 320 px y axe-core. **Crea un paciente en la base de datos local: borrarlo después** (`php artisan tinker`, `Patient::where('case_title', 'like', 'PRUEBA formulario%')->get()->each->delete()`) |
| `leftovers` | Páginas puente del alumno (alumno1) y crear y editar asignatura en su página sin el formulario en el sitio (profesor1): errores del servidor en español, crear, editar, móvil y axe. **Crea "PRUEBA sin JS"**: borrarla después desde tinker |
| `register` | Registro por invitación sin sesión: errores del servidor, avisos de la contraseña, crear la cuenta (llega al panel), reusar el enlace ("ya no sirve") y, con `REGISTER_TOKEN_2`, oscuro, móvil y axe. **Antes**, crear las invitaciones de prueba en tinker (`UserInvitation::create(['email' => 'registro-prueba@example.test', 'token' => 'TOKEN-REGISTRO-PRUEBA', 'role_id' => 1, 'invited_by_user_id' => 8, 'subject_id' => 6])`, y otra `-2`); **después**, borrar el usuario creado (y su fila de `subject_user`) y las invitaciones que queden |
| `sweep` | Repaso de toda la interfaz (02/12): todas las páginas GET públicas, del profesor (profesor1) y del alumno (alumno1). En cada una: código HTTP, un solo `h1`, título, ids repetidos, ficheros que fallan, errores JS, enlaces sin destino, axe en claro y oscuro y desborde a 320 px. No abre `/simulacion` ni `/test/` (crean intentos): el chat y el cuestionario se revisan con sus copias, `ONLY=/_preview-chat-0.html,/_preview-quiz.html` (con `MSYS_NO_PATHCONV=1` en Git Bash). Solo lee. Ojo: axe puede dar un falso aviso de contraste si mira durante una animación de entrada |
| `sweep-keys` | Recorre con Tab varias páginas y avisa si el foco cae en algo invisible, sin anillo o fuera de la pantalla. Las casillas ocultas (`form-choice`, `chip`) salen como "invisibles" pero su envoltorio sí muestra el anillo; "fuera de pantalla" puede ser el desplazamiento suave aún en marcha. Solo lee |
| `smooth-f21` | Movimiento suave (F-21) con profesor1: formulario de paciente (acompañante, fila nueva y quitada con su foco, "miente", texto propio, Configuración extra) con y sin "reducir movimiento", aviso de Mis pacientes tras recargar, "Ver los datos" de una gráfica (paciente 26), cuestionario del alumno y chat (copias `_preview-quiz.html` y `_preview-chat-0.html`: generarlas antes) y aviso de la contraseña del registro (`TOKEN-REGISTRO-ISMAEL`). Mide la altura a mitad de la animación y cómo queda al final. No guarda nada. Con `MSYS_NO_PATHCONV=1` en Git Bash |
| `tinta-viva` | Prototipo de la tinta "viva" (`public/_preview-tinta.html`, de `preview-tinta.php`): en Actual, A y B, si la gente del login sigue andando durante la tinta, si un clic a mitad funciona sin cortarla, y capturas (`viva-*`). No cambia nada |
| `theme-block` | El bloqueo al cambiar de tema (E-20) en `/login`: a mitad de la tinta los clics, la rueda y el Enter no hacen nada (E-23); al terminar todo responde y otro cambio no congela la pestaña (E-20); capturas del interruptor en alto contraste (`theme-forced-*.png`) y la página "Próximamente" del modo avanzado con profesor1. Si la pestaña se congela, `page.eval` no vuelve nunca: lanzar con `timeout 150 node cdp.mjs theme-block` |
| `theme-app` | Interruptor día/noche con tinta en la aplicación (profesor1): sigue al sistema sin elección, la tinta a mitad de camino, recordar al recargar, el del menú del móvil sincronizado, 375 px, "reducir movimiento", axe en los dos temas y la portada. Deja `simulai-theme` borrado al acabar. Necesita MySQL arrancado (XAMPP) |
| `theme-ink` | Prototipo del tema con tinta (`prototipos/tema-tinta.html`, configuración "prototipos"): tema del sistema al entrar, la mancha a mitad de camino (a cámara lenta), recordar la elección, "reducir movimiento" y axe del interruptor |
| `email-logo` | Saca el logotipo de los correos en PNG a 2x con fondo transparente (`public/images/email/logo.png` y `logo-dark.png`) desde `prototipos/correos/logo.html` (configuración "prototipos") |
| `email-preview` | Capturas de las vistas previas de los correos (`prototipos/correos/`) en ancho, móvil y oscuro; comprueba que carga el logotipo. Antes: `preview-emails.php` desde tinker |
| `results` | Resultados con profesor1: lista, un paciente (`DETAIL_ID`, 25: cifras, publicar, pestañas, gráficos), revisar desde Resultados (migas, sin "Siguiente"), **publicar y despublicar** `PUBLISH_ID` (30: queda como estaba), móvil y axe |
| `results-charts` | Solo mira los gráficos de un paciente en ancho y en móvil. No cambia nada |
| `grading` | Por corregir y la corrección con profesor1: bandeja (pestañas, grupos de pendientes y de corregidos), corrección del pendiente más antiguo (comentario antes de la nota, deslizador en cada abierta, "Guardado ✓", nota final y siguiente), recargar, revisar uno ya corregido (sin "Siguiente"), móvil (pestañas) y axe. Espera 5 s por guardado: `php artisan serve` atiende una petición cada vez y las copias antiguas (B-23) son varias. **⚠ Pone notas de verdad:** antes, guardar el estado de los intentos pendientes (`final_score`, y `score`, `is_correct`, `feedback` de sus respuestas) desde tinker en un JSON, y devolverlo después |
| `breadcrumbs` | Migas de pan en las páginas del profesor (`PATIENT_ID` 28, `SUBJECT_ID` 6) y del alumno: la ruta en ordenador, solo la anterior en móvil (y sin desborde), la cortina con su nombre al pulsarlas y axe. No cambia nada |
| `curtain` | La cortina entre páginas (30/11): sale al entrar, en enlaces sin marcar y al volver; nombre de la página, por encima de la cabecera, logotipo en el mismo sitio que el de la cabecera (compara posiciones), sin cortina en `#anclas` ni con reducir movimiento. Con profesor1; no cambia nada |
| `teacher-subject` | Página de una asignatura (`SUBJECT_ID`, por defecto 6): pestañas (también con el `#hash` y las flechas), pegar emails, importar, error al invitar, reenviar, quitar (`REMOVE_ID`, por defecto 11), temas, 320 px y axe. **⚠ Inscribir e invitar envían correos de verdad:** arrancar un servidor con el correo a un archivo y usar solo `@example.test`: desde `pvirtuales/server/public`, `MAIL_MAILER=log php -S 127.0.0.1:8002 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php` y `BASE=http://127.0.0.1:8002` (con `php artisan serve` no vale: no le pasa `MAIL_MAILER` al servidor). Después: volver a inscribir al alumno quitado y borrar las invitaciones `@example.test` desde tinker. Invitar bien solo con `WITH_INVITE=1` (hoy da 500, E-19) |
| `teacher-subjects` | Mis asignaturas con sesión real (profesor1): lista y ficha, crear con errores, crear "PRUEBA asignatura", editarla, cancelar, temas, 320 px, axe y eliminarla escribiendo su nombre. Si termina bien no deja nada |
| `teacher-subjects-view` | Solo mira: la lista con otra cuenta (`TEST_EMAIL`) y el texto de eliminar una asignatura con pacientes (cancela). Para ver "Colaboro en" con profesor1 hay que hacerlo colaborador de otra asignatura un momento desde tinker y quitarlo después |
| `teacher-quiz` | Cuestionario del profesor con sesión real sobre un paciente sin preguntas (`QUIZ_ID`, por defecto 29): errores del servidor, añadir los tres tipos, editar, cancelar, ajustes, borrar, temas, 320 px y axe. **Deja preguntas creadas:** limpiar después con tinker (`$p->questions()->delete()` y devolver `randomize_questions`, `questions_per_test`, `randomize_order` a como estaban). `BASE=http://127.0.0.1:8001` si el servidor no está en el 8000 (ahora `cdp.mjs` lo acepta) |
| `teacher-quiz-view` | Solo mira el cuestionario de pacientes con datos (`QUIZ_IDS`, por defecto 26 y 25). No cambia nada |
| `teacher-quiz-proto` | El prototipo `prototipos/cuestionario-profesor.html` (necesita la configuración "prototipos" en :8123): editar, errores al añadir, frase y comprobaciones de los ajustes, borrar, temas, 320 px y axe. `goto()` acepta ya una URL completa |
| `pf-keep` | Editar un paciente antiguo (`PF_ID=<id>`) sin enviar: comprueba que sus frases y su ejemplo de coherencia propios van ocultos tal cual (B-29) |
| `pf-sections` | Capturas de cada sección del formulario de editar (`PF_ID=<id>`) |
| `chat` | Chat sobre las copias de `preview-chat.php`, con respuestas simuladas (sustituye `window.fetch`): las seis formas de pensar con y sin movimiento, claro y oscuro, respuesta, error, finalizar, aviso al salir, 320 px y axe-core. Sin IA ni base de datos |

## Chat sin abrir una simulación de verdad

Abrir una simulación crea un intento en la base de datos (B-02) y cada mensaje es una llamada de pago a una IA. `preview-chat.php` genera copias de la vista real del chat con una conversación de ejemplo (incluye un mensaje con `<script>` para comprobar que sale como texto):

```bash
cd pvirtuales/server
php artisan tinker --execute="require '../../herramientas/pruebas-navegador/preview-chat.php';"
```

Crea `public/_preview-chat-0.html` … `_preview-chat-5.html` (una por forma de pensar) y `_preview-chat-teacher.html`. **Son temporales: borrarlas antes de cualquier commit (F-13).**

Para el cuestionario, `preview-quiz.php` crea `public/_preview-quiz.html` del mismo modo (6 preguntas inventadas de los tres tipos). También es temporal.

## Panel sin iniciar sesión

`preview-panel.php` genera `public/_preview-panel.html` con la vista real del panel y una alumna de prueba que solo existe en memoria (no toca la base de datos):

```bash
cd pvirtuales/server
php artisan tinker --execute="require '../../herramientas/pruebas-navegador/preview-panel.php';"
```

**`public/_preview-panel.html` es temporal: borrarlo antes de cualquier commit.**

## Por qué así y no con capturas directas de Chrome

- `chrome --screenshot` no deja la ventana por debajo de unos 500 px de ancho; aquí el tamaño se fija con `Emulation.setDeviceMetricsOverride`.
- Con `--virtual-time-budget` las animaciones no avanzan; aquí corren en tiempo real.
- El tema y la reducción de movimiento se fuerzan con `Emulation.setEmulatedMedia`.
