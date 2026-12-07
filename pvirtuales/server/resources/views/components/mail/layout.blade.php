{{--
|--------------------------------------------------------------------------
| Plantilla de los correos — <x-mail.layout>
|--------------------------------------------------------------------------
|
| Con la estética de la aplicación (30/11), pero hecha para programas de
| correo, que no cargan nuestro CSS ni casi nunca nuestras fuentes
| (FRONTEND.md, sección 12):
|
|   - Tablas y estilos en línea (el único sitio donde se permite style="").
|   - Colores de los tokens copiados en hexadecimal.
|   - El relieve sin box-shadow (Outlook y Gmail lo quitan): la tarjeta y
|     el botón llevan los bordes derecho e inferior más gruesos, que se
|     ven como la sombra dura de la aplicación en todos los programas.
|   - Fuentes: Londrina Solid y Roboto Mono con @font-face donde se
|     admiten (Apple Mail, iPhone); en el resto, fuentes del sistema.
|   - Logotipo en PNG (public/images/email/logo.png y logo-dark.png),
|     sacado de las fuentes reales (escenario email-logo); con texto
|     alternativo si se bloquean las imágenes.
|   - Tema oscuro con prefers-color-scheme donde se admite (Apple Mail);
|     Gmail y Outlook aplican el suyo y no se controla del todo.
|
| Props:
|   title       el <title> del documento (el asunto)
|   preheader   la línea que muchos programas enseñan tras el asunto
|
| Slots: (por defecto) el contenido de la tarjeta; footer, la letra
| pequeña de abajo.
|
| Piezas: <x-mail.title>, <x-mail.text>, <x-mail.button>, <x-mail.subject>.
|
--}}
@props(['title', 'preheader' => ''])

@php
    $display = "'Londrina Solid', 'Arial Black', 'Trebuchet MS', Arial, sans-serif";
    $mono = "'Roboto Mono', Menlo, Consolas, 'Courier New', monospace";
@endphp
<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>{{ $title }}</title>
    <style>
        @font-face { font-family: 'Londrina Solid'; font-weight: 900; src: url('{{ asset('fonts/LondrinaSolid-Black.woff2') }}') format('woff2'); }
        @font-face { font-family: 'Roboto Mono'; font-weight: 100 700; src: url('{{ asset('fonts/RobotoMono-VariableFont_wght.woff2') }}') format('woff2'); }

        body { margin: 0; padding: 0; width: 100% !important; -webkit-text-size-adjust: 100%; }
        a { color: #2b1eb5; }

        /* Móvil: menos relleno y titular algo menor */
        @media (max-width: 620px) {
            .mail-pad { padding: 28px 22px !important; }
            .mail-title { font-size: 30px !important; }
            .mail-button a { display: block !important; }
        }

        /* Tema oscuro: los tokens oscuros de la aplicación */
        @media (prefers-color-scheme: dark) {
            .mail-bg { background-color: #16121f !important; }
            .mail-card { background-color: #1e1a29 !important; border-color: #040208 !important; }
            .mail-ink { color: #f7fafd !important; }
            .mail-muted { color: #e0e7f0 !important; }
            .mail-rule { border-color: #353040 !important; }
            .mail-logo-light { display: none !important; }
            .mail-logo-dark { display: block !important; max-height: none !important; overflow: visible !important; }
            .mail-button-cell { background-color: #8887f4 !important; border-color: #040208 !important; }
            .mail-button-cell a { color: #16121f !important; }
            .mail-link { color: #8887f4 !important; }
            .mail-fill-rose { background-color: #3f2d35 !important; }
            .mail-fill-lavender { background-color: #2a314a !important; }
            .mail-fill-blue { background-color: #1b3743 !important; }
            .mail-fill-mint { background-color: #1d3a2a !important; }
            .mail-fill-aqua { background-color: #1c3938 !important; }
            .mail-fill-cyan { background-color: #103a3d !important; }
            .mail-subject { border-color: #040208 !important; }
        }
    </style>
</head>
<body class="mail-bg" style="margin:0; padding:0; background-color:#f7fafd;">

    {{-- Lo que se ve tras el asunto en la bandeja; oculto en el correo --}}
    @if ($preheader)
        <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#f7fafd;">{{ $preheader }}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
    @endif

    <table role="presentation" class="mail-bg" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f7fafd;">
        <tr>
            <td align="center" style="padding:32px 12px 40px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%; max-width:600px;">

                    {{-- Logotipo (y su versión clara para el tema oscuro) --}}
                    <tr>
                        <td align="center" style="padding:0 0 24px;">
                            <a href="{{ url('/') }}" style="text-decoration:none;">
                                <img class="mail-logo-light" src="{{ asset('images/email/logo.png') }}" width="163" height="74" alt="Pacientes Virtuales" style="display:block; width:163px; height:auto; border:0; font-family:{{ $display }}; font-size:24px; color:#191526;">
                                <!--[if !mso]><!-->
                                <img class="mail-logo-dark" src="{{ asset('images/email/logo-dark.png') }}" width="163" height="74" alt="Pacientes Virtuales" style="display:none; max-height:0; overflow:hidden; width:163px; height:auto; border:0;">
                                <!--<![endif]-->
                            </a>
                        </td>
                    </tr>

                    {{-- La tarjeta, con el relieve hecho de bordes --}}
                    <tr>
                        <td class="mail-card" style="background-color:#ffffff; border:2px solid #191526; border-right-width:6px; border-bottom-width:6px; border-radius:20px;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td class="mail-pad mail-ink" style="padding:40px 44px; font-family:{{ $mono }}; font-size:15px; line-height:1.6; color:#191526;">
                                        {{ $slot }}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    {{-- Letra pequeña --}}
                    @isset($footer)
                        <tr>
                            <td class="mail-muted" align="center" style="padding:24px 20px 0; font-family:{{ $mono }}; font-size:12px; line-height:1.6; color:#3d3552;">
                                {{ $footer }}
                            </td>
                        </tr>
                    @endisset
                    <tr>
                        <td class="mail-muted" align="center" style="padding:16px 20px 0; font-family:{{ $mono }}; font-size:12px; line-height:1.6; color:#3d3552;">
                            Pacientes Virtuales · Simulación clínica con pacientes de IA
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
