{{--
|--------------------------------------------------------------------------
| Crear la cuenta desde una invitación — RegistrationController
|--------------------------------------------------------------------------
|
| A la que lleva "Crear mi cuenta" de los correos de invitación. Plan
| aprobado por Ismael (30/11): el aspecto de la entrada (el título
| "PACIENTES Virtuales" y la tarjeta del formulario con el borde del color
| de acción), quién invita y a qué asignatura, el email fijo y los campos
| que pide CreateAccountRequest:
|
|   first_name (≤ 100) · last_name (≤ 150) · birth_date (antes de hoy) ·
|   gender (male / female / other) · password (≥ 8) + password_confirmation
|
| La fecha de nacimiento y el género son obligatorios para el servidor
| (D-03: si sobran, se quitarán allí). Al crearla, el servidor inicia
| sesión y manda a "/", que lleva al panel: la cortina dice "Mi panel".
|
| Datos: $email y $token. Quién invita y a qué asignatura no los manda el
| controlador: la vista los lee de la invitación (B-49).
|
| Comportamiento en js/pages/register.js; estilos en 05-pages/auth.css.
|
--}}
@php
    $invitation = \App\Models\UserInvitation::with(['invitedBy', 'subject'])->where('token', $token)->first();
    $inviter = $invitation?->invitedBy?->full_name;
    $subjectName = $invitation?->subject?->name;
    $isTeacher = $invitation && $invitation->role_id === \App\Models\Role::TEACHER_ID;

    $genders = ['female' => 'Mujer', 'male' => 'Hombre', 'other' => 'Prefiero no decirlo'];
    $maxBirth = now()->subDay()->format('Y-m-d');
@endphp

<x-layouts.landing body-class="auth">
    <x-slot:title>Crea tu cuenta</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/auth.css') }}">
    </x-slot:styles>

    <div class="auth">
        <p class="auth__logo" aria-hidden="true">
            <span class="auth__logo-main">Pacientes</span>
            <span class="auth__logo-accent">Virtuales</span>
        </p>

        <form class="auth-card" method="POST" action="{{ route('register.create') }}" aria-labelledby="register-title" novalidate data-register data-transition-title="Mi panel">
            @csrf
            <input type="hidden" name="token" value="{{ $token }}">

            <h1 class="auth-card__title" id="register-title">Crea tu cuenta</h1>

            @if ($inviter || $subjectName)
                <p class="auth-card__invite">
                    {{ $inviter ? $inviter . ' te ha invitado' : 'Te han invitado' }}
                    @if ($subjectName)
                        {{ $isTeacher ? 'a colaborar en' : 'a' }} <strong>{{ $subjectName }}</strong>.
                    @endif
                </p>
            @endif

            @if ($errors->any())
                <div class="alert alert--danger" role="alert" tabindex="-1" data-register-errors>
                    <x-ui.icon name="circle-x" class="alert__icon" />
                    <div class="alert__body">
                        <p class="alert__title">Revisa estos datos</p>
                        <ul class="auth-card__errors">
                            @foreach ($errors->keys() as $field)
                                <li><a href="#register-{{ str_replace('_', '-', $field) }}">{{ $errors->first($field) }}</a></li>
                            @endforeach
                        </ul>
                    </div>
                </div>
            @endif

            <div class="field">
                <label class="field__label" for="register-email">Email</label>
                <input class="input" id="register-email" type="email" value="{{ $email }}" readonly aria-describedby="register-email-hint">
                <p class="field__hint" id="register-email-hint">Es al que llegó la invitación: con él entrarás.</p>
            </div>

            <div class="auth-card__row">
                <x-form.field name="first_name" id="register-first-name" label="Nombre" required maxlength="100" autocomplete="given-name" />
                <x-form.field name="last_name" id="register-last-name" label="Apellidos" required maxlength="150" autocomplete="family-name" />
            </div>

            <div class="auth-card__row">
                <x-form.field name="birth_date" id="register-birth-date" type="date" label="Fecha de nacimiento" required :max="$maxBirth" autocomplete="bday" />
                <x-form.field name="gender" id="register-gender" type="select" label="Género" required :options="$genders" placeholder="Elige una opción" />
            </div>
            <p class="field__hint auth-card__why">La fecha de nacimiento y el género los pide la plataforma para completar tu perfil.</p>

            {{-- Contraseña, con el ojo de la entrada --}}
            @foreach ([['password', 'Contraseña', 'new-password', 'Al menos 8 caracteres.'], ['password_confirmation', 'Repite la contraseña', 'new-password', null]] as [$name, $label, $autocomplete, $hint])
                @php
                    $id = 'register-' . str_replace('_', '-', $name);
                    $error = $name === 'password' ? $errors->first('password') : null;
                    $describedBy = collect([$hint ? "{$id}-hint" : null, "{$id}-live", $error ? "{$id}-error" : null])->filter()->implode(' ');
                @endphp
                <div class="field">
                    <label class="field__label" for="{{ $id }}">{{ $label }}<span class="field__required" aria-hidden="true">*</span></label>
                    <div class="password-field">
                        <input
                            class="input"
                            id="{{ $id }}"
                            type="password"
                            name="{{ $name }}"
                            autocomplete="{{ $autocomplete }}"
                            minlength="8"
                            required
                            aria-describedby="{{ $describedBy }}"
                            @if ($error) aria-invalid="true" @endif
                            data-password="{{ $name }}"
                        >
                        <button class="password-field__toggle" type="button" aria-controls="{{ $id }}" aria-pressed="false" aria-label="Mostrar contraseña" data-password-toggle hidden>
                            <x-ui.icon name="eye" class="password-field__icon password-field__icon--show" />
                            <x-ui.icon name="eye-off" class="password-field__icon password-field__icon--hide" />
                        </button>
                    </div>
                    @if ($hint)
                        <p class="field__hint" id="{{ $id }}-hint">{{ $hint }}</p>
                    @endif
                    {{-- Lo que el JS dice mientras se escribe --}}
                    <p class="field__error" id="{{ $id }}-live" aria-live="polite" data-password-live hidden></p>
                    @if ($error)
                        <p class="field__error" id="{{ $id }}-error">
                            <x-ui.icon name="circle-alert" />{{ $error }}
                        </p>
                    @endif
                </div>
            @endforeach

            <button class="auth-card__submit" type="submit">Crear mi cuenta</button>

            <p class="auth-card__note">¿Ya tienes cuenta? <a href="{{ route('login') }}">Inicia sesión</a>.</p>
        </form>
    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/register.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.landing>
