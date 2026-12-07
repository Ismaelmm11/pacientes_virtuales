{{--
| Editar paciente (modo básico) — PatientController@edit
| Envoltorio del mismo formulario que crear (<x-patient.form>, B-26). Llega
| relleno porque el controlador mete los datos del paciente en old().
| Datos: $patient, $subjects.
--}}
<x-layouts.app>
    <x-slot:title>Editar · {{ $patient->case_title }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patient-form.css') }}">
    </x-slot:styles>

    <x-patient.form
        :action="route('teacher.patients.update', $patient)"
        method="PUT"
        title="Editar paciente"
        submit="Guardar cambios"
        :subjects="$subjects"
        :breadcrumbs="[
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Mis pacientes', 'href' => route('teacher.patients.index')],
            ['label' => 'Editar «' . $patient->case_title . '»'],
        ]"
    />

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/patient-form.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
