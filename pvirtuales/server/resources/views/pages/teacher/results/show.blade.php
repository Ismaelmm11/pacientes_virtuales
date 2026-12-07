{{--
|--------------------------------------------------------------------------
| Corregir un intento — TeacherFollowupController@showResult
|--------------------------------------------------------------------------
|
| Plan aprobado por Ismael (30/11):
|
|   Arriba        migas, el alumno, el caso y unos datos (entregado,
|                 duración, mensajes); una barra con la nota final ("pendiente"
|                 mientras quede alguna abierta) y, si se llegó a corregir un
|                 pendiente, "Siguiente por corregir" al acabar
|   Ordenador     dos columnas: la conversación a la izquierda, con su
|                 propio scroll, y las respuestas a la derecha
|   Móvil         dos pestañas: Respuestas / Conversación
|   Respuestas    las autocorregidas, compactas (lo que marcó y si
|                 acertó); las abiertas con su respuesta, un deslizador de
|                 0 a la nota máxima en 10 pasos (idea de Ismael) y el
|                 comentario para el alumno ("Comentario del profesor" en
|                 su resultado). Antes de tocarlo pone "Sin corregir"
|   Guardar       cada pregunta se guarda sola (POST
|                 teacher.results.grade-answer, JSON): la nota al soltar
|                 el deslizador y el comentario al dejar de escribir. El
|                 comentario va siempre con la nota (el servidor pondría
|                 un 0 si llegara solo)
|
| Las filas de respuestas, compartidas con el resultado del alumno
| (views/support/result-rows.php) y su conversación (<x-result.transcript>).
| El siguiente pendiente lo busca la vista (B-40).
|
| Comportamiento en js/pages/teacher-grade.js; estilos en
| 05-pages/teacher-grade.css, sobre los de 05-pages/result.css.
|
--}}
@use('App\Models\Question')

@php
    $attempt->loadMissing(['patient.questions', 'patient.identity', 'patient.subject', 'user', 'answers.question']);
    $patient = $attempt->patient;
    $student = $attempt->user?->full_name ?: 'Alumno';
    $patientName = $patient->identity?->patient_name ?: $patient->case_title;

    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];
    $fill = $patient->subject ? $fills[($patient->subject->id - 1) % count($fills)] : 'lavender';

    $rows = (require resource_path('views/support/result-rows.php'))($attempt);

    // Una pantalla, dos entradas (MAPA-NAVEGACION): desde Por corregir o
    // desde los resultados del paciente (?desde=resultados). Cambian las
    // migas, y desde Resultados no hay "Siguiente por corregir"
    $fromResults = request()->query('desde') === 'resultados';
    $crumbs = $fromResults
        ? [
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Resultados', 'href' => route('teacher.results.index')],
            ['label' => $patient->case_title, 'href' => route('teacher.results.patient', $patient)],
            ['label' => $student],
        ]
        : [
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Por corregir', 'href' => route('teacher.consultations.index')],
            ['label' => $student . ' · «' . $patient->case_title . '»'],
        ];

    // El siguiente por corregir: el pendiente más antiguo que no sea este (B-40)
    $next = \App\Models\TestAttempt::whereIn('patient_id', \App\Models\Patient::where('created_by_user_id', auth()->id())->pluck('id'))
        ->whereNotNull('submitted_at')
        ->whereNull('final_score')
        ->where('id', '!=', $attempt->id)
        ->whereHas('answers.question', fn ($query) => $query->where('question_type', Question::TYPE_OPEN_ENDED))
        ->orderBy('submitted_at')
        ->first();

    $statuses = [
        'correct'    => ['label' => 'Correcta',      'badge' => 'success'],
        'incorrect'  => ['label' => 'Incorrecta',    'badge' => 'danger'],
        'unanswered' => ['label' => 'Sin responder', 'badge' => 'neutral'],
        'pending'    => ['label' => 'Sin corregir',  'badge' => 'warning'],
        'low'        => ['label' => 'Insuficiente',  'badge' => 'danger'],
        'enough'     => ['label' => 'Suficiente',    'badge' => 'warning'],
    ];

    $number = fn ($value) => rtrim(rtrim(number_format((float) $value, 2, ',', '.'), '0'), ',');
    $count = fn (int $n, string $one, string $many) => $n . ' ' . ($n === 1 ? $one : $many);

    // Duración legible. Desde que se abrió la consulta hasta que se envió el
    // cuestionario: si se dejó a medias y se volvió otro día, son días
    $duration = match (true) {
        $durationMinutes === null => '—',
        $durationMinutes < 60     => $durationMinutes . ' min',
        $durationMinutes < 1440   => intdiv($durationMinutes, 60) . ' h ' . ($durationMinutes % 60 ? ($durationMinutes % 60) . ' min' : ''),
        default                   => 'más de un día',
    };
