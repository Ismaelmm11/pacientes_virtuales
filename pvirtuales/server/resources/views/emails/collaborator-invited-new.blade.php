{{--
| Profesor invitado a colaborar (sin cuenta) — App\Mail\CollaboratorInvitedNew
| Datos: $teacher, $asignatura, $token. Lleva a crear la cuenta; el enlace
| caduca a las 24 horas. Antes la plantilla se llamaba
| "colaborator-invited-new" (con una L) y la clase no la encontraba (E-19).
--}}
<x-mail.layout
    title="Tu colega te ha invitado a colaborar en Pacientes Virtuales"
    :preheader="'Crea tu cuenta para colaborar en ' . $asignatura->name . '.'"
>
    <x-mail.title>Te han invitado a colaborar</x-mail.title>

    <x-mail.text>¡Hola!</x-mail.text>
    <x-mail.text>{{ $teacher->full_name }} te ha invitado a colaborar en su asignatura de Pacientes Virtuales, la plataforma donde los alumnos practican entrevistas clínicas con pacientes simulados por IA. Como colaborador podrás crear pacientes y añadir alumnos.</x-mail.text>

    <x-mail.subject :asignatura="$asignatura" :teacher="$teacher" />

    <x-mail.button :href="route('register.form', $token)">Crear mi cuenta</x-mail.button>

    <x-mail.text muted>El enlace es solo para ti y caduca en 24 horas. Si caduca, pide a {{ $teacher->first_name }} que te invite otra vez.</x-mail.text>

    <x-slot:footer>
        Recibes este correo porque {{ $teacher->full_name }} te ha invitado a {{ $asignatura->name }}. Si no lo esperabas, puedes ignorarlo: no se creará ninguna cuenta.
    </x-slot:footer>
</x-mail.layout>
