# Actualizar el contenido

Cómo registrar lo que va pasando en la campaña: lugares, historias, necesidades, compras, entregas, testimonios, fotos y puntos de acopio.

Todo lo que sigue se hace editando `src/data/*.json`, o la pestaña equivalente si los datos están en Google Sheets.

## Un lugar nuevo

1. Añade una fila en `locations` con `id` (será la URL), `published: true`, `lat`, `lng`, `severity`, `event_date`, `name_*`, `region_*`, `headline_*`, `summary_*` y `updated_on`.
2. Enlázalo con el informe oficial para que sus cifras se actualicen solas: `official_province`, `official_cantons` y `official_figures` (`canton` si el informe tiene un evento propio de ese cantón; `province` si no).
3. Deja `field_contact: false` hasta tener a alguien de confianza allí.
4. Añade sus fuentes en `sources` con el mismo `location_id`.

No hay que tocar código: aparecen el marcador en el mapa, la tarjeta en la lista y su página en los dos idiomas. El cantón deja de salir como «nuevo punto» automático.

**Criterio para añadir un lugar:** desastres grandes (cientos de familias, albergues abiertos, declaratoria de emergencia), no inundaciones de barrio. La lista automática de nuevos puntos es el primer sitio donde mirar.

## La historia de un lugar

Campos `story_es` y `story_en` de `locations`. Párrafos separados por una línea en blanco. Dos párrafos cortos bastan (unas 60–80 palabras en total): qué pasó y cómo está la gente ahora. El primero se muestra más grande. No repitas que buscamos contacto: ya lo dice la etiqueta de contacto. Actualiza `updated_on`.

## Necesidades

Tabla `needs`: una fila por artículo, con `location_id`, `category`, `icon`, `urgency`, `status` y `reported_by_*`.

Cada necesidad lleva su propio `icon`, porque la portada las muestra todas juntas y dos no pueden compartir dibujo (un test lo comprueba). Iconos disponibles: `nappy`, `pad`, `medkit`, `soap`, `blanket`, `spray`, `onesie`, `deodorant`, `mattress`, `pill`, `toothbrush`, `bottle`, `can`, `pillow`, y también los de categoría (`health`, `clothing`, `water`, `food`…). Si falta uno, se dibuja en `src/components/Icon/Icon.astro`. Si `icon` va vacío se usa el de la categoría. La misma necesidad en dos lugares (mismo `item_en`) sale una sola vez en la portada, así que puede repetir icono.

- `reported_by` es obligatorio en la práctica: di si lo cuenta un contacto propio o una fuente pública.
- Cuando algo se cubre, cambia `status` a `partial` o `covered` en lugar de borrar la fila. Las `covered` dejan de mostrarse.
- Actualiza `updated_on` cada vez que confirmes que sigue vigente.

En la portada, bajo los iconos, salen los lugares con necesidades abiertas: primero los que diga `placesLimit` en `home.yaml` (8) y un botón «Ver más lugares» que muestra otros tantos cada vez. Sin JavaScript se ven todos.

## Compras y entregas

Tabla `purchases`: una fila por compra.

Se rellena en la pestaña `purchases` de la hoja de Google (ver [google-sheets.md](google-sheets.md)). Una fila por producto comprado: si un mismo producto tiene varios recibos, van todos en la misma fila.

1. Al comprar: `date`, `location_id`, `category`, `item_*`, `quantity`, `unit_*`, `amount` (total del recibo con IVA), `currency`, `status: purchased` o `in_transit` y `receipt_url`.
2. `receipt_url` y `photo` admiten varios enlaces separados por comas. Cada recibo sale como un icono que abre el enlace; cada foto, como una miniatura que se amplía al tocarla. Los enlaces de archivo de Google Drive (`drive.google.com/file/d/…`) funcionan si el archivo se comparte con «Cualquier persona con el enlace».
3. `amount_eur` es opcional. Si ninguna compra lo tiene, los totales se muestran en la moneda de las compras (dólares).
4. Al entregar: `status: delivered`, `delivered_on`, `families_reached` y, si tienes permiso para publicarlo, `delivered_to` (organización o persona que recibe).

Los totales, las barras por categoría y las cifras de impacto se calculan solos (`src/services/ledger.ts`). Antes de subir un recibo o una foto: tacha datos personales (nombres, correos, cédulas, tarjetas) y quita la ubicación GPS de la foto. Las fotos de compras van solo en la tabla, no en la galería.

Lo recaudado en WhyDonate (`raised`, `donors`, `goal`, `currency` y `status: active`) se actualiza solo en cada build con `npm run sync:whydonate`. `monthly_donors` no lo publica WhyDonate y se mantiene a mano.

