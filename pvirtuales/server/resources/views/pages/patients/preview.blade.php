{{--
|--------------------------------------------------------------------------
| Paciente guardado — PatientController@preview
|--------------------------------------------------------------------------
|
| La antigua previsualización ya no está en el diseño: la lista de
| pacientes tiene todos los botones. Pero el servidor manda aquí después
| de crear o guardar un paciente (y de publicar, aunque la lista lo hace
| por detrás). Es una confirmación corta con lo siguiente que suele hacer
| el profesor. El aviso del servidor ("Paciente creado…") lo pinta el layout.
|
| PROVISIONAL: se borra cuando guardar vuelva a la lista (B-25, B-26).
| Datos: $patient.
|
--}}
<x-layouts.app>
    <x-slot:title>{{ $patient->case_title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/error.css') }}">
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patient-form.css') }}">
    </x-slot:styles>

    <x-ui.breadcrumbs standalone :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Mis pacientes', 'href' => route('teacher.patients.index')], ['label' => $patient->case_title]]" />

    <div class="error-page error-page--inline">
        <div class="error-page__card saved-card">
            <x-ui.icon name="circle-check" class="saved-card__icon" />
            <h1 class="error-page__title">«{{ $patient->case_title }}» está guardado</h1>
            <p class="error-page__message">
                @if ($patient->is_published)
                    Está publicado: sus alumnos ya pueden hacer la consulta.
                @else
                    Está en borrador. Cuando tenga su cuestionario, publícalo desde tu lista de pacientes.
                @endif
            </p>
            <div class="saved-card__actions">
                <a class="btn btn--primary btn--lg" href="{{ route('teacher.patients.test', $patient) }}" data-transition-title="Cuestionario">
                    <x-ui.icon name="clipboard-check" />
                    Cuestionario
                </a>
                <a class="btn btn--ghost btn--lg" href="{{ route('teacher.patients.index') }}">
                    Mis pacientes
                </a>
            </div>
        </div>
    </div>
</x-layouts.app>
