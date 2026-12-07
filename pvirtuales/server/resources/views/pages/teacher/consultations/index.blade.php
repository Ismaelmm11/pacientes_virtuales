{{--
|--------------------------------------------------------------------------
| Por corregir — TeacherFollowupController@consultations
|--------------------------------------------------------------------------
|
| Bandeja de cuestionarios con preguntas abiertas (plan aprobado por
| Ismael, 30/11). Como "Mis pacientes": título que sube por palabras,
| migas y, en dos pestañas:
|
|   Por corregir   enviados con abiertas y sin nota final, agrupados por
|                  asignatura (desplegable con su color) → paciente; el
|                  más antiguo primero. Cada alumno con "Corregir"
|   Corregidos     con abiertas y ya con nota, agrupados igual (Ismael,
|                  30/11), con las asignaturas cerradas; dentro de cada
|                  paciente, por fecha de entrega (no se guarda cuándo se
|                  corrigió, B-41). Cada uno con su nota y "Revisar"
|
| El controlador manda todos los intentos paginados ($attempts) y unos
| contadores que esta pantalla no usa: la vista consulta ella misma los
| pendientes y los corregidos (B-40).
|
| Comportamiento en js/pages/teacher-inbox.js; estilos en
| 05-pages/teacher-inbox.css, 04-components/patient-list.css (las
| asignaturas) y 04-components/tabs.css.
|
--}}
@php
    $patientIds = \App\Models\Patient::where('created_by_user_id', auth()->id())->pluck('id');
    $openType = \App\Models\Question::TYPE_OPEN_ENDED;

    $base = fn () => \App\Models\TestAttempt::with(['patient.subject', 'user', 'answers.question'])
        ->whereIn('patient_id', $patientIds)
        ->whereNotNull('submitted_at')
        ->whereHas('answers.question', fn ($query) => $query->where('question_type', $openType));

    $pending = $base()->whereNull('final_score')->orderBy('submitted_at')->get();
    $graded = $base()->whereNotNull('final_score')->orderByDesc('submitted_at')->get();

    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];

    // Asignatura → paciente → intentos
    $group = fn ($attempts) => $attempts
        ->groupBy(fn ($attempt) => $attempt->patient->subject_id ?? 0)
        ->map(fn ($bySubject, $subjectId) => [
            'name'     => $bySubject->first()->patient->subject?->name ?? 'Sin asignatura',
            'fill'     => $subjectId ? $fills[($subjectId - 1) % count($fills)] : 'lavender',
            'count'    => $bySubject->count(),
            'patients' => $bySubject->groupBy('patient_id')->map(fn ($byPatient) => [
                'patient'  => $byPatient->first()->patient,
                'attempts' => $byPatient->values(),
            ])->values(),
        ])
        ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
        ->values();

    $pendingGroups = $group($pending);
    $gradedGroups = $group($graded);
    $count = fn (int $n, string $one, string $many) => $n . ' ' . ($n === 1 ? $one : $many);
    $number = fn ($value) => rtrim(rtrim(number_format((float) $value, 2, ',', '.'), '0'), ',');
@endphp

