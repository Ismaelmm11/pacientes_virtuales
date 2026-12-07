{{--
|--------------------------------------------------------------------------
| Cuestionario del alumno — QuestionController@take
|--------------------------------------------------------------------------
|
| Después de finalizar la consulta, el alumno responde las preguntas del
| paciente. Pantalla principal: llega y se va con la transición.
|
|   Izquierda   una pregunta cada vez: el enunciado en una tarjeta con
|               "Marcar para revisar" y debajo las respuestas (opción
|               múltiple, verdadero/falso o texto libre). Anterior y
|               Siguiente; en la última, "Finalizar cuestionario"
|   Derecha     columna fija con un cuadradito por pregunta: raya verde si
|               está respondida, relleno ocre si está marcada. Debajo,
|               "Finalizar cuestionario". En pantallas estrechas va bajo la
|               cabecera, plegada tras un botón "Preguntas · 2 de 5"
|
| Finalizar abre una ventana que avisa de las preguntas sin responder o
| marcadas y deja ir a ellas; si se confirma, se envía igual (decisión de
| Ismael, 25/11). Vuelve al panel con la nota o "en corrección".
|
| Datos (CONTRATO-DATOS.md, sección 4):
|   $patient    el paciente (solo se usa case_title e id)
|   $questions  preguntas ya elegidas y barajadas por el servidor
|   $attempt    el intento (su id separa lo guardado en el navegador)
|
| SEGURIDAD: $questions son modelos completos, con correct_answer y las
| explicaciones. Aquí solo se escriben el enunciado y las opciones; nada
| más llega al HTML.
|
| Sin JavaScript se ven todas las preguntas seguidas y un botón de enviar
| al final. Comportamiento en js/pages/quiz.js; estilos en
| css/05-pages/quiz.css.
|
--}}
@use('App\Models\Question')

@php
    $total = $questions->count();
    $letters = range('A', 'Z');
@endphp

