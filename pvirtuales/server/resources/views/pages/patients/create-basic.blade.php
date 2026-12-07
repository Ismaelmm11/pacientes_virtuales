{{--
| Crear paciente (modo básico) — PatientController@createBasic
| Envoltorio: todo el formulario está en <x-patient.form>, compartido con
| editar (PENDIENTES.md, B-26). Datos: $subjects.
--}}
<x-layouts.app>
    <x-slot:title>Crear paciente</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patient-form.css') }}">
    </x-slot:styles>

    <x-patient.form
        :action="route('teacher.patients.store')"
        method="POST"
        title="Crear paciente"
        submit="Crear paciente"
        :subjects="$subjects"
        :breadcrumbs="[
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Mis pacientes', 'href' => route('teacher.patients.index')],
            ['label' => 'Nuevo paciente', 'href' => route('teacher.patients.create')],
            ['label' => 'Básico'],
        ]"
    />

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/patient-form.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
