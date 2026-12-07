{{--
|--------------------------------------------------------------------------
| <x-ui.app-header />
|--------------------------------------------------------------------------
|
| Cabecera de las pantallas autenticadas (alumno, profesor, admin).
|
|   Centro    logotipo "PACIENTES Virtuales", que lleva al panel del rol.
|             "Virtuales" monta sobre la línea inferior de la cabecera.
|   Derecha   escritorio: botón de tema y píldora del usuario con menú.
|             móvil: botón de hamburguesa que abre el panel a pantalla
|             completa (con el tema dentro).
|   Izquierda hueco para la navegación propia de cada rol (slot "nav").
|             El alumno no tiene: su único destino es el panel.
|
| Uso:
|   <x-ui.app-header />
|   <x-ui.app-header>
|       <x-slot:nav>…enlaces del profesor…</x-slot:nav>
|   </x-ui.app-header>
|
| Estilos en css/04-components/app-header.css, user-menu.css y
| mobile-menu.css. Comportamiento en js/modules/app-header.js.
|
--}}
@php
    $user = auth()->user();

    $home = match (true) {
        $user?->isAdmin()   => route('admin.dashboard'),
        $user?->isTeacher() => route('teacher.dashboard'),
        default             => route('student.dashboard'),
    };
@endphp

<header class="app-header">

    @isset($nav)
        <nav class="app-header__nav" aria-label="Principal">{{ $nav }}</nav>
    @endisset

    <a class="app-header__logo" href="{{ $home }}" data-transition-title="Mi panel">
        <span class="app-header__logo-main">Pacientes</span>
        <span class="app-header__logo-accent">Virtuales</span>
    </a>

    <div class="app-header__tools">
        <x-ui.theme-switch class="app-header__theme" />
        <x-ui.user-menu :user="$user" />
        <x-ui.mobile-menu />
    </div>

</header>
