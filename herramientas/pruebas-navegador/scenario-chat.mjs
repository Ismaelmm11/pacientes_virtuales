// Chat de la simulación sobre las copias de preview-chat.php (sin IA ni base
// de datos): las seis formas de pensar con y sin movimiento, claro y oscuro,
// 320 px, respuesta, error, finalizar, aviso al salir y axe-core.
// Las respuestas se simulan sustituyendo window.fetch en la página.

const FAKE_FETCH = (mode) => `window.fetch = (url, opts) => new Promise((resolve) => {
  window.__sent = JSON.parse(opts.body);
  const ok = () => resolve(new Response(JSON.stringify({ response: 'Pues hará unas tres semanas, doctor.' }), { status: 200 }));
  ${mode === 'hold' ? 'window.__release = ok;' : ''}
  ${mode === 'error' ? "resolve(new Response(JSON.stringify({ error: 'Error del Sistema: detalle interno' }), { status: 500 }));" : ''}
  ${mode === 'fast' ? 'setTimeout(ok, 300);' : ''}
});`;

const ask = (text) => `(() => {
  const input = document.querySelector('[data-composer-input]');
  input.value = ${JSON.stringify(text)};
  document.querySelector('[data-composer]').requestSubmit();
})()`;

export default async function (page, { sleep }) {
  const variants = ['cloud', 'face', 'face-hand', 'face-ponder', 'face-both', 'hesitate'];

  // --- Las seis formas de pensar: con movimiento y sin él, claro y oscuro --
  await page.viewport(1280, 900);
  for (const [scheme, reduced] of [['light', 'no-preference'], ['dark', 'no-preference'], ['light', 'reduce']]) {
    await page.scheme(scheme, reduced);
    for (const [id, variant] of variants.entries()) {
      await page.goto(`/_preview-chat-${id}.html`);
      await page.eval(FAKE_FETCH('hold'));
      await page.eval(ask('¿Desde cuándo le pasa?'));
      await sleep(1200);
      await page.shot(`chat-${variant}-${scheme}${reduced === 'reduce' ? '-quieto' : ''}`);
    }
  }

  // --- Respuesta, error y textos para el lector --------------------------
  await page.scheme('light');
  await page.goto('/_preview-chat-4.html');
  await page.eval(FAKE_FETCH('fast'));
  await page.eval(ask('¿Fuma?'));
  await sleep(1000);
  console.log('Respuesta:', JSON.stringify(await page.eval(`({
    ultimo: [...document.querySelectorAll('.msg')].at(-1).textContent.trim(),
    anuncio: document.querySelector('[data-consult-announcer]').textContent,
    foco: document.activeElement.id,
  })`)));

  await page.eval(FAKE_FETCH('error'));
  await page.eval(ask('¿Tiene alergias?'));
  await sleep(600);
  console.log('Error:', JSON.stringify(await page.eval(`({
    aviso: document.querySelector('[data-consult-error-text]').textContent,
    vuelveALaCaja: document.querySelector('[data-composer-input]').value,
    sinDetalleInterno: !document.body.textContent.includes('detalle interno'),
  })`)));
  await page.shot('chat-error');

  // --- Finalizar --------------------------------------------------------
  await page.eval(FAKE_FETCH('fast'));
  await page.eval(`document.querySelector('[data-finish-open]').click()`);
  await sleep(500);
  await page.shot('chat-finalizar-ventana');
  await page.eval(`document.querySelector('[data-finish-input]').value = 'Gracias, Juan. Le llamaremos.';
    document.querySelector('[data-finish-form]').requestSubmit()`);
  await sleep(1500);
  await page.shot('chat-finalizada');
  console.log('Finalizar:', JSON.stringify(await page.eval(`({
    enviado: window.__sent,
    foco: document.activeElement.textContent.trim(),
    cajaDesactivada: document.querySelector('[data-composer-input]').disabled,
  })`)));

  // --- Aviso al salir ---------------------------------------------------
  await page.goto('/_preview-chat-4.html');
  await page.eval(`document.querySelector('.app-header__logo').click()`);
  await sleep(500);
  await page.shot('chat-aviso-salir');

  // --- Móvil a 320 px ---------------------------------------------------
  for (const scheme of ['light', 'dark']) {
    await page.viewport(320, 640, true);
    await page.scheme(scheme);
    await page.goto('/_preview-chat-2.html');
    await page.eval(FAKE_FETCH('hold'));
    await page.eval(ask('¿Le duele al respirar hondo?'));
    await sleep(1200);
    await page.shot(`chat-320-${scheme}`);
    console.log(`Desborde a 320 px (${scheme}):`, await page.eval('document.documentElement.scrollWidth > innerWidth'));
  }

  // --- axe con el indicador visible y la ventana de finalizar abierta -----
  await page.viewport(1280, 900);
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    await page.goto('/_preview-chat-4.html');
    await page.eval(`new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
      s.onload = resolve; s.onerror = () => reject(new Error('No se pudo cargar axe-core'));
      document.head.append(s);
    })`);
    for (const state of ['conversación', 'ventana finalizar']) {
      if (state === 'ventana finalizar') await page.eval(`document.querySelector('[data-finish-open]').click()`);
      await sleep(400);
      const result = await page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
        .then((r) => ({
          violaciones: r.violations.map((v) => ({ regla: v.id, impacto: v.impact, nodos: v.nodes.length, ejemplo: v.nodes[0]?.target.join(' ') })),
          revisarAMano: r.incomplete.map((v) => v.id + ' (' + v.nodes.length + ')'),
        }))`);
      console.log(`axe (${scheme}, ${state}):`, JSON.stringify(result));
    }
  }
}
