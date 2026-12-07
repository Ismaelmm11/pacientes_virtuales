{{--
| Una opción de una pregunta de opción múltiple: el círculo "Correcta"
| (grupo correct_answer; su valor es el texto de la opción, el JS lo
| mantiene al escribir), el texto y el botón de quitarla.
|
| Variables: prefix, index, letter, value, checked. "Quitar" nace oculto:
| sin JavaScript no hace nada; el JS lo muestra si hay más de dos.
| La plantilla para filas nuevas usa index "__INDEX__" y letter
| "__LETTER__", que el JS sustituye.
--}}
<li class="option-row" data-option>
    <label class="option-row__correct">
        <input type="radio" id="{{ $prefix }}-correct-{{ $index }}" name="correct_answer" value="{{ $value }}" @checked($checked) aria-label="Opción {{ $letter }} es la correcta" data-option-correct>
        <span class="option-row__correct-text" aria-hidden="true">Correcta</span>
    </label>
    <input class="input" type="text" id="{{ $prefix }}-option-{{ $index }}" name="options[]" value="{{ $value }}" maxlength="500" placeholder="Opción {{ $letter }}" aria-label="Opción {{ $letter }}" data-option-text>
    <button class="btn btn--ghost btn--icon" type="button" aria-label="Quitar la opción {{ $letter }}" data-remove-option hidden>
        <x-ui.icon name="trash" />
    </button>
</li>
