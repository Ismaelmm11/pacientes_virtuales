<?php
// Genera el resultado del alumno con la vista real y datos inventados que
// cubren todos los casos: opción múltiple acertada y fallada, V/F, sin
// responder (de opciones y abierta), abierta corregida y pendiente, una
// respuesta repetida (B-23) y comentarios del profesor. No escribe en la base
// de datos. Crea public/_preview-result.html (TEMPORAL: borrar antes de un commit).
config(['app.url' => 'http://127.0.0.1:8000']);
Illuminate\Support\Facades\URL::forceRootUrl('http://127.0.0.1:8000');

use App\Models\{Answer, Patient, PatientRoleIdentity, Question, Subject, TestAttempt, User};

$user = new User(['first_name' => 'Ana', 'last_name' => 'García Fernández']);
$user->role_id = 1;
auth()->setUser($user);

$subject = new Subject(['name' => 'Medicina Interna']);
$subject->id = 2; // relleno menta, como en el panel

$patient = new Patient(['case_title' => 'Dolor torácico de esfuerzo']);
$patient->id = 999;
$patient->setRelation('subject', $subject);
$patient->setRelation('identity', new PatientRoleIdentity(['patient_name' => 'Juan Ruiz']));

$q = function (int $id, string $type, string $text, ?array $options, ?string $correct, $points = 2) {
    $question = new Question(['question_text' => $text, 'question_type' => $type, 'options' => $options, 'correct_answer' => $correct, 'points' => $points]);
    $question->id = $id;
    $question->created_at = now()->addMinutes($id);
    return $question;
};

$questions = collect([
    $q(1, Question::TYPE_MULTIPLE_CHOICE, '¿Cuál es el diagnóstico más probable?', ['Angina de pecho estable', 'Reflujo gastroesofágico', 'Costocondritis'], 'Angina de pecho estable'),
    $q(2, Question::TYPE_MULTIPLE_CHOICE, '¿Qué prueba pedirías en primer lugar?', ['Electrocardiograma en reposo', 'Radiografía de tórax', 'Ecografía abdominal'], 'Electrocardiograma en reposo'),
    $q(3, Question::TYPE_TRUE_FALSE, 'El dolor que cede con el reposo orienta a un origen isquémico.', null, 'true'),
    $q(4, Question::TYPE_TRUE_FALSE, 'El tabaco no influye en el riesgo cardiovascular.', null, 'false'),
    $q(5, Question::TYPE_OPEN_ENDED, 'Explica qué factores de riesgo has identificado y cómo los has preguntado.', null, null, 4),
    $q(6, Question::TYPE_OPEN_ENDED, '¿Qué le dirías al paciente antes de irse?', null, null, 2),
    $q(7, Question::TYPE_OPEN_ENDED, 'Resume la exploración que harías.', null, null, 2),
]);
$patient->setRelation('questions', $questions);
$patient->randomize_questions = false;

$answerId = 0;
$a = function (int $questionId, ?string $given, ?bool $correct, $score, ?string $feedback) use (&$answerId, $questions) {
    $answer = new Answer(['question_id' => $questionId, 'given_answer' => $given, 'is_correct' => $correct, 'score' => $score, 'feedback' => $feedback]);
    $answer->id = ++$answerId;
    $answer->setRelation('question', $questions->firstWhere('id', $questionId));
    return $answer;
};

$answers = collect([
    $a(1, 'Reflujo gastroesofágico', false, 0, null),               // repetida: esta NO debe salir
    $a(1, 'Angina de pecho estable', true, 2, 'Bien: dolor de esfuerzo que cede en reposo.'),
    $a(2, 'Radiografía de tórax', false, 0, 'El ECG es lo primero: rápido, barato y orienta el diagnóstico.'),
    $a(3, 'true', true, 2, null),
    // 4: sin responder (V/F)
    $a(5, "Fuma veinte cigarrillos al día y no hace ejercicio.\nLe pregunté por antecedentes familiares.", null, 3, 'Te faltó preguntar por la tensión arterial y el colesterol.'),
    $a(6, 'Que vuelva si el dolor aparece en reposo.', null, null, null), // abierta pendiente
    // 7: abierta sin responder
]);

$attempt = new TestAttempt([
    'final_score' => 6.5,
    'interview_transcript' => [
        ['role' => 'system', 'content' => 'PROMPT SECRETO'],
        ['role' => 'assistant', 'content' => 'Buenas, doctor. Vengo porque me noto raro al subir escaleras.'],
        ['role' => 'user', 'content' => '¿Qué nota exactamente?'],
        ['role' => 'assistant', 'content' => "Como una presión en el pecho.\nSe me pasa si paro."],
    ],
]);
$attempt->id = 77;
$attempt->setRelation('patient', $patient);
$attempt->setRelation('answers', $answers);

file_put_contents(public_path('_preview-result.html'), view('pages.student.results.show', [
    'attempt' => $attempt,
    'durationMinutes' => 12,
    'studentMessages' => 1,
    'correctCount' => 99,   // el del servidor cuenta repetidas: la vista no debe usarlo
    'totalAnswered' => 99,
])->render());
echo "OK\n";
