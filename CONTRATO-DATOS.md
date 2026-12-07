# Contrato de datos por pantalla

Inventario de **qué datos recibe cada vista** desde su controlador en la aplicación actual.

## Para qué sirve este documento

Vamos a rehacer la interfaz desde cero. La interfaz antigua se tira entera, pero **los datos que había detrás no**: son el resultado de consultas ya escritas, probadas y funcionando.

Este documento es el puente. Cuando diseñemos una pantalla nueva:

1. Se mira aquí qué datos ya están disponibles para esa pantalla.
2. Si la pantalla nueva necesita algo que no está, se anota en **Cambios pendientes en backend**.
3. Si hay datos que ya no se usan, se anotan también para poder limpiar la consulta después.

Ninguna consulta se toca hasta que el diseño de esa pantalla esté cerrado.

## Leyenda de tipos

| Notación | Significado |
|---|---|
| `int` / `float` | Valor escalar, normalmente un contador o una media |
| `Collection<X>` | Colección Eloquent de modelos `X` |
| `Paginator<X>` | Colección paginada, incluye los enlaces de paginación |
| `X` | Una única instancia del modelo |
| `?` | Puede llegar `null` |
| `+campo` | Atributo calculado en el controlador, **no existe en la base de datos** |

---

## 1. Público y autenticación

### Portada pública
- **Ruta:** `GET /` (solo si no hay sesión)
- **Controlador:** cierre en `routes/web.php` / `HomeController::index`
- **Vista actual:** `pages/index.blade.php`
- **Datos:** ninguno.

Si hay sesión, redirige al panel según rol: admin, profesor o alumno.

### Login
- **Ruta:** `GET /login`
- **Controlador:** `LoginController::showLoginForm`
- **Vista:** `pages/index.blade.php` (la misma que la portada), con `$mode = 'login'`. La vista antigua `pages/auth/login.blade.php` ya no se usa.
- **Datos:** `$mode`. Los errores llegan por `$errors` de Laravel.
- **Envío:** `POST /login` (`login.submit`) con `email`, `password` y `remember`. Si falla, vuelve **siempre** a la ruta `login` (nunca `back()`, que llevaría a la portada) con el error y el email conservado.
- **Límite:** 5 intentos fallidos por email e IP; después, 60 segundos de espera (`RateLimiter`, almacén de caché `database`).

### Registro por invitación
- **Ruta:** `GET /registro/{token}`
- **Controlador:** `RegistrationController::showRegistrationForm`
- **Vista actual:** `pages/auth/register.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$email` | `string` | Email de la invitación. Es fijo, no editable |
| `$token` | `string` | Token de 60 caracteres, va en un campo oculto |

Campos que el formulario envía: `first_name`, `last_name`, `password`, `password_confirmation`, `birth_date`, `gender` (`male` / `female` / `other`), `token`.

**Vista nueva (30/11):** lee además la invitación por su `token` (con `invitedBy` y `subject`) para decir quién invita y a qué asignatura (B-49). Si se crea la cuenta, el servidor inicia sesión y redirige a `/`.

### Token inválido
- **Vista actual:** `pages/auth/invalid-token.blade.php`
- **Datos:** ninguno.

---

## 2. Alumno

### Panel del alumno
- **Ruta:** `GET /alumno/inicio`
- **Controlador:** `StudentDashboardController::index`
- **Vista actual:** `pages/student/dashboard.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$enrolledSubjectsCount` | `int` | Asignaturas en las que está matriculado |
| `$availablePatientsCount` | `int` | Pacientes publicados accesibles |
| `$simulationsCount` | `int` | Total de simulaciones hechas |
| `$avgGrade` | `float?` | Nota media. `null` si no tiene ninguna nota |
| `$availablePatients` | `Collection<Patient>` | Publicados con intentos restantes. Trae `subject` y `+attempts_used` |
| `$recentActivity` | `Collection<TestAttempt>` | Últimas 5. Trae `patient.subject` |
| `$pendingTests` | `Collection<TestAttempt>` | Simulación terminada sin test enviado. Uno por paciente |
| `$completedTests` | `Collection<TestAttempt>` | Últimos 5 con `submitted_at` |
| `$enrolledSubjects` | `Collection<Subject>` | Con `+available_patients_count` |

