{{--
| Crear paciente · modo avanzado — "Próximamente" (PatientController@createAdvanced).
| Ningún botón lleva aquí ("Elegir modo" lo muestra bloqueado, F-19), pero
| la dirección existía y daba error 500 porque la vista no estaba (repaso
| de la interfaz, 02/12). Se rehace con F-19.
--}}
<x-page.notice
    title="Próximamente"
    message="El modo avanzado para crear pacientes llegará más adelante. Mientras tanto, puedes crearlo con el modo básico."
    action="Crear en modo básico"
    :href="route('teacher.patients.create.basic')"
    :breadcrumbs="[
        ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
        ['label' => 'Mis pacientes', 'href' => route('teacher.patients.index')],
        ['label' => 'Nuevo paciente', 'href' => route('teacher.patients.create')],
        ['label' => 'Avanzado'],
    ]"
/>
