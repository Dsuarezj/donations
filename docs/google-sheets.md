# Pasar los datos a Google Sheets

Hoy los datos viven en `src/data/*.json`. Cuando quieras que alguien sin conocimientos técnicos los actualice, puedes moverlos a una hoja de Google sin tocar el código: las dos fuentes usan las mismas tablas y las mismas columnas.

## Cuándo conviene

- **Quédate con JSON** mientras actualice una sola persona con acceso al repositorio. Cada cambio queda en el historial de git y el sitio se reconstruye al subirlo.
- **Pasa a Sheets** cuando varias personas vayan a registrar compras, necesidades o puntos de acopio desde el teléfono.

## Cómo funciona

No hace falta clave de API ni cuenta de servicio. Al construir el sitio se descarga cada pestaña como CSV desde esta dirección pública de Google:

```
https://docs.google.com/spreadsheets/d/<SHEETS_ID>/gviz/tq?tqx=out:csv&headers=1&sheet=<pestaña>
```

Cada fila pasa por la misma validación que el JSON (`src/content/tables.ts`). Si una fila tiene un error, el build falla con el nombre de la columna y **el sitio publicado se queda como estaba**: un error en la hoja nunca rompe la web.

El sitio no lee la hoja en vivo. Se reconstruye cada seis horas, y cualquiera con acceso al repositorio puede forzarlo desde *Actions → Deploy site → Run workflow*.

## Pasos para migrar

1. Ejecuta `npm run export:sheets`. Crea la carpeta `sheets-export/` con un CSV por tabla, ya con todas las columnas.
2. Crea una hoja de cálculo en Google Sheets e importa cada CSV como una pestaña (*Archivo → Importar → Subir → Insertar hojas nuevas*). Renombra cada pestaña con el nombre de la tabla, sin `.csv`.
3. Selecciona todas las celdas de cada pestaña y aplica *Formato → Número → Texto sin formato*. Es importante: evita que Google convierta fechas y números a su manera.
4. Comparte la hoja con *Cualquier persona con el enlace: Lector*. Quien edite necesita permiso de editor con su cuenta.
5. Copia el identificador de la hoja: es la parte de la dirección entre `/d/` y `/edit`.
6. En GitHub, en *Settings → Secrets and variables → Actions → Variables*, crea `DATA_SOURCE` con el valor `sheets` y `SHEETS_ID` con el identificador.
7. Lanza el workflow a mano y comprueba que el sitio se publica.

Para probarlo antes en local:

```sh
DATA_SOURCE=sheets SHEETS_ID=<identificador> npm run build
```

Para volver a JSON, borra la variable `DATA_SOURCE`.

## Reglas para quien edita la hoja

- La primera fila son los nombres de las columnas. No los cambies ni los traduzcas.
- La columna `id` es obligatoria y única dentro de su pestaña. Una fila sin `id` se ignora.
- Fechas en formato `AAAA-MM-DD`, por ejemplo `2026-12-12`.
- Números sin separador de miles. Decimales con punto o con coma: `412.50` o `412,50`.
- Casillas de sí o no: escribe `TRUE` o `sí` para sí; deja la celda vacía para no.
- Listas (`hashtags`, `official_cantons`): valores separados por comas.
- Las columnas terminadas en `_es` y `_en` son el mismo texto en cada idioma. Si falta el español, se muestra el inglés.
- Puedes añadir columnas de notas internas si su nombre empieza por `_`, por ejemplo `_pendiente`. El sitio las ignora.
- Las imágenes se indican con el nombre de un archivo de `src/assets/photos/` o con una dirección `https://` completa.

## Pestañas y columnas

| Pestaña | Columnas |
| :-- | :-- |
| `campaign` | `id`, `status`, `donate_url`, `donate_monthly_url`, `currency`, `raised`, `donors`, `monthly_donors`, `goal`, `started_on`, `updated_on`, `instagram_url`, `contact_email` |
| `figures` | `id`, `value`, `approximate`, `as_of`, `source_name`, `source_url`, `order`, `official_key`, `label_en`, `label_es` |
| `locations` | `id`, `published`, `order`, `lat`, `lng`, `severity`, `event_date`, `latest_event_on`, `people_affected`, `families_affected`, `homes_affected`, `sheltered`, `deaths`, `figures_as_of`, `field_contact`, `official_province`, `official_cantons`, `official_figures`, `hashtags`, `image`, `image_credit`, `updated_on`, `name_en`, `name_es`, `region_en`, `region_es`, `headline_en`, `headline_es`, `summary_en`, `summary_es`, `story_en`, `story_es`, `figures_note_en`, `figures_note_es`, `image_alt_en`, `image_alt_es` |
| `sources` | `id`, `location_id`, `title`, `publisher`, `url`, `date` |
| `needs` | `id`, `location_id`, `category`, `icon`, `urgency`, `status`, `updated_on`, `item_en`, `item_es`, `note_en`, `note_es`, `reported_by_en`, `reported_by_es` |
| `estimates` | `id`, `amount`, `currency`, `category`, `text_en`, `text_es` |
| `purchases` | `id`, `date`, `location_id`, `category`, `quantity`, `amount`, `currency`, `amount_eur`, `status`, `delivered_on`, `families_reached`, `receipt_url`, `photo`, `item_en`, `item_es`, `unit_en`, `unit_es`, `note_en`, `note_es` |
| `updates` | `id`, `date`, `kind`, `location_id`, `image`, `title_en`, `title_es`, `body_en`, `body_es` |
| `collection_points` | `id`, `verification`, `active`, `name`, `city`, `province`, `address`, `contact`, `image`, `source_url`, `verified_on`, `location_id`, `hours_en`, `hours_es`, `accepts_en`, `accepts_es`, `note_en`, `note_es` |
| `testimonials` | `id`, `published`, `location_id`, `author`, `date`, `image`, `quote_en`, `quote_es`, `role_en`, `role_es` |
| `gallery` | `id`, `published`, `featured`, `kind`, `image`, `credit`, `license`, `license_url`, `source_url`, `location_id`, `date`, `alt_en`, `alt_es`, `caption_en`, `caption_es` |
| `stream` | `id`, `published`, `location_id`, `url`, `added_on`, `caption_en`, `caption_es` |

Los valores permitidos en las columnas con opciones fijas están en `src/content/tables.ts`:

- `category`: `hygiene`, `baby`, `health`, `food`, `water`, `shelter`, `clothing`, `other`
- `severity`: `critical`, `high`, `moderate`
- `urgency`: `critical`, `high`, `medium`
- `needs.status`: `needed`, `partial`, `covered`
- `purchases.status`: `purchased`, `in_transit`, `delivered`
- `updates.kind`: `campaign`, `purchase`, `delivery`, `field`
- `collection_points.verification`: `verified`, `official`, `pending`
- `campaign.status`: `starting`, `active`, `paused`, `closed`
- `gallery.kind`: `context`, `delivery`
- `locations.official_figures`: `province`, `canton` o vacío

## Si la hoja debe ser privada

La lectura sin clave solo funciona con la hoja compartida por enlace. Si necesitas que sea privada, hay que leerla con la API de Google Sheets y una cuenta de servicio, cuya clave se guarda como secreto del repositorio (o del proyecto en Vercel). El único archivo que cambia es `src/gateways/table-gateway.ts`.
