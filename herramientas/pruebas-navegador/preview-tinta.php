<?php
// Prototipo de la tinta "viva" (02/12) sobre la pantalla de login real (la
// gente andando). Crea public/_preview-tinta.html con la vista real y le
// inyecta prototipos/tinta-viva.js. No escribe en la base de datos.
// Se abre con el servidor local: http://127.0.0.1:8000/_preview-tinta.html
// TEMPORAL: lo ignora git, pero borrarlo al terminar (F-13).
config(['app.url' => 'http://127.0.0.1:8000']);
Illuminate\Support\Facades\URL::forceRootUrl('http://127.0.0.1:8000');

$html = view('pages.index', ['mode' => 'login', 'errors' => new Illuminate\Support\ViewErrorBag()])->render();
$script = file_get_contents(base_path('../../prototipos/tinta-viva.js'));
$html = str_replace('</body>', "<script>\n{$script}\n</script>\n</body>", $html);
file_put_contents(public_path('_preview-tinta.html'), $html);
echo "OK\n";
