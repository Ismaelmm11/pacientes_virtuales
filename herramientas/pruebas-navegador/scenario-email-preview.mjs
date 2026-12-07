// Mira las vistas previas de los correos (prototipos/correos/*.html, del
// generador preview-emails.php) servidas en :8123: ancho, móvil y oscuro.
// Comprueba también que las imágenes del logotipo cargan.
const FILES = ['alumno-inscrito', 'alumno-invitado', 'profesor-colaborador', 'profesor-invitado'];

export default async function (page, { sleep }) {
  for (const name of FILES) {
    for (const [w, h, mobile, scheme, tag] of [[720, 1250, false, 'light', 'ancho'], [375, 1300, true, 'light', 'movil'], [720, 1250, false, 'dark', 'oscuro']]) {
      await page.viewport(w, h, mobile);
      await page.scheme(scheme);
      await page.goto(`http://127.0.0.1:8123/prototipos/correos/${name}.html?${tag}`);
      await sleep(700);
      const info = await page.eval(`({
        logo: [...document.images].filter((i) => getComputedStyle(i).display !== 'none').map((i) => i.naturalWidth + 'px ' + i.src.split('/').pop()).join(', '),
        alto: document.documentElement.scrollHeight,
        desborde: document.documentElement.scrollWidth > innerWidth,
      })`);
      if (tag === 'ancho' || info.desborde) console.log(name, tag, JSON.stringify(info));
      await page.shot(`mail-${name}-${tag}`);
    }
  }
}
