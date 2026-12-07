<?php
// Genera la pantalla del chat con la vista real para revisarla, sin abrir una
// simulación de verdad: abrirla crea un intento en la base de datos (B-02) y
// cada mensaje es una llamada de pago a una IA. No escribe en la base de datos.
//
// Crea en public/:
//   _preview-chat-<n>.html   alumno, paciente con id n (0…5): una por cada
//                            forma de pensar (id % 6, ver chat.blade.php)
//   _preview-chat-teacher.html  profesor probando un paciente
//
// En el navegador, las respuestas se simulan sustituyendo window.fetch
// (ver el README). Sin sustituirlo, enviar da "sesión caducada" (419).
//
// TEMPORALES: borrar public/_preview-chat-*.html antes de cualquier commit.
config(['app.url' => 'http://127.0.0.1:8000']);
Illuminate\Support\Facades\URL::forceRootUrl('http://127.0.0.1:8000');

$history = [
    ['role' => 'system', 'content' => 'PROMPT SECRETO CON EL DIAGNÓSTICO: no debe aparecer en el HTML'],
    ['role' => 'assistant', 'content' => 'Buenas, doctor. Vengo porque últimamente me noto raro cuando subo las escaleras.'],
    ['role' => 'user', 'content' => "Buenos días, Juan. ¿Qué nota exactamente cuando sube las escaleras?"],
    ['role' => 'assistant', 'content' => "Como una presión aquí, en el pecho.\nSe me pasa si paro un rato."],
    ['role' => 'user', 'content' => '<script>alert("xss")</script> ¿Desde cuándo le ocurre?'],
    ['role' => 'assistant', 'content' => 'Pues hará unas tres semanas. Al principio no le di importancia.'],
];

$render = function (bool $isTeacher, int $id) use ($history) {
    $user = new App\Models\User(['first_name' => 'Ana', 'last_name' => 'García Fernández']);
    $user->role_id = $isTeacher ? 2 : 1;
    auth()->setUser($user);

    return view('pages.simulation.chat', [
        'aiModel' => 'claude',
        'patient' => [
            'id' => $id,
            'name' => 'Juan Ruiz',
            'case_title' => 'Juan Ruiz - Dolor torácico de esfuerzo',
            'patient_description' => 'Conductor de autobús de 58 años',
            'isTeacher' => $isTeacher,
        ],
        'history' => $history,
    ])->render();
};

foreach (range(0, 5) as $id) {
    file_put_contents(public_path("_preview-chat-{$id}.html"), $render(false, $id));
}
file_put_contents(public_path('_preview-chat-teacher.html'), $render(true, 2));

echo "OK\n";
