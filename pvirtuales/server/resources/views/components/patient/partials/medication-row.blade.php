{{-- Una fila de medicación en <x-patient.form>. $i: número o "__INDEX__"; $row: valores --}}
@php $number = is_int($i) ? $i + 1 : '__NUMBER__'; @endphp
<li class="form-list__item" data-list-item>
    <div class="form-list__head">
        <p class="form-list__name">Medicamento <span data-list-number>{{ $number }}</span></p>
        <button class="btn btn--ghost btn--sm form-list__remove" type="button" data-list-remove aria-label="Quitar medicamento {{ $number }}">
            <x-ui.icon name="x" />
            Quitar
        </button>
    </div>
    <div class="form-row">
        <x-form.field name="medications[{{ $i }}][name]" label="Medicamento" maxlength="200" placeholder="Ej.: Paracetamol 500 mg" :value="$row['name'] ?? ''" />
        <x-form.field name="medications[{{ $i }}][frequency]" label="Cuándo lo toma" maxlength="200" placeholder="Ej.: Una vez al día, cuando se acuerda" :value="$row['frequency'] ?? ''" />
    </div>
</li>
