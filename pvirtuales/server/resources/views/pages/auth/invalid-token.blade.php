{{--
|--------------------------------------------------------------------------
| Invitación caducada o ya usada — RegistrationController
|--------------------------------------------------------------------------
|
| Sale si el enlace de "Crear mi cuenta" del correo no existe o tiene más
| de 24 horas. El servidor borra la invitación al usarla, así que no se
| sabe si caducó o ya se usó: el texto cubre los dos casos (plan aprobado
| por Ismael, 30/11). Con el diseño de las páginas de error.
|
--}}
<x-layouts.error
    code="Ups"
    :is-error="false"
    title="Esta invitación ya no sirve"
    message="Las invitaciones caducan a las 24 horas y solo sirven una vez. Si ya creaste tu cuenta, entra con tu email y tu contraseña. Si no, pide a tu profesor que te invite otra vez."
    action="Iniciar sesión"
    :href="route('login')"
/>
