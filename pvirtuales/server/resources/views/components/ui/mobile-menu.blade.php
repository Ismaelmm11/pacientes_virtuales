{{--
|--------------------------------------------------------------------------
| <x-ui.mobile-menu />
|--------------------------------------------------------------------------
|
| Menú de móvil: botón de hamburguesa y un panel a pantalla completa que
| baja desde arriba con el borde inferior en forma de nube.
|
| El panel es un <dialog> abierto con showModal(): el navegador mantiene
| el foco dentro, lo cierra con Esc y bloquea lo de detrás para el teclado
| y el lector de pantalla.
|
| La hamburguesa empieza con [hidden] y la muestra el JS
| (js/modules/app-header.js). Sin JavaScript se ve la píldora del usuario,
| que funciona sin él.
|
| "Perfil" no tiene enlace todavía (PENDIENTES.md, B-15).
|
--}}
<button
    class="btn btn--icon mobile-menu__open"
    type="button"
    aria-label="Abrir menú"
    aria-haspopup="dialog"
    aria-controls="menu-movil"
    aria-expanded="false"
    data-mobile-menu-open
    hidden
>
    <x-ui.icon name="menu" />
</button>

<dialog class="mobile-menu" id="menu-movil" aria-label="Menú" data-mobile-menu>
    <div class="mobile-menu__sheet">

        {{-- En el mismo sitio que la hamburguesa: parece que se transforma --}}
        <button class="btn btn--icon mobile-menu__close" type="button" aria-label="Cerrar menú" data-mobile-menu-close>
            <x-ui.icon name="x" />
        </button>

        <nav class="mobile-menu__body" aria-label="Cuenta">
            <ul class="mobile-menu__list">
                <li>
                    <a class="mobile-menu__link" role="link" aria-disabled="true">Perfil</a>
                </li>
                <li>
                    <form method="POST" action="{{ route('logout') }}" data-transition-title="Hasta pronto">
                        @csrf
                        <button class="mobile-menu__link" type="submit">Cerrar sesión</button>
                    </form>
                </li>
            </ul>

            <x-ui.theme-switch class="mobile-menu__theme" />
        </nav>

    </div>
</dialog>
