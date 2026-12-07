{{--
|--------------------------------------------------------------------------
| Botón de un correo — <x-mail.button :href="…">Crear mi cuenta</x-mail.button>
|--------------------------------------------------------------------------
|
| Un botón "a prueba de balas": una celda de tabla con color y un enlace
| con relleno, que funciona también en Outlook. El relieve de los botones
| de la aplicación, con los bordes derecho e inferior más gruesos.
| Debajo, el enlace escrito por si el botón no se ve.
|
--}}
@props(['href'])
<table role="presentation" class="mail-button" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 12px;">
    <tr>
        <td class="mail-button-cell" align="center" bgcolor="#2b1eb5" style="background-color:#2b1eb5; border:2px solid #191526; border-right-width:5px; border-bottom-width:5px; border-radius:14px;">
            <a href="{{ $href }}" target="_blank" style="display:inline-block; padding:15px 30px; font-family:'Roboto Mono', Menlo, Consolas, 'Courier New', monospace; font-size:16px; font-weight:700; line-height:1.2; color:#ffffff; text-decoration:none; border-radius:12px;">{{ $slot }}</a>
        </td>
    </tr>
</table>
<p class="mail-muted" style="margin:0 0 8px; font-family:'Roboto Mono', Menlo, Consolas, 'Courier New', monospace; font-size:12px; line-height:1.6; color:#3d3552;">
    ¿No funciona el botón? Copia este enlace en el navegador:<br>
    <a class="mail-link" href="{{ $href }}" target="_blank" style="color:#2b1eb5; word-break:break-all;">{{ $href }}</a>
</p>
