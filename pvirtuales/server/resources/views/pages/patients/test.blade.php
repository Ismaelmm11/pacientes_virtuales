{{--
|--------------------------------------------------------------------------
| Cuestionario del profesor — QuestionController@manage
|--------------------------------------------------------------------------
|
| Diseño aprobado por Ismael (26/11) con el prototipo
| prototipos/cuestionario-profesor.html:
|
|   Arriba      título del caso, paciente y asignatura; aviso si está
|               publicado (B-31)
|   Ajustes     "Cómo lo verá cada alumno" en una frase, y "Cambiar" abre
|               una ventana (PUT teacher.patients.test.config) con
|               Todas / Unas cuantas al azar, cuántas y el orden. Un solo
|               intento por paciente (decisión de Ismael, B-30):
|               max_attempts va oculto con 1
|   Preguntas   tarjetas <x-question.card>. Editar y "Añadir pregunta"
|               abren el mismo formulario <x-question.form> en el sitio
|
| Cada pregunta es un <li> con la vista que toca (tarjeta o formulario) y
| dos <template> con las dos vistas recién hechas: el JS las intercambia
| sin recargar. Sin JavaScript, Editar y Añadir son enlaces (?editar=<id>,
| ?nueva=1) y el servidor pinta el formulario en su sitio.
|
| Errores al guardar: el formulario enviado lleva form_target (el id,
| 'new' o 'settings'); vuelve en old() y la página reabre ese mismo
| formulario con sus datos y errores.
|
| Datos: $patient (config del test) y $questions (por creación). Aquí se
| cargan la identidad y la asignatura.
|
| Comportamiento en js/pages/teacher-quiz.js; estilos en
| 05-pages/teacher-quiz.css.
|
--}}
@php
    $patient->loadMissing('identity', 'subject');
    $questions = $questions->values();

    $total = $questions->count();
    $requiredCount = $questions->where('is_required', true)->count();
    $random = (bool) $patient->randomize_questions;
    $perTest = (int) $patient->questions_per_test;
    $mixed = (bool) $patient->randomize_order;

    // Qué formulario está abierto: el que volvió con errores, o el pedido
    // por enlace (sin JavaScript)
    $target = old('form_target') ?: request()->query('editar');
    if (! $target && request()->has('nueva')) {
        $target = 'new';
    }
    $ids = $questions->pluck('id')->map(fn ($id) => (string) $id)->all();
    if ($target !== 'new' && $target !== 'settings' && ! in_array((string) $target, $ids, true)) {
        $target = null;
    }
    $fromErrors = (bool) old('form_target');
    $formOpen = $target !== null && $target !== 'settings';

    // La frase de los ajustes (la misma que arma el JS en la ventana)
    $orderText = $mixed ? 'en orden mezclado' : 'en el orden de la lista';
    if ($total === 0) {
        $summary = 'Todavía no hay preguntas.';
    } elseif (! $random || ! $perTest || $perTest >= $total) {
        // Si el número llega al total (p. ej. tras borrar), responde todas
        $summary = 'Cada alumno responde ' . ($total === 1 ? 'la única pregunta' : "las {$total} preguntas") . ", {$orderText}.";
    } else {
        $summary = "Cada alumno responde {$perTest} de las {$total} preguntas, elegidas al azar";
        if ($requiredCount > 0) {
            $summary .= $requiredCount >= $perTest
                ? " (son las {$requiredCount} que siempre salen)"
                : ' (' . ($requiredCount === 1 ? 'la que siempre sale' : "las {$requiredCount} que siempre salen") . ' y ' . ($perTest - $requiredCount) . ' más)';
        }
        $summary .= ", {$orderText}.";
    }

    // Puntos guardados de cada pregunta (todas valen lo mismo; ver B-33)
    $points = $questions->first()?->points;
    $pointsText = $points !== null
        ? 'Todas valen lo mismo: ' . str_replace('.', ',', rtrim(rtrim(number_format((float) $points, 2, '.', ''), '0'), '.')) . ((float) $points === 1.0 ? ' punto' : ' puntos') . ' de 10 cada una.'
        : null;

    // Ventana de ajustes: si volvió con errores, con lo que se envió
    $settingsErrors = $target === 'settings';
    $settingsRandom = $settingsErrors ? (bool) old('randomize_questions') : $random;
    $settingsMixed = $settingsErrors ? (bool) old('randomize_order') : $mixed;
    $settingsPerTest = $settingsErrors ? old('questions_per_test') : ($perTest ?: '');

    $name = $patient->identity?->patient_name;
    $age = $patient->identity?->patient_age;
    $who = collect([
        $name ? $name . ($age ? ", {$age} años" : '') : null,
        $patient->subject?->name,
    ])->filter()->implode(' · ');
