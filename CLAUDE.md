# Pacientes Virtuales — instrucciones para Claude Code

Plataforma de educación médica (Laravel 12). El código está en `pvirtuales/server/`.

## Al empezar cada sesión

1. Leer **[ESTADO-REDISENO.md](ESTADO-REDISENO.md)**: estado del rediseño del frontend, decisiones cerradas, cómo trabajamos y siguiente paso.
2. Leer **[PENDIENTES.md](PENDIENTES.md)**: datos de prueba en uso y todo lo que queda para el futuro.
3. La guía general del proyecto (stack, base de datos, IA) está en [pvirtuales/server/CLAUDE.md](pvirtuales/server/CLAUDE.md).

## Reglas que no se saltan

- **Solo frontend.** No se modifican controladores, modelos, rutas ni base de datos. Si falta un dato, se usan datos de prueba en `pvirtuales/server/resources/mocks/` y se anota en `PENDIENTES.md`.
- **Lo que se mencione para el futuro se documenta en ese momento** en el documento que corresponda (tabla en `ESTADO-REDISENO.md`, "Cómo trabajamos").
- **Explicar el plan antes de cambiar código** y esperar el visto bueno.
- Ismael decide el diseño; Claude se encarga de la calidad del código.
- Normas del frontend en [pvirtuales/server/FRONTEND.md](pvirtuales/server/FRONTEND.md). **Accesibilidad WCAG 2.2 AA obligatoria.**
- No hacer commit ni push sin que se pida: cada push a `main` despliega a producción.
