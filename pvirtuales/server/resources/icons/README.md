# Iconos

Un icono por fichero SVG. Se insertan en las vistas con:

    <x-ui.icon name="sun" />
    <x-ui.icon name="trash" class="mi-clase" />
    <x-ui.icon name="search" aria-label="Buscar" />   (icono con significado propio)

Normas para añadir uno nuevo:

- `viewBox="0 0 24 24"`, sin `width` ni `height`: el tamaño lo pone el CSS.
- `stroke="currentColor"` (o `fill="currentColor"`): el color sale del texto.
- Nombre del fichero en kebab-case, en inglés, igual que el nombre del icono.
- Los trazos actuales proceden de Lucide (licencia ISC).
