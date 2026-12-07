{{--
|--------------------------------------------------------------------------
| Página de aviso dentro de la aplicación — <x-page.notice>
|--------------------------------------------------------------------------
|
| Una tarjeta centrada con el diseño de las páginas de error, pero con la
| cabecera de la aplicación y sus migas. Para lo que todavía no está
| ("Próximamente", el panel de administración) y para las páginas que ya
| no existen en el diseño nuevo y llevan al panel (vistas puente).
|
| Props:
|   title        qué pasa, en una frase (también el <title>)
|   message      qué puede hacer la persona
|   action       texto del botón (sin él, no hay botón)
|   href         destino del botón
|   breadcrumbs  la ruta de las migas (opcional)
|   flash        false para no pintar los avisos de sesión (si el servidor
|                manda con uno que confunde)
|
| Estilos en 05-pages/error.css (.error-page--inline).
|
--}}
@props(['title', 'message', 'action' => null, 'href' => null, 'breadcrumbs' => [], 'flash' => true])

<x-layouts.app :flash="$flash">
    <x-slot:title>{{ $title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/error.css') }}">
    </x-slot:styles>

    @if ($breadcrumbs)
        <x-ui.breadcrumbs standalone :items="$breadcrumbs" />
    @endif

    <div class="error-page error-page--inline">
        <div class="error-page__card">
            {{ $slot }}
            <h1 class="error-page__title">{{ $title }}</h1>
            <p class="error-page__message">{{ $message }}</p>
            @if ($action && $href)
                <a class="btn btn--primary btn--lg" href="{{ $href }}">{{ $action }}</a>
            @endif
        </div>
    </div>
</x-layouts.app>
