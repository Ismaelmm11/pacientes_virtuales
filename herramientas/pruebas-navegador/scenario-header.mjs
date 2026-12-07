// Cabecera en anchos intermedios (E-15): la píldora del usuario no puede
// tapar el logotipo. Mide si se solapan y captura la franja de la cabecera.
export default async function (page, { sleep }) {
  const widths = [320, 640, 700, 760, 820, 896, 1000, 1280];
  for (const scheme of ['light', 'dark']) {
    await page.scheme(scheme);
    for (const width of widths) {
      await page.viewport(width, 300, width < 640);
      await page.goto('/_preview-panel.html');
      await sleep(300);
      const r = await page.eval(`(() => {
        const box = (s) => document.querySelector(s)?.getBoundingClientRect();
        const logo = box('.app-header__logo-main');
        const tools = [...document.querySelectorAll('.app-header__tools > *')].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect());
        const left = Math.min(...tools.map((t) => t.left));
        return { solapa: left < logo.right, hueco: Math.round(left - logo.right), nombreVisible: getComputedStyle(document.querySelector('.user-menu__name')).position !== 'absolute', hamburguesa: !document.querySelector('[data-mobile-menu-open]').hidden && getComputedStyle(document.querySelector('[data-mobile-menu-open]')).display !== 'none' };
      })()`);
      console.log(`${scheme} ${width}px:`, JSON.stringify(r));
      if (scheme === 'light') await page.shot(`header-${width}`);
    }
  }
}
