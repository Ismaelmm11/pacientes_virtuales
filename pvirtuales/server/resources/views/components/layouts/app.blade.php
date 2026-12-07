{{--
|--------------------------------------------------------------------------
| Layout de la aplicación — SimulAI
|--------------------------------------------------------------------------
|
| Para las pantallas autenticadas (alumno, profesor, admin).
|
| Uso:
|   <x-layouts.app>
|       <x-slot:title>Mis pacientes</x-slot:title>
|       <x-slot:styles>
|           <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patients.css') }}">
|       </x-slot:styles>
|
|       …contenido…
|
|       <x-slot:scripts>
|           <script src="{{ versioned_asset('js/pages/patients.js') }}" type="module"></script>
|       </x-slot:scripts>
|   </x-layouts.app>
|
| Estructura: cabecera común (<x-ui.app-header>) y el contenido. Sin barra
| lateral: el menú va en la cabecera.
|
| Prop flash (por defecto true): pinta los avisos de sesión. Con
| :flash="false" no se pintan, para una pantalla que da su propio mensaje
| en lugar de uno del servidor que no encaja (vista puente
| pages/student/patients).
|
--}}
@props(['flash' => true])

<x-layouts.base :title="isset($title) ? (string) $title : null">

    <x-slot:head>
        {{-- "Virtuales" del logotipo se ve nada más cargar: la fuente se pide ya --}}
        <link rel="preload" href="{{ asset('fonts/FleurDeLeah-Regular.woff2') }}" as="font" type="font/woff2" crossorigin>
        {{ $styles ?? '' }}
    </x-slot:head>

    <x-ui.app-header />

    <main id="contenido" tabindex="-1">

        {{-- Avisos de sesión: los controladores redirigen con ->with('success'|'info'|'error') --}}
        @if ($flash && session('success'))
            <x-ui.alert intent="success">{{ session('success') }}</x-ui.alert>
        @endif

        {{-- 'info': p. ej. "El profesor revisará las preguntas abiertas" al enviar el cuestionario --}}
        @if ($flash && session('info'))
            <x-ui.alert intent="info">{{ session('info') }}</x-ui.alert>
        @endif

        @if ($flash && session('error'))
            <x-ui.alert intent="danger">{{ session('error') }}</x-ui.alert>
        @endif

        {{ $slot }}

    </main>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/modules/app-header.js') }}" type="module"></script>
        <script src="{{ versioned_asset('js/modules/disclosure.js') }}" type="module"></script>
        {{ $scripts ?? '' }}
    </x-slot:scripts>

</x-layouts.base>
