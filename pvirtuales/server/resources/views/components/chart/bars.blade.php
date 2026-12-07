{{--
|--------------------------------------------------------------------------
| Gráfico de barras horizontales — <x-chart.bars>
|--------------------------------------------------------------------------
|
| Una serie, una barra por fila con su etiqueta encima y el valor en la
| punta. Normas de la skill de gráficos: barra fina (16px, ≤ 24), extremo
| redondeado de 4px y recto en la base, guías de 1px sin rayar; el texto,
| siempre en tinta (nunca del color de la barra). Una sola serie: sin
| leyenda, lo dice el título.
|
| Sin atributo style (FRONTEND.md): cada barra es un <svg> con medidas en
| %; la barra llega como mucho al 85 % para que el valor quepa detrás.
| El dibujo es aria-hidden: los datos van en la tabla "Ver los datos".
|
| Props:
|   title      qué se ve
|   note       una línea bajo el título (opcional)
|   items      [['label' => …, 'value' => número, 'display' => '7,5'], …]
|   max        el valor de la barra más larga posible
|   reference  ['value' => 5, 'label' => 'Aprobado'] (opcional): una raya
|              vertical en ese valor
|   columns    cabeceras de la tabla: ['Alumno', 'Nota']
|
| Estilos en 04-components/chart.css.
|
--}}
@props(['title', 'note' => null, 'items', 'max', 'reference' => null, 'columns' => ['', 'Valor']])

@php
    $max = max((float) $max, 0.0001);
    // Hasta el 85 %: el resto es para el valor
    $x = fn ($value) => round(max(0, min(1, (float) $value / $max)) * 85, 2);
@endphp

<figure {{ $attributes->merge(['class' => 'chart']) }}>
    <figcaption class="chart__head">
        <span class="chart__title">{{ $title }}</span>
        @if ($note)<span class="chart__note">{{ $note }}</span>@endif
    </figcaption>

    @if (count($items) === 0)
        <p class="chart__empty">Todavía no hay datos.</p>
    @else
        <div class="chart__bars" aria-hidden="true">
            @foreach ($items as $item)
                @php $width = $x($item['value']); @endphp
                <div class="chart__row">
                    <span class="chart__label">{{ $item['label'] }}</span>
                    <svg class="chart__track" width="100%" height="20">
                        <title>{{ $item['label'] }}: {{ $item['display'] }}</title>
                        <line class="chart__baseline" x1="0" y1="0" x2="0" y2="20" />
                        @if ($reference)
                            <line class="chart__reference" x1="{{ $x($reference['value']) }}%" y1="0" x2="{{ $x($reference['value']) }}%" y2="20" />
                        @endif
                        @if ($width > 0)
                            <rect class="chart__bar" x="0" y="2" width="{{ $width }}%" height="16" rx="4" />
                            {{-- Base recta: tapa el redondeo del lado del cero --}}
                            <rect class="chart__bar" x="0" y="2" width="{{ min($width, 1) }}%" height="16" />
                        @endif
                        <text class="chart__value" x="{{ $width }}%" dx="8" y="15">{{ $item['display'] }}</text>
                    </svg>
                </div>
            @endforeach
        </div>
        @if ($reference)
            <p class="chart__legend" aria-hidden="true"><span class="chart__legend-line"></span>{{ $reference['label'] }}</p>
        @endif

        <details class="chart__data">
            <summary>Ver los datos</summary>
            {{-- Envoltorio: una tabla no se puede encoger al plegar (F-21) --}}
            <div class="chart__data-body">
                <table class="chart__table">
                    <caption class="sr-only">{{ $title }}</caption>
                    <thead><tr><th scope="col">{{ $columns[0] }}</th><th scope="col">{{ $columns[1] }}</th></tr></thead>
                    <tbody>
                        @foreach ($items as $item)
                            <tr><th scope="row">{{ $item['label'] }}</th><td>{{ $item['display'] }}</td></tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </details>
    @endif
</figure>
