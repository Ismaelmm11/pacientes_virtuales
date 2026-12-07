{{--
|--------------------------------------------------------------------------
| <x-ui.dialog id="…" title="…">
|--------------------------------------------------------------------------
|
| Ventana de confirmación (estilos en css/04-components/dialog.css). Es un
| <dialog> nativo: la abre el JavaScript de la pantalla con showModal().
|
|   id       obligatorio; el título recibe "{id}-title" y la explicación
|            "{id}-text", para enlazarlos con aria-labelledby/describedby
|   title    titular de la ventana
|   text     explicación bajo el titular (opcional)
|   slot     contenido extra (opcional): un campo, una lista…
|   actions  los botones, con el principal el ÚLTIMO. El que lleve
|            "autofocus" recibe el foco al abrir; si no, el primer
|            elemento enfocable
|
| Uso:
|   <x-ui.dialog id="salir" title="¿Salir de la consulta?" text="…">
|       <x-slot:actions>
|           <button class="btn btn--danger" type="button" data-confirm>Salir</button>
|           <button class="btn btn--primary" type="button" data-cancel autofocus>Seguir aquí</button>
|       </x-slot:actions>
|   </x-ui.dialog>
|
--}}
@props([
    'id',
    'title',
    'text' => null,
])

<dialog
    {{ $attributes->merge(['class' => 'dialog']) }}
    id="{{ $id }}"
    aria-labelledby="{{ $id }}-title"
    @if ($text) aria-describedby="{{ $id }}-text" @endif
>
    <h2 class="dialog__title" id="{{ $id }}-title">{{ $title }}</h2>

    @if ($text)
        <p class="dialog__text" id="{{ $id }}-text">{{ $text }}</p>
    @endif

    @if (trim($slot) !== '')
        <div class="dialog__body">{{ $slot }}</div>
    @endif

    @isset($actions)
        <div class="dialog__actions">{{ $actions }}</div>
    @endisset
</dialog>
