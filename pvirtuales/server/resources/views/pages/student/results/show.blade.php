{{--
|--------------------------------------------------------------------------
| Resultado del alumno — StudentDashboardController@showResult
|--------------------------------------------------------------------------
|
| Se abre con "Ver resultado" desde el panel, cuando el profesor ha
| publicado los resultados (si no, el servidor da 403).
|
|   Arriba     "RESULTADO", el título del caso y "← Mis pacientes"
|   Resumen    la nota en grande y tres datos: aciertos, duración y mensajes
|   Respuestas una tarjeta por pregunta con su insignia (Correcta,
|              Incorrecta, Sin responder, Pendiente…), las opciones con
|              "Tu respuesta" y "Correcta" marcadas con icono y texto, y el
|              comentario del profesor en un cuadro del color de la
|              asignatura (solo si lo hay)
|   Consulta   la conversación, en un desplegable cerrado
|
| Decisiones de Ismael (25/11):
|   - Respuestas repetidas a una pregunta (error antiguo, B-23): solo la última.
|   - Preguntas sin responder: también salen, con la respuesta correcta
|     marcada; si es abierta, con el campo vacío.
|
| Preguntas sin responder: el servidor no guarda cuáles salieron en el
| cuestionario. Si el paciente pone todas sus preguntas (lo normal), son
| todas las del paciente. Si elige unas cuantas al azar
| (randomize_questions + questions_per_test), no se puede saber: solo se
| muestran las respondidas (PENDIENTES.md, B-24).
|
| Datos: $attempt (con patient.subject y answers.question), $durationMinutes,
| $studentMessages. $correctCount y $totalAnswered NO se usan: cuentan las
| respuestas repetidas; aquí se recalculan.
|
| Estilos en css/05-pages/result.css; los mensajes son el componente
| 04-components/message.css.
|
--}}
@use('App\Models\Question')

@php
    $patient = $attempt->patient;

    // Color de la asignatura: el mismo que en el panel del alumno
    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];
    $fill = $patient->subject ? $fills[($patient->subject->id - 1) % count($fills)] : 'lavender';

    $number = fn ($value) => number_format((float) $value, 2, ',', '.');

    // Las filas (pregunta, respuesta, estado, opciones): compartidas con la
    // corrección del profesor
    $rows = (require resource_path('views/support/result-rows.php'))($attempt);

    $statuses = [
        'correct'    => ['label' => 'Correcta',      'badge' => 'success'],
        'incorrect'  => ['label' => 'Incorrecta',    'badge' => 'danger'],
        'unanswered' => ['label' => 'Sin responder', 'badge' => 'neutral'],
        'pending'    => ['label' => 'Pendiente',     'badge' => 'warning'],
        'low'        => ['label' => 'Insuficiente',  'badge' => 'danger'],
        'enough'     => ['label' => 'Suficiente',    'badge' => 'warning'],
    ];

    $total = $rows->count();
    $correctCount = $rows->where('status', 'correct')->count();

    $transcript = collect($attempt->interview_transcript ?? [])
        ->filter(fn ($message) => in_array($message['role'] ?? null, ['user', 'assistant'], true))
        ->values();
    $patientName = $patient->identity?->patient_name ?: $patient->case_title;
@endphp

<x-layouts.app>
    <x-slot:title>Resultado · {{ $patient->case_title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/result.css') }}">
    </x-slot:styles>

    <div class="result result--{{ $fill }}">

        <x-ui.breadcrumbs :items="[['label' => 'Mis pacientes', 'href' => route('student.dashboard')], ['label' => 'Resultado de «' . $patient->case_title . '»']]" />

        <div class="result__intro">
            <p class="result__kicker">Resultado</p>
            <h1 class="result__title">{{ $patient->case_title }}</h1>
        </div>

        {{-- Resumen --}}
        <section class="result-summary" aria-labelledby="result-summary-title">
            <h2 class="sr-only" id="result-summary-title">Resumen</h2>
            <div class="result-summary__score">
                <p class="result-summary__label">Nota final</p>
                <p class="result-summary__value">
                    @if ($attempt->final_score !== null)
                        {{ $number($attempt->final_score) }}<span class="result-summary__max"> / 10</span>
                    @else
                        Pendiente
                    @endif
                </p>
            </div>
            <dl class="result-summary__stats">
                <div>
                    <dt>Aciertos</dt>
                    <dd>{{ $correctCount }} de {{ $total }}</dd>
                </div>
                <div>
                    <dt>Duración</dt>
                    <dd>{{ $durationMinutes !== null ? $durationMinutes . ' min' : '—' }}</dd>
                </div>
                <div>
                    <dt>Mensajes</dt>
                    <dd>{{ $studentMessages }}</dd>
                </div>
            </dl>
        </section>

        {{-- Respuestas --}}
        <section class="result__section" aria-labelledby="result-answers-title">
            <h2 class="result__heading" id="result-answers-title">Tus respuestas</h2>

            @forelse ($rows as $index => $row)
                @php
                    $state = $statuses[$row['status']];
                    $answer = $row['answer'];
                    $question = $row['question'];
                @endphp
                <article class="result-question" aria-labelledby="result-q{{ $question->id }}">
                    <div class="result-question__head">
                        <p class="result-question__count">Pregunta {{ $index + 1 }}</p>
                        <span class="badge badge--tag badge--{{ $state['badge'] }}">
                            <span class="badge__text">{{ $state['label'] }}</span>
                        </span>
                    </div>
                    <h3 class="result-question__text" id="result-q{{ $question->id }}">{{ $question->question_text }}</h3>

                    @if ($row['type'] === Question::TYPE_OPEN_ENDED)
                        <div class="result-open">
                            <p class="result-open__label">Tu respuesta</p>
                            <p class="result-open__text {{ blank($answer?->given_answer) ? 'result-open__text--empty' : '' }}">{{ $answer?->given_answer }}@if (blank($answer?->given_answer))<span class="sr-only">Sin responder</span>@endif</p>
                            @if ($answer && $answer->score !== null)
                                <p class="result-open__score">
                                    Puntos: <strong>{{ $number($answer->score) }}</strong>
                                    @if ((float) $question->points > 0) de {{ $number($question->points) }} @endif
                                </p>
                            @endif
                        </div>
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
                                                Tu respuesta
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

                    {{-- Comentario del profesor: solo si lo hay --}}
                    @if (filled($answer?->feedback))
                        <div class="result-comment">
                            <p class="result-comment__label">Comentario del profesor</p>
                            <p class="result-comment__text">{{ $answer->feedback }}</p>
                        </div>
                    @endif
                </article>
            @empty
                <p class="result__empty">Este cuestionario no tiene respuestas registradas.</p>
            @endforelse
        </section>

        {{-- La consulta --}}
        <section class="result__section" aria-labelledby="result-transcript-title">
            <h2 class="result__heading" id="result-transcript-title">La consulta</h2>

            <details class="disclosure result-transcript">
                <summary class="disclosure__summary result-transcript__summary">
                    <span>Ver la conversación con {{ $patientName }}</span>
                    <span class="result-transcript__count">{{ $transcript->count() }} {{ $transcript->count() === 1 ? 'mensaje' : 'mensajes' }}</span>
                    <x-ui.icon name="chevron-down" class="disclosure__chevron" />
                </summary>
                <div class="disclosure__body">
                    <x-result.transcript :attempt="$attempt" :patient-name="$patientName" class="result-transcript__list" />
                </div>
            </details>
        </section>
    </div>
</x-layouts.app>