@endphp

<x-layouts.app>
    <x-slot:title>Cuestionario — {{ $patient->case_title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-quiz.css') }}">
    </x-slot:styles>

    <div class="teacher-quiz" data-teacher-quiz>

        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Mis pacientes', 'href' => route('teacher.patients.index')], ['label' => 'Cuestionario de «' . $patient->case_title . '»']]" />

        <div class="teacher-quiz__intro">
            <p class="teacher-quiz__kicker">Cuestionario</p>
            <h1 class="teacher-quiz__title">{{ $patient->case_title }}</h1>
            @if ($who)
                <p class="teacher-quiz__patient">{{ $who }}</p>
            @endif
        </div>

        {{-- Avisos del JS (p. ej. no se pudo borrar) --}}
        <div data-quiz-flash></div>

        @if ($patient->is_published)
            <x-ui.alert intent="warning" title="Este paciente está publicado">
                <p>Si cambias o borras una pregunta, lo que respondieron los alumnos que ya lo hicieron puede dejar de cuadrar con ella. Su nota no cambia.</p>
            </x-ui.alert>
        @endif

        {{-- Ajustes en una frase --}}
        <section class="card card--relief quiz-settings" aria-labelledby="quiz-settings-label">
            <div>
                <h2 class="quiz-settings__label" id="quiz-settings-label">Cómo lo verá cada alumno</h2>
                <p class="quiz-settings__text">{{ $summary }}</p>
                @if ($pointsText)
                    <p class="quiz-settings__points">{{ $pointsText }}</p>
                @endif
            </div>
            {{-- Sin JavaScript la ventana no se abre: el botón nace oculto --}}
            <button class="btn btn--soft" type="button" data-open-settings hidden>
                <x-ui.icon name="pencil" />
                Cambiar
            </button>
        </section>

        {{-- Preguntas --}}
        <section class="quiz-list" aria-labelledby="quiz-list-title">
            <div class="quiz-list__head">
                <h2 class="quiz-list__title" id="quiz-list-title">Preguntas</h2>
                @if ($total)
                    <p class="quiz-list__count">{{ $total }} {{ $total === 1 ? 'pregunta' : 'preguntas' }}</p>
                @endif
            </div>

            <ol class="quiz-list__items" data-question-list>
                @foreach ($questions as $question)
                    @php $open = (string) $target === (string) $question->id; @endphp
                    <li id="pregunta-{{ $question->id }}" data-question="{{ $question->id }}">
                        <div data-slot>
                            @if ($open)
                                <x-question.form :question="$question" :key="$question->id" :number="$loop->iteration" :patient="$patient" :randomize="$random" :active="$fromErrors" />
                            @else
                                <x-question.card :question="$question" :number="$loop->iteration" :patient="$patient" :randomize="$random" />
                            @endif
                        </div>
                        <template data-view="card"><x-question.card :question="$question" :number="$loop->iteration" :patient="$patient" :randomize="$random" /></template>
                        <template data-view="form"><x-question.form :question="$question" :key="$question->id" :number="$loop->iteration" :patient="$patient" :randomize="$random" /></template>
                    </li>
                @endforeach

                @if ($target === 'new')
                    <li id="nueva-pregunta" data-question="new">
                        <div data-slot>
                            <x-question.form key="new" :patient="$patient" :randomize="$random" :active="$fromErrors" />
                        </div>
                    </li>
                @endif
            </ol>

            <template data-new-form><x-question.form key="new" :patient="$patient" :randomize="$random" /></template>

            <div class="quiz-empty" data-quiz-empty @if ($total || $target === 'new') hidden @endif>
                <p>Todavía no hay preguntas. Hace falta al menos una para poder publicar el paciente.</p>
            </div>

            <a class="btn btn--primary btn--lg quiz-list__add" href="{{ route('teacher.patients.test', [$patient, 'nueva' => 1]) }}#nueva-pregunta" data-add-question @if ($formOpen) hidden @endif>
                <x-ui.icon name="plus" />
                {{ $total ? 'Añadir pregunta' : 'Añadir la primera pregunta' }}
            </a>
        </section>
    </div>

    {{-- Ventana de ajustes --}}
    <dialog class="dialog settings-dialog" id="quiz-settings" aria-labelledby="quiz-settings-title" data-settings-dialog @if ($settingsErrors) data-open-on-load @endif>
        <h2 class="dialog__title" id="quiz-settings-title">Cómo lo verá cada alumno</h2>
        <form
            class="dialog__body settings-dialog__form"
            id="quiz-settings-form"
            method="POST"
            action="{{ route('teacher.patients.test.config', $patient) }}"
            novalidate
            data-settings-form
            data-total="{{ $total }}"
            data-required="{{ $requiredCount }}"
        >
            @csrf
            @method('PUT')
            <input type="hidden" name="form_target" value="settings">
            {{-- Un solo intento por paciente (B-30): el servidor aún lo pide --}}
            <input type="hidden" name="max_attempts" value="1">

            <fieldset class="form-choice">
                <legend class="field__label">¿Qué preguntas responde?</legend>
                <div class="form-choice__options">
                    <label class="form-choice__option">
                        <input type="radio" name="randomize_questions" value="0" @checked(! $settingsRandom)>
                        <span class="form-choice__label">Todas</span>
                        <span class="form-choice__text">Cada alumno responde todas las preguntas.</span>
                    </label>
                    <label class="form-choice__option">
                        <input type="radio" name="randomize_questions" value="1" @checked($settingsRandom)>
                        <span class="form-choice__label">Unas cuantas, al azar</span>
                        <span class="form-choice__text">Cada alumno recibe un número de preguntas elegidas al azar.</span>
                    </label>
                </div>
            </fieldset>

            <div class="field" data-count-field @unless ($settingsRandom) hidden @endunless>
                <label class="field__label" for="questions_per_test">¿Cuántas recibe cada alumno?</label>
                <div class="settings-dialog__count">
                    <input
                        class="input"
                        type="number"
                        id="questions_per_test"
                        name="questions_per_test"
                        min="1"
                        max="{{ max($total, 1) }}"
                        inputmode="numeric"
                        value="{{ $settingsPerTest }}"
                        aria-describedby="questions_per_test-hint{{ $settingsErrors && $errors->has('questions_per_test') ? ' quiz-settings-error' : '' }}"
                        @if ($settingsErrors && $errors->has('questions_per_test')) aria-invalid="true" @endif
                    >
                    <span>de {{ $total }} {{ $total === 1 ? 'pregunta' : 'preguntas' }}</span>
                </div>
                <p class="field__hint" id="questions_per_test-hint">Las que marques como "Siempre sale" entran siempre; el resto se sortea.</p>
            </div>

            <fieldset class="form-choice">
                <legend class="field__label">¿En qué orden?</legend>
                <div class="form-choice__options">
                    <label class="form-choice__option">
                        <input type="radio" name="randomize_order" value="0" @checked(! $settingsMixed)>
                        <span class="form-choice__label">En este orden</span>
                        <span class="form-choice__text">Como aparecen en la lista.</span>
                    </label>
                    <label class="form-choice__option">
                        <input type="radio" name="randomize_order" value="1" @checked($settingsMixed)>
                        <span class="form-choice__label">Mezcladas</span>
                        <span class="form-choice__text">Cada alumno las ve en un orden distinto.</span>
                    </label>
                </div>
            </fieldset>

            {{-- Lo que pasará, en una frase; o por qué no se puede --}}
            <div class="settings-dialog__status" aria-live="polite">
                <p class="settings-dialog__preview" data-settings-preview></p>
                <p class="field__error" id="quiz-settings-error" data-settings-error @unless ($settingsErrors && $errors->any()) hidden @endunless>
                    <x-ui.icon name="circle-alert" />
                    <span data-settings-error-text>{{ $settingsErrors ? $errors->first() : '' }}</span>
                </p>
            </div>
        </form>
        <div class="dialog__actions">
            <button class="btn btn--ghost" type="button" data-settings-cancel>Cancelar</button>
            <button class="btn btn--primary" type="submit" form="quiz-settings-form">Guardar</button>
        </div>
    </dialog>

    {{-- Confirmar borrado: el JS pone el enunciado --}}
    <x-ui.dialog id="quiz-delete" title="¿Eliminar la pregunta?" text=" " data-delete-dialog>
        <x-slot:actions>
            <button class="btn btn--ghost" type="button" data-dialog-cancel autofocus>Cancelar</button>
            <button class="btn btn--danger" type="button" data-dialog-confirm>Eliminar</button>
        </x-slot:actions>
    </x-ui.dialog>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-quiz.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
