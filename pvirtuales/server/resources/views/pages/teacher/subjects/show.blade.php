{{--
|--------------------------------------------------------------------------
| Una asignatura: alumnos y colaboradores — SubjectController@show
|--------------------------------------------------------------------------
|
| Se llega desde "Mis asignaturas" con los botones Alumnos (#alumnos) y
| Profesores colaboradores (#colaboradores). Plan aprobado por Ismael
| (27/11):
|
|   Pestañas    "Alumnos (n)" y "Profesores colaboradores (n)". Sin
|               JavaScript se ven las dos secciones una debajo de otra
|   Alumnos     añadir pegando uno o varios emails (el JS los convierte en
|               un CSV y usa la importación del servidor; sin JavaScript,
|               el cuadro admite un email) o subiendo un CSV; resumen de
|               la importación; lista con Quitar; invitados sin cuenta
|               con Reenviar
|   Colabora-   el dueño invita por email, quita y reenvía; quien colabora
|   dores       solo ve la lista
|
| Cada formulario lleva form_target ('students' o 'collaborators'): si el
| servidor devuelve un error de validación, vuelve en old() y el error se
| pinta en su sitio.
|
| Datos: $subject con students, collaborators y patients. Aquí se carga
| el dueño y se consultan las invitaciones pendientes (B-39).
|
| Comportamiento en js/pages/teacher-subject.js; estilos en
| 05-pages/teacher-subject.css.
|
--}}
@php

    $subject->loadMissing('creator');
    $isOwner = $subject->created_by_user_id === auth()->id();

    $byName = fn ($users) => $users->sortBy(fn ($user) => mb_strtolower(trim($user->last_name . ' ' . $user->first_name)), SORT_NATURAL)->values();
    $students = $byName($subject->students);
    $collaborators = $byName($subject->collaborators);

    // Invitados sin cuenta: la última invitación de cada email, sin los que
    // ya se han registrado (B-39)
    $invitations = \App\Models\UserInvitation::where('subject_id', $subject->id)
        ->orderByDesc('created_at')
        ->get()
        ->unique(fn ($invitation) => mb_strtolower($invitation->email) . '|' . $invitation->role_id);
    $registered = \App\Models\User::whereIn('email', $invitations->pluck('email'))->pluck('email')->map(fn ($email) => mb_strtolower($email))->all();
    $pending = $invitations->reject(fn ($invitation) => in_array(mb_strtolower($invitation->email), $registered, true));
    $pendingStudents = $pending->where('role_id', \App\Models\Role::STUDENT_ID)->values();
    $pendingTeachers = $pending->where('role_id', \App\Models\Role::TEACHER_ID)->values();

    // Resultado de importar alumnos (BulkEnroll)
    $bulk = [
        ['key' => 'bulk_enrolled',         'label' => 'Inscritos',                     'one' => 'inscrito',         'many' => 'inscritos'],
        ['key' => 'bulk_invited',          'label' => 'Invitados (aún sin cuenta)',    'one' => 'invitado',         'many' => 'invitados'],
        ['key' => 'bulk_already_enrolled', 'label' => 'Ya estaban inscritos',          'one' => 'ya estaba',        'many' => 'ya estaban'],
        ['key' => 'bulk_failed',           'label' => 'No se pudo enviar el email',    'one' => 'fallido',          'many' => 'fallidos'],
    ];
    $bulkGroups = collect($bulk)->map(fn ($group) => $group + ['emails' => (array) session($group['key'], [])]);
    $hasBulk = $bulkGroups->contains(fn ($group) => count($group['emails']) > 0);
    $bulkSummary = $bulkGroups
        ->filter(fn ($group) => count($group['emails']))
        ->map(fn ($group) => count($group['emails']) . ' ' . (count($group['emails']) === 1 ? $group['one'] : $group['many']))
        ->implode(' · ');

    $target = old('form_target');
    $studentError = $target === 'students' ? ($errors->first('email') ?: $errors->first('file')) : null;
    $collaboratorError = $target === 'collaborators' ? $errors->first('email') : null;

    $count = fn (int $n, string $one, string $many) => $n . ' ' . ($n === 1 ? $one : $many);
    $details = collect([$subject->code, $subject->institution])->filter()->implode(' · ');
@endphp

<x-layouts.app>
    <x-slot:title>{{ $subject->name }}</x-slot:title>

    <x-slot:styles>
        <link rel="stylesheet" href="{{ versioned_asset('css/05-pages/teacher-subject.css') }}">
    </x-slot:styles>

    <div class="teacher-subject" data-teacher-subject data-initial-tab="{{ $target === 'collaborators' ? 'colaboradores' : ($target === 'students' || $hasBulk ? 'alumnos' : '') }}">

        <x-ui.breadcrumbs :items="[['label' => 'Mi panel', 'href' => route('teacher.dashboard')], ['label' => 'Mis asignaturas', 'href' => route('teacher.subjects.index')], ['label' => $subject->name]]" />

        <div class="teacher-subject__intro">
            <p class="teacher-subject__kicker">Asignatura</p>
            <h1 class="teacher-subject__title">{{ $subject->name }}</h1>
            @if ($details || ! $isOwner)
                <p class="teacher-subject__details">
                    {{ $details }}
                    @unless ($isOwner)
                        @if ($details) · @endif
                        De {{ $subject->creator?->full_name }}
                    @endunless
                </p>
            @endif
        </div>

        {{-- Pestañas: las activa el JS --}}
        <div class="tabs" role="tablist" aria-label="Personas de la asignatura" data-tabs hidden>
            <button class="tabs__tab" type="button" role="tab" id="tab-alumnos" aria-controls="alumnos" aria-selected="true" data-tab="alumnos">
                <x-ui.icon name="users" />
                Alumnos <span class="tabs__count">{{ $students->count() }}</span>
            </button>
            <button class="tabs__tab" type="button" role="tab" id="tab-colaboradores" aria-controls="colaboradores" aria-selected="false" tabindex="-1" data-tab="colaboradores">
                <x-ui.icon name="user" />
                Profesores colaboradores <span class="tabs__count">{{ $collaborators->count() }}</span>
            </button>
        </div>

        <div class="subject-panels" data-panels>

            {{-- ============================ ALUMNOS ============================ --}}
            <section class="subject-panel" id="alumnos" aria-labelledby="alumnos-title" data-panel="alumnos">
                <h2 class="subject-panel__title tabs-panel__title" id="alumnos-title">Alumnos</h2>

                <div class="card card--relief subject-add">
                    <h3 class="subject-add__title">Añadir alumnos</h3>
                    <p class="subject-add__help">
                        Quien ya tiene cuenta queda inscrito y recibe un email. Quien no la tiene recibe una invitación para registrarse, que caduca en 24 horas.
                    </p>

                    @if ($studentError || session('bulk_error'))
                        <p class="field__error" id="students-error" tabindex="-1" data-form-error>
                            <x-ui.icon name="circle-alert" />
                            {{ session('bulk_error') ? 'No hemos encontrado ningún email válido en el archivo.' : ($errors->has('file') ? 'Sube un archivo .csv (o .txt) de menos de 2 MB.' : 'Escribe un email válido.') }}
                        </p>
                    @endif

                    {{-- Pegar emails. Sin JavaScript manda un email a students.enroll;
                         con JavaScript los convierte en un CSV (data-paste-form) --}}
                    <form class="subject-add__form" method="POST" action="{{ route('teacher.subjects.students.enroll', $subject) }}" novalidate data-paste>
                        @csrf
                        <input type="hidden" name="form_target" value="students">
                        <div class="field">
                            <label class="field__label" for="students-emails">Emails de los alumnos</label>
                            <textarea
                                class="textarea subject-add__emails"
                                id="students-emails"
                                name="email"
                                rows="3"
                                placeholder="laura@universidad.es, pablo@universidad.es"
                                aria-describedby="students-emails-hint{{ $studentError ? ' students-error' : '' }}"
                                @if ($studentError) aria-invalid="true" @endif
                                data-paste-input
                            >{{ $target === 'students' ? old('email') : '' }}</textarea>
                            <p class="field__hint" id="students-emails-hint" data-paste-hint>
                                Uno o varios: separados por comas, espacios o en líneas distintas. Sirve copiar una columna de Excel.
                            </p>
                            <p class="subject-add__count" aria-live="polite" data-paste-count></p>
                        </div>
                        <button class="btn btn--primary" type="submit">
                            <x-ui.icon name="plus" />
                            Añadir
                        </button>
                    </form>

                    {{-- Lo que envía el JS al pegar: la misma ruta que el CSV --}}
                    <form method="POST" action="{{ route('teacher.subjects.students.bulk-enroll', $subject) }}" enctype="multipart/form-data" hidden data-paste-form>
                        @csrf
                        <input type="hidden" name="form_target" value="students">
                        <input type="file" name="file" tabindex="-1" aria-hidden="true">
                    </form>

                    <form class="subject-add__file" method="POST" action="{{ route('teacher.subjects.students.bulk-enroll', $subject) }}" enctype="multipart/form-data" data-file-form>
                        @csrf
                        <input type="hidden" name="form_target" value="students">
                        <div class="field">
                            <label class="field__label" for="students-file">O sube un archivo CSV</label>
                            <input class="input subject-add__file-input" type="file" id="students-file" name="file" accept=".csv,.txt,text/csv" aria-describedby="students-file-hint" required>
                            <p class="field__hint" id="students-file-hint">Se leen todos los emails que haya, en cualquier columna.</p>
                        </div>
                        <button class="btn btn--soft" type="submit">
                            <x-ui.icon name="file-text" />
                            Importar
                        </button>
                    </form>
                </div>

                @if ($hasBulk)
                    <x-ui.alert :intent="count(session('bulk_failed', [])) ? 'warning' : 'success'" title="Importación terminada" data-bulk-result tabindex="-1">
                        <p>{{ $bulkSummary }}.</p>
                        <details class="subject-bulk">
                            <summary>Ver los emails</summary>
                            <dl class="subject-bulk__list">
                                @foreach ($bulkGroups as $group)
                                    @if (count($group['emails']))
                                        <div>
                                            <dt>{{ $group['label'] }} ({{ count($group['emails']) }})</dt>
                                            <dd>{{ implode(', ', $group['emails']) }}</dd>
                                        </div>
                                    @endif
                                @endforeach
                            </dl>
                        </details>
                    </x-ui.alert>
                @endif

                <div class="subject-list">
                    <div class="subject-list__head">
                        <h3 class="subject-list__title">Inscritos</h3>
                        <p class="subject-list__count" data-filter-count>{{ $count($students->count(), 'alumno', 'alumnos') }}</p>
                    </div>

                    @if ($students->count() > 8)
                        <div class="field subject-list__filter">
                            <label class="field__label" for="students-filter">Buscar</label>
                            <input class="input" type="search" id="students-filter" placeholder="Nombre o email" autocomplete="off" data-filter>
                        </div>
                    @endif

                    @if ($students->isEmpty())
                        <p class="subject-list__empty">Todavía no hay alumnos inscritos.</p>
                    @else
                        <ul class="person-list" data-filter-list>
                            @foreach ($students as $student)
                                <x-subject.person :user="$student" :remove="route('teacher.subjects.students.unenroll', [$subject, $student])" what="alumno" />
                            @endforeach
                        </ul>
                        <p class="subject-list__empty" data-filter-empty hidden>Nadie coincide con la búsqueda.</p>
                    @endif
                </div>

                @if ($pendingStudents->isNotEmpty())
                    <div class="subject-list">
                        <div class="subject-list__head">
                            <h3 class="subject-list__title">Invitados sin cuenta</h3>
                            <p class="subject-list__count">{{ $pendingStudents->count() }}</p>
                        </div>
                        <p class="subject-list__help">Aún no se han registrado. El enlace de la invitación caduca a las 24 horas: si caducó, reenvíala.</p>
                        {{-- Las cinco más recientes; el resto, plegado --}}
                        <ul class="person-list">
                            @foreach ($pendingStudents->take(5) as $invitation)
                                <x-subject.invitation :invitation="$invitation" :resend="route('teacher.subjects.students.enroll', $subject)" target="students" />
                            @endforeach
                        </ul>
                        @if ($pendingStudents->count() > 5)
                            <details class="subject-more">
                                <summary>Ver {{ $pendingStudents->count() - 5 }} más</summary>
                                <ul class="person-list">
                                    @foreach ($pendingStudents->slice(5) as $invitation)
                                        <x-subject.invitation :invitation="$invitation" :resend="route('teacher.subjects.students.enroll', $subject)" target="students" />
                                    @endforeach
                                </ul>
                            </details>
                        @endif
                    </div>
                @endif
            </section>

            {{-- ======================= PROFESORES COLABORADORES ======================= --}}
            <section class="subject-panel" id="colaboradores" aria-labelledby="colaboradores-title" data-panel="colaboradores">
                <h2 class="subject-panel__title tabs-panel__title" id="colaboradores-title">Profesores colaboradores</h2>

                @if ($isOwner)
                    <div class="card card--relief subject-add">
                        <h3 class="subject-add__title">Invitar a un profesor</h3>
                        <p class="subject-add__help">
                            Podrá crear pacientes en esta asignatura y añadir alumnos, pero no editarla ni eliminarla. Si no tiene cuenta, recibirá una invitación para registrarse (caduca en 24 horas).
                        </p>
                        <form class="subject-add__form subject-add__form--inline" method="POST" action="{{ route('teacher.subjects.collaborators.invite', $subject) }}" novalidate data-invite>
                            @csrf
                            <input type="hidden" name="form_target" value="collaborators">
                            <div class="field">
                                <label class="field__label" for="collaborator-email">Email del profesor</label>
                                <input
                                    class="input"
                                    type="email"
                                    id="collaborator-email"
                                    name="email"
                                    autocomplete="off"
                                    value="{{ $target === 'collaborators' ? old('email') : '' }}"
                                    @if ($collaboratorError) aria-invalid="true" aria-describedby="collaborator-error" @endif
                                    required
                                >
                                @if ($collaboratorError)
                                    <p class="field__error" id="collaborator-error" tabindex="-1" data-form-error>
                                        <x-ui.icon name="circle-alert" />
                                        Escribe un email válido.
                                    </p>
                                @endif
                            </div>
                            <button class="btn btn--primary" type="submit">
                                <x-ui.icon name="send" />
                                Invitar
                            </button>
                        </form>
                    </div>
                @else
                    <p class="subject-list__help">Solo el dueño de la asignatura ({{ $subject->creator?->full_name }}) puede invitar o quitar profesores.</p>
                @endif

                <div class="subject-list">
                    <div class="subject-list__head">
                        <h3 class="subject-list__title">Colaboran</h3>
                        <p class="subject-list__count">{{ $count($collaborators->count(), 'profesor', 'profesores') }}</p>
                    </div>
                    @if ($collaborators->isEmpty())
                        <p class="subject-list__empty">Todavía no colabora ningún profesor.</p>
                    @else
                        <ul class="person-list">
                            @foreach ($collaborators as $collaborator)
                                <x-subject.person :user="$collaborator" :remove="$isOwner ? route('teacher.subjects.collaborators.remove', [$subject, $collaborator]) : null" what="profesor" />
                            @endforeach
                        </ul>
                    @endif
                </div>

                @if ($isOwner && $pendingTeachers->isNotEmpty())
                    <div class="subject-list">
                        <div class="subject-list__head">
                            <h3 class="subject-list__title">Invitados sin cuenta</h3>
                            <p class="subject-list__count">{{ $pendingTeachers->count() }}</p>
                        </div>
                        <ul class="person-list">
                            @foreach ($pendingTeachers as $invitation)
                                <x-subject.invitation :invitation="$invitation" :resend="route('teacher.subjects.collaborators.invite', $subject)" target="collaborators" />
                            @endforeach
                        </ul>
                    </div>
                @endif
            </section>
        </div>
    </div>

    {{-- Confirmar "Quitar": el JS pone el texto --}}
    <x-ui.dialog id="person-remove" title="¿Quitar?" text=" " data-remove-dialog>
        <x-slot:actions>
            <button class="btn btn--ghost" type="button" data-dialog-cancel autofocus>Cancelar</button>
            <button class="btn btn--danger" type="button" data-dialog-confirm>Quitar</button>
        </x-slot:actions>
    </x-ui.dialog>

    <x-slot:scripts>
        <script src="{{ versioned_asset('js/vendor/gsap.min.js') }}" defer></script>
        <script src="{{ versioned_asset('js/pages/teacher-subject.js') }}" type="module"></script>
    </x-slot:scripts>
</x-layouts.app>
