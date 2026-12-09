# Fuentes oficiales

## Informe de situación de la SNGR (fuente principal, automática)

- **Qué es:** el «SitRep» nacional de lluvias de la Secretaría Nacional de Gestión de Riesgos de Ecuador. Se publica casi a diario en PDF.
- **Por qué PDF:** se comprobó que la SNGR no publica estos datos en CSV, Excel, API ni geoportal. Tampoco están en el portal de datos abiertos del Estado, en HDX ni en ArcGIS. El PDF es la única fuente oficial con detalle por provincia y por cantón.
- **Cómo se obtiene:** `scripts/sync-official.ts` consulta la API de WordPress de la SNGR (`/wp-json/wp/v2/media?search=SitRep_No`), elige el informe nacional más reciente, extrae el texto con `unpdf` y lo interpreta con `src/gateways/sngr-sitrep.ts`.
- **Qué se guarda:** `src/data/official/sitrep.json` con totales nacionales, una fila por provincia, los eventos por cantón (fusionados con el historial anterior para no borrar eventos previos) y los albergues abiertos.
- **Lugares y necesidades automáticas:** cuando aparece un cantón nuevo con al menos 300 personas afectadas o algún fallecido en los últimos 21 días y coordenadas en `cantons.json`, el script lo crea publicado en `src/data/locations.json` (con `field_contact: false`) y añade necesidades iniciales por defecto en `src/data/needs.json`. Los lugares y necesidades existentes no se borran ni se sobrescriben sus textos manuales; solo se actualizan sus cifras oficiales.
- **Validación:** se rechaza un documento si faltan el número o la fecha, si hay menos de 15 provincias o si las provincias no suman el total nacional con un margen del 2 %. Los informes provinciales tienen nombres parecidos y se descartan así.
- **Si falla:** el script no modifica nada y el sitio sigue con la última instantánea buena. Nunca rompe el build.
- **Frecuencia:** el workflow lo ejecuta cada seis horas y guarda la instantánea en el repositorio, así queda historial.
- **Fixture de test:** `tests/fixtures/sngr-sitrep-129.txt` es el texto real del informe n.º 129. Si la SNGR cambia el formato, guarda un informe nuevo como fixture y ajusta el parser hasta que los tests pasen.

Lo que se alimenta de la instantánea (`src/services/official.ts`):

| Qué | Cómo se enlaza | Regla |
| :-- | :-- | :-- |
| Cifras nacionales | `figures.official_key` | Gana el dato más reciente entre la fila manual y el informe |
| Cifras de un lugar | `locations.official_province`, `official_cantons`, `official_figures` | `province` usa la fila de la provincia; `canton` usa el evento mayor de esos cantones |
| Personas en albergues de un lugar | Los mismos campos | Suma los albergues abiertos de esos cantones |
| Nuevos puntos en el mapa | Automático | Cantones con eventos en los últimos 21 días y al menos 300 personas afectadas o algún fallecido, que no pertenezcan ya a un lugar |

Los nuevos puntos se muestran aparte, como «Nuevos puntos según el informe oficial», con la advertencia de que aún no hay contacto allí. Para ubicarlos en el mapa, el script busca cada cantón una sola vez en Nominatim (OpenStreetMap) y guarda el resultado en `src/data/official/cantons.json`.

Claves disponibles para `official_key`: `impacted`, `affected`, `displaced`, `deaths`, `homes_affected`, `homes_destroyed`, `events`, `cantons`, `sheltered_people`.

La página «Situación» (`situation.yaml`) muestra todo lo de la instantánea: el mapa con todos los lugares y los nuevos puntos, los totales nacionales, la tabla por provincia y los albergues abiertos.

## Fotos (automático, después del informe)

En cada despliegue, después de `sync:official`, el workflow ejecuta `npm run sync:media`, que busca fotos en Wikimedia Commons (`src/gateways/wikimedia-commons.ts`, API pública sin clave) para cada lugar publicado (incluidos los creados automáticamente). Se guardan sin publicar; ver `docs/imagenes.md`.

Si una búsqueda falla, el script lo avisa y sigue; nunca rompe el despliegue. El test de Commons usa una respuesta real guardada en `tests/fixtures/commons-babahoyo.json`.

## Otras fuentes usadas en los textos

| Fuente | Para qué |
| :-- | :-- |
| EFE, 8 dic 2026, con datos de la SNGR del 7 dic | Cifras nacionales de portada (más recientes que el informe n.º 129) |
| Naciones Unidas en Ecuador, Flash Update n.º 02 (ReliefWeb) | Pronóstico de duración de El Niño |
| Naciones Unidas en Ecuador, Flash Update n.º 03 (ReliefWeb) | San Vicente y Esmeraldas; necesidades por sector |
| IFRC, DREF MDREC032 (ReliefWeb) | Contexto de la respuesta |
| El Comercio, El Universo, La Hora, Primicias, AFP vía RFI | Hechos y fechas de cada lugar; llamados de ayuda |
| Radio Centro, El Comercio | Puntos de acopio institucionales |
| Contacto en sitio en San Vicente (conversación privada, 7 dic) | Lista de lo que menos llega: aseo y pañales |

Cada lugar tiene sus enlaces en `src/data/sources.json` y se muestran al pie de su página.

**Cifras que no coinciden entre fuentes.** En San Vicente las fuentes dan 3 o 4 fallecidos. El texto dice «al menos tres» y las tarjetas de lugar no muestran fallecidos. Mantén ese criterio: ante cifras en conflicto, usa la formulación que todas las fuentes respaldan.