### Pacientes disponibles
- **Ruta:** `GET /alumno/pacientes`
- **Controlador:** `StudentDashboardController::patients`
- **Vista actual:** `pages/student/patients.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patientsBySubject` | `Collection<int, Collection<Patient>>` | Pacientes agrupados por `subject_id`. Cada uno con `+attempts_used` |
| `$enrolledSubjects` | `Collection<Subject>` | Indexada por `id`, para las cabeceras de cada grupo |

### Asignaturas del alumno
- **Ruta:** `GET /alumno/asignaturas`
- **Controlador:** `StudentDashboardController::subjects`
- **Vista actual:** `pages/student/subjects.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$subjects` | `Collection<Subject>` | Con `+total_patients` y `+patients_list` (cada paciente con `+attempts_used` y `+completed_attempts`) |
| `$totalPatients` | `int` | Suma de pacientes publicados |
| `$totalCompleted` | `int` | Intentos con nota |
| `$total` | `int` | Tests enviados |

> Ojo: consulta con N+1. Por cada asignatura lanza una consulta de pacientes, y por cada paciente dos más de intentos.

### Historial de consultas
- **Ruta:** `GET /alumno/consultas`
- **Controlador:** `StudentDashboardController::consultations`
- **Vista actual:** `pages/student/consultations.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$attempts` | `Collection<TestAttempt>` | Todos, con `patient.subject`. **Sin paginar** |
| `$totalCount` | `int` | Total |
| `$pendingCount` | `int` | Simulación hecha, test sin enviar |
| `$gradingCount` | `int` | Enviado, pendiente de corregir |
| `$completedCount` | `int` | Con nota final |

Los tres contadores definen los **tres estados de un intento**, que la interfaz nueva tendrá que distinguir: en curso, pendiente de corrección, corregido.

### Resultados del alumno
- **Ruta:** `GET /alumno/resultados`
- **Controlador:** `StudentDashboardController::results`
- **Vista actual:** `pages/student/results.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$completedTests` | `Collection<TestAttempt>` | Solo de pacientes con `results_published = true` |
| `$avgGrade` | `float?` | Nota media |
| `$bestGrade` | `float?` | Mejor nota |
| `$passCount` | `int` | Aprobados, umbral `>= 5` |
| `$total` | `int` | Total de resultados visibles |

### Detalle de un resultado
- **Ruta:** `GET /alumno/resultados/{attempt}`
- **Controlador:** `StudentDashboardController::showResult`
- **Vista actual:** `pages/student/results/show.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$attempt` | `TestAttempt` | Con `patient.subject` y `answers.question` |
| `$durationMinutes` | `int?` | Minutos entre inicio y envío |
| `$studentMessages` | `int` | Mensajes del alumno en la transcripción |
| `$correctCount` | `int` | Respuestas correctas |
| `$totalAnswered` | `int` | Respuestas totales |

**Vista nueva (25/11):** recalcula aciertos y total en la vista (`$correctCount` y `$totalAnswered` cuentan las respuestas repetidas, B-23), y además lee `patient->questions` (para las sin responder) y `patient->identity` (nombre en la conversación). Ver B-24.

`$attempt->interview_transcript` es un JSON con la conversación completa: array de `{role, content}`. Es el dato más rico de toda la aplicación y hoy apenas se aprovecha.

---

## 3. Profesor

