{{--
| Vista puente — StudentDashboardController (ruta antigua /alumno/...)
| En el diseño nuevo todo está en el panel del alumno (MAPA-NAVEGACION).
| Nadie enlaza ya aquí, pero la ruta existe: si alguien escribe la
| dirección, ve este aviso y vuelve al panel. Se borra cuando el servidor
| quite la ruta (B-51). No usa las variables del controlador.
--}}
<x-page.notice
    title="Esta página ya no existe"
    message="Tus consultas ya no tienen página propia: cada conversación la ves en el resultado de su paciente, junto a la corrección."
    action="Ir a mis pacientes"
    :href="route('student.dashboard')"
    :breadcrumbs="[['label' => 'Mis pacientes', 'href' => route('student.dashboard')], ['label' => 'Consultas']]"
/>
