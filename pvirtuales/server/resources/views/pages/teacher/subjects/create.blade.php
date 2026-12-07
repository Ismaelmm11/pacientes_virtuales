{{--
|--------------------------------------------------------------------------
| Nueva asignatura, sin JavaScript — SubjectController@create
|--------------------------------------------------------------------------
|
| Con JavaScript se crea en la propia lista (Mis asignaturas). Esta página
| es para cuando el JavaScript no carga (Ismael, 02/12): el mismo
| <x-subject.form> con un envío normal. Si falta algo, el servidor vuelve
| aquí con los errores; si va bien, manda a la página de la asignatura.
|
--}}
<x-layouts.app>
    <x-slot:title>Nueva asignatura</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-subjects.css') }}">
    </x-slot:styles>

    <div class="teacher-subjects teacher-subjects--page">
        <x-ui.breadcrumbs :items="[
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Mis asignaturas', 'href' => route('teacher.subjects.index')],
            ['label' => 'Nueva asignatura'],
        ]" />

        <x-subject.form :cancel-href="route('teacher.subjects.index')" />
    </div>
</x-layouts.app>
