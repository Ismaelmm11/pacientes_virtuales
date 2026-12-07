{{--
|--------------------------------------------------------------------------
| Pacientes del profesor — PatientController@index
|--------------------------------------------------------------------------
|
| Como el panel del alumno (decisión de Ismael, 25/11): asignaturas en
| desplegables cerrados y, dentro, cada paciente con su ficha. Arriba, un
| botón grande "Crear". Cada paciente:
|
|   Insignia      Publicado (verde) o Borrador (neutra)
|   Editar        → teacher.patients.edit
|   Cuestionario  → teacher.patients.test
|   Simular       menú para elegir la IA → simulation.start (transición)
|   Publicar /    POST teacher.patients.publish, siempre con confirmación.
|   Despublicar   Lo envía el JS por detrás y recarga la lista: el servidor
|                 manda después a la previsualización, que ya no está en el
|                 diseño (PENDIENTES.md, B-25). Publicar exige al menos una
|                 pregunta: se avisa antes de enviar
|   Eliminar      DELETE teacher.patients.destroy, con confirmación. Sin
|                 JavaScript no se muestra (no habría confirmación)
|
| Datos: $patients (del profesor, con subject). Aquí se añaden la identidad
| y el número de preguntas con load()/loadCount(): dos consultas, no una por
| paciente.
|
| Comportamiento en js/pages/teacher-patients.js; estilos de la lista en
| 04-components/patient-list.css y de la pantalla en
| 05-pages/teacher-patients.css.
|
--}}
@php
    $patients->load('identity')->loadCount('questions');

    // Mismo color por asignatura que en el panel del alumno
    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];

    // IA con las que puede probar el profesor (las que estén configuradas)
    $aiNames = ['claude' => 'Claude', 'openai' => 'ChatGPT', 'gemini' => 'Gemini', 'grok' => 'Grok', 'mistral' => 'Mistral'];
    $providers = array_intersect_key($aiNames, config('ai.providers', []));

    $groups = $patients
        ->groupBy(fn ($patient) => $patient->subject_id ?? 0)
        ->map(fn ($items, $subjectId) => [
            'id'       => (int) $subjectId,
            'name'     => $items->first()->subject?->name ?? 'Sin asignatura',
            'fill'     => $subjectId ? $fills[($subjectId - 1) % count($fills)] : 'lavender',
            'patients' => $items->sortBy('case_title', SORT_NATURAL | SORT_FLAG_CASE)->values(),
        ])
        ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
        ->values();
@endphp