### Panel del profesor
- **Ruta:** `GET /profesor/inicio`
- **Controlador:** `TeacherDashboardController::index`
- **Vista actual:** `pages/teacher/dashboard.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$totalPatients` | `int` | Pacientes creados |
| `$publishedPatients` | `int` | Publicados |
| `$draftPatients` | `int` | En borrador |
| `$totalSubjects` | `int` | Asignaturas propias |
| `$totalStudents` | `int` | Alumnos únicos en sus asignaturas |
| `$totalConsultations` | `int` | Simulaciones recibidas en sus pacientes |
| `$recentSubjects` | `Collection<Subject>` | Últimas 4, con `students` y `patients` |
| `$recentPatients` | `Collection<Patient>` | Últimos 6, con `knowledgeBase` y `subject` |
| `$recentActivity` | `Collection<TestAttempt>` | Últimas 5, con `patient` y `user` |
| `$pendingGrading` | `Collection<TestAttempt>` | Últimos 5 enviados sin nota |

### Listado de pacientes
- **Ruta:** `GET /profesor/pacientes`
- **Controlador:** `PatientController::index`
- **Vista actual:** `pages/teacher/patients/index.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patients` | `Collection<Patient>` | Pacientes del profesor |

**Vista nueva (25/11):** añade en la vista `load('identity')` y `loadCount('questions')` (para la ficha y para avisar de que no se puede publicar sin preguntas): dos consultas en total. Mejor que lo cargue el controlador.

### Selección de modo
- **Ruta:** `GET /profesor/pacientes/crear`
- **Controlador:** `PatientController::selectMode`
- **Vista actual:** `pages/patients/select-mode.blade.php`
- **Datos:** ninguno. Solo elige entre básico y avanzado.

### Crear paciente (básico)
- **Ruta:** `GET /profesor/pacientes/crear/basico`
- **Controlador:** `PatientController::createBasic`
- **Vista actual:** `pages/patients/create-basic.blade.php` + 5 parciales

| Variable | Tipo | Contenido |
|---|---|---|
| `$subjects` | `Collection<Subject>` | Asignaturas donde puede crear. Admin las ve todas |

Secciones del formulario: identidad, caso, clínica, personalidad, extra.

### Crear paciente (avanzado)
- **Ruta:** `GET /profesor/pacientes/crear/avanzado`
- **Controlador:** `PatientController::createAdvanced`
- **Vista actual:** `pages/patients/create-advanced.blade.php` + 5 pasos
- **Datos:** ninguno.

> **Inconsistencia:** el modo básico recibe `$subjects` y el avanzado no. El avanzado no puede elegir asignatura. Enlaza con el bug de `subject_id` fijado a `1`.

Pasos del asistente: identidad, psicología, clínica, caso, lógica.

