{{--
|--------------------------------------------------------------------------
| <x-simulation.thinking :variant="…" :name="…" />
|--------------------------------------------------------------------------
|
| "El paciente está pensando": se ve mientras se espera la respuesta de la
| IA. Seis formas de pensar (prototipo: prototipos/chat-pensando.html):
|
|   cloud        A  · bocadillo de pensamiento con "?", "…" y "?!"
|   face         B  · carita que mira de un lado a otro
|   face-hand    B1 · carita con la mano en la barbilla (gesto 🤔)
|   face-ponder  B2 · carita que mira arriba, con ceja y boca torcida
|   face-both    B3 · carita con las dos cosas
|   hesitate     C  · titubea: escribe, duda y borra (el texto lo pone el JS)
|
| La elegirá el profesor para cada paciente (PENDIENTES.md, B-18). Mientras
| tanto, la vista del chat la saca del id del paciente.
|
| Empieza oculto ([hidden]) y lo muestra js/pages/simulation.js. Todo es
| aria-hidden: al lector de pantalla se le avisa aparte, con texto.
| Estilos en css/05-pages/simulation.css.
|
--}}
@props([
    'variant' => 'face',
    'name',
])

@php
    $faceModifiers = [
        'face'        => '',
        'face-hand'   => 'face--hand face--alive',
        'face-ponder' => 'face--ponder face--alive',
        'face-both'   => 'face--hand face--ponder face--alive',
    ];
@endphp

<div class="thinking" data-thinking data-variant="{{ $variant }}" aria-hidden="true" hidden>
    <span class="msg__author">{{ $name }}</span>

    <div class="thinking__stage">
        @if ($variant === 'cloud')
            <svg class="cloud" viewBox="0 0 150 96">
                <defs>
                    <g id="cloud-shape">
                        <circle cx="52" cy="44" r="17"/>
                        <circle cx="66" cy="26" r="18"/>
                        <circle cx="90" cy="22" r="19"/>
                        <circle cx="112" cy="36" r="17"/>
                        <circle cx="104" cy="54" r="16"/>
                        <circle cx="78" cy="56" r="18"/>
                        <circle cx="82" cy="40" r="24"/>
                    </g>
                </defs>
                <g class="cloud__trail">
                    <circle cx="12" cy="88" r="4"/>
                    <circle cx="26" cy="74" r="6"/>
                </g>
                <g class="cloud__body">
                    <use href="#cloud-shape" class="cloud__edge" transform="translate(3 3)"/>
                    <use href="#cloud-shape" class="cloud__edge"/>
                    <use href="#cloud-shape" class="cloud__fill"/>
                    <text class="cloud__symbol" x="82" y="51">?</text>
                    <text class="cloud__symbol" x="82" y="47">…</text>
                    <text class="cloud__symbol" x="82" y="51">?!</text>
                </g>
            </svg>

        @elseif ($variant === 'hesitate')
            <div class="hesitate"><span data-hesitate-text>Mmm…</span><span class="hesitate__caret"></span></div>

        @else
            {{-- Las cuatro caritas comparten dibujo; cambian los modificadores --}}
            <svg class="face {{ $faceModifiers[$variant] ?? '' }}" viewBox="0 0 96 96">
                <g class="face__head">
                    <rect class="face__shadow" x="10" y="10" width="70" height="70" rx="24"/>
                    <rect class="face__skin" x="6" y="6" width="70" height="70" rx="24"/>
                    <path class="face__line face__brow-left" d="M20 22 q8 -5 16 0"/>
                    <path class="face__line face__brow-right" d="M46 22 q8 -5 16 0"/>
                    <g class="face__eyes">
                        <circle class="face__eye" cx="28" cy="37" r="10"/>
                        <circle class="face__eye" cx="54" cy="37" r="10"/>
                        <circle class="face__pupil" cx="28" cy="37" r="4.5"/>
                        <circle class="face__pupil" cx="54" cy="37" r="4.5"/>
                    </g>
                    <path class="face__line face__mouth" d="M32 60 h18"/>

                    @if (str_contains($faceModifiers[$variant] ?? '', 'face--hand'))
                        {{-- Gesto 🤔: pulgar en la mejilla, puño bajo la barbilla
                             e índice en horizontal apoyado en ella --}}
                        <g class="face__hand">
                            <rect class="face__hand-skin" x="59" y="56" width="8.5" height="20" rx="4.25" transform="rotate(-22 63 72)"/>
                            <rect class="face__hand-skin" x="47" y="69" width="21" height="21" rx="9"/>
                            <rect class="face__hand-skin" x="40" y="75" width="15" height="6.5" rx="3.25"/>
                            <rect class="face__hand-skin" x="41.5" y="80.5" width="13.5" height="6.5" rx="3.25"/>
                            <rect class="face__hand-skin" x="43.5" y="86" width="11.5" height="6" rx="3"/>
                            <rect class="face__hand-skin face__finger" x="31" y="68" width="30" height="8" rx="4"/>
                        </g>
                    @endif
                </g>
            </svg>
        @endif
    </div>

    <p class="thinking__label" data-thinking-label></p>
</div>
