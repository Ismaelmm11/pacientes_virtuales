{{--
|--------------------------------------------------------------------------
| <x-ui.theme-switch />
|--------------------------------------------------------------------------
|
| Interruptor día / noche (basado en Órbita, Vol. 14 · B02, con los colores
| de la aplicación). Sin elección guardada se ve el tema del sistema; al
| pulsarlo, el tema nuevo se extiende desde él como una mancha de tinta.
| La lógica vive en public/js/modules/theme.js, que el layout ya carga.
|
| Es un role="switch": el lector de pantalla dice "Modo oscuro, activado /
| desactivado". El dibujo (sol, luna, nubes, estrellas) es decorativo.
|
| Acepta clases extra:  <x-ui.theme-switch class="mi-clase" />
|
--}}
<button
    type="button"
    role="switch"
    aria-checked="false"
    aria-label="Modo oscuro"
    {{ $attributes->merge(['class' => 'theme-switch']) }}
    data-theme-switch
>
    <span class="theme-switch__star theme-switch__star--1" aria-hidden="true"></span>
    <span class="theme-switch__star theme-switch__star--2" aria-hidden="true"></span>
    <span class="theme-switch__star theme-switch__star--3" aria-hidden="true"></span>
    <span class="theme-switch__star theme-switch__star--4" aria-hidden="true"></span>
    <span class="theme-switch__cloud theme-switch__cloud--1" aria-hidden="true"></span>
    <span class="theme-switch__cloud theme-switch__cloud--2" aria-hidden="true"></span>
    <span class="theme-switch__knob" aria-hidden="true">
        <span class="theme-switch__crater theme-switch__crater--1"></span>
        <span class="theme-switch__crater theme-switch__crater--2"></span>
        <span class="theme-switch__crater theme-switch__crater--3"></span>
    </span>
</button>