## Bitácora

Pestaña `updates` de la hoja de Google: una fila nueva por entrada, con `id` único (por ejemplo `2026-12-10-first-purchase`), fecha, `kind` (`campaign`, `purchase`, `delivery`, `field`) y, si aplica, `location_id`. Una entrada por hecho relevante. Es lo que demuestra que la campaña está viva.

## Testimonios

Tabla `testimonials`. El módulo no aparece mientras no haya ninguno publicado.

- Solo testimonios reales y con permiso de la persona.
- `author` puede quedar vacío y se muestra «Testimonio anónimo».
- Usa `role_*` para dar contexto sin identificar: «Madre de dos niños, albergue del mercado».
- Cita textual o muy fiel. No embellezcas.

## Publicaciones de Instagram de un lugar

Tabla `stream`: `location_id`, `url` de la publicación y `published: true`. Tras cada dos publicaciones se intercala la tarjeta para donar. Las etiquetas del lugar salen de `locations.hashtags`.

Se añaden a mano. Criterio para elegirlas:

- La publicación lleva una etiqueta del tema (`#FenomenoDelNiño`, `#Aluvion`, `#Inundacion`, `#Inundaciones`, `#ElNiño`, `#ElNiño2026`) **y** una del lugar (`locations.hashtags`).
- Se publicó en los días siguientes al último evento del lugar.

Las etiquetas del lugar tienen que ser inequívocas: `#SantaCruz` se quitó porque también es Bolivia. Bajo las publicaciones se muestran las etiquetas del lugar y `#ElNiño2026`.

La fecha del último evento sale del informe oficial (el evento más reciente en los cantones del lugar). Si el informe no lo recoge, como en Galápagos, se pone a mano en `locations.latest_event_on`.

## Puntos de acopio

Tabla `collection_points`. Se añaden y se quitan a menudo:

- Para retirar uno sin perder el registro: `active: false`.
- `verification: verified` solo si un contacto propio lo confirmó; `official` si lo anunció una institución y hay enlace en `source_url`.
- El cartel del punto va en `image` (archivo en `src/assets/photos/` o dirección `https://`).
- No publiques teléfonos personales.

## Cifras nacionales

Tabla `figures`. Para una cifra nueva, añade la fila y úsala en `src/content/pages/home.yaml`: en el módulo `situation`, en la lista `figures` (cada una con `id`, si hace falta una etiqueta más corta en `label` y, para destacarla en verde, `highlight: true`); en el `hero`, como `pill`. La línea de fuentes de la sección se genera sola a partir de las cifras que muestra. Bajo las cifras, el módulo `situation` explica la situación en `points` (cada uno con `icon`, `title` y `text`) y cierra con `outlook`, el aviso de lo que viene, con su fuente. En el título de una sección (`heading`), una palabra entre asteriscos, como `Son *cientos*`, sale subrayada en verde; márcala igual en los dos idiomas. Si la cifra existe en el informe oficial, rellena `official_key` y se actualizará sola.

## Estimaciones de «lo que tu donación podría lograr»

Tabla `estimates`. Son aproximaciones y el sitio lo dice. Cuando haya recibos reales, ajústalas a los precios pagados.

## Fotos

Las reglas de uso, los créditos y los pasos para añadir una foto están en [imagenes.md](imagenes.md).

Las páginas del menú abren con `page-header`, que imita la portada: en el título, las palabras entre asteriscos salen en cursiva azul (márcalas igual en los dos idiomas), y con `image`, `imageAlt` (en los dos idiomas) y `credit` lleva una foto de fondo con su crédito visible. Sin `image`, la cabecera queda en azul marino.

## Criterios editoriales

- **No inventar.** Ni cifras, ni entregas, ni testimonios. Si no hay nada que mostrar, se dice.
- **Toda cifra lleva fuente y fecha**, enlazada.
- **Distinguir lo propio de lo ajeno:** qué confirmó un contacto de la campaña y qué viene de una fuente pública.
- **Dignidad:** sin niños identificables, sin imágenes que humillen, sin dramatizar más de lo que cuentan los hechos.
- **Privacidad:** no publicar nombres, teléfonos ni capturas de conversaciones de quienes ayudan en la zona sin su permiso.
- **Tono:** directo y concreto. Frases cortas. Nombrar cosas (pañales, jabón, colchones) en lugar de abstracciones.
- **Un solo objetivo por pantalla:** donar. El botón de donar está en la cabecera, en la barra inferior en móvil y al final de cada bloque importante.
- **No mencionar deducciones fiscales** salvo que cambie la situación legal descrita arriba.
- **Anonimato:** no se nombra a quienes organizan la campaña.
