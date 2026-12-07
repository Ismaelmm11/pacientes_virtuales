{{--
|--------------------------------------------------------------------------
| <x-patient.form> — formulario del paciente (modo básico)
|--------------------------------------------------------------------------
|
| UN SOLO formulario para crear y editar (decisión de Ismael, 25/11). Las
| vistas create-basic y edit-basic solo le dicen a dónde enviar y qué
| títulos poner (PENDIENTES.md, B-26). Al editar llega relleno porque el
| controlador mete los datos del paciente en old().
|
| Una página con cinco secciones en tarjetas y, a la derecha, un índice
| fijo con el botón de guardar (en pantallas estrechas, plegado bajo la
| cabecera). Comportamiento en js/pages/patient-form.js; estilos en
| css/05-pages/patient-form.css.
|
| Props:
|   action    URL del envío
|   method    POST (crear) o PUT (editar)
|   title     título de la página
|   submit    texto del botón de guardar
|   subjects  asignaturas que puede elegir
|   breadcrumbs  la ruta de las migas de pan (<x-ui.breadcrumbs>): la
|                pasan create-basic y edit-basic
|
| Campos: los de la versión anterior (git, resources/views/pages/patients/
| partials/basic). Las burbujas "?" pasan a textos de ayuda bajo cada campo:
| se leen sin ratón, en móvil y con lector de pantalla.
|
| Textos de personalidad, verbosidad y conocimiento: se leen del servidor
| (PatientService) para no copiarlos. Son métodos privados: se leen con
| Reflection. PROVISIONAL hasta que el servidor los exponga (B-27).
|
--}}
@props([
    'action',
    'method'   => 'POST',
    'title',
    'submit',
    'subjects' => collect(),
    'breadcrumbs' => [],
])

@php
    // --- Textos del servidor (B-27) -------------------------------------
    $service = app(\App\Services\PatientService::class);
    $call = fn (string $method, ...$args) => (new \ReflectionMethod($service, $method))->invoke($service, ...$args);

    $personalities = [
        'colaborador' => 'Colaborador', 'ansioso' => 'Ansioso', 'reservado' => 'Reservado',
        'demandante' => 'Demandante', 'minimizador' => 'Minimizador', 'hipocondriaco' => 'Hipocondríaco',
        'agresivo' => 'Agresivo', 'deprimido' => 'Deprimido', 'desconfiado' => 'Desconfiado',
        'confuso' => 'Confuso', 'evasivo' => 'Evasivo',
    ];
    $texts = [
        'personality' => collect($personalities)->keys()->mapWithKeys(fn ($key) => [$key => $call('getEmotionalDefaults', $key)['frase'] ?? ''])->all(),
        'verbosity'   => collect(range(1, 5))->mapWithKeys(fn ($n) => [$n => $call('formatVerbosity', $n)])->all(),
        'knowledge'   => collect(range(1, 5))->mapWithKeys(fn ($n) => [$n => $call('formatMedicalKnowledge', $n)])->all(),
    ];
    $verbosityLabels = [1 => 'Muy escueto', 2 => 'Escueto', 3 => 'Normal', 4 => 'Detallista', 5 => 'Muy detallista'];
    $knowledgeLabels = [1 => 'Ninguno', 2 => 'Mínimo', 3 => 'Básico', 4 => 'Moderado', 5 => 'Profesional'];

    // --- Opciones -------------------------------------------------------
    $genders = ['masculino' => 'Masculino', 'femenino' => 'Femenino', 'otro' => 'Otro'];
    $relations = ['madre' => 'Madre', 'padre' => 'Padre', 'hijo_a' => 'Hijo/a', 'pareja' => 'Pareja', 'amigo_a' => 'Amigo/a', 'cuidador_a' => 'Cuidador/a', 'otro' => 'Otro'];
    $education = ['sin_estudios' => 'Sin estudios formales', 'primaria' => 'Educación primaria', 'secundaria' => 'Educación secundaria', 'bachillerato' => 'Bachillerato', 'universitario' => 'Universitario', 'postgrado' => 'Postgrado'];
    $revealSymptom = ['espontaneo' => 'Lo cuenta sin que le pregunten', 'pregunta' => 'Solo si le preguntan', 'oculta' => 'Lo oculta', 'miente' => 'Miente', 'exagera' => 'Lo exagera'];
    $revealVice = array_diff_key($revealSymptom, ['exagera' => true]);

    // --- Listas (vuelven con old() tras un error o al editar) -----------
    $symptoms = old('symptoms') ?: [['name' => '', 'reveal' => 'espontaneo', 'lie_text' => '']];
    $medications = old('medications') ?: [];
    $vices = old('vices') ?: [];
    // "Frases cuando no sabe algo" y "Ejemplo de coherencia" ya no se piden
    // (decisión de Ismael, 25/11: casi nadie sabía rellenarlos). El servidor
    // aún los exige (B-29), así que van ocultos: al editar, los del paciente
    // (no se pisan); al crear, unos genéricos. El de coherencia, además,
    // refuerza que la IA no desvele el diagnóstico (SEGURIDAD.md, M4)
    $phrases = array_values(array_filter((array) old('frases_limite'), fn ($f) => filled($f)))
        ?: ['No lo sé, eso lo tendrán ustedes en el ordenador.', 'Uf, no me acuerdo de eso.'];
    $coherence = array_filter([
        'pregunta'    => old('ejemplo_coherencia.pregunta'),
        'coherente'   => old('ejemplo_coherencia.coherente'),
        'incoherente' => old('ejemplo_coherencia.incoherente'),
    ], fn ($v) => filled($v));
    if (count($coherence) < 3) {
        $coherence = [
            'pregunta'    => '¿Sabe usted qué tiene?',
            'coherente'   => 'No, doctor, por eso he venido.',
            'incoherente' => 'Sí, sé perfectamente lo que tengo.',
        ];
    }

    $attendee = old('attendee_type', 'patient');
    $personality = old('personality_type');

    $sections = [
        'case'        => 'El caso',
        'identity'    => 'Identidad',
        'clinical'    => 'La consulta',
        'personality' => 'Personalidad',
        'extra'       => 'Configuración extra',
    ];
