{{--
|--------------------------------------------------------------------------
| <x-ui.user-menu :user="$user" />
|--------------------------------------------------------------------------
|
| Píldora con el nombre del usuario y su menú (escritorio). Es un
| <details>: se abre y se cierra sin JavaScript. El JS solo añade cerrarlo
| con Esc o con un clic fuera.
|
| "Perfil" no tiene enlace todavía (PENDIENTES.md, B-15): va sin href y con
| aria-disabled, así que el lector de pantalla lo anuncia como no disponible.
|
| Cerrar sesión es un formulario POST con CSRF, nunca un enlace.
|
--}}
@props(['user'])

<details class="user-menu" data-user-menu>
    <summary class="btn btn--pill user-menu__toggle">
        {{-- En pantallas estrechas (solo sin JavaScript, si no va la hamburguesa)
             se ve el icono y el nombre queda para el lector de pantalla --}}
        <x-ui.icon name="user" class="user-menu__icon" />
        <span class="user-menu__name">{{ $user->full_name }}</span>
        <x-ui.icon name="chevron-down" class="user-menu__chevron" />
    </summary>

    <div class="user-menu__panel">
        <ul class="user-menu__list">
            <li>
                <a class="user-menu__item" role="link" aria-disabled="true">
                    <x-ui.icon name="user" />
                    Perfil
                </a>
            </li>
            <li>
                <form method="POST" action="{{ route('logout') }}" data-transition-title="Hasta pronto">
                    @csrf
                    <button class="user-menu__item" type="submit">
                        <x-ui.icon name="log-out" />
                        Cerrar sesión
                    </button>
                </form>
            </li>
        </ul>
    </div>
</details>
