<?php
// Genera el cuestionario con la vista real y preguntas inventadas de los tres
// tipos, para revisarlo sin un intento de verdad. No escribe en la base de datos.
//
// Crea public/_preview-quiz.html (TEMPORAL: borrarlo antes de cualquier commit).
// Enviar desde la copia da "sesión caducada" (419): no hay sesión detrás.
config(['app.url' => 'http://127.0.0.1:8000']);
Illuminate\Support\Facades\URL::forceRootUrl('http://127.0.0.1:8000');

use App\Models\Question;

$user = new App\Models\User(['first_name' => 'Ana', 'last_name' => 'García Fernández']);
$user->role_id = 1;
auth()->setUser($user);

$patient = new App\Models\Patient(['case_title' => 'Dolor torácico de esfuerzo']);
$patient->id = 999;

$attempt = new App\Models\TestAttempt();
$attempt->id = 4242;

$make = function (int $id, string $type, string $text, ?array $options = null) {
    $question = new Question([
        'question_text' => $text,
        'question_type' => $type,
        'options' => $options,
        // Debe NO aparecer en el HTML: el script de prueba lo comprueba
        'correct_answer' => 'RESPUESTA-SECRETA',
        'feedback_correct' => 'EXPLICACION-SECRETA',
    ]);
    $question->id = $id;
    return $question;
};

$questions = collect([
    $make(1, Question::TYPE_MULTIPLE_CHOICE, '¿Cuál es el diagnóstico más probable con los datos de la entrevista?', [
        'Angina de pecho estable',
        'Reflujo gastroesofágico',
        'Costocondritis',
        'Crisis de ansiedad',
    ]),
    $make(2, Question::TYPE_TRUE_FALSE, 'El dolor que cede con el reposo orienta a un origen isquémico.'),
    $make(3, Question::TYPE_MULTIPLE_CHOICE, '¿Qué prueba pedirías en primer lugar?', [
        'Electrocardiograma en reposo',
        'Radiografía de tórax',
        'Ecografía abdominal',
    ]),
    $make(4, Question::TYPE_OPEN_ENDED, 'Explica qué factores de riesgo cardiovascular has identificado durante la consulta y cómo los has preguntado.'),
    $make(5, Question::TYPE_TRUE_FALSE, 'El tabaco no influye en el riesgo de cardiopatía isquémica.'),
    $make(6, Question::TYPE_MULTIPLE_CHOICE, 'Una respuesta muy larga para comprobar que el texto se parte bien en móvil sin desbordar: ¿qué fármaco darías si el dolor apareciera de nuevo mientras sube las escaleras de su casa?', [
        'Nitroglicerina sublingual',
        'Ibuprofeno',
    ]),
]);

file_put_contents(
    public_path('_preview-quiz.html'),
    view('pages.patients.test-take', compact('patient', 'questions', 'attempt'))->render()
);
echo "OK\n";
