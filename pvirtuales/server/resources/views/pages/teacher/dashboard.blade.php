{{--
|--------------------------------------------------------------------------
| Panel del profesor — TeacherDashboardController@index
|--------------------------------------------------------------------------
|
| Simple, como lo quiere Ismael (25/11): un saludo y cuatro botones
| gigantes, uno por sección. Sin números (decisión de Ismael: el dato de
| cada acceso, D-02 y B-04, queda para cuando lo dé el servidor).
|
|   Pacientes     lavanda  → teacher.patients.index
|   Asignaturas   menta    → teacher.subjects.index
|   Por corregir  rosa     → teacher.consultations.index (PROVISIONAL: la
|                            bandeja "Por corregir" no existe aún, B-05; es
|                            el historial de consultas, lo más parecido)
|   Resultados    azul     → teacher.results.index
|
| Ninguna de esas pantallas tiene todavía vista nueva.
|
| No usa las variables del controlador (contadores y listados recientes),
| salvo el usuario de la sesión para el saludo.
|
--}}
@php
    $user = auth()->user();

    $accesses = [
        ['label' => 'Pacientes',    'page' => 'Mis pacientes',    'icon' => 'users',           'fill' => 'lavender', 'href' => route('teacher.patients.index')],
        ['label' => 'Asignaturas',  'page' => 'Mis asignaturas',  'icon' => 'book-open',       'fill' => 'mint',     'href' => route('teacher.subjects.index')],
        ['label' => 'Por corregir', 'page' => 'Por corregir',     'icon' => 'clipboard-check', 'fill' => 'rose',     'href' => route('teacher.consultations.index')],
        ['label' => 'Resultados',   'page' => 'Resultados',       'icon' => 'chart-column',    'fill' => 'blue',     'href' => route('teacher.results.index')],
    ];
@endphp

<x-layouts.app>
    <x-slot:title>Mi panel</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-dashboard.css') }}">
    </x-slot:styles>

    <div class="teacher-panel">
        <h1 class="teacher-panel__title" data-panel-title data-reveal>Hola, {{ $user->first_name }}</h1>

        <nav class="teacher-panel__nav" aria-label="Secciones">
            <ul class="teacher-panel__grid">
                @foreach ($accesses as $access)
                    <li data-panel-access data-reveal>
                        <a class="teacher-access teacher-access--{{ $access['fill'] }}" href="{{ $access['href'] }}" data-transition-title="{{ $access['page'] }}">
                            <x-ui.icon :name="$access['icon']" class="teacher-access__icon" />
                            <span class="teacher-access__label">{{ $access['label'] }}</span>
                        </a>
                    </li>
                @endforeach
            </ul>
        </nav>
    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-dashboard.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
