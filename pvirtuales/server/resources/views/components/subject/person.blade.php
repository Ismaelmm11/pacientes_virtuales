{{--
|--------------------------------------------------------------------------
| Una persona de la asignatura (alumno o colaborador) — <x-subject.person>
|--------------------------------------------------------------------------
|
| Iniciales, nombre y email; a la derecha, "Quitar" (si se puede). Quitar
| es un DELETE con confirmación (js/pages/teacher-subject.js): sin
| JavaScript no se muestra.
|
| Props: user, remove (URL del DELETE, o null si no se puede quitar),
| what ("alumno" o "profesor": para el texto de la confirmación).
|
--}}
@props(['user', 'remove' => null, 'what' => 'alumno'])

@php
    $name = trim($user->full_name) ?: $user->email;
    $initials = collect(preg_split('/\s+/u', $name))
        ->filter()
        ->take(2)
        ->map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)))
        ->implode('');
@endphp

<li class="person" data-person data-search="{{ mb_strtolower($name . ' ' . $user->email) }}">
    <span class="avatar avatar--sm avatar--round person__avatar" aria-hidden="true">{{ $initials }}</span>
    <span class="person__text">
        <span class="person__name">{{ $name }}</span>
        <span class="person__email">{{ $user->email }}</span>
    </span>
    @if ($remove)
        <form method="POST" action="{{ $remove }}" class="person__remove" data-remove-person data-name="{{ $name }}" data-what="{{ $what }}" hidden>
            @csrf
            @method('DELETE')
            <button class="btn btn--ghost btn--sm" type="submit">
                <x-ui.icon name="x" />
                Quitar<span class="sr-only"> a {{ $name }}</span>
            </button>
        </form>
    @endif
</li>
