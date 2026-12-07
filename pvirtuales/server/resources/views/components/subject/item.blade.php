{{--
|--------------------------------------------------------------------------
| Una asignatura del profesor — <x-subject.item>
|--------------------------------------------------------------------------
|
| Como las asignaturas de "Mis pacientes" (decisión de Ismael, 26/11):
| desplegable con el color de la asignatura, su nombre y un resumen. Al
| abrirlo, en vez de la lista de pacientes, la ficha de la asignatura con
| la misma forma que la ficha de un paciente (04-components/patient-list.css):
| iniciales grandes, sus datos y los botones.
|
|   Dueño         Alumnos, Profesores colaboradores y Editar; Eliminar
|                 aparte, abajo (con aviso y escribiendo el nombre: B-35)
|   Colaborador   Alumnos y Profesores colaboradores, y quién es el dueño.
|                 El servidor no le deja editarla ni borrarla
|
| Editar abre el formulario en el sitio (<x-subject.form>, en la
| plantilla [data-subject-form]); lo hace js/pages/teacher-subjects.js.
| Sin JavaScript, Editar lleva a su página (subjects/edit) y Eliminar no
| se muestra (no habría confirmación).
|
| Props: subject (con students, collaborators y patients cargados; y
| creator si colabora), owner (bool).
|
--}}
@props(['subject', 'owner' => true])

@php
    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];
    $fill = $fills[($subject->id - 1) % count($fills)];

    $initials = collect(preg_split('/\s+/u', trim($subject->name)))
        ->filter()
        ->take(2)
        ->map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)))
        ->implode('');

    $count = fn (int $n, string $one, string $many) => $n . ' ' . ($n === 1 ? $one : $many);

    $students = $subject->students->count();
    $collaborators = $subject->collaborators->count();
    $patients = $subject->patients->count();
    $published = $subject->patients->where('is_published', true)->count();

    $patientsLabel = $count($patients, 'paciente', 'pacientes')
        . ($patients ? ' (' . $count($published, 'publicado', 'publicados') . ')' : '');

    $missing = 'Sin indicar';
    $fields = array_filter([
        ['label' => 'Código', 'value' => $subject->code],
        ['label' => 'Institución', 'value' => $subject->institution],
        ['label' => 'Alumnos', 'value' => $count($students, 'alumno', 'alumnos')],
        ['label' => 'Profesores colaboradores', 'value' => $count($collaborators, 'profesor', 'profesores')],
        ['label' => 'Pacientes', 'value' => $patientsLabel],
        $owner ? null : ['label' => 'Propietario', 'value' => $subject->creator?->full_name],
    ]);
@endphp

<details
    class="disclosure disclosure--{{ $fill }} subject subject-item"
    data-subject-id="{{ $subject->id }}"
    data-subject-name="{{ $subject->name }}"
>
    <summary class="disclosure__summary subject__summary">
        <h3 class="subject__name">{{ $subject->name }}</h3>
        <span class="subject__meta">
            {{ $count($students, 'alumno', 'alumnos') }} · {{ $count($patients, 'paciente', 'pacientes') }}
        </span>
        <x-ui.icon name="chevron-down" class="disclosure__chevron subject__chevron" />
    </summary>

    <div class="disclosure__body subject__body subject-item__body" data-subject-body>
        <div class="subject-item__view" data-subject-view>
            <hr class="patient__rule" data-disclosure-item>

            <div class="patient__case">
                <span class="avatar avatar--lg avatar--relief avatar--{{ $fill }} patient__photo" aria-hidden="true" data-disclosure-item>{{ $initials }}</span>

                <dl class="patient__data">
                    @foreach ($fields as $field)
                        <div data-disclosure-item>
                            <dt>{{ $field['label'] }}</dt>
                            <dd>{{ filled($field['value']) ? $field['value'] : $missing }}</dd>
                        </div>
                    @endforeach
                </dl>
            </div>

            <div class="patient__action patient__action--many subject-item__actions" data-disclosure-item>
                <a class="btn btn--ghost btn--lg patient__button" href="{{ route('teacher.subjects.show', $subject) }}#alumnos" data-transition-title="{{ $subject->name }}">
                    <x-ui.icon name="users" />
                    Alumnos
                </a>
                <a class="btn btn--ghost btn--lg patient__button" href="{{ route('teacher.subjects.show', $subject) }}#colaboradores" data-transition-title="{{ $subject->name }}">
                    <x-ui.icon name="user" />
                    Profesores colaboradores
                </a>
                @if ($owner)
                    {{-- Con JavaScript se edita en el sitio; sin él, su página --}}
                    <a class="btn btn--ghost btn--lg patient__button" href="{{ route('teacher.subjects.edit', $subject) }}" data-edit-subject data-transition-title="Editar asignatura">
                        <x-ui.icon name="pencil" />
                        Editar
                    </a>
                @endif
            </div>

            @if ($owner)
                <div class="patient__danger" data-disclosure-item>
                    <form
                        method="POST"
                        action="{{ route('teacher.subjects.destroy', $subject) }}"
                        data-delete-subject
                        data-name="{{ $subject->name }}"
                        data-patients="{{ $patients }}"
                        data-students="{{ $students }}"
                        hidden
                    >
                        @csrf
                        @method('DELETE')
                        <button class="btn btn--danger btn--sm" type="submit">
                            <x-ui.icon name="trash" />
                            Eliminar asignatura
                        </button>
                    </form>
                </div>
            @endif
        </div>

        @if ($owner)
            <template data-subject-form><x-subject.form :subject="$subject" /></template>
        @endif
    </div>
</details>
