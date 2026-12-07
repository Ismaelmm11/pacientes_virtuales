{{--
| Administración · Asignaturas — "Próximamente" (Ismael, 02/12; D-04).
| No usa las variables del controlador.
--}}
<x-page.notice
    title="Próximamente"
    message="La gestión de asignaturas desde la administración llegará más adelante."
    action="Volver al panel"
    :href="route('admin.dashboard')"
    :breadcrumbs="[['label' => 'Administración', 'href' => route('admin.dashboard')], ['label' => 'Asignaturas']]"
/>
