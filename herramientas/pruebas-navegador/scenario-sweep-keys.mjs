// Repaso (02/12): recorre con Tab varias páginas y avisa si el foco cae en
// algo invisible, fuera de la pantalla o sin indicador de foco visible.
// Con profesor1 y alumno1. Solo lee.
async function login(page, sleep, email) {
  await page.goto('/login');
  await sleep(400);
  if (await page.eval(`location.pathname !== '/login'`)) {
    const out = page.waitLoad();
    await page.eval(`HTMLFormElement.prototype.submit.call(document.querySelector('form[action*="logout"]'))`);
    await out;
    await sleep(400);
    await page.goto('/login');
    await sleep(400);
  }
  const loaded = page.waitLoad();
  await page.eval(`(() => { const f = document.querySelector('form[action*="login"]'); f.querySelector('[name=email]').value = ${JSON.stringify(email)}; f.querySelector('[name=password]').value = 'password'; HTMLFormElement.prototype.submit.call(f); })()`);
  await loaded;
  await sleep(800);
}

async function tabThrough(page, sleep, url, max = 60) {
  await page.goto(url);
  await sleep(1300);
  const problems = [];
  const seen = [];
  for (let i = 0; i < max; i++) {
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(120);
    const r = await page.eval(`(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const name = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') + ' "' + (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().replace(/\\s+/g, ' ').slice(0, 25) + '"';
      const box = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      const ring = (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none';
      let hidden = box.width < 2 || box.height < 2 || c.visibility === 'hidden' || c.opacity === '0';
      for (let p = e; p; p = p.parentElement) if (getComputedStyle(p).opacity === '0') hidden = true;
      return { name, ring, hidden, off: box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth, skip: e.classList.contains('skip-link') };
    })()`);
    if (!r) break;
    if (seen.includes(r.name) && seen[0] === r.name) break;
    seen.push(r.name);
    if (r.hidden && !r.skip) problems.push('invisible: ' + r.name);
    else if (!r.ring) problems.push('sin anillo de foco: ' + r.name);
    else if (r.off) problems.push('fuera de pantalla: ' + r.name);
  }
  console.log(`${url} → ${seen.length} paradas` + (problems.length ? '' : '  ✓'));
  problems.forEach((p) => console.log('   ' + p));
}

export default async function (page, { sleep }) {
  await page.viewport(1280, 900);
  await page.scheme('light');
  for (const url of ['/', '/login']) await tabThrough(page, sleep, url);
  await login(page, sleep, 'profesor1@test.com');
  for (const url of ['/profesor/dashboard', '/profesor/pacientes', '/profesor/pacientes/crear/basico', '/profesor/pacientes/26/test', '/profesor/asignaturas', '/profesor/asignaturas/6', '/profesor/consultas', '/profesor/resultados', '/profesor/resultados/paciente/26', '/profesor/resultados/1']) {
    await tabThrough(page, sleep, url, 80);
  }
  await login(page, sleep, 'alumno1@test.com');
  for (const url of ['/alumno/dashboard', '/alumno/resultados/10']) await tabThrough(page, sleep, url);
  await page.viewport(375, 812, true);
  await tabThrough(page, sleep, '/alumno/dashboard?m=1');
}
