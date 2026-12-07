<?php

/*
|--------------------------------------------------------------------------
| Helpers globales — SimulAI
|--------------------------------------------------------------------------
|
| Funciones disponibles en cualquier vista o clase. Se cargan desde
| composer.json (autoload.files). Mantener este fichero pequeño: si algo
| crece, va a un Service.
|
*/

if (! function_exists('versioned_asset')) {
    /**
     * URL de un fichero de public/ con su fecha de modificación como versión.
     *
     * Cuando el fichero cambia, cambia su URL y el navegador descarga la
     * versión nueva en lugar de servir la antigua de caché. Imprescindible
     * con despliegue por FTP, donde no hay build que renombre los ficheros.
     *
     *   versioned_asset('css/layers.css')  →  https://…/css/layers.css?v=1759500000
     */
    function versioned_asset(string $path): string
    {
        $file = public_path($path);

        return asset($path) . (is_file($file) ? '?v=' . filemtime($file) : '');
    }
}
