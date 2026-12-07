{{--
| Una fila de síntoma o de hábito tóxico (mismo formato), en <x-patient.form>.
| $i es el número de fila (o "__INDEX__" en la plantilla que copia el JS),
| $row los valores, $reveal las opciones de "cuándo lo cuenta", $kind el
| nombre del campo (symptoms o vices) y $noun el nombre de una fila.
| "¿Qué dice en su lugar?" solo se ve si "Miente" (lo gestiona el JS).
--}}
@php $number = is_int($i) ? $i + 1 : '__NUMBER__'; @endphp
<li class="form-list__item" data-list-item>
    <div class="form-list__head">
        <p class="form-list__name">{{ $noun }} <span data-list-number>{{ $number }}</span></p>
        <button class="btn btn--ghost btn--sm form-list__remove" type="button" data-list-remove aria-label="Quitar {{ mb_strtolower($noun) }} {{ $number }}">
            <x-ui.icon name="x" />
            Quitar
        </button>
    </div>
    <div class="form-row">
        <x-form.field name="{{ $kind }}[{{ $i }}][name]" :label="$noun" maxlength="200" :placeholder="$placeholder" :value="$row['name'] ?? ''" />
        <x-form.field type="select" name="{{ $kind }}[{{ $i }}][reveal]" label="Cuándo lo cuenta" :options="$reveal" placeholder="Elige…"
            :value="$row['reveal'] ?? 'espontaneo'" data-reveal-select />
    </div>
    <div data-lie-field>
        <x-form.field name="{{ $kind }}[{{ $i }}][lie_text]" label="¿Qué dice en su lugar?" optional maxlength="300"
            placeholder="Vacío: la IA se inventa la mentira" :value="$row['lie_text'] ?? ''" />
    </div>
</li>
