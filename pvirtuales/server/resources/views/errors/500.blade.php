{{-- 500: error inesperado del servidor. En local, con APP_DEBUG=true, Laravel
     enseña su pantalla técnica en su lugar --}}
<x-layouts.error
    code="500"
    title="Algo ha fallado"
    message="Ha ocurrido un error inesperado. Inténtalo de nuevo en unos minutos; si vuelve a pasar, avisa a tu profesor."
/>
