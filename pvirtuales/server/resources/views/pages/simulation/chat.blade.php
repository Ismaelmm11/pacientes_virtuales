{{--
|--------------------------------------------------------------------------
| Simulación (chat) — SimulationController@start
|--------------------------------------------------------------------------
|
| La consulta: el alumno entrevista al paciente simulado por la IA. Ocupa
| toda la pantalla bajo la cabecera, al estilo de los chats de IA, con una
| columna centrada y márgenes invisibles a los lados.
|
|   Arriba     el nombre del paciente (lo único que se ve de él)
|   Centro     la conversación: mensajes con relieve, sin foto
|   Abajo      la caja de escritura (Enter envía) y "Finalizar consulta"
|
| Datos (CONTRATO-DATOS.md, sección 4):
|   $patient  array plano: id, name, case_title, patient_description, isTeacher.
|             NUNCA un modelo: así el prompt y el diagnóstico no llegan aquí.
|   $history  mensajes {role, content}. El primero es "system", con el
|             prompt y el diagnóstico: aquí se descarta y no llega jamás al
|             HTML ni al JavaScript (B-17). Solo se pintan user y assistant.
|   $aiModel  no se muestra: el alumno no debe saber qué IA le ha tocado.
|
| Alumno: "Finalizar consulta" pide una despedida, el paciente se despide y
| aparece "Ir al cuestionario". Si intenta salir antes, se le avisa de que
| perderá el intento (MAPA-NAVEGACION.md).
| Profesor (prueba del paciente): sin finalizar ni aviso; "Volver" lleva a
| su lista de pacientes (la previsualización ya no está en el diseño).
|
| Comportamiento en js/pages/simulation.js; estilos en
| css/05-pages/simulation.css.
|
--}}
@php
    $isTeacher = (bool) $patient['isTeacher'];

    // Solo los mensajes de la conversación: el "system" nunca sale de aquí
    $messages = array_values(array_filter(
        $history,
        fn ($message) => in_array($message['role'] ?? null, ['user', 'assistant'], true)
    ));

    // El nombre completo también en los textos ("… está pensando"): cortarlo
    // por la primera palabra fallaba con títulos como "el cuerpo es sabio",
    // que hoy llegan como nombre (PENDIENTES.md, B-16)
    $name = $patient['name'];

    // Forma de pensar: fija para cada paciente a partir de su id, hasta que
    // la elija el profesor (PENDIENTES.md, B-18)
    $thinkingVariants = ['cloud', 'face', 'face-hand', 'face-ponder', 'face-both', 'hesitate'];
    $thinkingVariant = $thinkingVariants[$patient['id'] % count($thinkingVariants)];

    // Color de la asignatura para las caritas y el bocadillo. Al chat no le
    // llega la asignatura del paciente: color fijo (PENDIENTES.md, B-19)
    $fill = 'lavender';
@endphp

