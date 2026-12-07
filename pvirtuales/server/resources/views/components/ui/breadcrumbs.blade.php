{{--
|--------------------------------------------------------------------------
| Migas de pan — <x-ui.breadcrumbs :items="[…]">
|--------------------------------------------------------------------------
|
| Dónde está el usuario y cómo volver (Ismael, 30/11: "si entra a
| pacientes la única forma de volver atrás es con el logo"). Van arriba
| del contenido, justo bajo la cabecera, en todas las páginas menos los
| paneles de inicio, la consulta y el cuestionario del alumno. Sustituyen
| a los antiguos "← Mis pacientes".
|
|   Ordenador   la ruta entera: Mi panel › Mis pacientes › Cuestionario
|   Móvil       solo "← la anterior" (por debajo de 40rem)
|
| Al pulsar una, la cortina entre páginas lleva su nombre.
|
| Props:
|   items       [['label' => 'Mi panel', 'href' => …], …, ['label' => 'Actual']]
|               El último es la página actual: sin enlace y con
|               aria-current="page"
|   standalone  true en páginas sin columna propia (las tarjetas centradas
|               de error-page): les da la anchura y el margen de arriba
|
| Estilos en 04-components/breadcrumbs.css.
|
--}}
@props(['items', 'standalone' => false])

@php
    $items = array_values($items);
    $last = count($items) - 1;
@endphp

<nav {{ $attributes->class(['breadcrumbs', 'breadcrumbs--standalone' => $standalone]) }} aria-label="Estás aquí">
    <ol class="breadcrumbs__list">
        @foreach ($items as $index => $item)
            <li @class(['breadcrumbs__item', 'breadcrumbs__item--parent' => $index === $last - 1])>
                @if ($index < $last)
                    <a class="breadcrumbs__link" href="{{ $item['href'] }}">
                        <x-ui.icon name="arrow-left" class="breadcrumbs__back" />
                        {{ $item['label'] }}
                    </a>
                    <span class="breadcrumbs__separator" aria-hidden="true">›</span>
                @else
                    <span class="breadcrumbs__current" aria-current="page">{{ $item['label'] }}</span>
                @endif
            </li>
        @endforeach
    </ol>
</nav>
