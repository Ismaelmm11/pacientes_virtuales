// Teclado: orden del foco y apertura con Enter. Y la línea del 80 % en oscuro.
export default async function (page, { sleep }) {
  const TEXT = { Enter: '\r', ' ': ' ' };
  const key = async (k, code = k, keyCode = 0) => {
    const text = TEXT[k];
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: keyCode, ...(text && { text }) });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: keyCode });
  };
  const describe = () => page.eval(`(() => {
    const el = document.activeElement;
    const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40);
    return el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '') + ' «' + text + '»';
  })()`);

  await page.viewport(1280, 900);
  await page.scheme('dark');
  await page.goto('/_preview-panel.html');
  await sleep(1200);

  const order = [];
  for (let i = 0; i < 5; i++) {
    await key('Tab', 'Tab', 9);
    order.push(await describe());
  }
  console.log('Orden del foco:\n  ' + order.join('\n  '));

  // El foco está en una asignatura: Enter la abre
  await key('Enter', 'Enter', 13);
  await sleep(600);
  const subjectOpen = await page.eval(`document.activeElement.closest('details')?.open`);
  console.log('Enter abre la asignatura:', subjectOpen);

  await key('Tab', 'Tab', 9);
  console.log('Siguiente foco:', await describe());
  await key(' ', 'Space', 32);
  await sleep(700);
  console.log('Espacio abre el paciente:', await page.eval(`document.activeElement.closest('details')?.open`));
  await page.shot('k-dark-focus');
}
