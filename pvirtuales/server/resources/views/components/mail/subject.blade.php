{{--
|--------------------------------------------------------------------------
| La asignatura en una tarjeta de su color — <x-mail.subject>
|--------------------------------------------------------------------------
|
| El mismo color que tiene en la aplicación (fills[(id - 1) % 6], como en
| "Mis pacientes"), con su relieve de bordes. Nombre grande y, debajo,
| institución, código y profesor.
|
| Props: asignatura (Subject), teacher (User).
|
--}}
@props(['asignatura', 'teacher'])

@php
    $fills = [
        'lavender' => '#94a3d5',
        'mint'     => '#b8edce',
        'blue'     => '#a5d7ee',
        'rose'     => '#bca0ac',
        'aqua'     => '#bce6e4',
        'cyan'     => '#6ed3db',
    ];
    $name = array_keys($fills)[($asignatura->id - 1) % count($fills)];
    $color = $fills[$name];
    $rows = array_filter([
        'Institución' => $asignatura->institution,
        'Código'      => $asignatura->code,
        'Profesor'    => $teacher->full_name,
    ], fn ($value) => filled($value));
    $mono = "'Roboto Mono', Menlo, Consolas, 'Courier New', monospace";
@endphp

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 4px;">
    <tr>
        <td class="mail-subject mail-fill-{{ $name }}" bgcolor="{{ $color }}" style="background-color:{{ $color }}; border:2px solid #191526; border-right-width:4px; border-bottom-width:4px; border-radius:16px; padding:20px 22px;">
            <p class="mail-ink" style="margin:0 0 2px; font-family:{{ $mono }}; font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#191526;">Asignatura</p>
            <p class="mail-ink" style="margin:0 0 14px; font-family:'Londrina Solid', 'Arial Black', 'Trebuchet MS', Arial, sans-serif; font-size:26px; font-weight:900; line-height:1.1; color:#191526;">{{ $asignatura->name }}</p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                @foreach ($rows as $label => $value)
                    <tr>
                        <td class="mail-ink" style="padding:2px 16px 2px 0; font-family:{{ $mono }}; font-size:12px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#191526; vertical-align:top; white-space:nowrap;">{{ $label }}</td>
                        <td class="mail-ink" style="padding:2px 0; font-family:{{ $mono }}; font-size:14px; color:#191526;">{{ $value }}</td>
                    </tr>
                @endforeach
            </table>
        </td>
    </tr>
</table>
