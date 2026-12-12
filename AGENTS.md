# AGENTS.md

Punto de entrada para quien continúe este proyecto, sea una persona o un agente de código. El detalle está en `docs/`.

Última revisión: 8 de diciembre de 2026.

## Qué es esto

**Ayuda a Ecuador / Help Ecuador** es el sitio de una campaña voluntaria y, por ahora, anónima. Recauda dinero fuera de Ecuador y lo convierte en compras concretas para los lugares afectados por el fenómeno de El Niño de 2026.

- **Audiencia:** personas fuera de Ecuador, sobre todo en Europa, que van a donar dinero. La distribución de ayuda en especie ya la hacen las redes locales.
- **Promesa central:** «ayudamos a que tu dinero llegue a donde hace falta». Todo el sitio existe para demostrar eso: qué pasa, qué falta, qué se compró, dónde se entregó.
- **Por qué donación mensual:** la emergencia dura meses y lo que se compra (pañales, aseo) se gasta en días.
- **Método:** se habla con personas que ayudan en cada lugar, se compra lo que piden y se publica cada compra con su recibo.

## Comandos

```sh
npm install            # dependencias
npm run dev            # servidor local en http://localhost:4321
npm test               # tests unitarios (vitest)
npm run lint           # Biome: lint, formato y reglas del proyecto
npm run lint:write     # aplica los arreglos seguros de Biome
npm run build          # Biome + astro check + build en dist/
npm run preview        # sirve dist/ con el service worker activo
npm run sync:official  # actualiza las cifras oficiales desde la SNGR
npm run sync:whydonate # actualiza lo recaudado y los donantes desde WhyDonate
npm run export:sheets  # exporta purchases y updates a CSV para Google Sheets
npm run icons          # regenera los iconos PNG
```

Antes de dar un cambio por terminado: `npm test` y `npm run build` sin errores, y revisar la página en móvil y escritorio en ambos idiomas.

## Dónde está cada cosa

| Quiero… | Leer |
| :-- | :-- |
| Añadir un lugar, una compra, una entrega, un testimonio, una foto o un punto de acopio | [docs/contenido.md](docs/contenido.md) |
| Saber de dónde salen las cifras y cómo se actualizan solas | [docs/fuentes-oficiales.md](docs/fuentes-oficiales.md) |
| Saber de dónde salen las fotos, su licencia y qué se descartó | [docs/imagenes.md](docs/imagenes.md) |
| Entender por qué algo está hecho así | [docs/decisiones.md](docs/decisiones.md) |
| Crear un módulo, una página o un idioma; entender el código | [docs/arquitectura.md](docs/arquitectura.md) |
| Seguir las buenas prácticas de módulos, botones (CTA) y estilos | [docs/module-best-practices.md](docs/module-best-practices.md) |
| Pasar los datos a Google Sheets | [docs/google-sheets.md](docs/google-sheets.md) |
| Ver qué falta antes de lanzar | [docs/pendientes.md](docs/pendientes.md) |

```
src/content/pages/*.yaml   Páginas: lista ordenada de módulos con sus textos
src/data/*.json            Tablas de datos de la campaña
src/data/official/         Instantánea del informe oficial de la SNGR
src/modules/<Nombre>/      Un módulo por carpeta
src/minga/                 El constructor de páginas
src/services/, gateways/   Lógica y lectura de fuentes
src/i18n/                  Idiomas y textos de interfaz
```

## Reglas que no se rompen

1. **No inventar.** Ni cifras, ni entregas, ni testimonios. Si no hay nada que mostrar, la página lo dice.
2. **Toda cifra lleva fuente y fecha**, enlazada.
3. **Solo fotos reales de esta emergencia**, con permiso de uso y crédito visible. Sin niños identificables.
4. **No publicar datos personales** de quienes ayudan en la zona sin su permiso.
5. **La campaña es anónima** y no menciona deducciones fiscales.
6. **Todo texto visible existe en español y en inglés.**
7. **El contenido va en datos, no en código:** textos de página en `src/content/pages/`, datos en `src/data/`.
8. **Un cambio no está terminado** hasta que `npm test` y `npm run build` pasan y se ha revisado en móvil y escritorio.
9. **Mantener la documentación al día:** si cambia una fuente, una decisión o una foto, se actualiza su documento en `docs/`.
10. **Seguir [docs/module-best-practices.md](docs/module-best-practices.md):** CTAs con `ActionLink`, colores solo desde `tokens.css`, nombres explícitos y sin `await import`. Biome lo comprueba en el build.
