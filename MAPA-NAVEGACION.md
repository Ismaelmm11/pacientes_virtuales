# Mapa de navegación

Todas las pantallas de la aplicación **rediseñada**: cómo se llega a cada una, desde dónde y a dónde se vuelve.

Es el mapa de referencia para el rediseño. La interfaz antigua no lo seguía (ya está borrada, 03/12); cada pantalla del rediseño se ha construido según este mapa. Lo que cambia respecto a hoy está en la [sección 6](#6-qué-cambia-respecto-a-la-aplicación-actual).

> Las URL y nombres de ruta que aparecen son los actuales y cambiarán. Lo que manda es el **flujo**: qué pantalla lleva a cuál.

Documentos relacionados: [CONTRATO-DATOS.md](CONTRATO-DATOS.md) (qué datos recibe cada pantalla) y [FRONTEND.md](pvirtuales/server/FRONTEND.md) (normas del frontend).

---

## Cómo leer las fichas

- **Llega desde:** pantallas o acciones que te traen aquí.
- **Sale hacia:** a dónde se puede ir desde aquí.
- **Vuelve a:** destino del botón "volver" o de la redirección tras guardar.
- `→ acción` es un formulario que guarda y redirige.

---

## 1. Antes de iniciar sesión

Sin cambios respecto a la aplicación actual.

```mermaid
flowchart LR
  P[Portada] -->|Acceder| L[Login]
  L -->|credenciales correctas| R{¿Rol?}
  E[Email de invitación] --> REG[Registro con token]
  REG -->|token caducado| INV[Token inválido]
  REG -->|cuenta creada| R
  R -->|alumno| SD[Panel del alumno]
  R -->|profesor| TD[Panel del profesor]
  R -->|admin| AD[Panel de administración]
```

- Quien ya tiene sesión y entra en la portada es redirigido directamente a su panel.
- Tras iniciar sesión se vuelve a la página que se intentaba abrir; si no había ninguna, al panel del rol.

### Portada

| | |
|---|---|
| Ruta | `GET /` · `home` |
| Llega desde | Entrada directa · Cerrar sesión · "Volver" del login |
| Sale hacia | Login (botón "Acceder"), **sin recargar la página** |
| Vuelve a | (es el inicio) |

Portada y login son **la misma página en dos estados**. Al pulsar "Acceder" el título "Pacientes Virtuales" se queda donde está, la introducción desaparece y en su lugar se dibuja el marco del formulario, que nace de los lados del título. La dirección cambia a `/login`.

### Login

| | |
|---|---|
| Ruta | `GET /login` · `login` |
| Llega desde | Portada ("Acceder", sin recargar) · Cualquier pantalla protegida abierta sin sesión · Entrada directa |
| Sale hacia | → acción `login.submit` → panel del rol, o la página que se intentaba abrir |
| Vuelve a | Portada: enlace "Volver" o botón atrás del navegador (deshace la animación) · Error de validación o credenciales: se queda en Login con el error, sin repetir la animación |
| Seguridad | Tras 5 intentos fallidos con el mismo email desde la misma IP, espera de 60 segundos |

### Registro por invitación

| | |
|---|---|
| Ruta | `GET /registro/{token}` · `register.form` |
| Llega desde | **Solo** el enlace del email de invitación (alumno o profesor colaborador) |
| Sale hacia | → acción `register.create` → crea la cuenta, inicia sesión → panel del rol |
| Vuelve a | (no tiene "volver": se entra desde fuera) |
| Datos | El email viene fijado por la invitación y no se puede cambiar |
| 30/11 | Rediseñada: aspecto de la entrada (título y tarjeta), quién invita y a qué asignatura, y "¿Ya tienes cuenta? Inicia sesión". Al crearla, la cortina dice "Mi panel" |

### Token inválido

| | |
|---|---|
| Ruta | La misma URL del registro, cuando el token no existe o ha caducado (24 h) |
| Llega desde | Registro por invitación |
| Sale hacia | Iniciar sesión |
| Vuelve a | Iniciar sesión |
| 30/11 | Rediseñada con el aspecto de las páginas de error: "Esta invitación ya no sirve" (caducada o ya usada: el servidor la borra al usarla) y el botón "Iniciar sesión". Ya no tiene el botón roto |


---

## 2. Alumno

Todo gira en torno a **un único panel**. No hay más pantallas propias del alumno: los pacientes, su estado y las acciones están en el panel, y las tres pantallas de trabajo (simulación, cuestionario y resultado) vuelven a él.

```mermaid
flowchart TD
  SD[Panel del alumno<br/>pacientes por asignatura] -->|Simular| CHAT[Simulación]
  SD -->|Ir al cuestionario| TT[Cuestionario]
  SD -->|Ver resultado| RES[Detalle del resultado]
  CHAT -->|Finalizar consulta| TT
  CHAT -->|Salir| SD
  TT -->|Enviar| SD
  RES --> SD
```

**Menú del alumno:** Panel · Cerrar sesión.

### Panel del alumno

| | |
|---|---|
| Llega desde | Login · Envío del cuestionario · "Volver" de cualquier pantalla del alumno |
| Contenido | Los pacientes **publicados** de las asignaturas en las que está matriculado, **agrupados por asignatura**. Los no publicados no aparecen |
| Interacción | Al pulsar un paciente se despliega su ficha con **un único botón**, según su estado (tabla de abajo) |
| Sale hacia | Simulación · Cuestionario · Detalle del resultado |

#### Estado de cada paciente

Una sola consulta por paciente. El estado decide el botón de la ficha:

| Estado | Botón | Lleva a |
|---|---|---|
| Disponible: aún no ha hecho la consulta | **Simular** | Simulación |
| Consulta terminada, cuestionario sin enviar | **Ir al cuestionario** | Cuestionario |
| Cuestionario enviado, resultados sin publicar | **En corrección** (bloqueado) | |
| Resultados publicados por el profesor | **Ver resultado** | Detalle del resultado |

- ~~Una **consulta abandonada a medias** (sale del chat sin finalizar) no cuenta: el paciente sigue en "Disponible".~~ **Cambia el 25/11 (decisión de Ismael):** salir del chat sin finalizar **pierde el intento**. El chat ya avisa con ese texto antes de salir. Hasta que el servidor lo aplique (PENDIENTES.md, B-20), en la práctica el paciente sigue "Disponible" y la conversación empieza de cero.
- Cada paciente se identifica por el **título del caso** y muestra su estado con una insignia con texto, no solo con el color del botón (WCAG 1.4.1).
- Las asignaturas y la ficha de cada paciente son desplegables `<details>` nativos: funcionan con teclado, lector de pantalla y sin JavaScript. Las asignaturas empiezan cerradas.
- "En corrección" es un botón que no se puede pulsar (`aria-disabled`, con su explicación para el lector de pantalla).
- **Transición entre pantallas** (la lámina) en: login → panel, panel → simulación y cuestionario, cerrar sesión → portada. Y, cuando existan, simulación → cuestionario, cuestionario → panel y los "volver" al panel.

### Simulación (chat)

| | |
|---|---|
| Llega desde | Panel (botón "Simular") |
| Sale hacia | **Finalizar consulta** → Cuestionario |
| Vuelve a | Panel, con aviso previo: si sale sin finalizar, **pierde el intento** (25/11). El aviso salta en cualquier enlace o formulario de la pantalla (logotipo, cerrar sesión). Al recargar o cerrar la pestaña avisa el navegador con su propio texto |
| Finalizar | "Finalizar consulta" abre una ventana con la despedida; el paciente se despide y aparece **"Ir al cuestionario"** (con la transición) |
| Profesor | Sin finalizar ni aviso. "Volver" lleva a la previsualización del paciente |
| Acceso | Solo pacientes publicados de sus asignaturas, y solo en estado "Disponible". El modelo de IA lo asigna el servidor |

### Cuestionario

| | |
|---|---|
| Llega desde | Simulación (al finalizar) · Panel ("Ir al cuestionario") |
| Sale hacia | → **Enviar** → Panel, con aviso: la nota, o "en corrección" si hay preguntas abiertas |
| Vuelve a | Panel, sin enviar (el cuestionario sigue pendiente) |
| Acceso | Solo con una consulta terminada y sin cuestionario enviado |

### Detalle del resultado

| | |
|---|---|
| Llega desde | Panel ("Ver resultado") |
| Vuelve a | Panel |
| Acceso | Solo el propio alumno, y solo con los resultados publicados |

---

## 3. Profesor

**Migas de pan (30/11, Ismael):** arriba del contenido de cada página, para volver sin depender del logotipo. En móvil, solo "← la anterior". No están en los paneles de inicio, ni en la consulta ni en el cuestionario del alumno (tienen su salida con aviso).

| Página | Migas |
|---|---|
| Mis pacientes (profesor) | Mi panel › Mis pacientes |
| Elegir modo | Mi panel › Mis pacientes › Nuevo paciente |
| Formulario básico | Mi panel › Mis pacientes › Nuevo paciente › Básico |
| Editar paciente | Mi panel › Mis pacientes › Editar «caso» |
| Paciente guardado | Mi panel › Mis pacientes › «caso» |
| Cuestionario (profesor) | Mi panel › Mis pacientes › Cuestionario de «caso» |
| Mis asignaturas | Mi panel › Mis asignaturas |
| Una asignatura | Mi panel › Mis asignaturas › «nombre» |
| Resultado (alumno) | Mis pacientes › Resultado de «caso» |
| Cuestionario no disponible (alumno) | Mis pacientes › Cuestionario no disponible |

Las pantallas que falten (Por corregir, Resultados…) nacen con sus migas.

**Menú del profesor:** Panel · Pacientes · Asignaturas · Por corregir · Resultados · Cerrar sesión.

```mermaid
flowchart TD
  TD[Panel del profesor] --> PAC[Pacientes]
  TD --> ASI[Asignaturas]
  TD --> COR[Por corregir]
  TD --> RES[Resultados]

  PAC --> SM[Elegir modo] --> CB[Crear paciente]
  CB -->|guardar| PV[Previsualización]
  PAC --> PV
  PV --> ED[Editar] -->|guardar| PV
  PV --> TM[Gestión del test] --> PV
  PV -->|Probar| CHAT[Simulación] --> PV

  ASI --> ASN[Crear asignatura] -->|guardar| ASD[Detalle de asignatura]
  ASI --> ASD
  ASD --> ASE[Editar asignatura] -->|guardar| ASD

  COR --> INT[Corrección de un intento]
  INT -->|volver| COR

  RES --> RSA[Resultados de una asignatura]
  RSA --> RSP[Resultados de un paciente]
  RSP --> INT
  INT -->|volver| RSP
```

### Panel del profesor

| | |
|---|---|
| Llega desde | Login · Menú |
| Contenido | **Cuatro accesos**, cada uno con un solo dato. Nada más |
| Sale hacia | Pacientes · Asignaturas · Por corregir · Resultados |

Dato de cada acceso (propuesta, cambiable):

| Acceso | Dato |
|---|---|
| Pacientes | Pacientes en borrador |
| Asignaturas | Asignaturas propias |
| Por corregir | Cuestionarios pendientes de corregir |
| Resultados | Pacientes con resultados sin publicar |

### 3.1 Pacientes

Sin cambios de flujo respecto a la aplicación actual, salvo que solo se entra desde aquí y desde el panel.

#### El "volver" de las pantallas del paciente

Las pantallas del paciente recuerdan de dónde se vino (hoy con el parámetro `?origen=`):

| Se vino de | "Volver" lleva a |
|---|---|
| Panel | Panel del profesor |
| Listado de pacientes | Pacientes |

| Pantalla | Llega desde | Sale hacia | Vuelve a |
|---|---|---|---|
| **Pacientes** | Menú · Panel · "Volver" de la previsualización | Elegir modo · Previsualización · Gestión del test · Publicar/despublicar · Borrar | Panel |
| **Elegir modo** | Pacientes · Previsualización ("nuevo paciente") | Crear paciente básico · Crear paciente avanzado | Según origen |
| **Crear paciente** | Elegir modo | → guardar → Previsualización | Elegir modo |
| **Previsualización** | Crear · Editar · Pacientes · Gestión del test · Simulación de prueba | Editar · Gestión del test · Probar en simulación · Publicar/despublicar · Nuevo paciente | Según origen |
| **Editar paciente** | Previsualización | → guardar (regenera el prompt) → Previsualización | Previsualización |
| **Gestión del test** | Previsualización · Pacientes | Añadir, editar o borrar preguntas y configuración (vuelven aquí) · Publicar | Previsualización |
| **Simulación de prueba** | Previsualización ("Probar", eligiendo modelo de IA) | | Previsualización |

La **previsualización es el centro** de este flujo: todas las acciones sobre un paciente vuelven a ella.

### 3.2 Asignaturas

| Pantalla | Llega desde | Sale hacia | Vuelve a |
|---|---|---|---|
| **Asignaturas** | Menú · Panel · Borrar asignatura | Crear y Editar **en el sitio** (se quedan aquí) · Alumnos / Profesores colaboradores → Detalle · Borrar | Panel |
| **Detalle de asignatura** | Asignaturas (botones Alumnos y Profesores colaboradores) | Matricular alumno · Importar alumnos (CSV) · Quitar alumno · Invitar o quitar colaborador (todas vuelven aquí) | Asignaturas |

- **30/11:** el detalle tiene dos pestañas, Alumnos y Profesores colaboradores; los dos botones de la lista abren cada una (`#alumnos`, `#colaboradores`). Todas sus acciones vuelven a la misma pestaña.
- **26/11 (Ismael):** "Mis asignaturas" es idéntica a "Mis pacientes". Crear y editar ya no son pantallas: el formulario se abre en la lista y, al guardar, se vuelve a ella (el servidor aún manda al detalle, B-34). Las asignaturas en las que colabora van en una sección aparte, "Colaboro en". El detalle queda para alumnos y colaboradores (siguiente pantalla).

- El detalle de asignatura **no muestra pacientes**: solo datos, alumnos y colaboradores. Los pacientes se gestionan en su sección.
- Editar y borrar: solo el propietario, no los colaboradores.

### 3.3 Por corregir

Bandeja de cuestionarios enviados que tienen preguntas abiertas sin nota.

| Pantalla | Llega desde | Contenido | Sale hacia | Vuelve a |
|---|---|---|---|---|
| **Por corregir** | Menú · Panel | Pendientes agrupados por **asignatura → paciente → alumno** | Corrección de un intento | Panel |
| **Corrección de un intento** | Por corregir | Transcripción y respuestas del alumno; nota y comentario por pregunta abierta | → guardar nota → Por corregir (el intento corregido desaparece de la lista) | Por corregir |

Si no queda nada pendiente, la bandeja muestra un estado vacío que lo dice.

**30/11 (Ismael):** la bandeja tiene dos pestañas, **Por corregir** y **Corregidos**, las dos agrupadas por asignatura → paciente (los corregidos, con su nota y "Revisar", por si hay que cambiarla). La corrección se guarda pregunta a pregunta, sola; arriba se ve la nota final y, si se llegó a corregir un pendiente, al acabar **"Siguiente por corregir"** lleva al siguiente (o de vuelta a la bandeja si no queda ninguno). Revisando uno ya corregido no hay "Siguiente". Migas: *Mi panel › Por corregir › Alumno · «caso»*.

### 3.4 Resultados

Tres niveles: asignatura → paciente → alumno.

| Pantalla | Llega desde | Contenido | Sale hacia | Vuelve a |
|---|---|---|---|---|
| **Resultados** | Menú · Panel | Las asignaturas del profesor, cada una con un resumen | Resultados de una asignatura | Panel |
| **Resultados de una asignatura** | Resultados | **Gráficos y estadísticas** de la asignatura, y sus pacientes | Resultados de un paciente | Resultados |
| **Resultados de un paciente** | Resultados de una asignatura · "Volver" de la corrección | Resultado global del test, gráficos y **listado de notas de los alumnos** · Publicar o despublicar resultados | Corrección de un intento | Resultados de la asignatura |
| **Corrección de un intento** | Resultados de un paciente | La misma pantalla que en "Por corregir", aquí para revisar o rectificar una nota | → guardar → Resultados del paciente | Resultados del paciente |

**30/11 (Ismael): dos niveles, no tres.** "Resultados" es como "Mis pacientes" (asignaturas en desplegables y, dentro, los pacientes con su resumen) y lleva directo a los resultados de cada paciente, con tres pestañas: Notas, Sin entregar y Estadísticas. No hay página por asignatura (el servidor no tiene esos datos). Publicar resultados también cierra el paciente (D-06).

**La corrección de un intento es una sola pantalla con dos entradas.** Desde Resultados se abre con `?desde=resultados`: las migas son *Mi panel › Resultados › «caso» › alumno* y no hay "Siguiente por corregir". Su "volver" y su redirección tras guardar llevan a la pantalla de la que se vino: Por corregir o Resultados del paciente.

---

## 4. Administración

Vacía por el momento.

| Pantalla | Llega desde | Contenido |
|---|---|---|
| **Panel de administración** | Login | Vacío |

**Menú del administrador:** Panel · Cerrar sesión.

Mientras esté vacía, las altas de usuarios solo se hacen por invitación (profesores que invitan a alumnos o colaboradores).

---

## 5. Pantallas compartidas y reglas generales

- **La simulación** la usan el alumno (consulta real) y el profesor (prueba). Cambian la entrada, la salida y quién elige el modelo de IA.
- **La corrección de un intento** la usan "Por corregir" y "Resultados", con su "volver" según el origen.
- **Todas las pantallas autenticadas** tienen el **menú horizontal en la cabecera** (sin menú lateral), que sirve de "volver" universal, y un "volver" explícito a su pantalla padre.
- **Cerrar sesión** lleva siempre a la portada.

---

## 6. Qué cambia respecto a la aplicación actual

### Pantallas que desaparecen

| Pantalla actual | Motivo |
|---|---|
| Alumno: Pacientes, Asignaturas, Consultas y Resultados | Todo pasa al panel del alumno |
| Profesor: historial completo de consultas | Lo sustituyen Por corregir y Resultados |
| Profesor: listado de pacientes dentro del detalle de asignatura | Los pacientes solo se gestionan en su sección |
| Administración: usuarios, asignaturas y pacientes | Panel vacío por el momento |
| Vista `pages/patients/index`, `ConsultationController`, ruta `api/hello` | Código sin uso |

### Pantallas nuevas o transformadas

| Pantalla | Cambio |
|---|---|
| Panel del alumno | Pasa a ser el único centro: pacientes por asignatura con ficha desplegable y botón según estado |
| Panel del profesor | Cuatro accesos con un dato cada uno, en lugar de estadísticas y listas |
| Por corregir | Nueva: antes "Consultas", ahora bandeja de pendientes agrupada |
| Resultados de una asignatura | Nueva: gráficos y estadísticas por asignatura |
| Corrección de un intento | Su "volver" depende de dónde se vino |

### Cambios de reglas

- **Se eliminan los intentos:** una sola consulta por paciente.
- ~~La consulta abandonada a medias no cuenta.~~ **Desde el 25/11: abandonar la consulta sin finalizar pierde el intento** (falta aplicarlo en el servidor, B-20).

### Problemas de la aplicación actual que el rediseño resuelve

| Problema | Cómo se resuelve |
|---|---|
| Corrección de un intento siempre volvía a "Resultados de un paciente" | Su "volver" depende del origen |
| El alumno no podía ir de sus consultas o su panel a un resultado | El botón "Ver resultado" está en la ficha de cada paciente |
| Token inválido enlaza a una ruta inexistente (`register.start`) y la página falla | Se rehace la pantalla con un enlace válido |

### Pendiente de decidir

| Tema | Situación |
|---|---|
| Número de intentos | Se quita por ahora; si vuelve, el panel del alumno necesitará un estado más |

---

## 7. Registro de cambios

Se rellena a medida que se rediseña cada pantalla.

| Fecha | Pantalla | Cambio |
|---|---|---|
| 2026-10-03 | Portada | Rediseñada. Mismo único camino: botón "Acceder" → Login |
| 2026-10-18 | Todo el mapa | Nuevo flujo: panel único del alumno, cuatro secciones del profesor, administración vacía |
| 2026-10-19 | Portada y login | Rediseñados como una sola página con dos estados. "Acceder" abre el formulario sin recargar, bajo el mismo título |
| 2026-10-20 | Todas las autenticadas | Se descarta el menú lateral para todos los roles: el menú va en horizontal en la cabecera |
| 2026-10-22 | Cabecera (todas las autenticadas) | Logotipo → panel del rol. Menú del usuario: Perfil (sin destino hasta B-15) y Cerrar sesión → portada. En móvil, hamburguesa con panel a pantalla completa |
| 2026-10-22 | Panel del alumno | Rediseñado con datos de prueba (M-01). Mismos caminos: Simular, Ir al cuestionario y Ver resultado. "En corrección" pasa de texto a botón no pulsable |
| 2026-10-22 | Pantallas principales | Transición "lámina que sube y baja" entre acceso, paneles, simulación y cuestionario |
| 2026-11-25 | Crear y editar paciente | Rediseñadas. Crear → elegir modo (Avanzado bloqueado) → formulario básico → guardar → confirmación con "Cuestionario" y "Mis pacientes" (sustituye a la previsualización hasta B-25/B-26). Editar abre el mismo formulario relleno. "← Mis pacientes" en todas |
| 2026-11-25 | Pacientes del profesor | Rediseñada (idea de Ismael): la lista tiene los botones Editar, Cuestionario, Simular (eligiendo la IA), Publicar/Despublicar y Eliminar, así que **la previsualización deja de ser paso obligado**. Publicar vuelve a la lista (el servidor aún manda a la previsualización: B-25). La simulación de prueba vuelve a la lista. "Crear" → elegir modo |
| 2026-11-25 | Panel del profesor | Rediseñado: saludo y cuatro accesos gigantes, sin dato (D-02). "Por corregir" lleva provisionalmente al historial de consultas hasta que exista la bandeja (B-05). Sin menú en la cabecera por ahora (F-18) |
| 2026-11-25 | Cuestionario (botón Atrás) | Volver atrás tras enviar ya no enseña el cuestionario: se recarga y lleva a "Este cuestionario ya no está disponible" con un botón al panel. Cuando el servidor redirija al panel (B-21, B-22), irá directo |
| 2026-11-25 | Detalle del resultado | Rediseñado. Llega desde "Ver resultado" del panel; "← Mis pacientes" vuelve al panel (antes volvía a la lista de resultados, que ya no existe). Sin acceso (otro alumno o sin publicar) → página 403 propia |
| 2026-11-25 | Cuestionario | Rediseñado. Mismos caminos: llega desde el chat o el panel; "Finalizar cuestionario" → confirmación → panel con la nota o el aviso de corrección (ahora se ve el aviso `info`, antes se perdía). Se puede volver al panel sin enviar: las respuestas se guardan en el navegador |
| 2026-11-25 | Simulación (chat) | Rediseñada. Mismos caminos: Finalizar consulta → despedida → "Ir al cuestionario"; el profesor vuelve a la previsualización. **Regla nueva:** salir sin finalizar pierde el intento, con aviso previo (servidor pendiente, B-20). La cabecera completa se mantiene en el chat |