@endphp

<div class="patient-form" data-patient-form>

    <x-ui.breadcrumbs :items="$breadcrumbs" />

    <div class="patient-form__intro">
        <p class="patient-form__kicker">Modo básico</p>
        <h1 class="patient-form__title">{{ $title }}</h1>
        <p class="patient-form__help">Los campos con <span class="field__required" aria-hidden="true">*</span><span class="sr-only">asterisco</span> son obligatorios. Al guardar, el sistema prepara las instrucciones para la IA.</p>
    </div>

    {{-- Errores del servidor: lista con enlaces a cada campo --}}
    @if ($errors->any())
        <div class="alert alert--danger patient-form__errors" role="alert" tabindex="-1" data-form-errors>
            <x-ui.icon name="circle-x" class="alert__icon" />
            <div class="alert__body">
                <p class="alert__title">Revisa {{ $errors->count() === 1 ? 'este campo' : "estos {$errors->count()} campos" }} antes de guardar:</p>
                <ul class="patient-form__error-list">
                    @foreach ($errors->getMessages() as $key => $messages)
                        <li><a href="#{{ str_replace('.', '-', $key) }}">{{ $messages[0] }}</a></li>
                    @endforeach
                </ul>
            </div>
        </div>
    @endif

    <div class="patient-form__layout">

        {{-- Índice de secciones con el botón de guardar --}}
        <aside class="form-index" aria-label="Secciones del formulario" data-form-index>
            <button class="btn btn--block form-index__toggle" type="button" aria-expanded="false" aria-controls="form-index-panel" data-form-index-toggle hidden>
                <span>Secciones · <span data-form-index-current>{{ $sections['case'] }}</span></span>
                <x-ui.icon name="chevron-down" class="form-index__chevron" />
            </button>
            <div class="form-index__panel" id="form-index-panel">
                <p class="form-index__heading" aria-hidden="true">Secciones</p>
                <ol class="form-index__list">
                    @foreach ($sections as $key => $label)
                        <li><a class="form-index__link" href="#section-{{ $key }}" data-form-index-link="{{ $key }}">{{ $label }}</a></li>
                    @endforeach
                </ol>
                <button class="btn btn--primary btn--block form-index__submit" type="submit" form="patient-form">
                    <x-ui.icon name="save" />
                    {{ $submit }}
                </button>
            </div>
        </aside>

        <form class="patient-form__form" id="patient-form" method="POST" action="{{ $action }}" novalidate data-patient-form-element>
            @csrf
            @if (strtoupper($method) !== 'POST')
                @method($method)
            @endif
            <input type="hidden" name="mode" value="basic">

            {{-- Ocultos: ver $phrases y $coherence arriba (B-29) --}}
            @foreach ($phrases as $i => $phrase)
                <input type="hidden" name="frases_limite[{{ $i }}]" value="{{ $phrase }}">
            @endforeach
            @foreach ($coherence as $key => $text)
                <input type="hidden" name="ejemplo_coherencia[{{ $key }}]" value="{{ $text }}">
            @endforeach

            {{-- ================================================================
                 1. El caso
                 ================================================================ --}}
            <section class="form-section" id="section-case" aria-labelledby="section-case-title" data-form-section="case">
                <h2 class="form-section__title" id="section-case-title">El caso</h2>
                <p class="form-section__help">El contexto educativo del caso clínico.</p>

                <x-form.field type="select" name="subject_id" label="Asignatura" required
                    :options="$subjects->pluck('name', 'id')->all()" placeholder="Selecciona una asignatura…"
                    hint="Los alumnos matriculados en ella podrán hacer la consulta." />

                <x-form.field name="case_title" label="Título del caso" required maxlength="255"
                    placeholder="Ej.: Dolor en el pecho al subir escaleras"
                    hint="Lo ven los alumnos en su panel: que no desvele el diagnóstico." />

                <x-form.field name="real_diagnosis" label="Diagnóstico real" required maxlength="300" placeholder="Ej.: Angina de pecho estable"
                    hint="Lo que el alumno tiene que descubrir. El paciente no lo sabe: la IA lo usa para ser coherente, pero nunca lo dirá." />

                <x-form.field name="patient_description" label="Resumen del personaje" required maxlength="1000"
                    placeholder="Ej.: Camionero estresado que duerme poco"
                    hint="Una frase que la IA lee junto al nombre del personaje para hacerse una idea de quién es." />

                <x-form.field type="textarea" name="learning_objectives" label="Objetivos de aprendizaje" optional maxlength="1000" rows="3"
                    placeholder="Ej.: Calmar a un paciente nervioso para poder hacer la entrevista"
                    hint="Qué debe practicar el alumno. La IA llevará la conversación hacia ello sin salirse del personaje." />
            </section>

            {{-- ================================================================
                 2. Identidad
                 ================================================================ --}}
            <section class="form-section" id="section-identity" aria-labelledby="section-identity-title" data-form-section="identity">
                <h2 class="form-section__title" id="section-identity-title">Identidad</h2>
                <p class="form-section__help">Quién está en la consulta y cómo es.</p>

                <fieldset class="form-choice" id="attendee_type">
                    <legend class="field__label">¿Quién habla con el médico? <span class="field__required" aria-hidden="true">*</span></legend>
                    <div class="form-choice__options">
                        <label class="form-choice__option">
                            <input type="radio" name="attendee_type" value="patient" @checked($attendee === 'patient') data-attendee>
                            <span class="form-choice__label">El propio paciente</span>
                            <span class="form-choice__text">La IA es el paciente y habla en primera persona.</span>
                        </label>
                        <label class="form-choice__option">
                            <input type="radio" name="attendee_type" value="companion" @checked($attendee === 'companion') data-attendee>
                            <span class="form-choice__label">Un acompañante</span>
                            <span class="form-choice__text">Un familiar o cuidador habla en nombre del paciente.</span>
                        </label>
                    </div>
                </fieldset>

                <div class="form-group" data-companion-fields @if ($attendee !== 'companion') data-start-hidden @endif>
                    <p class="form-group__title">Datos del acompañante</p>
                    <div class="form-row">
                        <x-form.field name="companion_name" label="Nombre" required maxlength="200" placeholder="Ej.: Juana Pérez"
                            hint="La IA lo usará para presentarse." />
                        <x-form.field type="number" name="companion_age" label="Edad" optional min="14" max="100" placeholder="Ej.: 38" />
                    </div>
                    <div class="form-row">
                        <x-form.field type="select" name="companion_gender" label="Género" optional :options="$genders" />
                        <x-form.field type="select" name="companion_relation" label="Relación con el paciente" required :options="$relations" />
                    </div>
                </div>

                <div class="form-row form-row--3">
                    <x-form.field name="patient_name" label="Nombre del paciente" required maxlength="150" placeholder="Ej.: María García"
                        hint="Si hay acompañante, la persona a la que trae." />
                    <x-form.field type="number" name="patient_age" label="Edad" required min="0" max="120" placeholder="Ej.: 65" />
                    <x-form.field type="select" name="patient_gender" label="Género" required :options="$genders"
                        hint="La IA ajusta la gramática." />
                </div>

                <div class="form-row">
                    <x-form.field name="occupation" label="Ocupación" optional maxlength="150" placeholder="Ej.: Jubilada, antes en comercio"
                        hint="Da contexto y vocabulario al personaje." />
                    <x-form.field type="select" name="education_level" label="Nivel educativo" optional :options="$education"
                        hint="Cambia cómo se expresa." />
                </div>

                <x-form.field type="textarea" name="personal_context" label="Contexto personal" optional maxlength="1000" rows="3"
                    placeholder="Ej.: Vive sola desde que enviudó. Su hija la visita los fines de semana."
                    hint="Situación familiar, económica y social. Da profundidad al personaje." />
            </section>

            {{-- ================================================================
                 3. La consulta
                 ================================================================ --}}
            <section class="form-section" id="section-clinical" aria-labelledby="section-clinical-title" data-form-section="clinical">
                <h2 class="form-section__title" id="section-clinical-title">La consulta</h2>
                <p class="form-section__help">Qué dice, qué le pasa y qué tiene que descubrir el alumno.</p>

                <x-form.field type="textarea" name="frase_inicial" label="Frase inicial" required maxlength="1000" rows="3"
                    placeholder="Ej.: Buenos días, doctor. Llevo unos días con un dolor en el pecho que me tiene preocupado."
                    hint="Lo primero que dice al empezar, antes de que le pregunten nada. La IA la repite tal cual." />

                <x-form.field type="textarea" name="motivo_consulta" label="Motivo de consulta" required maxlength="1000" rows="3"
                    placeholder="Ej.: Me duele el pecho desde hace tres días, sobre todo al moverme."
                    hint="Lo que contesta cuando le preguntan «¿qué le trae por aquí?», con sus palabras. Puede ampliar la frase inicial." />

                {{-- Síntomas --}}
                <fieldset class="form-list" data-list="symptoms" data-list-max="10">
                    <legend class="field__label">Síntomas <span class="field__optional">(opcional, hasta 10)</span></legend>
                    <p class="field__hint">Para cada uno, cuándo lo cuenta: así la consulta es un ejercicio de verdad. Si miente, puedes escribir qué dice en su lugar; si no, la IA lo inventa.</p>
                    <ol class="form-list__items" data-list-items>
                        @foreach (array_values($symptoms) as $i => $symptom)
                            @include('components.patient.partials.symptom-row', ['i' => $i, 'row' => $symptom, 'reveal' => $revealSymptom, 'kind' => 'symptoms', 'noun' => 'Síntoma', 'placeholder' => 'Ej.: Dolor en el pecho al hacer esfuerzo'])
                        @endforeach
                    </ol>
                    <template data-list-template>
                        @include('components.patient.partials.symptom-row', ['i' => '__INDEX__', 'row' => [], 'reveal' => $revealSymptom, 'kind' => 'symptoms', 'noun' => 'Síntoma', 'placeholder' => 'Ej.: Dolor en el pecho al hacer esfuerzo'])
                    </template>
                    <button class="btn btn--soft btn--sm form-list__add" type="button" data-list-add hidden>
                        <x-ui.icon name="plus" />
                        Añadir síntoma
                    </button>
                </fieldset>

                <x-form.field type="textarea" name="medical_history" label="Antecedentes médicos" optional maxlength="2000" rows="3"
                    placeholder="Ej.: Hipertensión desde hace diez años. Alérgico a la penicilina."
                    hint="Enfermedades previas, operaciones, alergias. Solo lo cuenta si se lo preguntan." />

                {{-- Medicación --}}
                <fieldset class="form-list" data-list="medications">
                    <legend class="field__label">Medicación actual <span class="field__optional">(opcional)</span></legend>
                    <p class="field__hint">Qué toma y cada cuánto, como lo diría él.</p>
                    <ol class="form-list__items" data-list-items>
                        @foreach (array_values($medications) as $i => $medication)
                            @include('components.patient.partials.medication-row', ['i' => $i, 'row' => $medication])
                        @endforeach
                    </ol>
                    <template data-list-template>
                        @include('components.patient.partials.medication-row', ['i' => '__INDEX__', 'row' => []])
                    </template>
                    <button class="btn btn--soft btn--sm form-list__add" type="button" data-list-add hidden>
                        <x-ui.icon name="plus" />
                        Añadir medicamento
                    </button>
                </fieldset>

                {{-- Vicios --}}
                <fieldset class="form-list" data-list="vices">
                    <legend class="field__label">Hábitos tóxicos <span class="field__optional">(opcional)</span></legend>
                    <p class="field__hint">Tabaco, alcohol, otras drogas, juego… y cuándo lo cuenta.</p>
                    <ol class="form-list__items" data-list-items>
                        @foreach (array_values($vices) as $i => $vice)
                            @include('components.patient.partials.symptom-row', ['i' => $i, 'row' => $vice, 'reveal' => $revealVice, 'kind' => 'vices', 'noun' => 'Hábito', 'placeholder' => 'Ej.: Dos paquetes de tabaco al día'])
                        @endforeach
                    </ol>
                    <template data-list-template>
                        @include('components.patient.partials.symptom-row', ['i' => '__INDEX__', 'row' => [], 'reveal' => $revealVice, 'kind' => 'vices', 'noun' => 'Hábito', 'placeholder' => 'Ej.: Dos paquetes de tabaco al día'])
                    </template>
                    <button class="btn btn--soft btn--sm form-list__add" type="button" data-list-add hidden>
                        <x-ui.icon name="plus" />
                        Añadir hábito
                    </button>
                </fieldset>

                <x-form.field type="textarea" name="family_history" label="Antecedentes familiares" optional maxlength="2000" rows="3"
                    placeholder="Ej.: Padre fallecido de infarto a los 52. Madre con diabetes tipo 2." />
            </section>

            {{-- ================================================================
                 4. Personalidad
                 ================================================================ --}}
            <section class="form-section" id="section-personality" aria-labelledby="section-personality-title" data-form-section="personality">
                <h2 class="form-section__title" id="section-personality-title">Personalidad</h2>
                <p class="form-section__help">Cómo se comporta y cómo habla durante la consulta.</p>

                <fieldset class="form-trait" id="personality_type" data-trait="personality">
                    <legend class="field__label">Tipo de personalidad <span class="field__required" aria-hidden="true">*</span></legend>
                    <div class="chip-group">
                        @foreach ($personalities as $value => $label)
                            <label class="chip">
                                <input class="chip__input" type="radio" name="personality_type" value="{{ $value }}" @checked($personality === $value) required data-trait-input>
                                {{ $label }}
                            </label>
                        @endforeach
                    </div>
                    @error('personality_type')
                        <p class="field__error"><x-ui.icon name="circle-alert" />{{ $message }}</p>
                    @enderror
                    @include('components.patient.partials.trait-text', ['trait' => 'personality', 'name' => 'personality_custom', 'empty' => 'Elige una personalidad para ver cómo se comportará.'])
                </fieldset>

                @foreach ([
                    ['key' => 'verbosity', 'name' => 'verbosity_level', 'custom' => 'verbosity_custom', 'label' => 'Cuánto habla', 'default' => 3, 'labels' => $verbosityLabels, 'hint' => 'Cuánta información da en cada respuesta.'],
                    ['key' => 'knowledge', 'name' => 'medical_knowledge', 'custom' => 'knowledge_custom', 'label' => 'Conocimiento médico', 'default' => 2, 'labels' => $knowledgeLabels, 'hint' => 'Con qué palabras describe lo que le pasa.'],
                ] as $slider)
                    @php $level = (int) old($slider['name'], $slider['default']); @endphp
                    <div class="form-trait" data-trait="{{ $slider['key'] }}">
                        <div class="range">
                            <div class="range__head">
                                <label class="field__label" for="{{ $slider['name'] }}">{{ $slider['label'] }} <span class="field__required" aria-hidden="true">*</span></label>
                                <output class="range__value" for="{{ $slider['name'] }}" data-range-output>{{ $level }} · {{ $slider['labels'][$level] ?? '' }}</output>
                            </div>
                            <input class="range__input" type="range" id="{{ $slider['name'] }}" name="{{ $slider['name'] }}" min="1" max="5" step="1" value="{{ $level }}"
                                aria-describedby="{{ $slider['name'] }}-hint" aria-valuetext="{{ $level }}, {{ $slider['labels'][$level] ?? '' }}"
                                data-trait-input data-range-labels="{{ json_encode(array_values($slider['labels']), JSON_UNESCAPED_UNICODE) }}">
                            <div class="range__ends" aria-hidden="true">
                                <span>{{ $slider['labels'][1] }}</span>
                                <span>{{ $slider['labels'][5] }}</span>
                            </div>
                            <p class="field__hint" id="{{ $slider['name'] }}-hint">{{ $slider['hint'] }}</p>
                        </div>
                        @include('components.patient.partials.trait-text', ['trait' => $slider['key'], 'name' => $slider['custom'], 'empty' => ''])
                    </div>
                @endforeach

                <x-form.field type="textarea" name="hidden_concerns" label="Qué le preocupa" optional maxlength="1000" rows="3"
                    placeholder="Ej.: Teme que sea algo grave y no quiere preocupar a su familia."
                    hint="Lo que le inquieta más allá de los síntomas." />
            </section>

            {{-- ================================================================
                 5. Configuración extra
                 ================================================================ --}}
            <details class="form-section form-section--fold" id="section-extra" data-form-section="extra" @if ($errors->has('special_instructions') || filled(old('special_instructions'))) open @endif>
                <summary class="form-section__summary">
                    <h2 class="form-section__title" id="section-extra-title">Configuración extra</h2>
                    <span class="form-section__optional">Opcional</span>
                    <x-ui.icon name="chevron-down" class="form-section__chevron" />
                </summary>
                <div class="form-section__body">
                    <p class="form-section__help">Para afinar comportamientos muy concretos de este caso.</p>

                    <x-form.field type="textarea" name="special_instructions" label="Instrucciones especiales para la IA" optional maxlength="2000" rows="4"
                        placeholder="Ej.: Hacia el final de la consulta, pregunta si tendrá que quedarse ingresado."
                        hint="Reglas escritas con tus palabras." />
                </div>
            </details>

            <div class="patient-form__actions">
                <a class="btn btn--ghost btn--lg" href="{{ route('teacher.patients.index') }}" data-transition-title="Mis pacientes">Cancelar</a>
                <button class="btn btn--primary btn--lg" type="submit">
                    <x-ui.icon name="save" />
                    {{ $submit }}
                </button>
            </div>
        </form>
    </div>

    {{-- Textos automáticos de personalidad, verbosidad y conocimiento --}}
    <script type="application/json" data-form-texts>@json($texts, JSON_UNESCAPED_UNICODE)</script>

    <x-ui.dialog id="form-revert" title="¿Volver al texto automático?" text="Se perderá el texto que has escrito." data-revert-dialog>
        <x-slot:actions>
            <button class="btn btn--ghost" type="button" data-dialog-cancel autofocus>Mantener mi texto</button>
            <button class="btn btn--danger" type="button" data-dialog-confirm>Usar el automático</button>
        </x-slot:actions>
    </x-ui.dialog>
</div>
