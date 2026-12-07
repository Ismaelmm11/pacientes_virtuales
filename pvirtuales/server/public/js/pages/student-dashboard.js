/*
|--------------------------------------------------------------------------
| Panel del alumno — SimulAI
|--------------------------------------------------------------------------
|
| Anima el texto de entrada con el módulo compartido title-reveal.js:
| "MIS PACIENTES" sube por palabras y después aparece la ayuda.
|
| Además limpia las respuestas guardadas de los cuestionarios ya enviados.
|
*/

import { revealTitle } from '../modules/title-reveal.js';

// Cuestionarios enviados: al llegar aquí el envío ha ido bien, así que se
// borran las respuestas que js/pages/quiz.js guardó por si fallaba
try {
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith('simulai-quiz-'))
    .forEach((key) => {
      if (JSON.parse(sessionStorage.getItem(key) ?? '{}')?.sent) sessionStorage.removeItem(key);
    });
} catch {
  // Sin almacenamiento o con datos ilegibles: no hay nada que limpiar
}

revealTitle(document.querySelector('[data-panel-title]'), [document.querySelector('[data-panel-help]')]);
