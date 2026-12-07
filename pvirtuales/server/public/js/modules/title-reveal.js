/*
|--------------------------------------------------------------------------
| Entrada del título de un panel — SimulAI
|--------------------------------------------------------------------------
|
| El título sube por palabras desde una máscara (SplitText) y después
| aparecen, suaves, los elementos que se pasen en "after" (una ayuda, los
| accesos…). Animación simple, por palabras y no por letras (FRONTEND.md,
| sección 10). La usan el panel del alumno y el del profesor.
|
| Necesita GSAP y SplitText cargados antes (<script defer> en la vista).
| Todo lo animado empieza oculto con [data-reveal] (utilities.css), que
| tiene su red de seguridad por si este código fallara.
|
| Si se llega con la transición entre pantallas, espera a que la lámina
| empiece a bajar (evento "simulai:pagereveal"): así el título se anima
| justo cuando se descubre, y no por debajo de la lámina.
|
| Con "reducir movimiento", todo aparece directamente.
|
| Uso:
|   import { revealTitle } from '../modules/title-reveal.js';
|   revealTitle(document.querySelector('[data-panel-title]'), [ayuda]);
|
*/

export function revealTitle(title, after = []) {
  const { gsap, SplitText } = window;
  const followers = after.filter(Boolean);
  if (!title || !gsap || !SplitText) return;

  gsap.registerPlugin(SplitText);

  function animate() {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Se trocea con la fuente ya cargada: si no, las líneas se miden mal
      document.fonts.ready.then(() => {
        gsap.set(title, { autoAlpha: 1 });
        const split = SplitText.create(title, { type: 'lines, words', mask: 'lines' });

        const timeline = gsap.timeline({ onComplete: () => split.revert() })
          .from(split.words, { yPercent: 100, duration: 0.6, stagger: 0.08, ease: 'power3.out' });

        if (followers.length) {
          timeline.fromTo(
            followers,
            { autoAlpha: 0, y: 6 },
            { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06, ease: 'power2.out', clearProps: 'transform' },
            '-=0.3'
          );
        }
      });
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set([title, ...followers], { autoAlpha: 1 });
    });
  }

  const root = document.documentElement;
  const waitingForReveal = root.classList.contains('pt-arriving') && !('ptRevealing' in root.dataset);

  if (waitingForReveal) {
    document.addEventListener('simulai:pagereveal', () => gsap.delayedCall(0.1, animate), { once: true });
  } else {
    animate();
  }
}