<x-layouts.app>
    <x-slot:title>Por corregir</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-inbox.css') }}">
    </x-slot:styles>

    <div class="teacher-inbox" data-teacher-inbox>

        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Por corregir']]" />

        <div class="teacher-inbox__intro">
            <h1 class="teacher-inbox__title" data-panel-title data-reveal>Por corregir</h1>
        </div>

        <div class="tabs" role="tablist" aria-label="Cuestionarios" data-tabs hidden>
            <button class="tabs__tab" type="button" role="tab" id="tab-pendientes" aria-controls="pendientes" aria-selected="true" data-tab="pendientes">
                <x-ui.icon name="clipboard-check" />
                Por corregir <span class="tabs__count">{{ $pending->count() }}</span>
            </button>
            <button class="tabs__tab" type="button" role="tab" id="tab-corregidos" aria-controls="corregidos" aria-selected="false" tabindex="-1" data-tab="corregidos">
                <x-ui.icon name="circle-check" />
                Corregidos <span class="tabs__count">{{ $graded->count() }}</span>
            </button>
        </div>

        <div class="teacher-inbox__panels" data-panels>

            {{-- ============================ POR CORREGIR ============================ --}}
            <section class="teacher-inbox__panel" id="pendientes" aria-labelledby="pendientes-title" data-panel="pendientes">
                <h2 class="teacher-inbox__heading tabs-panel__title" id="pendientes-title">Por corregir</h2>

                @forelse ($pendingGroups as $subject)
                    <details class="disclosure disclosure--{{ $subject['fill'] }} subject" open>
                        <summary class="disclosure__summary subject__summary">
                            <h3 class="subject__name">{{ $subject['name'] }}</h3>
                            <span class="subject__meta">{{ $count($subject['count'], 'por corregir', 'por corregir') }}</span>
                            <x-ui.icon name="chevron-down" class="disclosure__chevron subject__chevron" />
                        </summary>
                        <div class="disclosure__body subject__body">
                            @foreach ($subject['patients'] as $group)
                                <div class="item-group" data-disclosure-item>
                                    <h4 class="item-group__title">{{ $group['patient']->case_title }}</h4>
                                    <ul class="item-list">
                                        @foreach ($group['attempts'] as $attempt)
                                            @php
                                                $open = $attempt->answers->filter(fn ($answer) => $answer->question?->question_type === $openType);
                                                // Una por pregunta: si hay copias antiguas (B-23), la última
                                                $left = $open->sortBy('id')->groupBy('question_id')->map->last()->whereNull('score')->count();
                                                $name = $attempt->user?->full_name ?: 'Alumno';
                                            @endphp
                                            <li class="item-row">
                                                <span class="avatar avatar--sm avatar--round item-row__avatar" aria-hidden="true">{{ collect(preg_split('/\s+/u', $name))->filter()->take(2)->map(fn ($w) => mb_strtoupper(mb_substr($w, 0, 1)))->implode('') }}</span>
                                                <span class="item-row__text">
                                                    <span class="item-row__name">{{ $name }}</span>
                                                    <span class="item-row__meta">
                                                        Entregado {{ $attempt->submitted_at->locale('es')->diffForHumans() }} · {{ $left ? $count($left, 'abierta sin nota', 'abiertas sin nota') : 'falta cerrar la nota' }}
                                                    </span>
                                                </span>
                                                <a class="btn btn--primary btn--sm item-row__action" href="{{ route('teacher.results.show', $attempt) }}" data-transition-title="Corregir">
                                                    Corregir<span class="sr-only"> a {{ $name }}</span>
                                                </a>
                                            </li>
                                        @endforeach
                                    </ul>
                                </div>
                            @endforeach
                        </div>
                    </details>
                @empty
                    <div class="empty-state">
                        <x-ui.icon name="circle-check" class="empty-state__icon" />
                        <p class="empty-state__title">Todo al día</p>
                        <p>No queda ningún cuestionario por corregir.</p>
                    </div>
                @endforelse
            </section>

            {{-- ============================ CORREGIDOS ============================ --}}
            <section class="teacher-inbox__panel" id="corregidos" aria-labelledby="corregidos-title" data-panel="corregidos">
                <h2 class="teacher-inbox__heading tabs-panel__title" id="corregidos-title">Corregidos</h2>

                @if ($graded->isEmpty())
                    <div class="empty-state">
                        <p>Todavía no has corregido ningún cuestionario con preguntas abiertas.</p>
                    </div>
                @else
                    <p class="teacher-inbox__help">Dentro de cada paciente, los entregados más recientemente primero. Puedes cambiar una nota con "Revisar".</p>
                    @foreach ($gradedGroups as $subject)
                        <details class="disclosure disclosure--{{ $subject['fill'] }} subject">
                            <summary class="disclosure__summary subject__summary">
                                <h3 class="subject__name">{{ $subject['name'] }}</h3>
                                <span class="subject__meta">{{ $count($subject['count'], 'corregido', 'corregidos') }}</span>
                                <x-ui.icon name="chevron-down" class="disclosure__chevron subject__chevron" />
                            </summary>
                            <div class="disclosure__body subject__body">
                                @foreach ($subject['patients'] as $group)
                                    <div class="item-group" data-disclosure-item>
                                        <h4 class="item-group__title">{{ $group['patient']->case_title }}</h4>
                                        <ul class="item-list">
                                            @foreach ($group['attempts'] as $attempt)
                                                @php $name = $attempt->user?->full_name ?: 'Alumno'; @endphp
                                                <li class="item-row">
                                                    <span class="item-row__score" aria-hidden="true">{{ $number($attempt->final_score) }}</span>
                                                    <span class="item-row__text">
                                                        <span class="item-row__name">{{ $name }}</span>
                                                        <span class="item-row__meta">
                                                            <span class="sr-only">Nota {{ $number($attempt->final_score) }} de 10 · </span>Entregado {{ $attempt->submitted_at->locale('es')->diffForHumans() }}
                                                        </span>
                                                    </span>
                                                    <a class="btn btn--ghost btn--sm item-row__action" href="{{ route('teacher.results.show', $attempt) }}" data-transition-title="Revisar corrección">
                                                        Revisar<span class="sr-only"> a {{ $name }}</span>
                                                    </a>
                                                </li>
                                            @endforeach
                                        </ul>
                                    </div>
                                @endforeach
                            </div>
                        </details>
                    @endforeach
                @endif
            </section>
        </div>
    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-inbox.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
