/*
|--------------------------------------------------------------------------
| Crear la cuenta — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/auth/register. Sin este fichero el formulario funciona igual
| (el servidor valida y devuelve los errores). Con él:
|
|   Contraseña   el ojo para verla (password-toggle.js) y, desde que se sale
|                del campo, avisa si tiene menos de 8 caracteres o si las
|                dos no coinciden (y se corrige al escribir)
|   Errores      si el servidor devolvió errores, el foco va a la lista
|   Envío        no se envía dos veces
|   Movimiento   el aviso en vivo crece y se encoge (smooth.js, F-21)
|
*/

import { initPasswordToggles } from '../modules/password-toggle.js';
import { reveal } from '../modules/smooth.js';

const form = document.querySelector('[data-register]');

if (form) {
  initPasswordToggles(form);

  const password = form.querySelector('[data-password="password"]');
  const confirmation = form.querySelector('[data-password="password_confirmation"]');
  const touched = new Set();

  // El aviso en vivo de un campo; el error del servidor, si lo hay, se queda
  function say(input, message) {
    const field = input.closest('.field');
    const live = field.querySelector('[data-password-live]');
    if (message) live.textContent = message;
    // Al quitarlo, el texto se queda mientras se encoge
    reveal(live, Boolean(message));
    const serverError = field.querySelector('.field__error:not([data-password-live])');
    if (message || serverError) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function check() {
    if (touched.has(password)) {
      const missing = 8 - password.value.length;
      say(password, password.value && missing > 0
        ? `Te ${missing === 1 ? 'falta 1 carácter' : `faltan ${missing} caracteres`}: tiene que tener al menos 8.`
        : '');
    }
    if (touched.has(confirmation)) {
      say(confirmation, confirmation.value && confirmation.value !== password.value
        ? 'No coincide con la contraseña.'
        : '');
    }
  }

  [password, confirmation].forEach((input) => {
    input.addEventListener('blur', () => {
      touched.add(input);
      check();
    });
    input.addEventListener('input', () => {
      if (touched.has(input) || touched.has(confirmation)) check();
    });
  });

  const errors = form.querySelector('[data-register-errors]');
  if (errors) {
    errors.focus();
    errors.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      const field = link && form.querySelector(link.getAttribute('href'));
      if (!field) return;
      event.preventDefault();
      field.focus();
    });
  }

  let sending = false;
  form.addEventListener('submit', (event) => {
    if (sending) {
      event.preventDefault();
      return;
    }
    sending = true;
    form.querySelector('[type="submit"]').setAttribute('aria-disabled', 'true');
  });
}
