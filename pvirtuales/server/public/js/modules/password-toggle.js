/*
|--------------------------------------------------------------------------
| Mostrar / ocultar contraseña — SimulAI
|--------------------------------------------------------------------------
|
| Activa todos los botones [data-password-toggle] de la página. Cada botón
| apunta a su campo con aria-controls. Ver css/04-components/password-field.css
|
| Uso:  import { initPasswordToggles } from '../modules/password-toggle.js';
|       initPasswordToggles();
|
*/

const LABELS = {
  show: 'Mostrar contraseña',
  hide: 'Ocultar contraseña',
};

export function initPasswordToggles(root = document) {
  root.querySelectorAll('[data-password-toggle]').forEach((button) => {
    const input = document.getElementById(button.getAttribute('aria-controls'));
    if (!input) return;

    button.hidden = false;

    button.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      button.setAttribute('aria-pressed', String(!showing));
      button.setAttribute('aria-label', showing ? LABELS.show : LABELS.hide);
      // Devuelve el foco al campo para seguir escribiendo sin perder el sitio
      input.focus({ preventScroll: true });
    });
  });
}
