{{-- 419: la sesión (o el formulario) ha caducado. El cuestionario guarda las
     respuestas en el navegador hasta que el envío llega bien (quiz.js) --}}
<x-layouts.error
    code="419"
    title="Tu sesión ha caducado"
    message="Por seguridad, la sesión se cierra tras un rato sin actividad. Vuelve a entrar: si estabas haciendo un cuestionario, tus respuestas siguen guardadas en este navegador."
    action="Volver a entrar"
    :href="route('login')"
/>
