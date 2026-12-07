{{--
|--------------------------------------------------------------------------
| <x-ui.icon name="sun" />
|--------------------------------------------------------------------------
|
| Inserta en línea el SVG de resources/icons/{name}.svg. Sin JavaScript ni
| dependencias externas: el icono llega ya pintado en el HTML.
|
| Accesibilidad:
|   - Por defecto es decorativo (aria-hidden), que es lo correcto cuando va
|     junto a un texto que ya dice lo mismo.
|   - Si el icono va solo y tiene significado, pasar aria-label:
|       <x-ui.icon name="search" aria-label="Buscar" />
|
| Un nombre que no existe lanza una excepción: mejor un error en desarrollo
| que un hueco silencioso en producción.
|
--}}
@props(['name'])

@php
    $file = resource_path('icons/' . basename($name) . '.svg');

    if (! is_file($file)) {
        throw new \InvalidArgumentException("Icono no encontrado: {$name}");
    }

    $accessibility = $attributes->has('aria-label')
        ? ['role' => 'img']
        : ['aria-hidden' => 'true'];

    $extra = $attributes->merge($accessibility + ['focusable' => 'false']);

    // Añade los atributos a la etiqueta <svg> de apertura
    $svg = preg_replace('/<svg\b/', '<svg ' . $extra, file_get_contents($file), 1);
@endphp

{!! $svg !!}
