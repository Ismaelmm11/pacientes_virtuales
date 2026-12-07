{{--
|--------------------------------------------------------------------------
| Formulario de una pregunta (profesor) — <x-question.form>
|--------------------------------------------------------------------------
|
| El mismo para añadir y para editar; se abre en el sitio de la tarjeta.
| Envía lo que pide StoreQuestionRequest:
|
|   question_type        MULTIPLE_CHOICE / TRUE_FALSE / OPEN_ENDED
|   question_text
|   options[]            solo opción múltiple (2 a 6; el servidor quita
|                        las vacías)
|   correct_answer       un único grupo de radios para los dos tipos que la
|                        tienen: el texto de la opción (opción múltiple; el
|                        JS mantiene el valor igual al texto) o true/false
|   feedback_correct /   "Explicación para el alumno", plegada. La ve en su
|   feedback_incorrect   resultado, en el recuadro de comentario
|   is_required          "Siempre sale". Siempre se envía (0 oculto delante
|                        de la casilla): si no, al desmarcarla no se
|                        guardaría. La casilla solo aparece si se sortean
|   form_target          oculto, no lo valida el servidor: vuelve en old()
|                        y dice qué formulario reabrir con sus errores
|
| Props:
|   question   la pregunta, o null para una nueva
|   key        'new' o el id: prefijo de los id y valor de form_target
|   number     número de la pregunta (editar)
|   patient, randomize (bool)
|   active     true si es el formulario que se acaba de enviar con
|              errores: entonces toma old() y muestra los errores. Los
|              demás formularios de la página usan los datos guardados
|
| Sin JavaScript se puede rellenar y enviar todo (salvo añadir y quitar
| opciones). Comportamiento en js/pages/teacher-quiz.js.
|
--}}
@props(['question' => null, 'key', 'number' => null, 'patient', 'randomize' => false, 'active' => false])

@php
    $p = "q{$key}";
    $value = fn ($field, $saved) => $active ? old($field, $saved) : $saved;

    $type = $value('question_type', $question?->question_type ?? 'MULTIPLE_CHOICE');
    $text = $value('question_text', $question?->question_text);
    $correct = (string) $value('correct_answer', $question?->correct_answer);
    $feedbackOk = $value('feedback_correct', $question?->feedback_correct);
    $feedbackKo = $value('feedback_incorrect', $question?->feedback_incorrect);
    $isRequired = (bool) $value('is_required', $question?->is_required);

    $options = array_values((array) $value('options', $question?->question_type === 'MULTIPLE_CHOICE' ? $question->options : []));
    while (count($options) < 2) {
        $options[] = '';
    }

    $errorList = $active ? $errors : new \Illuminate\Support\ViewErrorBag;
    // A qué campo lleva cada error
    $errorTargets = [
        'question_type'      => "{$p}-type-MULTIPLE_CHOICE",
        'question_text'      => "{$p}-text",
        'options'            => "{$p}-option-0",
        'correct_answer'     => $type === 'TRUE_FALSE' ? "{$p}-tf-true" : "{$p}-correct-0",
        'feedback_correct'   => "{$p}-ok",
        'feedback_incorrect' => "{$p}-ko",
    ];
    $errorItems = collect($errorList->getMessages())->map(function ($messages, $field) use ($errorTargets) {
        $base = explode('.', $field)[0];
        return ['message' => $messages[0], 'target' => $errorTargets[$base] ?? null];
    })->values();

    $hasFeedbackError = $errorList->has('feedback_correct') || $errorList->has('feedback_incorrect');

    $types = [
        'MULTIPLE_CHOICE' => ['Opción múltiple', 'De 2 a 6 opciones, una correcta.'],
        'TRUE_FALSE'      => ['Verdadero o falso', 'Una afirmación que es cierta o no.'],
        'OPEN_ENDED'      => ['Abierta', 'El alumno escribe. La corriges tú.'],
    ];

    $action = $question
        ? route('teacher.patients.test.update', [$patient, $question])
        : route('teacher.patients.test.store', $patient);
    $title = $question ? "Editar la pregunta {$number}" : 'Nueva pregunta';
@endphp

