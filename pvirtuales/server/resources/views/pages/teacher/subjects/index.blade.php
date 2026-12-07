{{--
|--------------------------------------------------------------------------
| Asignaturas del profesor — SubjectController@index
|--------------------------------------------------------------------------
|
| Idéntica a "Mis pacientes" (decisión de Ismael, 26/11): título que sube
| por palabras, botón grande "Crear" y las asignaturas en desplegables con
| su color. Al abrir una se ve su ficha (<x-subject.item>), no una lista.
|
|   Mis asignaturas   las suyas: Alumnos, Profesores colaboradores,
|                     Editar y Eliminar
|   Colaboro en       sección aparte (decisión de Ismael): sin Editar ni
|                     Eliminar, con el nombre del dueño
|   Crear / Editar    en el sitio, con <x-subject.form>; se envían por
|                     detrás (B-34)
|   Eliminar          aviso con lo que se pierde y escribir el nombre
|                     (B-35: el servidor borra sus pacientes en cascada)
|
| Alumnos y Profesores colaboradores llevan a teacher.subjects.show, la
| siguiente pantalla del rediseño.
|
| Datos: $ownedSubjects (con students, collaborators, patients) y
| $collaboratingSubjects (con students, patients, creator). A estas se les
| cargan aquí los colaboradores con loadMissing().
|
| Comportamiento en js/pages/teacher-subjects.js; estilos en
| 05-pages/teacher-subjects.css y 04-components/patient-list.css.
|
--}}
@php
    $collaboratingSubjects->loadMissing('collaborators');
@endphp

<x-layouts.app>
    <x-slot:title>Mis asignaturas</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-subjects.css') }}">
    </x-slot:styles>

    <div class="teacher-subjects" data-teacher-subjects>

        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Mis asignaturas']]" />

        <div class="teacher-subjects__intro">
            <h1 class="teacher-subjects__title" data-panel-title data-reveal>Mis asignaturas</h1>
            {{-- Con JavaScript, el formulario se abre en el sitio; sin él, es un
                 enlace a su página (subjects/create, Ismael 02/12) --}}
            <a class="btn btn--primary btn--lg teacher-subjects__create" href="{{ route('teacher.subjects.create') }}" data-create-subject data-transition-title="Nueva asignatura" data-panel-help data-reveal>
                <x-ui.icon name="plus" />
                Crear
            </a>
        </div>

        {{-- Avisos del JS tras guardar (la lista se recarga) --}}
        <div data-subjects-flash></div>
        <template data-flash-template="success"><x-ui.alert intent="success"><span data-flash-text></span></x-ui.alert></template>
        <template data-flash-template="danger"><x-ui.alert intent="danger"><span data-flash-text></span></x-ui.alert></template>

        {{-- Aquí crece el formulario de "Crear" --}}
        <div class="teacher-subjects__new" data-create-slot></div>
        <template data-create-template><x-subject.form /></template>

        <section class="teacher-subjects__group" aria-labelledby="owned-title">
            @if ($collaboratingSubjects->isNotEmpty())
                <h2 class="teacher-subjects__heading" id="owned-title">Mis asignaturas</h2>
            @else
                <h2 class="sr-only" id="owned-title">Mis asignaturas</h2>
            @endif

            @forelse ($ownedSubjects as $subject)
                <x-subject.item :subject="$subject" />
            @empty
                <p class="teacher-subjects__empty">Todavía no has creado ninguna asignatura. Empieza con "Crear".</p>
            @endforelse
        </section>

        @if ($collaboratingSubjects->isNotEmpty())
            <section class="teacher-subjects__group" aria-labelledby="collaborating-title">
                <h2 class="teacher-subjects__heading" id="collaborating-title">Colaboro en</h2>
                <p class="teacher-subjects__help">Asignaturas de otros profesores en las que puedes crear pacientes. Solo su dueño puede editarlas o eliminarlas.</p>
                @foreach ($collaboratingSubjects as $subject)
                    <x-subject.item :subject="$subject" :owner="false" />
                @endforeach
            </section>
        @endif
    </div>

    {{-- Eliminar: aviso con lo que se pierde y escribir el nombre --}}
    <dialog class="dialog subject-delete" id="subject-delete" aria-labelledby="subject-delete-title" aria-describedby="subject-delete-text" data-delete-dialog>
        <h2 class="dialog__title" id="subject-delete-title" data-delete-title>¿Eliminar la asignatura?</h2>
        <p class="dialog__text" id="subject-delete-text" data-delete-text></p>
        <div class="dialog__body">
            <div class="field">
                <label class="field__label" for="subject-delete-name" data-delete-label>Escribe el nombre de la asignatura para confirmar</label>
                <input class="input" type="text" id="subject-delete-name" autocomplete="off" spellcheck="false" aria-describedby="subject-delete-hint" data-delete-input>
                <p class="field__hint" id="subject-delete-hint">Tal cual aparece en la lista.</p>
            </div>
        </div>
        <div class="dialog__actions">
            <button class="btn btn--ghost" type="button" data-dialog-cancel>Cancelar</button>
            <button class="btn btn--danger" type="button" aria-disabled="true" aria-describedby="subject-delete-hint" data-dialog-confirm>Eliminar</button>
        </div>
    </dialog>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-subjects.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