<x-layouts.app>
    <x-slot:title>Consulta con {{ $name }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/simulation.css') }}">
    </x-slot:styles>

    <div
        class="consult consult--{{ $fill }}"
        data-consult
        data-mode="{{ $isTeacher ? 'teacher' : 'student' }}"
        data-send-url="{{ route('simulation.send') }}"
        data-patient-name="{{ $name }}"
    >

        <div class="consult__top">
            @if ($isTeacher)
                <a class="btn btn--ghost btn--sm consult__back" href="{{ route('teacher.patients.index') }}" data-transition-title="Mis pacientes">
                    <x-ui.icon name="arrow-left" />
                    Volver
                </a>
            @endif
            <h1 class="consult__name">{{ $name }}</h1>
        </div>

        {{-- La conversación. Se puede enfocar para desplazarla con el teclado --}}
        <section class="consult__scroll" tabindex="0" aria-label="Conversación con {{ $name }}" data-consult-scroll>
            <div class="consult__column">
                <ol class="msg-list" data-consult-messages>
                    @foreach ($messages as $message)
                        @if ($message['role'] === 'assistant')
                            <li class="msg msg--patient">
                                <span class="msg__author">{{ $name }}</span>
                                <p class="msg__text">{{ $message['content'] }}</p>
                            </li>
                        @else
                            <li class="msg msg--student">
                                <span class="sr-only">Tú:</span>
                                <p class="msg__text">{{ $message['content'] }}</p>
                            </li>
                        @endif
                    @endforeach
                </ol>

                <x-simulation.thinking :variant="$thinkingVariant" :name="$name" />
            </div>
        </section>

        <div class="consult__bottom">
            {{-- Errores al enviar (la IA no contesta, la sesión ha caducado…) --}}
            <div class="alert alert--danger consult__error" role="alert" data-consult-error hidden>
                <x-ui.icon name="circle-x" class="alert__icon" />
                <p class="alert__body" data-consult-error-text></p>
            </div>

            <noscript>
                <x-ui.alert intent="warning">La consulta necesita JavaScript para enviar los mensajes. Actívalo en tu navegador y recarga la página.</x-ui.alert>
            </noscript>

            <form class="composer" data-composer>
                <label class="sr-only" for="consult-message">Escribe tu pregunta a {{ $name }}</label>
                <textarea
                    class="composer__input"
                    id="consult-message"
                    name="message"
                    rows="1"
                    maxlength="1000"
                    enterkeyhint="send"
                    placeholder="Escribe tu pregunta…"
                    aria-describedby="consult-hint"
                    data-composer-input
                ></textarea>
                <button class="btn btn--primary btn--icon composer__send" type="submit" aria-label="Enviar mensaje" data-composer-send>
                    <x-ui.icon name="send" />
                </button>
            </form>
            <p class="composer__hint" id="consult-hint">Enter para enviar · Mayús + Enter para saltar de línea</p>

            @unless ($isTeacher)
                <div class="consult__end">
                    <button class="btn btn--solid" type="button" data-finish-open>Finalizar consulta</button>
                    <a
                        class="btn btn--primary"
                        href="{{ route('patients.test.take', $patient['id']) }}"
                        data-transition-title="Cuestionario"
                        data-go-test
                        hidden
                    >
                        Ir al cuestionario
                        <x-ui.icon name="arrow-right" />
                    </a>
                </div>
            @endunless
        </div>

        {{-- Avisos para el lector de pantalla: respuestas del paciente y
             "está pensando". Los mensajes propios no se repiten --}}
        <p class="sr-only" role="status" data-consult-announcer></p>
    </div>

    @unless ($isTeacher)
        <x-ui.dialog
            id="consult-finish"
            title="Finalizar consulta"
            text="Escribe tu despedida a {{ $name }}. Cuando conteste, la consulta habrá terminado y no podrás hacerle más preguntas."
            data-finish-dialog
        >
            <form class="field" id="consult-finish-form" data-finish-form novalidate>
                <label class="field__label" for="consult-farewell">Tu despedida</label>
                <textarea
                    class="textarea"
                    id="consult-farewell"
                    rows="3"
                    maxlength="1000"
                    placeholder="Ej.: Muchas gracias por venir. Le haremos unas pruebas y le llamaremos."
                    aria-describedby="consult-farewell-error"
                    data-finish-input
                ></textarea>
                <p class="field__error" id="consult-farewell-error" data-finish-error hidden>
                    <x-ui.icon name="circle-alert" />
                    Escribe una despedida para poder finalizar.
                </p>
            </form>

            <x-slot:actions>
                <button class="btn btn--ghost" type="button" data-dialog-cancel>Seguir con la consulta</button>
                <button class="btn btn--primary" type="submit" form="consult-finish-form">Despedirse y finalizar</button>
            </x-slot:actions>
        </x-ui.dialog>

        <x-ui.dialog
            id="consult-leave"
            title="¿Salir de la consulta?"
            text="Si sales ahora sin finalizar la consulta, perderás el intento con este paciente."
            data-leave-dialog
        >
            <x-slot:actions>
                <button class="btn btn--danger" type="button" data-leave-confirm>Salir y perder el intento</button>
                <button class="btn btn--primary" type="button" data-dialog-cancel autofocus>Seguir en la consulta</button>
            </x-slot:actions>
        </x-ui.dialog>
    @endunless

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/simulation.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
