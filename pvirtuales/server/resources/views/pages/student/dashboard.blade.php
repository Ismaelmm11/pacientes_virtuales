{{--
|--------------------------------------------------------------------------
| Panel del alumno — StudentDashboardController@index
|--------------------------------------------------------------------------
|
| La única pantalla propia del alumno: sus pacientes, agrupados por
| asignatura. Cada asignatura es un desplegable (cerradas al entrar) con un
| resumen; cada paciente, otro desplegable con su ficha y un botón según su
| estado (ver MAPA-NAVEGACION.md).
|
| Datos: los del controlador actual (desde el 25/11), sin cambiarlo. El
| controlador aún no calcula el estado de cada paciente (B-01), así que
| aquí se deduce de lo que ya envía:
|
|   $enrolledSubjects   asignaturas del alumno
|   $availablePatients  publicados en sus asignaturas, con intentos libres
|   $pendingTests       consulta terminada, cuestionario sin enviar
|   $completedTests     cuestionarios enviados. OJO: solo los 5 últimos
|                       (PENDIENTES.md, B-01): uno más antiguo puede salir
|                       con un estado equivocado
|
| Estado de cada paciente (MAPA-NAVEGACION.md):
|   quiz_pending  tiene una consulta terminada sin cuestionario enviado
|   published     cuestionario enviado, con nota y resultados publicados
|   grading       cuestionario enviado, sin nota o sin publicar
|   available     el resto
|
| Todo se convierte a la forma de resources/mocks/student-panel.php, que
| es la que espera <x-student.patient-item>. Si la vista recibe $subjects
| ya hecho (la copia de prueba de herramientas/pruebas-navegador), se usa
| tal cual.
|
--}}
@php
    if (! isset($subjects)) {
        $enrolledIds = $enrolledSubjects->pluck('id');

        // Todos los pacientes que el alumno ve, una sola vez cada uno
        $patientModels = new \Illuminate\Database\Eloquent\Collection(
            $availablePatients
                ->concat($pendingTests->pluck('patient'))
                ->concat($completedTests->pluck('patient'))
                ->filter(fn ($patient) => $patient && $enrolledIds->contains($patient->subject_id))
                ->unique('id')
                ->values()
                ->all()
        );

        // La identidad de todos en una sola consulta, no una por paciente
        $patientModels->load('identity');

        $pendingByPatient = $pendingTests->keyBy('patient_id');
        // $completedTests llega del más reciente al más antiguo: se queda el último
        $submittedByPatient = $completedTests->unique('patient_id')->keyBy('patient_id');

        $toPanelPatient = function ($patient) use ($pendingByPatient, $submittedByPatient) {
            $attempt = null;
            $status = 'available';

            if ($pendingByPatient->has($patient->id)) {
                $status = 'quiz_pending';
                $attempt = $pendingByPatient->get($patient->id);
            } elseif ($submittedByPatient->has($patient->id)) {
                $attempt = $submittedByPatient->get($patient->id);
                $status = ($patient->results_published && $attempt->final_score !== null) ? 'published' : 'grading';
            }

            $identity = $patient->identity;

            return [
                'id'         => $patient->id,
                'case_title' => $patient->case_title,
                'status'     => $status,
                'attempt_id' => $attempt?->id,
                'identity'   => [
                    'patient_name'     => $identity?->patient_name,
                    'patient_age'      => $identity?->patient_age,
                    'patient_gender'   => $identity?->patient_gender,
                    'occupation'       => $identity?->occupation,
                    'education_level'  => $identity?->education_level,
                    'personal_context' => $identity?->personal_context,
                ],
            ];
        };

        $patientsBySubject = $patientModels->groupBy('subject_id');

        $subjects = $enrolledSubjects->map(fn ($subject) => [
            'id'       => $subject->id,
            'name'     => $subject->name,
            'patients' => ($patientsBySubject->get($subject->id) ?? collect())
                ->sortBy('case_title', SORT_NATURAL | SORT_FLAG_CASE)
                ->map($toPanelPatient)
                ->values()
                ->all(),
        ])->all();
    }

    // Cada asignatura tiene un relleno fijo, siempre el mismo para ella
    $fills = ['lavender', 'mint', 'blue', 'rose', 'aqua', 'cyan'];

    // "Pendiente" = algo que el alumno tiene que hacer: simular o el cuestionario
    $pendingStates = ['available', 'quiz_pending'];
@endphp

<x-layouts.app>
    <x-slot:title>Mis pacientes</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/student-dashboard.css') }}">
    </x-slot:styles>

    <div class="student-panel">

        <div class="student-panel__intro">
            <h1 class="student-panel__title" data-panel-title data-reveal>Mis pacientes</h1>
            <p class="student-panel__help" data-panel-help data-reveal>Abre una asignatura para ver tus pacientes</p>
        </div>

        @forelse ($subjects as $subject)
            @php
                $fill = $fills[($subject['id'] - 1) % count($fills)];
                $total = count($subject['patients']);
                $pending = collect($subject['patients'])->whereIn('status', $pendingStates)->count();
            @endphp

            <details class="disclosure disclosure--{{ $fill }} subject">
                <summary class="disclosure__summary subject__summary">
                    <h2 class="subject__name">{{ $subject['name'] }}</h2>
                    <span class="subject__meta">
                        {{ $total }} {{ $total === 1 ? 'paciente' : 'pacientes' }}
                        @if ($pending > 0)
                            · {{ $pending }} {{ $pending === 1 ? 'pendiente' : 'pendientes' }}
                        @endif
                    </span>
                    <x-ui.icon name="chevron-down" class="disclosure__chevron subject__chevron" />
                </summary>

                <div class="disclosure__body subject__body">
                    @forelse ($subject['patients'] as $patient)
                        <x-student.patient-item :patient="$patient" :fill="$fill" />
                    @empty
                        <p class="subject__empty">Esta asignatura todavía no tiene pacientes.</p>
                    @endforelse
                </div>
            </details>
        @empty
            <p class="student-panel__empty">
                Aún no estás matriculado en ninguna asignatura. Cuando tu profesor te matricule, verás aquí tus pacientes.
            </p>
        @endforelse

    </div>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/vendor/SplitText.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/student-dashboard.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
