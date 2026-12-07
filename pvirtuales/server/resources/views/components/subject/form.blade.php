{{--
|--------------------------------------------------------------------------
| Crear o editar una asignatura — <x-subject.form>
|--------------------------------------------------------------------------
|
| Tres campos, los que valida SubjectController (store / update): name
| (obligatorio, hasta 100), code e institution (obligatorios). Se abre en
| el sitio: "Crear" arriba de la lista y "Editar" dentro de la asignatura
| (decisión de Ismael, 26/11).
|
| Lo envía js/pages/teacher-subjects.js por detrás, con
| Accept: application/json: si falta algo, el servidor responde 422 y los
| errores se pintan aquí sin recargar; si va bien, la lista se recarga con
| su aviso (el servidor mandaría a la página de detalle, B-34). Los textos
| de error son nuestros, no los del servidor.
|
| Props: subject (null para una nueva); cancelHref, en las páginas sin
| JavaScript (subjects/create y edit): Cancelar es un enlace a la lista.
|
--}}
@props(['subject' => null, 'cancelHref' => null])

@php
    // En su propia página (sin JavaScript) el título es el de la página
    $heading = $cancelHref ? 'h1' : 'h3';
@endphp

@php
    $key = $subject ? "subject-{$subject->id}" : 'subject-new';
    $action = $subject
        ? route('teacher.subjects.update', $subject)
        : route('teacher.subjects.store');
@endphp

<form class="subject-form" method="POST" action="{{ $action }}" aria-labelledby="{{ $key }}-title" novalidate data-subject-form-element>
    @csrf
    @if ($subject)
        @method('PUT')
    @endif

    <{{ $heading }} class="subject-form__title" id="{{ $key }}-title" tabindex="-1" data-form-title>
        {{ $subject ? 'Editar la asignatura' : 'Nueva asignatura' }}
    </{{ $heading }}>

    <div class="alert alert--danger" role="alert" tabindex="-1" data-form-errors hidden>
        <x-ui.icon name="circle-x" class="alert__icon" />
        <div class="alert__body">
            <p class="alert__title" data-form-errors-title>Falta algo para guardar</p>
            <ul class="subject-form__error-list" data-form-error-list></ul>
        </div>
    </div>

    <x-form.field name="name" :id="$key . '-name'" label="Nombre" :value="$subject?->name" required maxlength="100" data-field="name" error-text="Escribe el nombre de la asignatura (hasta 100 caracteres)." />

    <div class="subject-form__row">
        <x-form.field name="code" :id="$key . '-code'" label="Código" hint="Por ejemplo, MED-301." :value="$subject?->code" required data-field="code" error-text="Escribe el código de la asignatura." />
        <x-form.field name="institution" :id="$key . '-institution'" label="Institución" hint="La universidad o el centro." :value="$subject?->institution" required data-field="institution" error-text="Escribe la institución." />
    </div>

    <div class="subject-form__actions">
        @if ($cancelHref)
            <a class="btn btn--ghost" href="{{ $cancelHref }}">Cancelar</a>
        @else
            <button class="btn btn--ghost" type="button" data-cancel>Cancelar</button>
        @endif
        <button class="btn btn--primary" type="submit">
            <x-ui.icon name="save" />
            {{ $subject ? 'Guardar cambios' : 'Crear asignatura' }}
        </button>
    </div>
</form>