@endphp

<x-layouts.app>
    <x-slot:title>Corregir · {{ $student }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/result.css') }}">
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-grade.css') }}">
    </x-slot:styles>

    <div class="grading result--{{ $fill }}" data-grading data-statuses='@json($statuses)'>

        <x-ui.breadcrumbs :items="$crumbs" />

        <div class="grading__intro">
            <p class="grading__kicker">Corrección</p>
            <h1 class="grading__title">{{ $student }}</h1>
            <p class="grading__case">
                «{{ $patient->case_title }}»@if ($patient->subject) · {{ $patient->subject->name }}@endif
            </p>
            <p class="grading__facts">
                Entregado {{ $attempt->submitted_at?->locale('es')->diffForHumans() ?? '—' }}
                · Consulta: {{ trim($duration) }}
                · {{ $count($studentMessages, 'mensaje', 'mensajes') }}
            </p>
        </div>

        {{-- La nota final (o "pendiente") y, si se llegó a corregir un
             pendiente, "Siguiente por corregir" al acabar. Revisando uno ya
             corregido no hay siguiente (Ismael, 30/11) --}}
        <section class="grading-bar card card--relief" aria-label="Nota del intento" data-grading-bar>
            <p class="grading-bar__final" aria-live="polite">
                Nota final:
                <strong data-final-score>{{ $attempt->final_score !== null ? $number($attempt->final_score) : 'pendiente' }}</strong><span data-final-max @if ($attempt->final_score === null) hidden @endif> / 10</span>
            </p>
            @if ($attempt->final_score === null && ! $fromResults)
                <div class="grading-bar__next" data-next hidden>
                    @if ($next)
                        <a class="btn btn--primary" href="{{ route('teacher.results.show', $next) }}" data-transition-title="Corregir">
                            Siguiente por corregir
                            <x-ui.icon name="arrow-right" />
                        </a>
                    @else
                        <a class="btn btn--primary" href="{{ route('teacher.consultations.index') }}">
                            No queda nada: volver a Por corregir
                        </a>
                    @endif
                </div>
            @endif
        </section>

        {{-- Móvil: pestañas. Ordenador: dos columnas (las activa el JS) --}}
        <div class="tabs grading__tabs" role="tablist" aria-label="Corrección" data-tabs hidden>
            <button class="tabs__tab" type="button" role="tab" id="tab-respuestas" aria-controls="respuestas" aria-selected="true" data-tab="respuestas">
                <x-ui.icon name="clipboard-check" />
                Respuestas
            </button>
            <button class="tabs__tab" type="button" role="tab" id="tab-conversacion" aria-controls="conversacion" aria-selected="false" tabindex="-1" data-tab="conversacion">
                <x-ui.icon name="message-circle" />
                Conversación
            </button>
        </div>

        <div class="grading__columns" data-panels>

            {{-- ======================= CONVERSACIÓN ======================= --}}
            <section class="grading__transcript" id="conversacion" aria-labelledby="conversacion-title" data-panel="conversacion">
                <h2 class="grading__heading tabs-panel__title" id="conversacion-title">La consulta</h2>
                <div class="grading__transcript-scroll" tabindex="0" role="region" aria-label="Conversación con {{ $patientName }}">
                    <x-result.transcript :attempt="$attempt" :patient-name="$patientName" :student-label="$student" />
                </div>
            </section>

            {{-- ======================= RESPUESTAS ======================= --}}
            <section class="grading__answers" id="respuestas" aria-labelledby="respuestas-title" data-panel="respuestas">
                <h2 class="grading__heading tabs-panel__title" id="respuestas-title">Respuestas</h2>

                @forelse ($rows as $index => $row)
                    @php
                        $state = $statuses[$row['status']];
                        $answer = $row['answer'];
                        $question = $row['question'];
                        $open = $row['type'] === Question::TYPE_OPEN_ENDED;
                        $max = (float) ($question->points ?: 0);
                    @endphp
                    <article @class(['result-question', 'grading-question', 'grading-question--auto' => ! $open]) aria-labelledby="q{{ $question->id }}">
                        <div class="result-question__head">
                            <p class="result-question__count">Pregunta {{ $index + 1 }}{{ $open ? ' · abierta' : '' }}</p>
                            <span class="badge badge--tag badge--{{ $state['badge'] }}" data-grade-badge>
                                <span class="badge__text">{{ $state['label'] }}</span>
                            </span>
                        </div>
                        <h3 class="result-question__text" id="q{{ $question->id }}">{{ $question->question_text }}</h3>

                        @if ($open)
                            <div class="result-open">
                                <p class="result-open__label">Su respuesta</p>
                                <p class="result-open__text {{ blank($answer?->given_answer) ? 'result-open__text--empty' : '' }}">{{ $answer?->given_answer }}@if (blank($answer?->given_answer))<span class="sr-only">Sin responder</span>@endif</p>
                            </div>

                            @if ($answer)
                                @php
                                    $graded = $answer->score !== null;
                                    $step = $graded && $max > 0 ? (int) round(((float) $answer->score / $max) * 10) : 0;
                                    $id = "grade-{$answer->id}";
                                    // Copias antiguas de esta respuesta (B-23): reciben la misma
                                    // nota; si no, el servidor no daría nunca la nota final
                                    $copies = $attempt->answers
                                        ->where('question_id', $question->id)
                                        ->where('id', '!=', $answer->id)
                                        ->map(fn ($copy) => route('teacher.results.grade-answer', [$attempt, $copy]))
                                        ->values();
                                @endphp
                                <div
                                    class="grade"
                                    data-grade
                                    data-url="{{ route('teacher.results.grade-answer', [$attempt, $answer]) }}"
                                    data-max="{{ $max }}"
                                    @if ($copies->isNotEmpty()) data-copies='@json($copies)' @endif
                                    @if ($graded) data-graded @endif
                                >
                                    <div class="grade__head">
                                        <label class="grade__label" for="{{ $id }}">Nota de esta pregunta</label>
                                        <output class="grade__value" for="{{ $id }}" data-grade-output>
                                            @if ($graded)
                                                {{ $number($answer->score) }} / {{ $number($max) }}
                                            @else
                                                Sin corregir
                                            @endif
                                        </output>
                                    </div>
                                    <input
                                        class="grade__slider"
                                        type="range"
                                        id="{{ $id }}"
                                        min="0"
                                        max="10"
                                        step="1"
                                        value="{{ $step }}"
                                        aria-valuetext="{{ $graded ? $number($answer->score) . ' de ' . $number($max) : 'Sin corregir' }}"
                                        data-grade-slider
                                    >
                                    <div class="grade__ends" aria-hidden="true">
                                        <span>0</span>
                                        <span>{{ $number($max / 2) }}</span>
                                        <span>{{ $number($max) }}</span>
                                    </div>

                                    <div class="field grade__comment">
                                        <label class="field__label" for="{{ $id }}-comment">
                                            Comentario para el alumno <span class="field__optional">(opcional)</span>
                                        </label>
                                        <textarea class="textarea" id="{{ $id }}-comment" rows="2" maxlength="2000" aria-describedby="{{ $id }}-comment-hint" data-grade-comment>{{ $answer->feedback }}</textarea>
                                        <p class="field__hint" id="{{ $id }}-comment-hint">Lo verá en su resultado, debajo de la pregunta.</p>
                                    </div>

                                    <p class="grade__status" role="status" data-grade-status></p>
                                </div>
                            @else
                                <p class="grading-question__note">No envió respuesta: no hay nada que corregir.</p>
                            @endif
                        @else
                            <ul class="result-choices">
                                @foreach ($row['choices'] as $choice)
                                    <li @class([
                                        'result-choice',
                                        'result-choice--correct' => $choice['correct'],
                                        'result-choice--wrong'   => $choice['mine'] && ! $choice['correct'],
                                    ])>
                                        <span class="result-choice__letter" aria-hidden="true">{{ $choice['letter'] }}</span>
                                        <span class="result-choice__text">{{ $choice['text'] }}</span>
                                        <span class="result-choice__tags">
                                            @if ($choice['mine'])
                                                <span class="result-tag result-tag--mine">
                                                    <x-ui.icon :name="$choice['correct'] ? 'circle-check' : 'circle-x'" />
                                                    Su respuesta
                                                </span>
                                            @endif
                                            @if ($choice['correct'])
                                                <span class="result-tag result-tag--correct">
                                                    <x-ui.icon name="circle-check" />
                                                    Correcta
                                                </span>
                                            @endif
                                        </span>
                                    </li>
                                @endforeach
                            </ul>
                        @endif
                    </article>
                @empty
                    <p class="result__empty">Este cuestionario no tiene respuestas registradas.</p>
                @endforelse
            </section>
        </div>
    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-grade.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