<form class="question-form" method="POST" action="{{ $action }}" aria-labelledby="{{ $p }}-title" novalidate data-question-form>
    @csrf
    @if ($question)
        @method('PUT')
    @endif
    <input type="hidden" name="form_target" value="{{ $key }}">

    <h3 class="question-form__title" id="{{ $p }}-title" tabindex="-1" data-form-title>{{ $title }}</h3>

    @if ($errorItems->isNotEmpty())
        <div class="alert alert--danger" role="alert" tabindex="-1" data-form-errors>
            <x-ui.icon name="circle-x" class="alert__icon" />
            <div class="alert__body">
                <p class="alert__title">Falta algo para guardar</p>
                <ul class="question-form__error-list">
                    @foreach ($errorItems as $item)
                        <li>
                            @if ($item['target'])
                                <a href="#{{ $item['target'] }}">{{ $item['message'] }}</a>
                            @else
                                {{ $item['message'] }}
                            @endif
                        </li>
                    @endforeach
                </ul>
            </div>
        </div>
    @endif

    <fieldset class="form-choice">
        <legend class="field__label">Tipo de pregunta</legend>
        <div class="form-choice__options">
            @foreach ($types as $typeValue => [$typeLabel, $typeText])
                <label class="form-choice__option">
                    <input type="radio" id="{{ $p }}-type-{{ $typeValue }}" name="question_type" value="{{ $typeValue }}" @checked($type === $typeValue) data-question-type>
                    <span class="form-choice__label">{{ $typeLabel }}</span>
                    <span class="form-choice__text">{{ $typeText }}</span>
                </label>
            @endforeach
        </div>
    </fieldset>

    <div class="field">
        <label class="field__label" for="{{ $p }}-text">Enunciado<span class="field__required" aria-hidden="true">*</span></label>
        <textarea
            class="textarea"
            id="{{ $p }}-text"
            name="question_text"
            rows="3"
            maxlength="1000"
            required
            @if ($errorList->has('question_text')) aria-invalid="true" @endif
        >{{ $text }}</textarea>
    </div>

    {{-- Opción múltiple --}}
    <fieldset class="option-list" data-when="MULTIPLE_CHOICE" @if ($type !== 'MULTIPLE_CHOICE') hidden @endif>
        <legend class="field__label">Opciones <span class="field__optional">(marca la correcta)</span></legend>
        <ol class="option-list__items" data-options>
            @foreach ($options as $i => $option)
                @include('components.question.partials.option-row', [
                    'prefix'  => $p,
                    'index'   => $i,
                    'letter'  => chr(65 + $i),
                    'value'   => $option,
                    'checked' => $type === 'MULTIPLE_CHOICE' && filled($option) && (string) $option === $correct,
                ])
            @endforeach
        </ol>
        <button class="btn btn--ghost btn--sm question-form__add-option" type="button" data-add-option hidden>
            <x-ui.icon name="plus" />
            Añadir opción
        </button>
        <template data-option-template>
            @include('components.question.partials.option-row', [
                'prefix' => $p, 'index' => '__INDEX__', 'letter' => '__LETTER__', 'value' => '', 'checked' => false,
            ])
        </template>
    </fieldset>

    {{-- Verdadero o falso: el mismo grupo correct_answer --}}
    <fieldset class="form-choice" data-when="TRUE_FALSE" @if ($type !== 'TRUE_FALSE') hidden @endif>
        <legend class="field__label">¿Cuál es la correcta?</legend>
        <div class="form-choice__options">
            <label class="form-choice__option">
                <input type="radio" id="{{ $p }}-tf-true" name="correct_answer" value="true" @checked($type === 'TRUE_FALSE' && $correct === 'true')>
                <span class="form-choice__label">Verdadero</span>
            </label>
            <label class="form-choice__option">
                <input type="radio" id="{{ $p }}-tf-false" name="correct_answer" value="false" @checked($type === 'TRUE_FALSE' && $correct === 'false')>
                <span class="form-choice__label">Falso</span>
            </label>
        </div>
    </fieldset>

    <p class="question__note" data-when="OPEN_ENDED" @if ($type !== 'OPEN_ENDED') hidden @endif>
        No tiene respuesta correcta: la corregirás tú al revisar las respuestas de cada alumno.
    </p>

    <input type="hidden" name="is_required" value="0">
    @if ($randomize)
        <label class="check">
            <input type="checkbox" name="is_required" value="1" @checked($isRequired)>
            <span><strong>Siempre sale.</strong> Entra en el cuestionario de todos los alumnos, aunque las demás se sorteen.</span>
        </label>
    @endif

    <details class="question-form__fold" data-when="MULTIPLE_CHOICE TRUE_FALSE" @if ($type === 'OPEN_ENDED') hidden @endif @if (filled($feedbackOk) || filled($feedbackKo) || $hasFeedbackError) open @endif>
        <summary>
            <span>Explicación para el alumno <span class="field__optional">(opcional)</span></span>
            <x-ui.icon name="chevron-down" />
        </summary>
        <div class="question-form__fold-body">
            <p class="field__hint">El alumno la verá junto a su nota, en un recuadro debajo de la pregunta.</p>
            <div class="field">
                <label class="field__label" for="{{ $p }}-ok">Si acierta</label>
                <textarea class="textarea" id="{{ $p }}-ok" name="feedback_correct" rows="2" maxlength="1000" @if ($errorList->has('feedback_correct')) aria-invalid="true" @endif>{{ $feedbackOk }}</textarea>
            </div>
            <div class="field">
                <label class="field__label" for="{{ $p }}-ko">Si falla</label>
                <textarea class="textarea" id="{{ $p }}-ko" name="feedback_incorrect" rows="2" maxlength="1000" @if ($errorList->has('feedback_incorrect')) aria-invalid="true" @endif>{{ $feedbackKo }}</textarea>
            </div>
        </div>
    </details>

    <div class="question-form__actions">
        <a class="btn btn--ghost" href="{{ route('teacher.patients.test', $patient) }}" data-cancel>Cancelar</a>
        <button class="btn btn--primary" type="submit">
            <x-ui.icon name="save" />
            Guardar pregunta
        </button>
    </div>
</form>