<x-layouts.app>
    <x-slot:title>Cuestionario · {{ $patient->case_title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/quiz.css') }}">
    </x-slot:styles>

    <div class="quiz" data-quiz data-storage-key="simulai-quiz-{{ $attempt->id }}">

        <div class="quiz__intro">
            <p class="quiz__kicker">Cuestionario</p>
            <h1 class="quiz__title">{{ $patient->case_title }}</h1>
        </div>

        @if ($total === 0)
            <div class="quiz__empty">
                <p>Este paciente todavía no tiene preguntas. Avisa a tu profesor.</p>
                <a class="btn btn--primary" href="{{ route('student.dashboard') }}" data-transition-title="Mis pacientes">Volver a mis pacientes</a>
            </div>
        @else
            <form
                class="quiz__layout"
                id="quiz-form"
                method="POST"
                action="{{ route('student.patients.test.submit', $patient) }}"
                data-transition-title="Mis pacientes"
                data-quiz-form
            >
                @csrf

                {{-- Columna de preguntas. La muestra el JS: sin él no hace falta --}}
                <aside class="quiz-nav" aria-label="Preguntas del cuestionario" data-quiz-nav hidden>
                    <button
                        class="btn btn--block quiz-nav__toggle"
                        type="button"
                        aria-expanded="false"
                        aria-controls="quiz-nav-panel"
                        data-quiz-nav-toggle
                    >
                        <span>Preguntas · <span data-quiz-position>1 de {{ $total }}</span></span>
                        <x-ui.icon name="chevron-down" class="quiz-nav__chevron" />
                    </button>

                    <div class="quiz-nav__panel" id="quiz-nav-panel">
                        <p class="quiz-nav__heading" aria-hidden="true">Preguntas</p>

                        <ol class="quiz-nav__list">
                            @foreach ($questions as $index => $question)
                                <li>
                                    <button class="quiz-nav__item" type="button" data-quiz-goto="{{ $index }}">
                                        {{ $index + 1 }}
                                    </button>
                                </li>
                            @endforeach
                        </ol>

                        <ul class="quiz-nav__legend" aria-hidden="true">
                            <li><span class="quiz-nav__sample quiz-nav__sample--answered"></span>Respondida</li>
                            <li><span class="quiz-nav__sample quiz-nav__sample--flagged"></span>Marcada</li>
                            <li><span class="quiz-nav__sample quiz-nav__sample--current"></span>Actual</li>
                        </ul>

                        <button class="btn btn--primary btn--block quiz-nav__finish" type="button" data-quiz-finish>
                            Finalizar cuestionario
                        </button>
                    </div>
                </aside>

                <div class="quiz__questions">
                    @foreach ($questions as $index => $question)
                        @php
                            $number = $index + 1;
                            $titleId = "quiz-q{$question->id}-title";
                            $name = "answers[{$question->id}]";
                        @endphp

                        <section class="quiz-question" aria-labelledby="{{ $titleId }}" data-quiz-question data-question-id="{{ $question->id }}">

                            <div class="quiz-question__card">
                                <div class="quiz-question__meta">
                                    <p class="quiz-question__count">Pregunta {{ $number }} de {{ $total }}</p>
                                    <button class="btn btn--ghost btn--sm quiz-question__flag" type="button" aria-pressed="false" data-quiz-flag hidden>
                                        Marcar para revisar
                                    </button>
                                </div>
                                <h2 class="quiz-question__text" id="{{ $titleId }}" tabindex="-1">{{ $question->question_text }}</h2>
                            </div>

                            @if ($question->question_type === Question::TYPE_OPEN_ENDED)
                                <div class="field quiz-question__open">
                                    <label class="field__label" for="quiz-q{{ $question->id }}-answer">Tu respuesta</label>
                                    <textarea
                                        class="textarea"
                                        id="quiz-q{{ $question->id }}-answer"
                                        name="{{ $name }}"
                                        rows="6"
                                        placeholder="Escribe tu respuesta…"
                                        data-quiz-input
                                    ></textarea>
                                </div>
                            @else
                                @php
                                    $choices = $question->question_type === Question::TYPE_TRUE_FALSE
                                        ? [['value' => 'true', 'letter' => 'V', 'text' => 'Verdadero'], ['value' => 'false', 'letter' => 'F', 'text' => 'Falso']]
                                        : collect($question->options ?? [])->values()->map(fn ($option, $i) => [
                                            'value' => $option, 'letter' => $letters[$i] ?? $i + 1, 'text' => $option,
                                        ])->all();
                                @endphp

                                <fieldset class="quiz-options">
                                    <legend class="sr-only">Respuestas a la pregunta {{ $number }}</legend>
                                    @foreach ($choices as $choice)
                                        <label class="quiz-option">
                                            <input class="quiz-option__input" type="radio" name="{{ $name }}" value="{{ $choice['value'] }}" data-quiz-input>
                                            <span class="quiz-option__letter" aria-hidden="true">{{ $choice['letter'] }}</span>
                                            <span class="quiz-option__text">{{ $choice['text'] }}</span>
                                        </label>
                                    @endforeach
                                </fieldset>
                            @endif

                            {{-- Solo con JavaScript y cuando la pregunta tiene respuesta --}}
                            <button class="btn btn--ghost btn--sm quiz-question__clear" type="button" data-quiz-clear hidden>
                                <x-ui.icon name="x" />
                                Limpiar respuesta
                            </button>

                            <div class="quiz-question__nav" data-quiz-step hidden>
                                @if ($index > 0)
                                    <button class="btn btn--ghost" type="button" data-quiz-prev>
                                        <x-ui.icon name="arrow-left" />
                                        Anterior
                                    </button>
                                @endif
                                @if ($number < $total)
                                    <button class="btn btn--primary quiz-question__next" type="button" data-quiz-next>
                                        Siguiente
                                        <x-ui.icon name="arrow-right" />
                                    </button>
                                @else
                                    <button class="btn btn--primary quiz-question__next" type="button" data-quiz-finish>
                                        Finalizar cuestionario
                                    </button>
                                @endif
                            </div>
                        </section>
                    @endforeach

                    {{-- Solo sin JavaScript: con él se envía desde "Finalizar cuestionario" --}}
                    <div class="quiz__plain-submit" data-quiz-plain-submit>
                        <button class="btn btn--primary btn--lg" type="submit">Enviar cuestionario</button>
                    </div>
                </div>
            </form>

            <x-ui.dialog
                id="quiz-finish"
                title="¿Finalizar el cuestionario?"
                text="Cuando lo envíes no podrás cambiar tus respuestas."
                data-quiz-dialog
            >
                <div class="quiz-summary" data-quiz-summary></div>

                <x-slot:actions>
                    <button class="btn btn--ghost" type="button" data-dialog-cancel autofocus>Seguir respondiendo</button>
                    <button class="btn btn--primary" type="button" data-quiz-confirm>Enviar cuestionario</button>
                </x-slot:actions>
            </x-ui.dialog>
        @endif

        {{-- Avisos para el lector de pantalla (al marcar o desmarcar) --}}
        <p class="sr-only" role="status" data-quiz-announcer></p>
    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/quiz.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
