{{--
| Profesor añadido como colaborador (ya tenía cuenta) — App\Mail\CollaboratorInvited
| Datos: $collaborator, $teacher, $asignatura. Lleva a iniciar sesión.
--}}
<x-mail.layout
    title="Te han invitado a colaborar"
    :preheader="$teacher->full_name . ' te ha añadido como colaborador de ' . $asignatura->name . '.'"
>
    <x-mail.title>Nueva colaboración</x-mail.title>

    <x-mail.text>Hola, {{ $collaborator->first_name }}:</x-mail.text>
    <x-mail.text>{{ $teacher->full_name }} te ha añadido como profesor colaborador de una asignatura. Desde ahora puedes crear pacientes en ella y añadir alumnos; editarla o eliminarla sigue siendo cosa de su dueño.</x-mail.text>

    <x-mail.subject :asignatura="$asignatura" :teacher="$teacher" />

    <x-mail.button :href="route('login')">Entrar</x-mail.button>

    <x-slot:footer>
        Recibes este correo porque {{ $teacher->full_name }} te ha añadido a {{ $asignatura->name }}. Si no lo esperabas, puedes ignorarlo.
    </x-slot:footer>
</x-mail.layout>
