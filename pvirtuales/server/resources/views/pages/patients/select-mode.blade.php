{{--
|--------------------------------------------------------------------------
| Crear paciente: elegir modo — PatientController@selectMode
|--------------------------------------------------------------------------
|
| Dos tarjetas grandes, como los accesos del panel del profesor:
|   Básico    → teacher.patients.create.basic (el formulario)
|   Avanzado  BLOQUEADO (decisión de Ismael, 25/11): apagado, con candado y
|             "Disponible más adelante". No es un enlace: no se puede pulsar
|             ni recibe el foco. Su formulario se rehará más adelante
|             (PENDIENTES.md, F-19)
|
--}}
<x-layouts.app>
    <x-slot:title>Crear paciente</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-dashboard.css') }}">
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patient-form.css') }}">
    </x-slot:styles>

    <div class="teacher-panel">
        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Mis pacientes', 'href' => route('teacher.patients.index')], ['label' => 'Nuevo paciente']]" />

        <div class="mode-intro">
            <h1 class="teacher-panel__title">Crear paciente</h1>
            <p class="mode-intro__help">Elige cómo quieres describir el caso</p>
        </div>

        <ul class="teacher-panel__grid">
            <li>
                <a class="teacher-access teacher-access--lavender mode-card" href="{{ route('teacher.patients.create.basic') }}" data-transition-title="Nuevo paciente">
                    <x-ui.icon name="file-text" class="teacher-access__icon" />
                    <span class="teacher-access__label">Básico</span>
                    <span class="mode-card__text">Un formulario con lo esencial del caso. El sistema prepara solo las instrucciones para la IA.</span>
                </a>
            </li>
            <li>
                <div class="teacher-access mode-card mode-card--locked" aria-describedby="mode-advanced-note">
                    <x-ui.icon name="lock" class="teacher-access__icon" />
                    <span class="teacher-access__label">Avanzado</span>
                    <span class="mode-card__text">Control total: gatillos emocionales, contradicciones y eventos de cierre.</span>
                    <span class="mode-card__note" id="mode-advanced-note">Disponible más adelante</span>
                </div>
            </li>
        </ul>
    </div>
</x-layouts.app>