<x-layouts.app>
    <x-slot:title>Mis pacientes</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-patients.css') }}">
    </x-slot:styles>

    <div class="teacher-patients" data-teacher-patients>

        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Mis pacientes']]" />

        <div class="teacher-patients__intro">
            <h1 class="teacher-patients__title" data-panel-title data-reveal>Mis pacientes</h1>
            <a class="btn btn--primary btn--lg teacher-patients__create" href="{{ route('teacher.patients.create') }}" data-transition-title="Nuevo paciente" data-panel-help data-reveal>
                <x-ui.icon name="plus" />
                Crear
            </a>
        </div>

        {{-- Avisos del JS tras publicar o despublicar (la lista se recarga).
             Las plantillas traen el aviso ya hecho, con su icono --}}
        <div data-teacher-flash></div>
        <template data-flash-template="success"><x-ui.alert intent="success"><span data-flash-text></span></x-ui.alert></template>
        <template data-flash-template="danger"><x-ui.alert intent="danger"><span data-flash-text></span></x-ui.alert></template>

        @forelse ($groups as $group)
            @php
                $total = $group['patients']->count();
                $drafts = $group['patients']->where('is_published', false)->count();
            @endphp

            <details class="disclosure disclosure--{{ $group['fill'] }} subject" data-subject="{{ $group['id'] }}">
                <summary class="disclosure__summary subject__summary">
                    <h2 class="subject__name">{{ $group['name'] }}</h2>
                    <span class="subject__meta">
                        {{ $total }} {{ $total === 1 ? 'paciente' : 'pacientes' }}
                        @if ($drafts > 0)
                            · {{ $drafts }} en borrador
                        @endif
                    </span>
                    <x-ui.icon name="chevron-down" class="disclosure__chevron subject__chevron" />
                </summary>

                <div class="disclosure__body subject__body">
                    @foreach ($group['patients'] as $patient)
                        @php
                            $item = [
                                'id'         => $patient->id,
                                'case_title' => $patient->case_title,
                                'identity'   => [
                                    'patient_name'     => $patient->identity?->patient_name,
                                    'patient_age'      => $patient->identity?->patient_age,
                                    'patient_gender'   => $patient->identity?->patient_gender,
                                    'occupation'       => $patient->identity?->occupation,
                                    'education_level'  => $patient->identity?->education_level,
                                    'personal_context' => $patient->identity?->personal_context,
                                ],
                            ];
                            $published = (bool) $patient->is_published;
                        @endphp

                        <x-patient.item
                            :patient="$item"
                            :fill="$group['fill']"
                            :status="$published ? 'Publicado' : 'Borrador'"
                            :badge="$published ? 'success' : ''"
                            actions-class="patient__action--many"
                            data-patient-id="{{ $patient->id }}"
                        >
                            <a class="btn btn--ghost btn--lg patient__button" href="{{ route('teacher.patients.edit', $patient) }}" data-transition-title="Editar paciente">
                                <x-ui.icon name="pencil" />
                                Editar
                            </a>

                            <a class="btn btn--ghost btn--lg patient__button" href="{{ route('teacher.patients.test', $patient) }}">
                                <x-ui.icon name="clipboard-check" />
                                Cuestionario
                            </a>

                            {{-- Elegir la IA: un <details>, funciona sin JavaScript --}}
                            <details class="ai-menu" data-ai-menu>
                                <summary class="btn btn--primary btn--lg patient__button ai-menu__toggle">
                                    <x-ui.icon name="message-circle" />
                                    Simular
                                    <x-ui.icon name="chevron-down" class="ai-menu__chevron" />
                                </summary>
                                <ul class="ai-menu__panel" aria-label="Elige la IA para simular">
                                    @foreach ($providers as $key => $name)
                                        <li>
                                            <a class="ai-menu__item"
                                               href="{{ route('simulation.start', ['aiModel' => $key, 'patientId' => $patient->id]) }}" data-transition-title="Consulta">
                                                {{ $name }}
                                            </a>
                                        </li>
                                    @endforeach
                                </ul>
                            </details>

                            <form
                                method="POST"
                                action="{{ route('teacher.patients.publish', $patient) }}"
                                data-publish-form
                                data-published="{{ $published ? '1' : '0' }}"
                                data-has-questions="{{ $patient->questions_count > 0 ? '1' : '0' }}"
                                data-case-title="{{ $patient->case_title }}"
                            >
                                @csrf
                                <button class="btn {{ $published ? 'btn--solid' : 'btn--done' }} btn--lg patient__button" type="submit">
                                    <x-ui.icon :name="$published ? 'eye-off' : 'eye'" />
                                    {{ $published ? 'Despublicar' : 'Publicar' }}
                                </button>
                            </form>

                            <x-slot:danger>
                                <form
                                    method="POST"
                                    action="{{ route('teacher.patients.destroy', ['patient' => $patient, 'origen' => 'index']) }}"
                                    data-delete-form
                                    data-case-title="{{ $patient->case_title }}"
                                    hidden
                                >
                                    @csrf
                                    @method('DELETE')
                                    <button class="btn btn--danger btn--sm" type="submit">
                                        <x-ui.icon name="trash" />
                                        Eliminar paciente
                                    </button>
                                </form>
                            </x-slot:danger>
                        </x-patient.item>
                    @endforeach
                </div>
            </details>
        @empty
            <p class="teacher-patients__empty">Todavía no has creado ningún paciente. Empieza con "Crear".</p>
        @endforelse
    </div>

    {{-- Una ventana para las tres confirmaciones: el JS pone el texto --}}
    <x-ui.dialog id="teacher-confirm" title="¿Seguro?" text=" " data-teacher-dialog>
        <x-slot:actions>
            <button class="btn btn--ghost" type="button" data-dialog-cancel autofocus>Cancelar</button>
            <button class="btn btn--primary" type="button" data-dialog-confirm>Confirmar</button>
        </x-slot:actions>
    </x-ui.dialog>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-patients.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
