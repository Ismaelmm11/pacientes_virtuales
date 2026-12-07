{{--
|--------------------------------------------------------------------------
| Layout público — SimulAI
|--------------------------------------------------------------------------
|
| Para la parte pública (portada). Es el registro "de marca": más libertad
| expresiva que la aplicación, pero con los mismos tokens y componentes.
|
| Mismos slots que x-layouts.app: title, styles, scripts.
|
--}}
@props(['bodyClass' => null])

<x-layouts.base :title="isset($title) ? (string) $title : null" :body-class="$bodyClass">

    <x-slot:head>{{ $styles ?? '' }}</x-slot:head>

    <x-ui.theme-switch class="landing-theme-switch" />

    <main id="contenido" tabindex="-1">
        {{ $slot }}
    </main>

    <x-slot:scripts>{{ $scripts ?? '' }}</x-slot:scripts>

</x-layouts.base>
