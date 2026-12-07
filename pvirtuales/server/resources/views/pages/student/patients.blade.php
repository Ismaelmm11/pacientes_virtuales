{{--
|--------------------------------------------------------------------------
| Vista puente — StudentDashboardController@patients (ruta student.patients.index)
|--------------------------------------------------------------------------
|
| La lista de pacientes del alumno ya no existe: todo está en su panel
| (MAPA-NAVEGACION.md). Pero el servidor todavía manda aquí cuando no
| encuentra un cuestionario pendiente:
|
|   - Botón Atrás después de enviar el cuestionario (el caso habitual: el
|     cuestionario se recarga al volver, ver js/pages/quiz.js)
|   - Una dirección de cuestionario escrita a mano o un marcador antiguo:
|     QuestionController::take
|   - Enviar un cuestionario sin intento activo: QuestionController::submit
|
| El servidor manda con el aviso "Debes completar una simulación antes de
| acceder al cuestionario", que confunde a quien sí la completó. Por eso no
| se pintan los avisos (:flash="false") y se da un mensaje propio.
|
| PROVISIONAL: se borra cuando el servidor redirija al panel con su propio
| aviso (PENDIENTES.md, B-21 y B-22) y se retire la ruta (B-11, F-16).
| No usa las variables que le pasa el controlador.
|
--}}
<x-layouts.app :flash="false">
    <x-slot:title>Cuestionario no disponible</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/error.css') }}">
    </x-slot:styles>

    <x-ui.breadcrumbs standalone :items="[['label' => 'Mis pacientes', 'href' => route('student.dashboard')], ['label' => 'Cuestionario no disponible']]" />

    <div class="error-page error-page--inline">
        <div class="error-page__card">
            <h1 class="error-page__title">Este cuestionario ya no está disponible</h1>
            <p class="error-page__message">Puede que ya lo hayas enviado. Tus pacientes y tus resultados están en tu panel.</p>
            <a class="btn btn--primary btn--lg" href="{{ route('student.dashboard') }}" data-transition-title="Mis pacientes">
                Ir a mis pacientes
            </a>
        </div>
    </div>
</x-layouts.app>
