{{-- Cualquier otro error 4xx sin página propia (405, 410…) --}}
<x-layouts.error
    :code="$exception->getStatusCode()"
    title="No se ha podido abrir esta página"
    message="La dirección no es válida o ya no está disponible. Vuelve al inicio para seguir."
/>
