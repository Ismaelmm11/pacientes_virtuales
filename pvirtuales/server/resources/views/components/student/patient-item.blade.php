{{--
|--------------------------------------------------------------------------
| <x-student.patient-item :patient="$patient" fill="lavender" />
|--------------------------------------------------------------------------
|
| Un paciente en el panel del alumno: la fila compartida <x-patient.item>
| con la insignia de su estado y un único botón (ver MAPA-NAVEGACION.md,
| "Estado de cada paciente"). El botón lleva el color del estado:
|   available     Disponible               → Simular            (transición)
|   quiz_pending  Cuestionario pendiente   → Ir al cuestionario (transición)
|   grading       En corrección            → botón que no se puede pulsar
|   published     Resultado publicado      → Ver resultado
|
| "Simular" no lleva petición adelantada (data-transition-prefetch): abrir
| la simulación crea el intento en el servidor (PENDIENTES.md, B-02).
|
| Props:
|   patient  array con la forma de resources/mocks/student-panel.php
|            (además de lo de <x-patient.item>: status y attempt_id)
|   fill     relleno de la asignatura
|
--}}
@props(['patient', 'fill'])

@php
    $states = [
        'available'    => ['label' => 'Disponible',             'badge' => 'action',  'button' => 'available'],
        'quiz_pending' => ['label' => 'Cuestionario pendiente', 'badge' => 'info',    'button' => 'progress'],
        'grading'      => ['label' => 'En corrección',          'badge' => 'warning', 'button' => 'review'],
        'published'    => ['label' => 'Resultado publicado',    'badge' => 'success', 'button' => 'done'],
    ];
    $state = $states[$patient['status']];
    $buttonClass = "btn btn--{$state['button']} btn--lg patient__button";
@endphp

<x-patient.item :patient="$patient" :fill="$fill" :status="$state['label']" :badge="$state['badge']">
    @switch($patient['status'])
        @case('available')
            <a class="{{ $buttonClass }}"
               href="{{ route('simulation.start', ['aiModel' => 'claude', 'patientId' => $patient['id']]) }}" data-transition-title="Consulta">
                Simular
            </a>
            @break

        @case('quiz_pending')
            <a class="{{ $buttonClass }}"
               href="{{ route('patients.test.take', $patient['id']) }}" data-transition-title="Cuestionario">
                Ir al cuestionario
            </a>
            @break

        @case('grading')
            {{-- No hace nada: aria-disabled lo anuncia como no disponible sin
                 sacarlo del orden del teclado, y la explicación se lee al llegar --}}
            <button class="{{ $buttonClass }}" type="button" aria-disabled="true" aria-describedby="corrigiendo-{{ $patient['id'] }}">
                En corrección
            </button>
            <span class="sr-only" id="corrigiendo-{{ $patient['id'] }}">
                Tu profesor está corrigiendo el cuestionario. Verás el resultado cuando lo publique.
            </span>
            @break

        @case('published')
            <a class="{{ $buttonClass }}" href="{{ route('student.results.show', $patient['attempt_id']) }}" data-transition-title="Resultado">
                Ver resultado
            </a>
            @break
    @endswitch
</x-patient.item>
