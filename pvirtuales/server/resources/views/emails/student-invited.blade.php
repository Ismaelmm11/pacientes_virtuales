{{--
| Alumno invitado (sin cuenta) — App\Mail\StudentInvited
| Datos: $teacher, $asignatura, $token. Lleva a crear la cuenta; el enlace
| caduca a las 24 horas (RegistrationController).
--}}
<x-mail.layout
    title="Tu profesor te ha invitado a Pacientes Virtuales"
    :preheader="'Crea tu cuenta para entrar en ' . $asignatura->name . '.'"
>
    <x-mail.title>Te han invitado</x-mail.title>

    <x-mail.text>¡Hola!</x-mail.text>
    <x-mail.text>{{ $teacher->full_name }} te ha invitado a su asignatura en Pacientes Virtuales, donde practicarás entrevistas clínicas con pacientes simulados. Para entrar, crea tu cuenta: es un momento.</x-mail.text>

    <x-mail.subject :asignatura="$asignatura" :teacher="$teacher" />

    <x-mail.button :href="route('register.form', $token)">Crear mi cuenta</x-mail.button>

    <x-mail.text muted>El enlace es solo para ti y caduca en 24 horas. Si caduca, pide a tu profesor que te invite otra vez.</x-mail.text>

    <x-slot:footer>
        Recibes este correo porque {{ $teacher->full_name }} te ha invitado a {{ $asignatura->name }}. Si no lo esperabas, puedes ignorarlo: no se creará ninguna cuenta.
    </x-slot:footer>
</x-mail.layout>
