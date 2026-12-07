{{--
| El texto que recibirá la IA para un rasgo (personalidad, cuánto habla,
| conocimiento médico) y la opción de escribir uno propio, en <x-patient.form>.
| $trait: personality | verbosity | knowledge; $name: campo del texto propio;
| $empty: lo que se ve si aún no hay nada elegido.
| El texto automático lo pone el JS con los textos del servidor. Si se usa
| el automático, el campo propio se desactiva y no se envía.
--}}
@php $custom = filled(old($name)); @endphp
<div class="trait-text" data-trait-text="{{ $trait }}">
    <div class="trait-text__auto" data-trait-auto-box @if ($custom) hidden @endif>
        <p class="trait-text__label">Así se lo explicaremos a la IA:</p>
        <p class="trait-text__body" data-trait-auto>{{ $empty }}</p>
    </div>
    <div data-trait-custom @unless ($custom) hidden @endunless>
        <x-form.field type="textarea" :name="$name" label="Tu texto para la IA" maxlength="1000" rows="4"
            hint="Sustituye al texto automático." />
    </div>
    <button class="btn btn--ghost btn--sm trait-text__toggle" type="button" data-trait-toggle aria-expanded="{{ $custom ? 'true' : 'false' }}" hidden>
        {{ $custom ? 'Usar el texto automático' : 'Escribir mi propio texto' }}
    </button>
</div>