### Editar paciente
- **Ruta:** `GET /profesor/pacientes/{patient}/editar`
- **Controlador:** `PatientController::edit`
- **Vista actual:** `edit-basic` o `edit-advanced` según `$patient->mode`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patient` | `Patient` | Con `identity`, `psychology`, `knowledgeBase`, `conversationLogic`, `coherenceExamples` |
| `$subjects` | `Collection<Subject>` | Asignaturas disponibles |

Además rellena `session('_old_input')` para reutilizar los parciales de creación.

### Previsualización del paciente
- **Ruta:** `GET /profesor/pacientes/{patient}/preview`
- **Controlador:** `PatientController::preview`
- **Vista actual:** `pages/patients/preview.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patient` | `Patient` | Con el prompt generado en `patient_prompts` |

### Gestión del test
- **Ruta:** `GET /profesor/pacientes/{patient}/test`
- **Controlador:** `QuestionController::manage`
- **Vista actual:** `pages/patients/test.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patient` | `Patient` | Config del test: `questions_per_test`, `randomize_questions`, `randomize_order` |
| `$questions` | `Collection<Question>` | Ordenadas por creación |

Tipos de pregunta: `MULTIPLE_CHOICE`, `TRUE_FALSE`, `OPEN_ENDED`. Solo las abiertas requieren corrección manual.

**Vista nueva (26/11):** la frase de ajustes sale de `randomize_questions`, `questions_per_test`, `randomize_order` y del número de preguntas con `is_required`; los puntos, del `points` guardado de la primera pregunta (pueden ir atrasados, B-33). Lo que envía:

| Formulario | Ruta | Campos |
|---|---|---|
| Pregunta nueva / editar | `POST teacher.patients.test.store` / `PUT teacher.patients.test.update` | `question_type`, `question_text`, `options[]`, `correct_answer` (texto de la opción o `true`/`false`), `feedback_correct`, `feedback_incorrect`, `is_required` (siempre, 0 o 1), `form_target` (no se valida: dice qué formulario reabrir con errores) |
| Ajustes | `PUT teacher.patients.test.config` | `randomize_questions`, `questions_per_test`, `randomize_order`, `max_attempts` oculto con 1 (B-30), `form_target=settings` |
| Eliminar | `DELETE teacher.patients.test.destroy` | — |

Parámetros de la página que solo lee la vista: `?editar=<id>` y `?nueva=1` (abren el formulario sin JavaScript).

### Asignaturas del profesor
- **Ruta:** `GET /profesor/asignaturas`
- **Controlador:** `SubjectController::index`
- **Vista actual:** `pages/teacher/subjects/index.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$ownedSubjects` | `Collection<Subject>` | Creadas por él |
| `$collaboratingSubjects` | `Collection<Subject>` | Donde es colaborador |

**Dos relaciones distintas con una asignatura** (propietario y colaborador) que la interfaz nueva tiene que diferenciar: el colaborador no puede editar ni borrar.

**Vista nueva (26/11):** a `$collaboratingSubjects` se le cargan los colaboradores con `loadMissing('collaborators')`. Crear (`POST teacher.subjects.store`) y editar (`PUT teacher.subjects.update`) se envían por detrás con `Accept: application/json`: los errores vuelven como 422 y, si va bien, no se sigue la redirección al detalle (B-34). Eliminar (`DELETE teacher.subjects.destroy`) es un formulario normal que vuelve a la lista. **Ojo:** borra en cascada sus pacientes (B-35).

**Detalle (`subjects/show`, 30/11):** la vista carga `creator` y consulta `user_invitations` de la asignatura (la última por email y rol, sin quien ya tiene cuenta; B-39). Formularios: `POST students.enroll` (`email`), `POST students.bulk-enroll` (`file`, también para los emails pegados), `DELETE students.unenroll`, `POST collaborators.invite` (`email`), `DELETE collaborators.remove`. Todos llevan `form_target` (`students` / `collaborators`), que no se valida y dice dónde pintar el error. La importación devuelve en sesión `bulk_enrolled`, `bulk_invited`, `bulk_already_enrolled`, `bulk_failed` y `bulk_error`.

### Crear / editar / ver asignatura
- **Vistas:** `subjects/create.blade.php`, `subjects/edit.blade.php`, `subjects/show.blade.php`

| Vista | Variable | Contenido |
|---|---|---|
| create | ninguna | Campos: `name`, `code`, `institution` |
| edit | `$subject` | La asignatura |
| show | `$subject` | Con alumnos, colaboradores y pacientes |

### Seguimiento de consultas
- **Ruta:** `GET /profesor/consultas`
- **Controlador:** `TeacherFollowupController::consultations`
- **Vista actual:** `pages/teacher/consultations/index.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$attempts` | `Paginator<TestAttempt>` | 20 por página, con `patient.subject` y `user` |
| `$totalCount`, `$pendingCount`, `$gradingCount`, `$completedCount` | `int` | Contadores por estado |

Es la única pantalla del profesor que pagina.

**Vista nueva (30/11):** no usa `$attempts` ni los contadores: consulta ella misma los intentos enviados con abiertas (`whereHas answers.question OPEN_ENDED`) de los pacientes del profesor, pendientes (`final_score` nulo, el más antiguo primero) y corregidos (por `submitted_at`, no hay fecha de corrección). B-40, B-41.

### Corregir un intento
- **Ruta:** `GET /profesor/resultados/{attempt}` · **Controlador:** `TeacherFollowupController::showResult` · **Vista:** `pages/teacher/results/show.blade.php`
- Variables: `$attempt` (con `patient.subject`, `user`, `answers.question`), `$durationMinutes`, `$studentMessages`, `$correctCount`, `$totalAnswered`. La vista carga además `patient.questions` y `patient.identity`, y busca el siguiente pendiente.
- Guarda cada abierta con `POST teacher.results.grade-answer` (`score`, `feedback`; JSON con `score`, `feedback`, `final_score`, `all_graded`). `final_score` solo llega cuando no queda ninguna abierta sin nota, **contando las copias antiguas** de una respuesta (B-23): por eso la vista manda la misma nota a esas copias. El POST `grade` (todo de una vez, con `general_feedback`) ya no se usa (B-42).

### Resultados por paciente (listado)
- **Ruta:** `GET /profesor/resultados`
- **Controlador:** `TeacherFollowupController::results`
- **Vista actual:** `pages/teacher/results/index.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$examPatients` | `Collection<Patient>` | Con `+submitted_count`, `+total_possible` (`null` si intentos ilimitados), `+pending_grading`, `+avg_grade` (`null` si no publicados) |

### Resultados de un paciente (detalle)
- **Ruta:** `GET /profesor/resultados/{patient}`
- **Controlador:** `TeacherFollowupController::showPatientResults`
- **Vista actual:** `pages/teacher/results/patient.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patient` | `Patient` | El paciente |
| `$attempts` | `Collection<TestAttempt>` | Alumnos que han entregado |
| `$studentsWithoutSubmission` | `Collection<User>` | Matriculados que no han entregado |
| `$enrolledCount` | `int` | Matriculados |
| `$submittedCount` | `int` | Entregas |
| `$deliveryRatio` | `float` | Ratio de entrega |
| `$avgDurationFormatted` | `string` | Duración media legible |
| `$avgGrade` | `float?` | Nota media |
| `$passCount` | `int` | Aprobados |
| `$chartGrades` | `array` | Datos de gráfica: notas |
| `$chartDistribution` | `array` | Datos de gráfica: distribución |
| `$chartQuestionErrors` | `array` | Datos de gráfica: fallos por pregunta |
| `$chartTimes` | `array` | Datos de gráfica: tiempos |

Las cuatro `$chart*` llegan vacías si los resultados no están publicados. **Es la única pantalla con datos pensados para visualización gráfica.**

**Vista nueva (30/11):** no usa las `$chart*` ni `$avgGrade` / `$passCount` / `$avgDurationFormatted`: calcula medias, aprobados, duración (sin las de más de 3 h) y los cuatro gráficos con `$attempts` (B-44). La lista (`results/index`) añade con dos consultas la nota media por paciente y los alumnos distintos que entregaron, y los matriculados por asignatura (B-45). Publicar / despublicar: `POST teacher.patients.publish-results` / `unpublish-results`, que vuelven atrás con su aviso.

### Corrección de un intento
- **Ruta:** `GET /profesor/resultados/intento/{attempt}`
- **Controlador:** `TeacherFollowupController::showAttempt`
- **Vista actual:** `pages/teacher/results/show.blade.php`
- **Datos:** idénticos a los del detalle de resultado del alumno (`$attempt`, `$durationMinutes`, `$studentMessages`, `$correctCount`, `$totalAnswered`).

El envío de corrección manda `scores[answer_id]` y `feedbacks[answer_id]`.

> **Misma carga de datos que la vista del alumno.** Candidata clara a compartir componente, cambiando solo lo que el profesor puede hacer encima.

---

## 4. Simulación (alumno y profesor)

### Chat con el paciente
- **Ruta:** `GET /simulacion/{aiModel}/{patientId}` (nombre: `simulation.start`). Para el alumno, `aiModel` se ignora: el servidor sortea el proveedor
- **Controlador:** `SimulationController::start`
- **Vista actual:** `pages/simulation/chat.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$aiModel` | `string` | Modelo de IA en uso |
| `$patient` | `array` | `id`, `name`, `case_title`, `patient_description`, `isTeacher` |
| `$history` | `array` | Mensajes `{role, content}`. **El primero es `system`, con el prompt y el diagnóstico: la vista nunca debe mostrarlo ni pasarlo al JavaScript** (B-17). Después va la frase inicial del paciente |

Única pantalla donde `$patient` **no es un modelo Eloquent sino un array plano**, para no exponer el diagnóstico ni el prompt al cliente. Hay que mantener ese criterio en el rediseño. `$patient['name']` sale de `case_title`, no del nombre real (B-16).

Los mensajes se envían por AJAX a `POST /simulacion/enviar` con el token CSRF del `<meta>`.

### Realizar el test
- **Ruta:** `GET /paciente/{patient}/test`
- **Controlador:** `QuestionController::takeTest`
- **Vista actual:** `pages/patients/test-take.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patient` | `Patient` | El paciente |
| `$questions` | `Collection<Question>` | Ya seleccionadas y barajadas según config |
| `$attempt` | `TestAttempt` | Intento activo |

**Seguridad (25/11):** `$questions` son modelos completos, con `correct_answer` y `feedback_*`. La vista solo escribe `question_text`, `question_type` y `options`; nada más llega al HTML. El envío es `POST /alumno/test/{patient}/submit` con `answers[question_id]` = texto de la opción, `true`/`false` o el texto libre. La vista nueva está en `pages/patients/test-take.blade.php` (el nombre que pide el controlador).

La selección y el barajado ya vienen resueltos del controlador. **La vista no debe reordenar nada.**

---

## 5. Administración

### Panel de administración
- **Ruta:** `GET /admin/inicio`
- **Controlador:** `AdminDashboardController::index`
- **Vista actual:** `pages/admin/dashboard.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$totalTeachers`, `$totalStudents`, `$totalSubjects`, `$totalPatients`, `$totalSimulations`, `$pendingGrading` | `int` | Contadores globales |
| `$recentSimulations` | `Collection<TestAttempt>` | Últimas 8, con `user` y `patient` |
| `$topTeachers` | `Collection<User>` | Top 5 por `patients_count` |
| `$topPatients` | `Collection<Patient>` | Top 5 por `test_attempts_count` |

### Usuarios
- **Ruta:** `GET /admin/usuarios`
- **Controlador:** `AdminUserController::index`
- **Vistas:** `admin/users/index.blade.php` + parcial `_table.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$users` | `Paginator<User>` | Con `role`, filtrable |
| `$totalTeachers`, `$totalStudents`, `$totalAdmins` | `int` | Contadores por rol |
| `$perPage` | `int` | Elementos por página |

**Filtros por query string:** `rol`, `buscar` (nombre, apellido o email), `perPage`.

Con cabecera `X-Requested-With` devuelve **solo el parcial `_table`**. Este patrón AJAX se repite en usuarios, asignaturas y pacientes: el rediseño debe conservarlo o sustituirlo de forma consciente.

### Detalle de usuario
- **Ruta:** `GET /admin/usuarios/{user}`
- **Vista actual:** `admin/users/show.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$user` | `User` | El usuario |
| `$subjects` | `Collection<Subject>` | Solo si es profesor. Con `patients_count` |
| `$patients` | `Collection<Patient>` | Solo si es profesor. Con `subject` y `test_attempts_count` |
| `$enrolledSubjects` | `Collection<Subject>` | Solo si es alumno |
| `$testAttempts` | `Collection<TestAttempt>` | Solo si es alumno. Con `patient` |

**Una misma ruta con dos pantallas distintas** según el rol. Las colecciones del otro rol llegan vacías, nunca `null`.

### Asignaturas
- **Ruta:** `GET /admin/asignaturas`
- **Vistas:** `admin/subjects/index.blade.php` + `_table`, `admin/subjects/show.blade.php`

| Variable | Tipo | Contenido |
|---|---|---|
| `$subjects` | `Paginator<Subject>` | Con `creator`, `students_count`, `patients_count` |
| `$totalSubjects`, `$totalEnrollments`, `$totalPatients` | `int` | Contadores |
| `$teachers` | `Collection<User>` | Profesores y admins, para reasignar propietario |
| `$perPage` | `int` | Por página |

Filtro: `buscar` (nombre, código o institución).

En `show`: `$subject` con `creator`, `students`, `collaborators`, `patients.identity`, y `$teachers`.

### Pacientes
- **Ruta:** `GET /admin/pacientes`
- **Vistas:** `admin/patients/index.blade.php` + `_table`

| Variable | Tipo | Contenido |
|---|---|---|
| `$patients` | `Paginator<Patient>` | Con `test_attempts_count` |
| `$totalPatients`, `$totalPublished`, `$totalDraft` | `int` | Contadores |
| `$perPage` | `int` | Por página |

Filtros: `buscar` (título o descripción), `estado` (`publicado`), `modo` (`basic` / `advanced`).

---

## 6. Componentes compartidos

### Layout principal
`components/layouts/app.blade.php`. Slots: `$title`, `$styles`, `$topbar`, `$slot`, `$scripts`.

Lee de sesión: `session('success')` y `session('error')`. **Todo el sistema de avisos de la aplicación pasa por aquí.**

### Cabecera de la aplicación
`components/ui/app-header.blade.php` (con `user-menu` y `mobile-menu`). No recibe variables: lee `auth()->user()` directamente. Usa `full_name` para la píldora y `isAdmin()` / `isTeacher()` para que el logotipo lleve al panel del rol. Sustituye desde el 22/10 a la barra lateral y la barra de navegación antiguas (`sidebar.blade.php` y `navbar.blade.php`, ya borradas).

---

## 7. Cambios pendientes en backend

Se va rellenando conforme diseñemos cada pantalla.

### Errores existentes que hay que corregir

| # | Problema | Dónde | Efecto |
|---|---|---|---|
| 1 | La vista `pages.consultation.dashboard` no existe | `ConsultationController::index` | Error 500 al entrar en la ruta |
| 2 | La vista `pages.patients.edit-advanced` no existe | `PatientController::edit` | Error 500 al editar un paciente avanzado |
| 3 | `subject_id` fijado a `1` | `PatientService` | Todos los pacientes caen en la asignatura 1 |
| 4 | Crear paciente avanzado no recibe `$subjects` | `PatientController::createAdvanced` | No se puede elegir asignatura en modo avanzado |

### Rendimiento

| # | Problema | Dónde |
|---|---|---|
| 5 | N+1: consulta de pacientes e intentos por cada asignatura | `StudentDashboardController::subjects` |
| 6 | N+1: `submitted_count`, `pending_grading` y `avg_grade` por cada paciente | `TeacherFollowupController::results` |
| 7 | Sin paginar, se cargan todos los intentos | `StudentDashboardController::consultations` |
| 8 | Sin paginar, se cargan todos los pacientes | `PatientController::index` |

### Datos nuevos que pide el diseño

Del nuevo mapa de navegación (`MAPA-NAVEGACION.md`, 2026-10-18).

| Pantalla | Dato que hace falta | Motivo |
|---|---|---|
| Panel del alumno | Pacientes publicados de sus asignaturas, agrupados por asignatura, con un **estado por paciente**: disponible / cuestionario pendiente / en corrección / resultado publicado, y el id del intento para enlazar | El panel único decide el botón de cada ficha según el estado. Hoy ese estado no se calcula: hay que derivarlo de `test_attempts` (`interview_transcript`, `submitted_at`, `final_score`) y de `patients.results_published` |
| Panel del alumno (25/11) | **Hoy la vista deduce el estado** de `$enrolledSubjects`, `$availablePatients`, `$pendingTests` y `$completedTests` (sin tocar el controlador) y carga la identidad con `load('identity')`. Problemas: `$completedTests` trae solo 5 (estados equivocados en alumnos con más), y entre finalizar la consulta y abrir el cuestionario el paciente no está en ninguna lista (E-16). B-01 lo resuelve dando el estado ya calculado | Panel con datos reales sin cambiar el backend |
| Panel del alumno (22/10) | Por cada paciente, además del estado: **`case_title`** y su identidad de `patient_role_identity` (**`patient_name`, `patient_age`, `patient_gender`, `occupation`, `education_level`, `personal_context`**). Por cada asignatura: `id` (fija su color) y `name`. Forma exacta en `resources/mocks/student-panel.php` (M-01) | La fila del paciente muestra el título del caso; la ficha, los seis datos. Hay que cargarlos con `with('identity')` para no hacer una consulta por paciente (B-01, B-12) |
| Simulación (25/11) | En `$patient`: el **`subject_id`** (o directamente el color de la asignatura), para pintar la forma de pensar con el color de la asignatura como en el panel. Hoy va fijo en lavanda (B-19) | Coherencia con el panel del alumno |
| Simulación (25/11) | En `$patient`: la **forma de pensar** elegida por el profesor (`cloud`, `face`, `face-hand`, `face-ponder`, `face-both`, `hesitate`). Hoy sale de `id % 6` en la vista (B-18) | El profesor elige la de cada paciente |
| Panel del alumno | Regla "una consulta por paciente" y ~~"la consulta abandonada no cuenta"~~ **"abandonar la consulta pierde el intento"** (25/11, B-20) | Hoy un intento se crea al empezar la simulación; hay que definir cuándo cuenta como hecha (propuesta: al finalizar, cuando se guarda la transcripción) |
| Panel del profesor | Cuatro contadores: pacientes en borrador, asignaturas propias, cuestionarios por corregir, pacientes con resultados sin publicar | El panel pasa a cuatro accesos con un dato cada uno |
| Por corregir | Intentos enviados con preguntas abiertas sin nota, **agrupados por asignatura → paciente** | Hoy solo existe el listado plano de todas las consultas |
| Resultados | Asignaturas del profesor con un resumen cada una | Nuevo primer nivel de resultados |
| Resultados de una asignatura | **Estadísticas y datos de gráficas por asignatura** | Hoy las gráficas solo existen por paciente (`TeacherFollowupController::showPatientResults`) |
| Corrección de un intento | Saber de dónde se vino (Por corregir o Resultados del paciente) | Su "volver" y la redirección tras guardar dependen del origen |

### Datos que dejan de usarse

| Pantalla | Variable | Motivo |
|---|---|---|
| Alumno: Pacientes, Asignaturas, Consultas, Resultados | Todas sus variables | Las pantallas desaparecen; lo necesario pasa al panel del alumno |
| Todas las del alumno | `max_attempts`, `+attempts_used`, `+completed_attempts` | Se eliminan los intentos por ahora |
| Panel del alumno (22/10) | `$enrolledSubjectsCount`, `$availablePatientsCount`, `$simulationsCount`, `$avgGrade`, `$recentActivity`, `$completedTests` | El panel nuevo no muestra contadores, actividad reciente ni nota media. Hoy la vista no usa ninguna variable del controlador: todo sale de M-01 |
| Panel del profesor | `$recentSubjects`, `$recentPatients`, `$recentActivity`, `$pendingGrading` y los totales actuales | El panel pasa a cuatro contadores |
| Profesor: historial de consultas | `$attempts` y contadores por estado | Lo sustituyen Por corregir y Resultados |
| Detalle de asignatura (profesor) | Relación `patients` | Ya no muestra pacientes |
| Administración | Todas | Panel vacío por el momento |
