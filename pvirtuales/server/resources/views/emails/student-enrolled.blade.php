{{--
| Alumno inscrito (ya tenía cuenta) — App\Mail\StudentEnrolled
| Datos: $student, $teacher, $asignatura. Lleva a iniciar sesión.
--}}
<x-mail.layout
    title="Te han inscrito en una asignatura"
    :preheader="$teacher->full_name . ' te ha inscrito en ' . $asignatura->name . '.'"
>
    <x-mail.title>Nueva asignatura</x-mail.title>

    <x-mail.text>Hola, {{ $student->first_name }}:</x-mail.text>
    <x-mail.text>{{ $teacher->full_name }} te ha inscrito en una asignatura de Pacientes Virtuales. Ya puedes entrar y ver sus pacientes para practicar la entrevista clínica.</x-mail.text>

    <x-mail.subject :asignatura="$asignatura" :teacher="$teacher" />

    <x-mail.button :href="route('login')">Entrar</x-mail.button>

    <x-slot:footer>
        Recibes este correo porque {{ $teacher->full_name }} te ha inscrito en {{ $asignatura->name }}. Si no lo esperabas, puedes ignorarlo.
    </x-slot:footer>
</x-mail.layout>
