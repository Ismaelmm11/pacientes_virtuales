{{--
|--------------------------------------------------------------------------
| Nube de puntos — <x-chart.scatter>
|--------------------------------------------------------------------------
|
| Un punto por alumno: horizontal una medida (mensajes, minutos), vertical
| la nota. Un solo eje por lado (nunca dos escalas). Puntos de 8px con
| anillo de 2px del color del fondo (skill de gráficos), guías de 1px.
|
| Sin atributo style ni viewBox (FRONTEND.md, y para que el texto no
| cambie de tamaño con el ancho): el <svg> mide el 100 % y todo se coloca
| en %; las cifras de los ejes salen al margen gracias al relleno del
| contenedor (overflow visible). El dibujo es aria-hidden: los datos van
| en la tabla "Ver los datos"; cada punto lleva su <title>.
|
| Props:
|   title, note
|   points    [['x' => 12, 'y' => 7.5, 'label' => 'Laura García', 'xDisplay' => '12', 'yDisplay' => '7,5'], …]
|   xLabel    nombre del eje horizontal ("Mensajes")
|   xMax      fin del eje horizontal (se redondea hacia arriba)
|   yLabel    nombre del eje vertical ("Nota")
|   yMax      fin del eje vertical (10)
|
| Estilos en 04-components/chart.css.
|
--}}
@props(['title', 'note' => null, 'points', 'xLabel', 'xMax', 'yLabel' => 'Nota', 'yMax' => 10])

@php
    // Fin del eje horizontal en una cifra redonda, con 4 tramos
    $niceStep = function (float $max) {
        $raw = max($max, 1) / 4;
        $power = 10 ** floor(log10($raw));
        foreach ([1, 2, 2.5, 5, 10] as $multiple) {
            if ($raw <= $multiple * $power) {
                return $multiple * $power;
            }
        }
        return 10 * $power;
    };
    $xStep = $niceStep((float) $xMax);
    $xEnd = $xStep * 4;
    $xTicks = collect(range(0, 4))->map(fn ($i) => $i * $xStep);
    $yTicks = collect(range(0, 4))->map(fn ($i) => $i * $yMax / 4);

    $px = fn ($value) => round(max(0, min(1, $value / $xEnd)) * 100, 2);
    $py = fn ($value) => round((1 - max(0, min(1, $value / $yMax))) * 100, 2);
    $tick = fn ($value) => rtrim(rtrim(number_format((float) $value, 1, ',', '.'), '0'), ',');
@endphp

<figure {{ $attributes->merge(['class' => 'chart']) }}>
    <figcaption class="chart__head">
        <span class="chart__title">{{ $title }}</span>
        @if ($note)<span class="chart__note">{{ $note }}</span>@endif
    </figcaption>

    @if (count($points) === 0)
        <p class="chart__empty">Todavía no hay datos.</p>
    @else
        <div class="chart__scatter" aria-hidden="true">
            <span class="chart__axis-name chart__axis-name--y">{{ $yLabel }}</span>
            <svg class="chart__plot" width="100%" height="220">
                @foreach ($yTicks as $value)
                    <line class="chart__grid" x1="0" x2="100%" y1="{{ $py($value) }}%" y2="{{ $py($value) }}%" />
                    <text class="chart__tick" x="0" dx="-8" y="{{ $py($value) }}%" dy="4" text-anchor="end">{{ $tick($value) }}</text>
                @endforeach
                @foreach ($xTicks as $value)
                    <text class="chart__tick" x="{{ $px($value) }}%" y="100%" dy="18" text-anchor="middle">{{ $tick($value) }}</text>
                @endforeach
                @foreach ($points as $point)
                    <circle class="chart__dot" cx="{{ $px($point['x']) }}%" cy="{{ $py($point['y']) }}%" r="5">
                        <title>{{ $point['label'] }}: {{ $point['xDisplay'] }} {{ mb_strtolower($xLabel) }}, nota {{ $point['yDisplay'] }}</title>
                    </circle>
                @endforeach
            </svg>
            <span class="chart__axis-name chart__axis-name--x">{{ $xLabel }}</span>
        </div>

        <details class="chart__data">
            <summary>Ver los datos</summary>
            {{-- Envoltorio: una tabla no se puede encoger al plegar (F-21) --}}
            <div class="chart__data-body">
                <table class="chart__table">
                    <caption class="sr-only">{{ $title }}</caption>
                    <thead><tr><th scope="col">Alumno</th><th scope="col">{{ $xLabel }}</th><th scope="col">{{ $yLabel }}</th></tr></thead>
                    <tbody>
                        @foreach ($points as $point)
                            <tr><th scope="row">{{ $point['label'] }}</th><td>{{ $point['xDisplay'] }}</td><td>{{ $point['yDisplay'] }}</td></tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </details>
    @endif
</figure>
