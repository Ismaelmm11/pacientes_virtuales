{{--
|--------------------------------------------------------------------------
| <x-layouts.error> — páginas de error propias
|--------------------------------------------------------------------------
|
| Sustituyen a las de Laravel (resources/views/errors/*.blade.php) para que
| nunca salga una página de error sin el diseño de la aplicación.
|
| Pensado para funcionar aunque algo esté roto: no usa la cabecera de la
| aplicación (necesita el usuario y la base de datos) ni nada que consulte
| datos. Solo el layout base, con sus hojas de estilo.
|
| Props:
|   code     el número del error, grande (404, 419…)
|   title    qué ha pasado, en una frase
|   message  qué puede hacer la persona
|   action   texto del botón (por defecto "Volver al inicio")
|   href     destino del botón (por defecto la portada "/", que lleva al
|            panel de cada rol si hay sesión)
|   isError  false para un aviso que no es un error HTTP (la invitación
|            caducada): el lector no oye "Error <código>:" delante
|
| Con APP_DEBUG=true (local), los errores 500 siguen saliendo con la
| pantalla técnica de Laravel: es lo esperado. En producción se ve esta.
|
--}}
@props([
    'code',
    'title',
    'message',
    'action' => 'Volver al inicio',
    'href'   => null,
    'isError' => true,
])

<x-layouts.base :title="$title">
    <x-slot:head>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/error.css') }}">
    </x-slot:head>

    <main id="contenido" class="error-page" tabindex="-1">
        <div class="error-page__card">
            <a class="error-page__logo" href="{{ url('/') }}" data-transition-title="Inicio">
                <span class="error-page__logo-main">Pacientes</span>
                <span class="error-page__logo-accent">Virtuales</span>
            </a>

            <p class="error-page__code" aria-hidden="true">{{ $code }}</p>
            <h1 class="error-page__title">
                @if ($isError)<span class="sr-only">Error {{ $code }}: </span>@endif{{ $title }}
            </h1>
            <p class="error-page__message">{{ $message }}</p>

            <a class="btn btn--primary btn--lg" href="{{ $href ?? url('/') }}">{{ $action }}</a>
        </div>
    </main>
</x-layouts.base>
