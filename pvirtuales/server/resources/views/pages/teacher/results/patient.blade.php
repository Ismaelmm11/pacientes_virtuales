{{--
|--------------------------------------------------------------------------
| Resultados de un paciente — TeacherFollowupController@showPatientResults
|--------------------------------------------------------------------------
|
| Plan aprobado por Ismael (30/11):
|
|   Arriba        migas, el caso, cuatro cifras (entregas, nota media,
|                 aprobados, duración media) y Publicar / Despublicar
|                 resultados, con confirmación. Publicar también CIERRA el
|                 paciente (D-06) y el servidor no deja publicar con algo
|                 por corregir: el botón lo avisa antes
|   Pestañas      Notas (cada alumno con su nota y Revisar o Corregir) ·
|                 Sin entregar · Estadísticas
|   Estadísticas  distribución de notas, aciertos por pregunta, nota por
|                 alumno, y mensajes y tiempo frente a nota. Propias, sin
|                 librería (<x-chart.*>), con sus datos en tabla. Se ven
|                 siempre, aunque no se haya publicado (B-44): la vista las
|                 calcula con los intentos
|
| Datos: $patient, $attempts (enviados, con user y answers.question,
| +duration_minutes, +student_messages), $studentsWithoutSubmission,
| $enrolledCount, $submittedCount. Las medias, aprobados y gráficos se
| calculan aquí (el servidor los da vacíos sin publicar).
|
| Comportamiento en js/pages/teacher-results.js; estilos en
| 05-pages/teacher-results.css y 04-components/chart.css.
|
--}}
@use('App\Models\Question')

@php
    $number = fn ($value) => rtrim(rtrim(number_format((float) $value, 2, ',', '.'), '0'), ',');
    $count = fn (int $n, string $one, string $many) => $n . ' ' . ($n === 1 ? $one : $many);
    $initials = fn (string $name) => collect(preg_split('/\s+/u', $name))->filter()->take(2)->map(fn ($w) => mb_strtoupper(mb_substr($w, 0, 1)))->implode('');

    $graded = $attempts->filter(fn ($attempt) => $attempt->final_score !== null)->values();
    $pendingCount = $attempts->count() - $graded->count();
    $average = $graded->isNotEmpty() ? $graded->avg(fn ($attempt) => (float) $attempt->final_score) : null;
    $passed = $graded->filter(fn ($attempt) => (float) $attempt->final_score >= 5)->count();

    // Duración media sin las consultas abiertas un día y enviadas otro
    $durations = $attempts->pluck('duration_minutes')->filter(fn ($minutes) => $minutes !== null && $minutes <= 180);
    $avgMinutes = $durations->isNotEmpty() ? (int) round($durations->avg()) : null;
    $longOnes = $attempts->filter(fn ($attempt) => $attempt->duration_minutes !== null && $attempt->duration_minutes > 180)->count();

    // --- Gráficos (B-44) ----------------------------------------------------

    // Distribución de notas en cinco tramos
    $bins = ['0 a 2' => 0, '2 a 4' => 0, '4 a 6' => 0, '6 a 8' => 0, '8 a 10' => 0];
    foreach ($graded as $attempt) {
        $score = (float) $attempt->final_score;
        $key = array_keys($bins)[min(4, (int) floor($score / 2))];
        $bins[$key]++;
    }
    // El valor, solo la cifra: con "alumnos" no cabría tras la barra
    $distribution = collect($bins)->map(fn ($n, $label) => ['label' => $label, 'value' => $n, 'display' => (string) $n])->values()->all();

    // Aciertos por pregunta: una respuesta por pregunta y alumno (la última,
    // B-23); abiertas, acierto si pasa de la mitad de su nota y solo si ya
    // está corregida
    $byQuestion = [];
    foreach ($attempts as $attempt) {
        foreach ($attempt->answers->sortBy('id')->keyBy('question_id') as $answer) {
            $question = $answer->question;
            if (! $question) {
                continue;
            }
            $open = $question->question_type === Question::TYPE_OPEN_ENDED;
            if ($open && $answer->score === null) {
                continue;
            }
            $right = $open
                ? (float) $answer->score > ((float) ($question->points ?: 0)) / 2
                : (bool) $answer->is_correct;
            $byQuestion[$question->id] ??= ['question' => $question, 'answered' => 0, 'right' => 0];
            $byQuestion[$question->id]['answered']++;
            $byQuestion[$question->id]['right'] += $right ? 1 : 0;
        }
    }
    $questionOrder = $patient->questions->sortBy('created_at')->pluck('id')->flip();
    $hits = collect($byQuestion)
        ->map(function ($row) use ($questionOrder, $number) {
            $percent = $row['answered'] ? round($row['right'] / $row['answered'] * 100) : 0;
            $position = ($questionOrder[$row['question']->id] ?? 98) + 1;
            return [
                'label'   => 'P' . $position . ' · ' . \Illuminate\Support\Str::limit($row['question']->question_text, 70),
                'value'   => $percent,
                'display' => $percent . ' %',
            ];
        })
        ->sortBy('value')
        ->values()
        ->all();

    // Nota por alumno, de mayor a menor
    $byStudent = $graded
        ->sortByDesc(fn ($attempt) => (float) $attempt->final_score)
        ->map(fn ($attempt) => [
            'label'   => $attempt->user?->full_name ?: 'Alumno',
            'value'   => (float) $attempt->final_score,
            'display' => $number($attempt->final_score),
        ])->values()->all();

    // Mensajes y tiempo frente a nota
    $messagesPoints = $graded->map(fn ($attempt) => [
        'x' => $attempt->student_messages, 'y' => (float) $attempt->final_score,
        'label' => $attempt->user?->full_name ?: 'Alumno',
        'xDisplay' => (string) $attempt->student_messages, 'yDisplay' => $number($attempt->final_score),
    ])->values()->all();
    $timePoints = $graded->filter(fn ($attempt) => $attempt->duration_minutes !== null && $attempt->duration_minutes <= 180)
        ->map(fn ($attempt) => [
            'x' => $attempt->duration_minutes, 'y' => (float) $attempt->final_score,
            'label' => $attempt->user?->full_name ?: 'Alumno',
            'xDisplay' => (string) $attempt->duration_minutes, 'yDisplay' => $number($attempt->final_score),
        ])->values()->all();

    $notes = $attempts->sortBy(fn ($attempt) => mb_strtolower($attempt->user?->last_name . ' ' . $attempt->user?->first_name))->values();
    $missing = $studentsWithoutSubmission->sortBy(fn ($user) => mb_strtolower($user->last_name . ' ' . $user->first_name))->values();
    $published = (bool) $patient->results_published;
