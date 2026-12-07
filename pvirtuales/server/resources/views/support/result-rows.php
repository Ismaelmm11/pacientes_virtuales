<?php

/*
|--------------------------------------------------------------------------
| Las respuestas de un intento, listas para pintar
|--------------------------------------------------------------------------
|
| Lo comparten el resultado del alumno (pages/student/results/show) y la
| corrección del profesor (pages/teacher/results/show). Devuelve una
| función: $rows = (require resource_path('views/support/result-rows.php'))($attempt);
|
| Cada fila: question, answer (o null), type, status y choices.
|
|   status    correct · incorrect · unanswered · pending (abierta sin nota)
|             · low (< 50 %) · enough (< 70 %)
|   choices   opción múltiple y V/F: letter, text, correct, mine
|
| Reglas:
|   - Una respuesta por pregunta: si hay varias (B-23), la última.
|   - Si el paciente sortea preguntas, solo las que le tocaron; si no,
|     todas en su orden. Una pregunta borrada que sí respondió, al final.
|   - Verdadero/falso: el servidor guarda "true"/"false" o el texto.
|
| El intento necesita cargados patient.questions y answers.question.
|
*/

use App\Models\Question;
use App\Models\TestAttempt;

return function (TestAttempt $attempt) {
    $patient = $attempt->patient;
    $answersByQuestion = $attempt->answers->sortBy('id')->keyBy('question_id');

    $usesSubset = $patient->randomize_questions && $patient->questions_per_test;
    $questions = $usesSubset
        ? $answersByQuestion->map->question->filter()->values()
        : $patient->questions->sortBy('created_at')->values();

    $missing = $answersByQuestion->map->question->filter()
        ->reject(fn ($question) => $questions->contains('id', $question->id));
    $questions = $questions->concat($missing)->values();

    $truth = fn ($value) => match (mb_strtolower(trim((string) $value))) {
        'true', 'verdadero', 'v', '1' => 'true',
        'false', 'falso', 'f', '0'    => 'false',
        default                       => null,
    };

    return $questions->map(function ($question) use ($answersByQuestion, $truth) {
        $answer = $answersByQuestion->get($question->id);
        $type = $question->question_type;

        if ($type === Question::TYPE_OPEN_ENDED) {
            $max = (float) ($question->points ?: 0);
            $status = match (true) {
                $answer === null || blank($answer->given_answer) => 'unanswered',
                $answer->score === null                           => 'pending',
                $max > 0 && $answer->score / $max < 0.5           => 'low',
                $max > 0 && $answer->score / $max < 0.7           => 'enough',
                default                                           => 'correct',
            };
            $choices = [];
        } else {
            $status = match (true) {
                $answer === null           => 'unanswered',
                (bool) $answer->is_correct => 'correct',
                default                    => 'incorrect',
            };

            if ($type === Question::TYPE_TRUE_FALSE) {
                $correct = $truth($question->correct_answer);
                $given = $answer ? $truth($answer->given_answer) : null;
                $choices = collect([['true', 'V', 'Verdadero'], ['false', 'F', 'Falso']])
                    ->map(fn ($c) => ['letter' => $c[1], 'text' => $c[2], 'correct' => $c[0] === $correct, 'mine' => $c[0] === $given])
                    ->all();
            } else {
                $norm = fn ($v) => mb_strtolower(trim((string) $v));
                $choices = collect($question->options ?? [])->values()
                    ->map(fn ($option, $i) => [
                        'letter'  => range('A', 'Z')[$i] ?? $i + 1,
                        'text'    => $option,
                        'correct' => $norm($option) === $norm($question->correct_answer),
                        'mine'    => $answer && $norm($option) === $norm($answer->given_answer),
                    ])->all();
            }
        }

        return compact('question', 'answer', 'type', 'status', 'choices');
    });
};
