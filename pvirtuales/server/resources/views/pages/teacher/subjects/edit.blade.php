{{--
|--------------------------------------------------------------------------
| Editar una asignatura, sin JavaScript — SubjectController@edit
|--------------------------------------------------------------------------
|
| Con JavaScript se edita en la propia lista (Mis asignaturas). Esta página
| es para cuando el JavaScript no carga (Ismael, 02/12): el mismo
| <x-subject.form> relleno, con un envío normal. Si falta algo, el
| servidor vuelve aquí con los errores; si va bien, manda a la página de la
| asignatura. Datos: $subject.
|
--}}
<x-layouts.app>
    <x-slot:title>Editar · {{ $subject->name }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-subjects.css') }}">
    </x-slot:styles>

    <div class="teacher-subjects teacher-subjects--page">
        <x-ui.breadcrumbs :items="[
            ['label' => 'Mi panel', 'href' => route('teacher.dashboard')],
            ['label' => 'Mis asignaturas', 'href' => route('teacher.subjects.index')],
            ['label' => 'Editar «' . $subject->name . '»'],
        ]" />

        <x-subject.form :subject="$subject" :cancel-href="route('teacher.subjects.index')" />
    </div>
</x-layouts.app>