@endphp

<x-layouts.app>
    <x-slot:title>Resultados · {{ $patient->case_title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/04-components/chart.css') }}">
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-results.css') }}">
    </x-slot:styles>

    <div class="patient-results" data-patient-results>

        <x-ui.breadcrumbs :items="[
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Resultados', 'href' => route('teacher.results.index')],
            ['label' => $patient->case_title],
        ]" />

        <div class="patient-results__intro">
            <p class="patient-results__kicker">Resultados</p>
            <h1 class="patient-results__title">{{ $patient->case_title }}</h1>
            @if ($patient->subject)
                <p class="patient-results__subject">{{ $patient->subject->name }}</p>
            @endif
        </div>

        {{-- Cuatro cifras --}}
        <dl class="results-stats">
            <div class="results-stat">
                <dt>Entregas</dt>
                <dd>{{ $submittedCount }}<span class="results-stat__of"> de {{ $enrolledCount }}</span></dd>
            </div>
            <div class="results-stat">
                <dt>Nota media</dt>
                <dd>{{ $average !== null ? $number($average) : '—' }}</dd>
            </div>
            <div class="results-stat">
                <dt>Aprobados</dt>
                <dd>{{ $graded->isNotEmpty() ? $passed : '—' }}@if ($graded->isNotEmpty())<span class="results-stat__of"> de {{ $graded->count() }} {{ $graded->count() === 1 ? 'corregido' : 'corregidos' }}</span>@endif</dd>
            </div>
            <div class="results-stat">
                <dt>Duración media</dt>
                <dd>{{ $avgMinutes !== null ? $avgMinutes . ' min' : '—' }}</dd>
            </div>
        </dl>

        {{-- Publicar / despublicar --}}
        <section class="publish-card card card--relief {{ $published ? 'publish-card--done' : '' }}" aria-labelledby="publish-title">
            <div>
                <h2 class="publish-card__title" id="publish-title">
                    {{ $published ? 'Resultados publicados' : 'Resultados sin publicar' }}
                </h2>
                <p class="publish-card__text">
                    @if ($published)
                        Tus alumnos ven su nota. El paciente está cerrado: nadie más puede hacer la consulta.
                    @elseif ($attempts->isEmpty())
                        Todavía no ha entregado nadie.
                    @elseif ($pendingCount > 0)
                        {{ $pendingCount === 1 ? 'Queda 1 cuestionario' : "Quedan {$pendingCount} cuestionarios" }} por corregir antes de publicar.
                    @else
                        Todo está corregido. Al publicar, tus alumnos verán su nota.
                    @endif
                </p>
            </div>
            @if ($published)
                <form method="POST" action="{{ route('teacher.patients.unpublish-results', $patient) }}" data-publish="unpublish" data-case-title="{{ $patient->case_title }}">
                    @csrf
                    <button class="btn btn--ghost" type="submit">Despublicar</button>
                </form>
            @elseif ($pendingCount > 0)
                <a class="btn btn--primary" href="{{ route('teacher.consultations.index') }}">
                    <x-ui.icon name="clipboard-check" />
                    Ir a corregir
                </a>
            @elseif ($attempts->isNotEmpty())
                <form method="POST" action="{{ route('teacher.patients.publish-results', $patient) }}" data-publish="publish" data-case-title="{{ $patient->case_title }}">
                    @csrf
                    <button class="btn btn--primary" type="submit">
                        <x-ui.icon name="send" />
                        Publicar resultados
                    </button>
                </form>
            @endif
        </section>

        <div class="tabs tabs--three" role="tablist" aria-label="Resultados" data-tabs hidden>
            <button class="tabs__tab" type="button" role="tab" id="tab-notas" aria-controls="notas" aria-selected="true" data-tab="notas">
                <x-ui.icon name="clipboard-check" />
                Notas <span class="tabs__count">{{ $attempts->count() }}</span>
            </button>
            <button class="tabs__tab" type="button" role="tab" id="tab-sin-entregar" aria-controls="sin-entregar" aria-selected="false" tabindex="-1" data-tab="sin-entregar">
                <x-ui.icon name="users" />
                Sin entregar <span class="tabs__count">{{ $missing->count() }}</span>
            </button>
            <button class="tabs__tab" type="button" role="tab" id="tab-estadisticas" aria-controls="estadisticas" aria-selected="false" tabindex="-1" data-tab="estadisticas">
                <x-ui.icon name="chart-column" />
                Estadísticas
            </button>
        </div>

        <div class="patient-results__panels" data-panels>

            {{-- ============================ NOTAS ============================ --}}
            <section class="patient-results__panel" id="notas" aria-labelledby="notas-title" data-panel="notas">
                <h2 class="patient-results__heading tabs-panel__title" id="notas-title">Notas</h2>
                @if ($notes->isEmpty())
                    <div class="empty-state"><p>Todavía no ha entregado nadie.</p></div>
                @else
                    <ul class="item-list item-list--card">
                        @foreach ($notes as $attempt)
                            @php
                                $name = $attempt->user?->full_name ?: 'Alumno';
                                $done = $attempt->final_score !== null;
                            @endphp
                            <li class="item-row">
                                <span class="item-row__score" aria-hidden="true">{{ $done ? $number($attempt->final_score) : '—' }}</span>
                                <span class="item-row__text">
                                    <span class="item-row__name">{{ $name }}</span>
                                    <span class="item-row__meta">
                                        <span class="sr-only">{{ $done ? 'Nota ' . $number($attempt->final_score) . ' de 10 · ' : 'Sin nota · ' }}</span>Entregado {{ $attempt->submitted_at?->locale('es')->diffForHumans() }}
                                        · {{ $count($attempt->student_messages, 'mensaje', 'mensajes') }}
                                    </span>
                                </span>
                                @unless ($done)
                                    <span class="badge badge--tag badge--warning results-row__status"><span class="badge__text">Por corregir</span></span>
                                @endunless
                                <a class="btn {{ $done ? 'btn--ghost' : 'btn--primary' }} btn--sm item-row__action" href="{{ route('teacher.results.show', [$attempt, 'desde' => 'resultados']) }}" data-transition-title="{{ $done ? 'Revisar corrección' : 'Corregir' }}">
                                    {{ $done ? 'Revisar' : 'Corregir' }}<span class="sr-only"> a {{ $name }}</span>
                                </a>
                            </li>
                        @endforeach
                    </ul>
                @endif
            </section>

            {{-- ========================= SIN ENTREGAR ========================= --}}
            <section class="patient-results__panel" id="sin-entregar" aria-labelledby="sin-entregar-title" data-panel="sin-entregar">
                <h2 class="patient-results__heading tabs-panel__title" id="sin-entregar-title">Sin entregar</h2>
                @if ($missing->isEmpty())
                    <div class="empty-state"><p>{{ $enrolledCount ? 'Han entregado todos los alumnos de la asignatura.' : 'La asignatura no tiene alumnos.' }}</p></div>
                @else
                    <ul class="item-list item-list--card">
                        @foreach ($missing as $student)
                            @php $name = trim($student->full_name) ?: $student->email; @endphp
                            <li class="item-row">
                                <span class="avatar avatar--sm avatar--round item-row__avatar" aria-hidden="true">{{ $initials($name) }}</span>
                                <span class="item-row__text">
                                    <span class="item-row__name">{{ $name }}</span>
                                    <span class="item-row__meta">{{ $student->email }}</span>
                                </span>
                            </li>
                        @endforeach
                    </ul>
                @endif
            </section>

            {{-- ========================= ESTADÍSTICAS ========================= --}}
            <section class="patient-results__panel" id="estadisticas" aria-labelledby="estadisticas-title" data-panel="estadisticas">
                <h2 class="patient-results__heading tabs-panel__title" id="estadisticas-title">Estadísticas</h2>
                <p class="patient-results__help">
                    Con las notas ya corregidas ({{ $count($graded->count(), 'alumno', 'alumnos') }}).
                    @unless ($published) Solo las ves tú: tus alumnos no ven nada hasta que publiques. @endunless
                </p>

                <div class="results-charts">
                    <x-chart.bars
                        title="Distribución de notas"
                        note="Cuántos alumnos sacaron una nota en cada tramo."
                        :items="$graded->isNotEmpty() ? $distribution : []"
                        :max="max(1, max(array_column($distribution, 'value')))"
                        :columns="['Nota', 'Alumnos']"
                    />
                    <x-chart.bars
                        title="Aciertos por pregunta"
                        note="Porcentaje de alumnos que la acertaron, de peor a mejor. En las abiertas, más de la mitad de su nota."
                        :items="$hits"
                        :max="100"
                        :columns="['Pregunta', 'Aciertos']"
                    />
                    <x-chart.bars
                        class="results-charts__wide"
                        title="Nota por alumno"
                        note="De mayor a menor. La raya marca el aprobado."
                        :items="$byStudent"
                        :max="10"
                        :reference="['value' => 5, 'label' => 'Aprobado (5)']"
                        :columns="['Alumno', 'Nota']"
                    />
                    <x-chart.scatter
                        title="Mensajes frente a nota"
                        note="¿Sacó mejor nota quien preguntó más en la consulta?"
                        :points="$messagesPoints"
                        x-label="Mensajes"
                        :x-max="max(4, collect($messagesPoints)->max('x') ?? 0)"
                    />
                    <x-chart.scatter
                        title="Tiempo frente a nota"
                        :note="'Minutos de consulta.' . ($longOnes ? ' No salen ' . $count($longOnes, 'consulta', 'consultas') . ' de más de 3 horas (abiertas un día y enviadas otro).' : '')"
                        :points="$timePoints"
                        x-label="Minutos"
                        :x-max="max(4, collect($timePoints)->max('x') ?? 0)"
                    />
                </div>
            </section>
        </div>
    </div>

    {{-- Confirmar publicar / despublicar: el JS pone el texto --}}
    <x-ui.dialog id="publish-dialog" title="¿Publicar?" text=" " data-publish-dialog>
        <x-slot:actions>
            <button class="btn btn--ghost" type="button" data-dialog-cancel autofocus>Cancelar</button>
            <button class="btn btn--primary" type="button" data-dialog-confirm>Publicar</button>
        </x-slot:actions>
    </x-ui.dialog>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-results.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
