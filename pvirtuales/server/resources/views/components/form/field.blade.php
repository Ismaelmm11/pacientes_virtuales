{{--
|--------------------------------------------------------------------------
| <x-form.field> — un campo de formulario completo
|--------------------------------------------------------------------------
|
| Etiqueta, control, ayuda y error, ya enlazados para el lector de pantalla
| (WCAG 3.3.1, 3.3.2). Estilos en 04-components/field.css.
|
|   <x-form.field name="case_title" label="Título del caso" required
|       hint="Lo verán los alumnos en su panel." placeholder="Ej.: …" />
|   <x-form.field type="textarea" name="frase_inicial" label="Frase inicial" … />
|   <x-form.field type="select" name="patient_gender" label="Género"
|       :options="['masculino' => 'Masculino', …]" placeholder="Selecciona…" />
|
| Props:
|   name         nombre del campo; admite corchetes ("ejemplo_coherencia[pregunta]")
|   label        etiqueta visible
|   type         text (defecto), number, email, textarea o select
|   hint         ayuda bajo el control (opcional)
|   required     obligatorio: asterisco y "required"
|   optional     marca "(opcional)" junto a la etiqueta
|   options      para select: [valor => texto]
|   placeholder  ejemplo dentro del control; en select, la primera opción vacía
|   value        valor por defecto. Manda old(): tras un error de validación,
|                o al editar (el controlador mete los datos en old())
|   id           id del control (por defecto, sale del nombre)
|   errorText    texto propio para el error (sustituye al del servidor)
|
| El resto de atributos (min, max, maxlength, rows, data-…) van al control.
|
--}}
@props([
    'name',
    'label',
    'type'        => 'text',
    'hint'        => null,
    'required'    => false,
    'optional'    => false,
    'options'     => [],
    'placeholder' => null,
    'value'       => null,
    'id'          => null,
    'errorText'   => null,
])

@php
    // "a[b][c]" → "a.b.c" para old() y los errores; "a-b-c" para el id
    $dotName = trim(str_replace(['[', ']'], ['.', ''], $name), '.');
    $id = $id ?? str_replace('.', '-', $dotName);
    $current = old($dotName, $value);
    // errorText: nuestro texto en vez del del servidor (que puede llegar en
    // inglés si el FormRequest no trae sus mensajes, B-52)
    $error = $errors->first($dotName);
    if ($error && $errorText) {
        $error = $errorText;
    }

    $describedBy = collect([$hint ? "{$id}-hint" : null, $error ? "{$id}-error" : null])->filter()->implode(' ');

    $control = $attributes->merge(array_filter([
        'id'               => $id,
        'name'             => $name,
        'required'         => $required ?: null,
        'aria-invalid'     => $error ? 'true' : null,
        'aria-describedby' => $describedBy ?: null,
        'placeholder'      => $type === 'select' ? null : $placeholder,
    ], fn ($v) => $v !== null));
@endphp

<div class="field">
    <label class="field__label" for="{{ $id }}">
        {{ $label }}
        @if ($required)<span class="field__required" aria-hidden="true">*</span>@endif
        @if ($optional)<span class="field__optional">(opcional)</span>@endif
    </label>

    @if ($type === 'textarea')
        <textarea {{ $control->merge(['class' => 'textarea']) }}>{{ $current }}</textarea>
    @elseif ($type === 'select')
        <div class="select-wrap">
            <select {{ $control->merge(['class' => 'select']) }}>
                <option value="">{{ $placeholder ?? 'Selecciona…' }}</option>
                @foreach ($options as $optionValue => $optionLabel)
                    <option value="{{ $optionValue }}" @selected((string) $current === (string) $optionValue)>{{ $optionLabel }}</option>
                @endforeach
            </select>
        </div>
    @else
        <input {{ $control->merge(['class' => 'input', 'type' => $type, 'value' => $current]) }}>
    @endif

    @if ($hint)
        <p class="field__hint" id="{{ $id }}-hint">{{ $hint }}</p>
    @endif

    @if ($error)
        <p class="field__error" id="{{ $id }}-error">
            <x-ui.icon name="circle-alert" />
            {{ $error }}
        </p>
    @endif
</div>
