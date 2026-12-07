{{--
|--------------------------------------------------------------------------
| Layout base — SimulAI
|--------------------------------------------------------------------------
|
| Esqueleto común a TODAS las páginas: <html>, <head>, hojas de estilo del
| sistema, tema y JS global. No se usa directamente en las vistas: lo usan
| los layouts de cada registro.
|
|   x-layouts.app      → la aplicación (alumno, profesor, admin)
|   x-layouts.landing  → la parte pública (portada)
|
| Props:   title, bodyClass
| Slots:   head (CSS de la pantalla), scripts (JS de la pantalla), slot
|
--}}
@props([
    'title'     => null,
    'bodyClass' => null,
])

@php
    /*
     | Hojas de estilo del sistema, en el orden de las capas.
     | Cada una va en su propio <link> y se descargan en paralelo; el orden
     | de la cascada lo fija layers.css, que tiene que ir el primero.
     */
    $stylesheets = [
        'css/layers.css',
        'css/01-settings/tokens.css',
        'css/02-generic/fonts.css',
        'css/02-generic/reset.css',
        'css/03-elements/base.css',
        'css/04-components/skip-link.css',
        'css/04-components/button.css',
        'css/04-components/badge.css',
        'css/04-components/chip.css',
        'css/04-components/field.css',
        'css/04-components/password-field.css',
        'css/04-components/card.css',
        'css/04-components/alert.css',
        'css/04-components/data-list.css',
        'css/04-components/avatar.css',
        'css/04-components/theme-switch.css',
        'css/04-components/disclosure.css',
        'css/04-components/app-header.css',
        'css/04-components/user-menu.css',
        'css/04-components/mobile-menu.css',
        'css/04-components/dialog.css',
        'css/04-components/message.css',
        'css/04-components/patient-list.css',
        'css/04-components/form-choice.css',
        'css/04-components/breadcrumbs.css',
        'css/04-components/tabs.css',
        'css/04-components/item-row.css',
        'css/04-components/page-transition.css',
        'css/06-utilities/utilities.css',
    ];

    /*
     | Módulos JS que otros módulos importan. El import map les pone versión
     | igual que al resto de ficheros: sin esto, tras un despliegue el
     | navegador podría seguir usando una copia antigua de un módulo importado.
     | Añadir aquí cada fichero nuevo de public/js/modules/ que se importe.
     */
    $importedModules = [
        'js/modules/crowd.js',
        'js/modules/password-toggle.js',
        'js/modules/title-reveal.js',
        'js/modules/smooth.js',
        'js/modules/page-transition.js',
        'js/modules/tabs.js',
    ];

    $importMap = ['imports' => []];
    foreach ($importedModules as $module) {
        $importMap['imports'][asset($module)] = versioned_asset($module);
    }
@endphp
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="color-scheme" content="light dark">

    <title>{{ $title ? $title . ' · SimulAI' : 'SimulAI' }}</title>

    {{--
        Se ejecuta ANTES del primer pintado. Va en línea y en el <head> a
        propósito: si esperase a un fichero externo se vería un parpadeo.
          - Marca <html class="js">: el CSS puede ocultar lo que se va a
            animar sin dejarlo oculto para quien no tiene JavaScript.
          - Aplica el tema guardado: sin esto la página se vería un instante
            en claro antes de pasar a oscuro.
          - Si se llega desde una transición entre pantallas, marca
            .pt-arriving: la página se pinta ya cubierta por la lámina
            (ver js/modules/page-transition.js).
    --}}
    <script>
        document.documentElement.classList.add('js');
        try {
            var t = localStorage.getItem('simulai-theme');
            if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
        } catch (e) {}
        try {
            if (sessionStorage.getItem('simulai-pt') !== null && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                document.documentElement.classList.add('pt-arriving');
            }
        } catch (e) {}
    </script>

    {{-- Las dos fuentes que se ven nada más cargar: se piden ya --}}
    <link rel="preload" href="{{ asset('fonts/RobotoMono-VariableFont_wght.woff2') }}" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="{{ asset('fonts/LondrinaSolid-Black.woff2') }}" as="font" type="font/woff2" crossorigin>

    {{-- Tiene que ir antes de cualquier <script type="module"> --}}
    <script type="importmap">{!! json_encode($importMap, JSON_UNESCAPED_SLASHES) !!}</script>

    @foreach ($stylesheets as $stylesheet)
        <link rel="stylesheet" href="{{ versioned_asset($stylesheet) }}">
    @endforeach

    {{-- CSS propio de la pantalla (capa pages) --}}
    {{ $head ?? '' }}
</head>
<body @if ($bodyClass) class="{{ $bodyClass }}" @endif>

    <a class="skip-link" href="#contenido">Saltar al contenido</a>

    {{-- Lámina de la transición entre pantallas. Va al principio para que,
         al llegar desde una transición, se pinte ya cubriendo la página. --}}
    <div class="page-transition" aria-hidden="true" data-page-transition>
        <div class="page-transition__dim"></div>
        <div class="page-transition__card">
            {{-- El logotipo, en el mismo sitio que en la cabecera --}}
            <div class="page-transition__bar">
                <span class="app-header__logo">
                    <span class="app-header__logo-main">Pacientes</span>
                    <span class="app-header__logo-accent">Virtuales</span>
                </span>
            </div>
            <p class="page-transition__title" id="pt-title"></p>
        </div>
    </div>
    <p class="page-transition__status" role="status" data-page-transition-status></p>
    {{-- El nombre que se veía al salir de la pantalla anterior, antes del primer pintado --}}
    <script>
        try {
            var ptTitle = sessionStorage.getItem('simulai-pt');
            // Sin nombre guardado, el de esta página (su <title> sin " · SimulAI")
            if (ptTitle !== null) {
                document.getElementById('pt-title').textContent = ptTitle || document.title.replace(/\s*·\s*SimulAI$/, '');
            }
        } catch (e) {}
    </script>

    {{ $slot }}

    {{-- data-ink-worklet: la mancha de tinta del cambio de tema (ver theme.js) --}}
    <script src="{{ versioned_asset('js/modules/theme.js') }}" data-ink-worklet="{{ versioned_asset('js/modules/ink-paint.js') }}" defer></script>
    <script src="{{ versioned_asset('js/modules/page-transition.js') }}" type="module"></script>

    {{-- JS propio de la pantalla --}}
    {{ $scripts ?? '' }}

</body>
</html>
