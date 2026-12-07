{{--
|--------------------------------------------------------------------------
| Portada pública e inicio de sesión — SimulAI
|--------------------------------------------------------------------------
|
| Una sola vista con dos estados que comparten el título:
|
|   intro → portada (ruta "home")
|   login → formulario de acceso (ruta "login")
|
| Al pulsar "Acceder", home.js cambia de estado sin recargar: el título se
| queda quieto, la introducción desaparece y el marco del formulario se
| dibuja saliendo de los lados del título. La URL pasa a /login, así que
| recargar, el botón "atrás" y los errores de validación funcionan igual.
| Sin JavaScript, "Acceder" es un enlace normal a /login.
|
| Variables:
|   $mode  'intro' (por defecto) | 'login'  → lo pasa LoginController
|
| Piezas:
|   - Título animado con GSAP + SplitText        → public/js/pages/home.js
|   - Marco dibujado con GSAP + DrawSVG          → public/js/pages/home.js
|   - Multitud de personajes en <canvas>         → public/js/modules/crowd.js
|
--}}
@php
    $mode = ($mode ?? 'intro') === 'login' ? 'login' : 'intro';

    // Tras un error de validación se muestra el estado final sin animar:
    // repetir la entrada del título en cada intento fallido cansa
    $instant = $errors->any();
@endphp

<x-layouts.landing body-class="home">

    <x-slot:title>{{ $mode === 'login' ? 'Iniciar sesión' : 'Pacientes virtuales' }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/01-settings/illustration.css') }}">
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/home.css') }}">
    </x-slot:styles>

    <section
        class="hero"
        data-hero
        data-state="{{ $mode }}"
        data-home-url="{{ route('home') }}"
        data-login-url="{{ route('login') }}"
        @if ($instant) data-instant @endif
    >

        {{-- Marco del formulario. Lo dibuja home.js midiendo el título --}}
        <svg class="hero__frame" aria-hidden="true" focusable="false" data-frame>
            <path class="hero__frame-fill" data-frame-fill />
            <path class="hero__frame-line" data-frame-line />
            <path class="hero__frame-line" data-frame-line />
        </svg>

        <h1 class="hero__title">
            {{-- Lo que leen los lectores de pantalla y los buscadores --}}
            <span class="sr-only">Pacientes virtuales</span>

            {{-- Lo que se ve y se anima. Oculto para lectores: SplitText lo
                 parte en letras y se leería deletreado. --}}
            <span class="hero__title-main" aria-hidden="true" data-reveal data-hero-main>Pacientes</span>
            <span class="hero__title-accent" aria-hidden="true" data-reveal data-hero-accent>Virtuales</span>
        </h1>

        {{-- ============================================================ --}}
        {{-- Estado "intro"                                                --}}
        {{-- ============================================================ --}}
        <div class="hero__intro" data-intro>
            <div class="hero__description">
                <p class="hero__lead" data-reveal data-intro-item>
                    Practica entrevistas clínicas con pacientes virtuales impulsados por IA.
                </p>
                <p class="hero__text" data-reveal data-intro-item>
                    Conversa, explora y entrena tu razonamiento clínico en un entorno seguro antes de enfrentarte a pacientes reales.
                </p>
                <p class="hero__text" data-reveal data-intro-item>
                    Una plataforma desarrollada por el grupo IA2.
                </p>
            </div>

            <a class="hero__cta" href="{{ route('login') }}" data-reveal data-intro-item data-open-login>Acceder</a>
        </div>

        {{-- ============================================================ --}}
        {{-- Estado "login"                                                --}}
        {{-- ============================================================ --}}
        <div class="hero__login" data-login>
            <form class="login" method="POST" action="{{ route('login.submit') }}" aria-labelledby="login-title" data-transition-title="Mi panel">
                @csrf

                <h2 class="login__title" id="login-title" data-reveal data-login-item>Iniciar sesión</h2>

                <div class="field" data-reveal data-login-item>
                    <label class="field__label" for="login-email">Email</label>
                    <input
                        class="input"
                        id="login-email"
                        type="email"
                        name="email"
                        value="{{ old('email') }}"
                        autocomplete="username"
                        inputmode="email"
                        spellcheck="false"
                        required
                        @error('email') aria-invalid="true" aria-describedby="login-email-error" @enderror
                    >
                    @error('email')
                        <p class="field__error" id="login-email-error">
                            <x-ui.icon name="circle-alert" />{{ $message }}
                        </p>
                    @enderror
                </div>

                <div class="field" data-reveal data-login-item>
                    <label class="field__label" for="login-password">Contraseña</label>
                    <div class="password-field">
                        <input
                            class="input"
                            id="login-password"
                            type="password"
                            name="password"
                            autocomplete="current-password"
                            required
                            @error('password') aria-invalid="true" aria-describedby="login-password-error" @enderror
                        >
                        <button
                            class="password-field__toggle"
                            type="button"
                            aria-controls="login-password"
                            aria-pressed="false"
                            aria-label="Mostrar contraseña"
                            data-password-toggle
                            hidden
                        >
                            <x-ui.icon name="eye" class="password-field__icon password-field__icon--show" />
                            <x-ui.icon name="eye-off" class="password-field__icon password-field__icon--hide" />
                        </button>
                    </div>
                    @error('password')
                        <p class="field__error" id="login-password-error">
                            <x-ui.icon name="circle-alert" />{{ $message }}
                        </p>
                    @enderror
                </div>

                <label class="check" data-reveal data-login-item>
                    <input type="checkbox" name="remember" value="1" @checked(old('remember'))>
                    Mantener la sesión iniciada
                </label>

                <button class="hero__cta login__submit" type="submit" data-reveal data-login-item>Entrar</button>

                <p class="login__note" data-reveal data-login-item>
                    ¿No tienes cuenta? El acceso es por invitación de tu profesor.
                </p>

                <a class="login__back" href="{{ route('home') }}" data-reveal data-login-item data-close-login>
                    <x-ui.icon name="arrow-left" />Volver
                </a>
            </form>
        </div>

    </section>

    {{-- Decorativa: oculta para lectores de pantalla --}}
    <canvas
        class="crowd"
        aria-hidden="true"
        data-crowd
        data-sprite="{{ asset('img/illustrations/open-peeps-sheet.png') }}"
    ></canvas>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/DrawSVGPlugin.min.js') }}" defer></script>
        {{-- Los módulos se ejecutan después de los defer anteriores, en orden --}}
        <script src="{{ versioned_asset('js/pages/home.js') }}" type="module"></script>
    </x-slot:scripts>

</x-layouts.landing>
