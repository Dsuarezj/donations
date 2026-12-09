# Imágenes

**Regla del proyecto: solo fotos reales de esta emergencia (del 29 de agosto de 2026 en adelante), con permiso de uso y crédito visible.** Nada de imágenes de archivo, de otros desastres, ilustrativas ni generadas.

## Lo que hay

Siete fotos de **UNICEF Ecuador**, del álbum «Inundaciones en Esmeraldas» en Flickr.

- Autor y crédito: `©UNICEF/ECU/2026/Arcos`
- Licencia: Creative Commons Atribución 4.0 (CC BY 4.0), comprobada en la página de cada foto
- Lugar y fecha: barrio Pianguapí, ciudad de Esmeraldas, 14 de octubre de 2026
- UNICEF no participa en la campaña ni la respalda, y así se dice en «Sobre la iniciativa»

| Archivo en `src/assets/photos/` | Foto en Flickr (`flickr.com/photos/unicefecu/<id>/`) | Uso |
| :-- | :-- | :-- |
| `esmeraldas-pianguapi-cruce.jpg` | 55604483493 | Imagen al compartir, galería |
| `esmeraldas-pianguapi-casa.jpg` | 55604483083 | Ficha de Atacames y Esmeraldas, galería |
| `esmeraldas-pianguapi-calle.jpg` | 55604356761 | Portada, galería |
| `esmeraldas-pianguapi-calle-movil.jpg` | 55604356761 | Portada en móvil: recorte 4:3 de la anterior (x 700–2000, y 250–1225) centrado en la casa y el agua |
| `esmeraldas-pianguapi-solar.jpg` | 55603339937 | Galería |
| `esmeraldas-pianguapi-reflejo.jpg` | 55604483558 | Cierre de la portada, galería |
| `esmeraldas-pianguapi-charco.jpg` | 55604356861 | Galería |
| `esmeraldas-pianguapi-agua.jpg` | 55604356706 | Fondo de «Por qué cada mes» |

Se descargaron en su tamaño «6k» y se redujeron a 2.000–2.400 px de ancho. Astro genera los tamaños y formatos finales.

La portada usa la calle entera bajo el agua porque muestra mejor la magnitud. No hay ninguna foto con licencia abierta de los eventos de diciembre (San Vicente, Esmeraldas, Santa Cruz); las de mayor impacto son de prensa o de instituciones locales y hay que pedir permiso por escrito antes de usarlas.

Además hay una imagen satelital de **Copernicus** (Unión Europea), publicada en Wikimedia Commons:

- Archivo: `commons-heavy-rainfall-triggers-floods-across-western-ecuador-copernicus-2026-11-19.jpg`
- Crédito: `European Union, Copernicus Sentinel-2 imagery`; licencia «Attribution» (uso libre citando la fuente)
- Lugar y fecha: alrededores de Babahoyo, 16 de noviembre de 2026
- Uso: tarjeta de Babahoyo en «Así se ve la emergencia», galería

## Búsqueda automática

`npm run sync:media` se ejecuta en cada despliegue. Para cada lugar de impacto crítico o alto busca en Wikimedia Commons `<cantón> Ecuador`, se queda con las imágenes con licencia reutilizable (CC0, dominio público, «Attribution», CC BY o CC BY-SA) tomadas desde 21 días antes del último evento y que hablan de inundaciones, y las guarda en `src/assets/photos/commons-*.jpg` con una fila en `gallery` y **`published: false`**.

Antes de publicarlas, una persona tiene que comprobar que la foto es de esta emergencia y que no aparecen niños ni personas identificables, y completar `alt_es`, `caption_es` y `caption_en`.

## Lo que se descartó y por qué

- **Fotos de prensa** (AFP, EFE, El Universo, El Comercio, Primicias): tienen copyright. No se pueden usar sin permiso por escrito.
- **Fotos de la Presidencia en Flickr** (dominio público): son actos oficiales centrados en autoridades. No encajan en una campaña independiente.
- **Fotos de UNICEF con niños o con adultos identificables**: no se usan en una campaña de recaudación ajena a UNICEF.
- **SNGR, Fuerzas Armadas, Policía, Cruz Roja**: sin licencia de reutilización o con todos los derechos reservados.
- **San Vicente, Galápagos, Chone, Milagro y Machala**: no se encontró ninguna foto de esta emergencia con licencia abierta. Sus fichas no llevan foto hasta tener fotos propias.
- **Openverse**: no da la fecha de la foto, así que no se puede comprobar que sea de esta emergencia.
- **Fotos aéreas del GAD de San Vicente y de los Bomberos de Manta**: muestran muy bien la gravedad, pero no tienen licencia abierta. Se pueden usar si dan permiso por escrito.

## Cómo añadir fotos

1. Copia el archivo a `src/assets/photos/` (JPEG, unos 2.000 px de ancho).
2. Añade una fila en `gallery` con `image`, `alt_es`, `alt_en`, `credit`, `location_id`, `date` y `kind` (`context` para la emergencia, `delivery` para entregas). Si la foto no es propia, rellena `license`, `license_url` y `source_url`.
3. Para la foto principal de un lugar, rellena `image`, `image_alt_es`, `image_alt_en` e `image_credit` en su fila de `locations`.

Las fotos de entregas hechas por los contactos en sitio necesitan su permiso. No publiques caras de niños ni de personas que no hayan aceptado salir.
