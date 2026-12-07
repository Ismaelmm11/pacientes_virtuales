{{--
| Un párrafo de un correo — <x-mail.text>…</x-mail.text>
| muted: texto secundario (notas, letra pequeña dentro de la tarjeta).
--}}
@props(['muted' => false])
<p class="{{ $muted ? 'mail-muted' : 'mail-ink' }}" style="margin:0 0 16px; font-family:'Roboto Mono', Menlo, Consolas, 'Courier New', monospace; font-size:{{ $muted ? '13px' : '15px' }}; line-height:1.6; color:{{ $muted ? '#3d3552' : '#191526' }};">{{ $slot }}</p>
