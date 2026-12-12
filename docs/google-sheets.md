# Pasar los datos a Google Sheets

Solo dos tablas se leen de Google Sheets: **`purchases`** (compras) y **`updates`** (bitácora). Todas las demás siguen en `src/data/*.json`, porque se generan solas (informe de la SNGR, WhyDonate) o cambian poco (`SHEET_TABLES` en `src/gateways/table-gateway.ts`).

Sin `DATA_SOURCE=sheets`, `purchases` y `updates` también se leen de `src/data/`.

## Cómo funciona

No hace falta clave de API ni cuenta de servicio. Al construir el sitio se descarga cada pestaña como CSV desde esta dirección pública de Google:

```
https://docs.google.com/spreadsheets/d/<SHEETS_ID>/gviz/tq?tqx=out:csv&headers=1&sheet=<pestaña>
```

Cada fila pasa por la misma validación que el JSON (`src/content/tables.ts`). Si una fila tiene un error, el build falla con el nombre de la columna y **el sitio publicado se queda como estaba**: un error en la hoja nunca rompe la web.

El sitio no lee la hoja en vivo. Se reconstruye cada seis horas, y cualquiera con acceso al repositorio puede forzarlo desde *Actions → Deploy site → Run workflow*.

## Pasos para migrar

1. Ejecuta `npm run export:sheets`. Crea `sheets-export/purchases.csv` y `sheets-export/updates.csv`, ya con todas las columnas y las filas actuales.
2. Crea **una** hoja de cálculo de Google (un archivo de Google Sheets, no un CSV subido a Drive) e importa cada CSV como una pestaña (*Archivo → Importar → Subir → Insertar hojas nuevas*). Las pestañas se llaman exactamente `purchases` y `updates`.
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
- `receipt_url` y `photo`: uno o varios enlaces `https://` separados por comas.
- Las columnas terminadas en `_es` y `_en` son el mismo texto en cada idioma. Si falta el español, se muestra el inglés.
- Puedes añadir columnas de notas internas si su nombre empieza por `_`, por ejemplo `_pendiente`. El sitio las ignora.

## Pestañas y columnas

| Pestaña | Columnas |
| :-- | :-- |
| `purchases` | `id`, `date`, `location_id`, `category`, `quantity`, `amount`, `currency`, `amount_eur`, `status`, `delivered_on`, `delivered_to`, `families_reached`, `receipt_url`, `photo`, `item_en`, `item_es`, `unit_en`, `unit_es`, `note_en`, `note_es` |
| `updates` | `id`, `date`, `kind`, `location_id`, `image`, `title_en`, `title_es`, `body_en`, `body_es` |

Los valores permitidos en las columnas con opciones fijas están en `src/content/tables.ts`:

- `location_id`: el `id` de un lugar de `src/data/locations.json`, por ejemplo `san-vicente`
- `category`: `hygiene`, `baby`, `health`, `food`, `water`, `shelter`, `clothing`, `other`
- `purchases.status`: `purchased`, `in_transit`, `delivered`
- `updates.kind`: `campaign`, `purchase`, `delivery`, `field`

## Si la hoja debe ser privada

La lectura sin clave solo funciona con la hoja compartida por enlace. Si necesitas que sea privada, hay que leerla con la API de Google Sheets y una cuenta de servicio, cuya clave se guarda como secreto del repositorio (o del proyecto en Vercel). El único archivo que cambia es `src/gateways/table-gateway.ts`.
