# Ayuda que Llega · Aid That Arrives

Sitio de una campaña voluntaria de ayuda para las familias afectadas por el fenómeno de El Niño en Ecuador (2026). Muestra qué está pasando, qué hace falta en cada lugar, a dónde llega cada donación y cómo ayudar. Está en español e inglés, es una PWA y se genera como sitio estático.

- **Para añadir lugares, compras, testimonios o fotos:** [docs/contenido.md](docs/contenido.md)
- **Para pasar los datos a Google Sheets:** [docs/google-sheets.md](docs/google-sheets.md)
- **Fuentes, fotos, decisiones y arquitectura, para quien continúe el proyecto:** [AGENTS.md](AGENTS.md)

## Ejecutar en local

Necesitas Node.js 22.18 o superior.

```sh
npm install
npm run dev
```

Abre <http://localhost:4321/>. La raíz redirige a `/es/` o `/en/` según el idioma del dispositivo; si no es ninguno de los dos, usa inglés.

## Comandos

| Comando | Qué hace |
| :-- | :-- |
| `npm run dev` | Servidor local con recarga al editar contenido o código |
| `npm test` | Tests unitarios |
| `npm run build` | Comprueba tipos y genera el sitio en `dist/` |
| `npm run preview` | Sirve `dist/` para revisarlo, con el service worker activo |
| `npm run sync:official` | Descarga el último informe de la SNGR y actualiza las cifras oficiales |
| `npm run export:sheets` | Exporta las tablas a CSV para importarlas en Google Sheets |
| `npm run icons` | Regenera los iconos PNG a partir de `public/icons/icon.svg` |

## Antes de lanzar

1. Pon el enlace real de WhyDonate en `src/data/campaign.json` (`donate_url`). Hoy es un marcador de posición.
2. Revisa las estimaciones de `src/data/estimates.json`: son precios aproximados, no recibos.
3. Lee la lista completa en [docs/pendientes.md](docs/pendientes.md).

## Despliegue

El workflow `.github/workflows/deploy.yml` publica en GitHub Pages en cada push a `main`, cada seis horas y a mano desde la pestaña Actions. En cada ejecución actualiza las cifras oficiales, pasa los tests y construye el sitio.

Activa Pages en el repositorio con *Settings → Pages → Source: GitHub Actions*.

Para otro alojamiento (Vercel, Netlify), el comando de build es `npm run build`, la carpeta de salida es `dist` y hay que definir `SITE_URL` con la dirección pública. `BASE_PATH` solo hace falta si el sitio no vive en la raíz del dominio.

## Configuración

Todas las variables son opcionales. Copia `.env.template` a `.env` para usarlas en local.

| Variable | Valor por defecto | Uso |
| :-- | :-- | :-- |
| `DATA_SOURCE` | `local` | `local` lee `src/data/*.json`; `sheets` lee una hoja de Google |
| `SHEETS_ID` | vacío | Identificador de la hoja cuando `DATA_SOURCE=sheets` |
| `SITE_URL` | `http://localhost:4321` | Dirección pública, para enlaces canónicos y al compartir |
| `BASE_PATH` | `/` | Ruta base si el sitio no está en la raíz del dominio |
