{{--
|--------------------------------------------------------------------------
| <x-patient.item :patient="…" fill="…" status="…" badge="…">acciones</x-patient.item>
|--------------------------------------------------------------------------
|
| Un paciente dentro de su asignatura. Lo comparten el panel del alumno
| (<x-student.patient-item>) y los pacientes del profesor: se ven igual,
| cambian la insignia y los botones (decisión de Ismael, 25/11).
|
|   Cerrado   avatar, título del caso, insignia de estado y flecha
|   Abierto   línea del 80 % centrada, ficha del caso (avatar grande y
|             seis datos) y los botones del slot
|
| Props:
|   patient  array con la forma de resources/mocks/student-panel.php:
|            id, case_title, identity (patient_name, patient_age,
|            patient_gender, occupation, education_level, personal_context).
|            Los datos de identidad pueden venir vacíos: "Sin indicar"
|   fill     relleno de la asignatura (rose, lavender, blue, mint, aqua, cyan)
|   status   texto de la insignia ("Disponible", "Publicado"…)
|   badge    variante de .badge--tag (action, info, warning, success, danger
|            o vacío para la neutra)
|
|   actionsClass  clase extra para .patient__action ("patient__action--many"
|                 cuando hay varios botones)
|
| Slots:
|   (por defecto)  los botones; van en .patient__action
|   danger         una acción destructiva aparte, abajo (Eliminar)
|
| Otros atributos (data-…) van al <details>.
|
| [data-disclosure-item]: lo que entra escalonado al desplegar
| (js/modules/disclosure.js). Estilos en 04-components/patient-list.css.
|
--}}
@props(['patient', 'fill', 'status', 'badge' => '', 'actionsClass' => ''])

@php
    $identity = $patient['identity'];

    // Un dato que el profesor no rellenó se ve como "Sin indicar", no vacío
    $missing = 'Sin indicar';

    // Iniciales del nombre del paciente: "Juan Ruiz Moreno" → "JR".
    // Sin nombre, las del título del caso
    $initials = collect(preg_split('/\s+/u', trim($identity['patient_name'] ?? '') ?: $patient['case_title']))
        ->filter()
        ->take(2)
        ->map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)))
        ->implode('');

    $age = $identity['patient_age'] ?? null;
    $ageLabel = match (true) {
        $age === null || $age === '' => $missing,
        (int) $age === 1             => '1 año',
        default                      => "{$age} años",
    };

    // Género y nivel educativo se guardan como códigos ("masculino",
    // "sin_estudios"): se muestran como texto ("Masculino", "Sin estudios")
    $asLabel = fn ($code) => filled($code)
        ? \Illuminate\Support\Str::ucfirst(str_replace('_', ' ', $code))
        : null;

    $fields = [
        ['label' => 'Nombre',            'value' => $identity['patient_name'] ?? null],
        ['label' => 'Edad',              'value' => $ageLabel],
        ['label' => 'Género',            'value' => $asLabel($identity['patient_gender'] ?? null)],
        ['label' => 'Ocupación',         'value' => $identity['occupation'] ?? null],
        ['label' => 'Nivel educativo',   'value' => $asLabel($identity['education_level'] ?? null)],
        ['label' => 'Contexto personal', 'value' => $identity['personal_context'] ?? null, 'wide' => true],
    ];
@endphp

<details {{ $attributes->merge(['class' => 'disclosure disclosure--flat patient']) }} data-disclosure-item>
    <summary class="disclosure__summary patient__summary">
        <span class="avatar avatar--sm avatar--round avatar--{{ $fill }} patient__avatar" aria-hidden="true">{{ $initials }}</span>
        <h3 class="patient__title">{{ $patient['case_title'] }}</h3>
        <span class="badge badge--tag {{ $badge ? 'badge--' . $badge : '' }} patient__status">
            <span class="badge__text">{{ $status }}</span>
        </span>
        <x-ui.icon name="chevron-down" class="disclosure__chevron patient__chevron" />
    </summary>

    <div class="disclosure__body patient__body">
        <hr class="patient__rule" data-disclosure-item>

        <div class="patient__case">
            <span class="avatar avatar--lg avatar--relief avatar--{{ $fill }} patient__photo" aria-hidden="true" data-disclosure-item>{{ $initials }}</span>

            <dl class="patient__data">
                @foreach ($fields as $field)
                    <div @class(['patient__data-wide' => $field['wide'] ?? false]) data-disclosure-item>
                        <dt>{{ $field['label'] }}</dt>
                        <dd>{{ filled($field['value']) ? $field['value'] : $missing }}</dd>
                    </div>
                @endforeach
            </dl>
        </div>

        <div class="patient__action {{ $actionsClass }}" data-disclosure-item>
            {{ $slot }}
        </div>

        @isset($danger)
            <div class="patient__danger" data-disclosure-item>
                {{ $danger }}
            </div>
        @endisset
    </div>
</details>
