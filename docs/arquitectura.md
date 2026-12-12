# Arquitectura

Sitio estático con Astro. No hay backend, base de datos ni cuentas de pago.

```
src/
  content/pages/*.yaml     Páginas: una lista ordenada de módulos con sus textos
  content/tables.ts        Esquema de cada tabla de datos
  content.config.ts        Colecciones de Astro (páginas y tablas)
  data/*.json              Tablas de datos (fuente local)
  data/official/           Instantánea del informe de la SNGR y coordenadas de cantones
  minga/                   El constructor de páginas (ver abajo)
  modules/<Nombre>/        Un módulo por carpeta: .astro, .schema.ts y, si hace falta, .ts
  components/              Piezas compartidas entre módulos
  assets/maps/ecuador.json Contornos del mapa (Natural Earth, dominio público)
  gateways/                Lectura de fuentes externas: tablas y parser de la SNGR
  services/                Lógica sin interfaz: enlaces, lugares, cuentas, cifras oficiales, redes
  i18n/                    Idiomas, textos de interfaz y rutas
  layouts/, pages/         Layout base y rutas
integrations/pwa.ts        Genera sw.js al construir
scripts/                   Sincronización oficial, exportación a CSV, iconos
```

Los scripts de `scripts/` se ejecutan con Node sin compilar, así que los módulos de `src/` que usan importan con rutas relativas y extensión `.ts`, no con alias `@`.

## Mapa

`CrisisMap` usa Leaflet con los contornos de `src/assets/maps/ecuador.json`: las 24 provincias de Ecuador (Natural Earth 10m) y el contorno de Colombia y Perú (50m), simplificados y con tres decimales. No carga teselas ni hace peticiones fuera del sitio. Para regenerarlo, descarga `ne_10m_admin_1_states_provinces` y `ne_50m_admin_0_countries` de Natural Earth, filtra Ecuador y sus vecinos, simplifica (tolerancia 0,004 y 0,02) y guarda cada polígono con `properties: { kind: "province" | "neighbour", name }`.

El módulo acepta `severities` (qué lugares mostrar), `limit` (cuántos aparecen en la lista, de los más críticos a los menos críticos; el mapa muestra todos) y `alerts` (si añade los puntos nuevos del informe oficial).

## Consentimiento

`src/components/Consent/` guarda la elección de Instagram en `localStorage` (`aql-social-consent`). Los módulos con publicaciones las dejan en el HTML como enlaces ocultos y `src/components/Instagram/instagram.ts` las convierte en incrustaciones solo si hay consentimiento; si no, se ve el contenido marcado con `data-without-consent`.

## Minga, el constructor de páginas

«Minga» es el nombre del sistema de módulos (una minga es el trabajo comunitario andino).

- Cada página es un archivo YAML en `src/content/pages/` con `path`, `title`, `description` y una lista `modules`.
- Cada entrada de `modules` tiene un `type` y los campos de ese módulo. El orden del archivo es el orden en pantalla.
- `src/minga/schema.ts` une los esquemas de todos los módulos y valida cada página al construir.
- `src/minga/registry.ts` asocia cada `type` con su componente.
- `src/minga/MingaBody.astro` recorre la lista y pinta cada módulo con su contexto (`lang`, `pageId`, `place`).
- La página `place.yaml` tiene `template: place`. Es la plantilla que se reutiliza para todos los lugares: se genera una página por cada fila publicada de `locations`.

Campos comunes de cualquier módulo: `anchor` (id para enlazar) y `theme` (`paper`, `sand`, `ink`, `ocean`).

Los enlaces se escriben como datos y se resuelven en `src/services/links.ts`:

```yaml
to: { donate: monthly }            # o once; usa la URL de campaign.json
to: { page: transparency }         # otra página, por su id (nombre del archivo)
to: { page: how-to-help, anchor: points }
to: { place: san-vicente }
to: { anchor: map }
to: { url: "https://..." }
```

Los títulos de `hero` y `closing` admiten `*texto*` para resaltar en cursiva azul.

## Datos

Las tablas son listas de filas planas, pensadas para poder vivir en una hoja de cálculo.

- Los textos traducibles usan sufijo: `item_es`, `item_en`. El inglés es obligatorio y sirve de respaldo.
- `src/gateways/table-gateway.ts` elige la fuente: `src/data/*.json` o Google Sheets (`DATA_SOURCE=sheets`). Ver `docs/google-sheets.md`.
- `src/content/tables.ts` valida y convierte tipos igual para ambas fuentes. Un test comprueba que cada tabla local sobrevive a un viaje de ida y vuelta por CSV.

## Idiomas

- Rutas `/es/...` y `/en/...`. La raíz detecta el idioma guardado o el del dispositivo y usa inglés si no hay coincidencia (`src/i18n/detect.ts`).
- Las rutas están traducidas: cada página define `path: { en, es }`.
- Textos de interfaz en `src/i18n/ui/es.json` y `en.json`. Un fallo habitual es añadir una clave solo en uno.

## PWA

Basada en el repositorio `london-countdown`: misma estrategia de service worker (red primero, caché si la red no responde en 3 segundos o no hay conexión). Aquí `sw.js` se genera al construir, con la lista de archivos del build, y los recursos con huella de `/_astro/` van primero a caché.

## Ampliar el sitio

### Una página nueva

Crea `src/content/pages/<id>.yaml` con `path`, `title`, `description` y `modules`. Para que salga en el menú, añade `nav: { order, label }`.

### Un módulo nuevo

1. Crea `src/modules/<Nombre>/<Nombre>.schema.ts` extendiendo `moduleBase`, con `type: z.literal("<tipo>")`.
2. Crea `src/modules/<Nombre>/<Nombre>.astro`, que recibe `module` y `context`. Envuélvelo en `<Block>` para heredar tema, ancla y ancho.
3. Regístralo en `src/minga/schema.ts` y en `src/minga/registry.ts`.
4. El código de navegador va en `<Nombre>.ts`, importado desde un `<script>` del `.astro`.

### Un idioma nuevo

1. Añádelo a `languages` y `languageInfo` en `src/i18n/config.ts`.
2. Crea `src/i18n/ui/<código>.json` e impórtalo en `src/i18n/ui.ts`.
3. Añade su `path` y sus textos en cada página, y las columnas `_<código>` en las tablas.

Lo que no se traduzca se muestra en inglés.
