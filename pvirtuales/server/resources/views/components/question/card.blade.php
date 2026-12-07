{{--
|--------------------------------------------------------------------------
| Tarjeta de una pregunta del cuestionario (profesor) — <x-question.card>
|--------------------------------------------------------------------------
|
| Número, tipo, "Siempre sale" (solo si se sortean las preguntas), el
| enunciado y sus opciones con la correcta marcada (✓ verde y "correcta"
| para el lector). Debajo, Editar y Eliminar.
|
|   Editar     enlace a ?editar=<id>: sin JavaScript, el servidor pinta el
|              formulario en su sitio. Con JavaScript se abre sin recargar
|   Eliminar   DELETE teacher.patients.test.destroy con confirmación. Sin
|              JavaScript no se muestra (no habría confirmación)
|
| Props: question (Question), number (1, 2…), patient, randomize (bool).
|
--}}
@props(['question', 'number', 'patient', 'randomize' => false])

@php
    $typeLabels = [
        'MULTIPLE_CHOICE' => 'Opción múltiple',
        'TRUE_FALSE'      => 'Verdadero o falso',
        'OPEN_ENDED'      => 'Abierta',
    ];

    $answers = match ($question->question_type) {
        'MULTIPLE_CHOICE' => collect($question->options ?? [])->map(fn ($option) => ['label' => $option, 'value' => $option]),
        'TRUE_FALSE'      => collect([['label' => 'Verdadero', 'value' => 'true'], ['label' => 'Falso', 'value' => 'false']]),
        default           => null,
    };

    $explained = collect([
        filled($question->feedback_correct) ? 'si acierta' : null,
        filled($question->feedback_incorrect) ? 'si falla' : null,
    ])->filter()->implode(' y ');

    $textId = "pregunta-{$question->id}-texto";
@endphp

<article class="card card--relief question" aria-labelledby="{{ $textId }}">
    <div class="question__head">
        <span class="question__number">Pregunta {{ $number }}</span>
        <span class="badge">{{ $typeLabels[$question->question_type] ?? $question->question_type }}</span>
        @if ($randomize && $question->is_required)
            <span class="badge badge--action badge--dot">Siempre sale</span>
        @endif
    </div>

    <p class="question__text" id="{{ $textId }}">{{ $question->question_text }}</p>

    @if ($answers)
        <ul class="question__options">
            @foreach ($answers as $answer)
                @php $correct = (string) $answer['value'] === (string) $question->correct_answer; @endphp
                <li @class(['question__option--correct' => $correct])>
                    @if ($correct)
                        <x-ui.icon name="circle-check" />
                    @else
                        <span class="question__option-dot"></span>
                    @endif
                    <span>{{ $answer['label'] }}</span>
                    @if ($correct)<span class="sr-only"> (correcta)</span>@endif
                </li>
            @endforeach
        </ul>
        @if ($explained)
            <p class="question__note">Con explicación {{ $explained }}.</p>
        @endif
    @else
        <p class="question__note">Respuesta libre: la corriges tú.</p>
    @endif

    <div class="question__actions">
        <a class="btn btn--ghost" href="{{ route('teacher.patients.test', [$patient, 'editar' => $question->id]) }}#pregunta-{{ $question->id }}" data-edit>
            <x-ui.icon name="pencil" />
            Editar<span class="sr-only"> la pregunta {{ $number }}</span>
        </a>
        <form method="POST" action="{{ route('teacher.patients.test.destroy', [$patient, $question]) }}" data-delete-form data-question-text="{{ $question->question_text }}" hidden>
            @csrf
            @method('DELETE')
            <button class="btn btn--ghost" type="submit">
                <x-ui.icon name="trash" />
                Eliminar<span class="sr-only"> la pregunta {{ $number }}</span>
            </button>
        </form>
    </div>
</article>
