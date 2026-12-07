{{-- Cualquier otro error 5xx sin página propia (502, 504…) --}}
<x-layouts.error
    :code="$exception->getStatusCode()"
    title="Algo ha fallado"
    message="El servidor no ha podido responder. Inténtalo de nuevo en unos minutos; si vuelve a pasar, avisa a tu profesor."
/>
