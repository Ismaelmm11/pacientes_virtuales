/*
|--------------------------------------------------------------------------
| Corregir un intento — SimulAI
|--------------------------------------------------------------------------
|
| Vista pages/teacher/results/show. Cada pregunta abierta se guarda sola
| (POST teacher.results.grade-answer, que responde JSON con la nota final
| cuando ya no queda ninguna abierta sin nota):
|
|   Deslizador   10 pasos de 0 a la nota máxima de la pregunta. Mientras
|                no se toca, "Sin corregir" (no es un 0). Se guarda al
|                soltarlo (o 400 ms después de la última flecha)
|   Comentario   se guarda 800 ms después de dejar de escribir o al salir
|                del campo, pero solo si la pregunta ya tiene nota: el
|                servidor pondría un 0 si llegara sin ella
|   Estado       "Guardando…", "Guardado ✓" o el error con "Reintentar";
|                la insignia de la pregunta y la nota final de arriba; si se
|                llegó a corregir un pendiente, al acabar, "Siguiente por
|                corregir"
|   Pestañas     Respuestas / Conversación solo por debajo de 64rem
|
| Si hay algo sin guardar, avisa antes de salir de la página.
|
*/

import { createTabs } from '../modules/tabs.js';
import { morph } from '../modules/smooth.js';

const page = document.querySelector('[data-grading]');

if (page) {
  const token = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
  const statuses = JSON.parse(page.dataset.statuses || '{}');
  const bar = page.querySelector('[data-grading-bar]');
  const finalScore = bar.querySelector('[data-final-score]');
  const finalMax = bar.querySelector('[data-final-max]');
  // Solo existe si se llegó a corregir un pendiente
  const nextBox = bar.querySelector('[data-next]');

  createTabs(page, { key: null, hash: false, media: '(width < 64rem)' });

  const number = (value) => {
    const text = (Math.round(value * 100) / 100).toFixed(2).replace('.', ',');
    return text.replace(/,?0+$/, '') || '0';
  };

  // Las preguntas con cambios sin guardar
  const unsaved = new Set();
  window.addEventListener('beforeunload', (event) => {
    if (unsaved.size > 0) event.preventDefault();
  });

  function setStatus(grade, state, text) {
    const status = grade.querySelector('[data-grade-status]');
    status.dataset.state = state;
    status.textContent = text;
  }

  function setBadge(grade, score, max) {
    const ratio = max > 0 ? score / max : 1;
    const key = ratio < 0.5 ? 'low' : ratio < 0.7 ? 'enough' : 'correct';
    const badge = grade.closest('.grading-question').querySelector('[data-grade-badge]');
    badge.className = `badge badge--tag badge--${statuses[key].badge}`;
    badge.querySelector('.badge__text').textContent = statuses[key].label;
  }

  // La nota final llega cuando ya no queda ninguna abierta sin nota
  function updateBar(result) {
    if (!result?.all_graded) return;
    const appearing = nextBox?.hidden ? [nextBox] : [];
    morph(bar, () => {
      finalScore.textContent = number(Number(result.final_score));
      finalMax.hidden = false;
      if (nextBox) nextBox.hidden = false;
    }, { incoming: () => appearing });
  }

  page.querySelectorAll('[data-grade]').forEach((grade) => {
    const slider = grade.querySelector('[data-grade-slider]');
    const output = grade.querySelector('[data-grade-output]');
    const comment = grade.querySelector('[data-grade-comment]');
    const max = Number(grade.dataset.max) || 0;
    const copies = JSON.parse(grade.dataset.copies || '[]');
    const scoreOf = () => Math.round((Number(slider.value) * max / 10) * 100) / 100;

    let timer = null;
    let dirty = false;
    let sending = null;

    function show() {
      const text = `${number(scoreOf())} / ${number(max)}`;
      output.textContent = text;
      slider.setAttribute('aria-valuetext', text.replace(' / ', ' de '));
    }

    function markDirty() {
      dirty = true;
      unsaved.add(grade);
    }

    async function save() {
      clearTimeout(timer);
      if (!grade.hasAttribute('data-graded')) return;
      // Un guardado cada vez: si llega otro cambio, se manda al terminar
      if (sending) {
        await sending;
        if (!dirty) return;
      }
      const body = new FormData();
      body.append('score', String(scoreOf()));
      body.append('feedback', comment.value.trim());
      setStatus(grade, 'saving', 'Guardando…');
      dirty = false;

      sending = (async () => {
        try {
          const post = (url) => fetch(url, {
            method: 'POST',
            headers: { Accept: 'application/json', 'X-CSRF-TOKEN': token },
            body,
          });
          // Primero las copias antiguas de la misma respuesta (B-23), todas a
          // la vez; después la buena, cuya respuesta ya dice con todo
          // guardado si queda alguna abierta sin nota
          const copyResponses = await Promise.all(copies.map(post));
          const response = await post(grade.dataset.url);
          if ([response, ...copyResponses].some((r) => r.status === 419)) {
            throw new Error('Tu sesión ha caducado. Recarga la página y vuelve a entrar.');
          }
          if (![response, ...copyResponses].every((r) => r.ok)) throw new Error('No se ha podido guardar.');
          const result = await response.json();
          if (!dirty) unsaved.delete(grade);
          setStatus(grade, 'saved', 'Guardado ✓');
          setBadge(grade, Number(result.score), max);
          updateBar(result);
        } catch (error) {
          dirty = true;
          setStatus(grade, 'error', `${error.message} `);
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'btn btn--ghost btn--sm';
          retry.textContent = 'Reintentar';
          retry.addEventListener('click', () => save());
          grade.querySelector('[data-grade-status]').append(retry);
        } finally {
          sending = null;
        }
      })();
      await sending;
    }

    function later(delay) {
      clearTimeout(timer);
      timer = setTimeout(save, delay);
    }

    slider.addEventListener('input', () => {
      if (!grade.hasAttribute('data-graded')) grade.setAttribute('data-graded', '');
      show();
      markDirty();
      setStatus(grade, 'pending', '');
    });
    // Al soltar con el ratón o el dedo, ya; con las flechas, al parar
    slider.addEventListener('change', () => later(400));

    comment.addEventListener('input', () => {
      if (!grade.hasAttribute('data-graded')) {
        setStatus(grade, 'pending', 'Pon la nota para guardar el comentario.');
        return;
      }
      markDirty();
      setStatus(grade, 'pending', '');
      later(800);
    });
    comment.addEventListener('blur', () => {
      if (dirty) save();
    });
  });
}
