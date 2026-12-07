{{--
|--------------------------------------------------------------------------
| Resultados — TeacherFollowupController@results
|--------------------------------------------------------------------------
|
| Como "Mis pacientes" (plan aprobado por Ismael, 30/11): título que sube
| por palabras, migas y las asignaturas en desplegables de color; dentro,
| cada paciente con su resumen y "Ver resultados":
|
|   Entregas      "3 de 4 alumnos": alumnos distintos que entregaron (los
|                 datos antiguos tienen varios intentos por alumno) de los
|                 matriculados (un solo intento por paciente, B-45)
|   Nota media    de los intentos con nota, aunque no estén publicados
|                 (B-44: el servidor solo la da publicados)
|   Estado        Sin entregas · Por corregir (n) · Listo para publicar ·
|                 Publicado
|
| Datos: $examPatients (con subject, +submitted_count, +pending_grading).
| La vista añade las medias (una consulta) y los matriculados.
|
| Estilos en 05-pages/teacher-results.css, 04-components/patient-list.css
| (las asignaturas) y 04-components/item-row.css (las filas).
|
--}}
@php
    $examPatients->loadMissing('subject');

    // Nota media y número de notas por paciente, en una consulta (B-44)
    $grades = \App\Models\TestAttempt::whereIn('patient_id', $examPatients->pluck('id'))
        ->whereNotNull('submitted_at')
        ->whereNotNull('final_score')
        ->selectRaw('patient_id, AVG(final_score) as average')
        ->groupBy('patient_id')
        ->pluck('average', 'patient_id');

    // Alumnos distintos que han entregado: con intentos repetidos de antes
    // (un solo intento desde B-30), submitted_count cuenta intentos
    $delivered = \App\Models\TestAttempt::whereIn('patient_id', $examPatients->pluck('id'))
        ->whereNotNull('submitted_at')
        ->selectRaw('patient_id, COUNT(DISTINCT user_id) as students')
        ->groupBy('patient_id')
        ->pluck('students', 'patient_id');

    // Matriculados por asignatura (B-45)
    $enrolled = \App\Models\Subject::whereIn('id', $examPatients->pluck('subject_id')->filter()->unique())
        ->withCount('students')
        ->pluck('students_count', 'id');

    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];
    $groups = $examPatients
        ->groupBy(fn ($patient) => $patient->subject_id ?? 0)
        ->map(fn ($items, $subjectId) => [
            'name'     => $items->first()->subject?->name ?? 'Sin asignatura',
            'fill'     => $subjectId ? $fills[($subjectId - 1) % count($fills)] : 'lavender',
            'pending'  => $items->sum('pending_grading'),
            'patients' => $items->sortBy('case_title', SORT_NATURAL | SORT_FLAG_CASE)->values(),
        ])
        ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
        ->values();

    $number = fn ($value) => rtrim(rtrim(number_format((float) $value, 2, ',', '.'), '0'), ',');
    $count = fn (int $n, string $one, string $many) => $n . ' ' . ($n === 1 ? $one : $many);
@endphp

<x-layouts.app>
    <x-slot:title>Resultados</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-results.css') }}">
    </x-slot:styles>

    <div class="teacher-results" data-teacher-results>

        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Resultados']]" />

        <div class="teacher-results__intro">
            <h1 class="teacher-results__title" data-panel-title data-reveal>Resultados</h1>
        </div>

        @forelse ($groups as $group)
            <details class="disclosure disclosure--{{ $group['fill'] }} subject">
                <summary class="disclosure__summary subject__summary">
                    <h2 class="subject__name">{{ $group['name'] }}</h2>
                    <span class="subject__meta">
                        {{ $count($group['patients']->count(), 'paciente', 'pacientes') }}
                        @if ($group['pending']) · {{ $group['pending'] }} por corregir @endif
                    </span>
                    <x-ui.icon name="chevron-down" class="disclosure__chevron subject__chevron" />
                </summary>
                <div class="disclosure__body subject__body">
                    <ul class="item-list">
                        @foreach ($group['patients'] as $patient)
                            @php
                                $average = $grades[$patient->id] ?? null;
                                $total = $enrolled[$patient->subject_id] ?? 0;
                                [$status, $badge] = match (true) {
                                    $patient->submitted_count === 0 => ['Sin entregas', ''],
                                    $patient->pending_grading > 0   => ['Por corregir (' . $patient->pending_grading . ')', 'warning'],
                                    (bool) $patient->results_published => ['Publicado', 'success'],
                                    default                         => ['Listo para publicar', 'action'],
                                };
                            @endphp
                            <li class="item-row results-row" data-disclosure-item>
                                <span class="item-row__score" aria-hidden="true">{{ $average !== null ? $number($average) : '—' }}</span>
                                <span class="item-row__text">
                                    <span class="item-row__name">{{ $patient->case_title }}</span>
                                    <span class="item-row__meta">
                                        {{ $delivered[$patient->id] ?? 0 }} de {{ $count($total, 'alumno', 'alumnos') }} han entregado
                                        · <span class="sr-only">Nota media: </span>{{ $average !== null ? 'media ' . $number($average) : 'sin notas aún' }}
                                    </span>
                                </span>
                                <span class="badge badge--tag {{ $badge ? 'badge--' . $badge : '' }} results-row__status">
                                    <span class="badge__text">{{ $status }}</span>
                                </span>
                                <a class="btn btn--ghost btn--sm item-row__action" href="{{ route('teacher.results.patient', $patient) }}" data-transition-title="{{ $patient->case_title }}">
                                    Ver resultados<span class="sr-only"> de {{ $patient->case_title }}</span>
                                </a>
                            </li>
                        @endforeach
                    </ul>
                </div>
            </details>
        @empty
            <div class="empty-state">
                <p class="empty-state__title">Todavía no tienes pacientes</p>
                <p>Cuando crees uno y tus alumnos hagan la consulta, aquí verás sus notas.</p>
            </div>
        @endforelse
    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-results.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
