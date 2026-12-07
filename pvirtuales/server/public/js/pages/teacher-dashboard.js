/*
|--------------------------------------------------------------------------
| Panel del profesor — SimulAI
|--------------------------------------------------------------------------
|
| Solo la entrada: "Hola, <nombre>" sube por palabras y después aparecen
| los cuatro accesos, uno detrás de otro (módulo title-reveal.js).
|
*/

import { revealTitle } from '../modules/title-reveal.js';

revealTitle(
  document.querySelector('[data-panel-title]'),
  [...document.querySelectorAll('[data-panel-access]')]
);
