<?php

/*
| Vista previa de los correos (30/11): rellena las cuatro plantillas con
| datos reales de la base de datos local y las guarda como HTML en
| prototipos/correos/, SIN enviar nada. Las imágenes y fuentes apuntan al
| servidor local (http://127.0.0.1:8000): tiene que estar en marcha.
|
| Uso (desde pvirtuales/server):
|   php artisan tinker --execute="require '../../herramientas/pruebas-navegador/preview-emails.php';"
|
| Opcional: SUBJECT_ID (6), TEACHER_EMAIL (profesor1@test.com),
| STUDENT_EMAIL (alumno1@test.com).
*/

use App\Mail\CollaboratorInvited;
use App\Mail\CollaboratorInvitedNew;
use App\Mail\StudentEnrolled;
use App\Mail\StudentInvited;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Support\Facades\URL;

URL::forceRootUrl(getenv('PREVIEW_ROOT') ?: 'http://127.0.0.1:8000');

$subject = Subject::findOrFail(getenv('SUBJECT_ID') ?: 6);
$teacher = User::where('email', getenv('TEACHER_EMAIL') ?: 'profesor1@test.com')->firstOrFail();
$student = User::where('email', getenv('STUDENT_EMAIL') ?: 'alumno1@test.com')->firstOrFail();
$token = 'TOKEN-DE-PRUEBA-NO-VALIDO';

$mails = [
    'alumno-inscrito'        => new StudentEnrolled($student, $teacher, $subject),
    'alumno-invitado'        => new StudentInvited($teacher, $subject, $token),
    'profesor-colaborador'   => new CollaboratorInvited($teacher, $teacher, $subject),
    'profesor-invitado'      => new CollaboratorInvitedNew($teacher, $subject, $token),
];

$dir = base_path('../../prototipos/correos');
foreach ($mails as $name => $mail) {
    $html = $mail->render();
    file_put_contents("{$dir}/{$name}.html", $html);
    echo "{$name}.html · asunto: " . $mail->envelope()->subject . PHP_EOL;
}
