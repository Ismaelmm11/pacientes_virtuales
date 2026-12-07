<?php
// Genera el panel del alumno con la vista real para revisarlo. No escribe en la base de datos.
config(['app.url' => 'http://127.0.0.1:8000']);
Illuminate\Support\Facades\URL::forceRootUrl('http://127.0.0.1:8000');

$user = new App\Models\User(['first_name' => 'Ana', 'last_name' => 'García Fernández']);
$user->role_id = 1;
auth()->setUser($user);

// La vista usa los datos del controlador; aquí se le dan ya hechos con los
// casos inventados del mock M-01, que cubren los cuatro estados
$subjects = require resource_path('mocks/student-panel.php');
file_put_contents(public_path('_preview-panel.html'), view('pages.student.dashboard', ['subjects' => $subjects])->render());
echo "OK\n";
