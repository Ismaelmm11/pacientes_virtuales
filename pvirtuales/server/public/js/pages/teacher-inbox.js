/*
|--------------------------------------------------------------------------
| Por corregir — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/teacher/consultations/index:
|
|   Entrada    "POR CORREGIR" sube por palabras (title-reveal.js), como en
|              los demás listados
|   Pestañas   Por corregir / Corregidos (js/modules/tabs.js); recuerda la
|              última y abre la del #ancla
|
| Sin JavaScript se ven las dos listas seguidas.
|
*/

import { revealTitle } from '../modules/title-reveal.js';
import { createTabs } from '../modules/tabs.js';

const page = document.querySelector('[data-teacher-inbox]');

if (page) {
  revealTitle(page.querySelector('[data-panel-title]'));
  createTabs(page, { key: 'simulai:inbox-tab' });
}
