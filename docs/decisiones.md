# Decisiones tomadas

Cada decisión con su motivo, para no reabrirlas sin contexto.

| Decisión | Motivo |
| :-- | :-- |
| Astro estático, sin backend | Gratis, rápido, sin cuentas de pago; se despliega en GitHub Pages o Vercel |
| Nombre «Ayuda que Llega / Aid That Arrives» | Elegido por la responsable de la campaña |
| No mencionar impuestos | Decisión de la responsable. Contexto: una recaudación de un particular en WhyDonate no desgrava en España ni en el resto de Europa; el sello ANBI de WhyDonate solo sirve a donantes de Países Bajos y exige IBAN neerlandés. Solo cambiaría si una ONG acogida a la Ley 49/2002 recibiera los fondos |
| WhyDonate como única vía de donación | Sin comisión de plataforma en donaciones únicas, admite donación mensual y donantes de cualquier país |
| Datos en JSON con salida preparada a Google Sheets | Empezar simple y poder delegar la actualización más adelante sin tocar código |
| Cifras oficiales automáticas desde el PDF de la SNGR | Es la única fuente oficial con detalle por cantón |
| Publicaciones de Instagram elegidas a mano | Instagram no ofrece feed por hashtag sin cuenta Business y revisión de Meta, y sus páginas de etiquetas piden iniciar sesión. Lo gratuito es incrustar publicaciones una a una en `stream.json` |
| Un solo aviso de consentimiento para Instagram en todo el sitio | Instagram carga cookies de terceros y la audiencia es europea (RGPD y ePrivacy; con el fallo Fashion ID el sitio que incrusta es corresponsable). Aceptar y rechazar tienen el mismo peso visual. La elección se guarda en `localStorage` y se cambia desde el pie de página |
| Sin consentimiento, fuentes en lugar de publicaciones | Se muestran dos o tres fuentes oficiales o de prensa y, al final, el enlace a la etiqueta en Instagram |
| Mapa con Leaflet y contornos de Natural Earth servidos desde el sitio | Sin teselas de terceros: ninguna petición externa al ver el mapa. El archivo `src/assets/maps/ecuador.json` (58 KB) tiene las 24 provincias y el contorno de Colombia y Perú |
| La portada muestra solo lugares de impacto crítico y alto | El resto y todos los puntos del informe oficial están en la página «Situación» |
| «Así se ve la emergencia» por eventos | Una tarjeta por lugar crítico o alto con su último evento, como máximo seis, ordenadas del más reciente al más antiguo. Galápagos entra igual que el resto |
| Fotos encontradas automáticamente se guardan sin publicar | La regla de no mostrar niños identificables exige que una persona revise cada foto antes de poner `published: true` |
| Sin analítica ni cookies propias | Coherencia con una campaña basada en la confianza |
| Sin correo de contacto por ahora | La responsable está identificada en la página de WhyDonate, desde donde se la puede contactar. Conviene añadir un correo antes de lanzar si alguien pide ejercer sus derechos de privacidad |
| Estado «campaña iniciando» | Aún no hay entregas. La página lo dice en lugar de mostrar ceros o cifras inventadas |
| Tres niveles en puntos de acopio | `verified` (lo confirmó un contacto propio), `official` (lo anunció una institución, con enlace) y `pending` (no se muestra) |
| Lugares por provincia cuando no hay cifras por cantón | Cinco de los siete lugares usan la fila provincial del informe y lo indican con una nota |
| Fuentes tipográficas alojadas en el propio sitio | Fraunces e Inter vía Fontsource; ninguna petición a Google |
| Repositorio con identidad `noreply` de GitHub | Evita publicar correos personales o de trabajo en el historial |
| «Así llega tu ayuda» como línea de tiempo animada en escritorio | Los cuatro pasos caben en una pantalla, alternados por encima y por debajo de una línea. La animación se reproduce sola una vez cuando la sección entra en pantalla: la línea se dibuja y cada paso hace crecer su tallo y su texto. Una primera versión fijaba la sección y la desplazaba de lado con el scroll; se descartó por excesiva. Hecha con CSS y un script corto, sin React ni GSAP. En móvil, sin JavaScript o con «reducir movimiento» se ve la línea de tiempo completa sin animar |
| «Los lugares más golpeados» con `layout: split` en la portada | En escritorio las tarjetas de los lugares van arriba, tres por fila, y el mapa debajo, de borde a borde de la pantalla y hasta el final de la sección, mostrando todo Ecuador con Galápagos. La lista ordena los lugares por gravedad y luego por personas afectadas. En escritorio cada tarjeta muestra, de arriba abajo: el nombre en una sola línea; la cifra de personas afectadas en el color de su gravedad; y abajo, en una misma línea, la provincia y la fecha de inicio a la izquierda y una flecha a la derecha que indica que se abre más información. Las necesidades no se muestran en la tarjeta de escritorio, para que sea más compacta; están en el panel que se abre. Una marca verde junto al nombre indica que hay contacto en el sitio. En escritorio, la leyenda va sobre el mapa, arriba a la izquierda, con el número de lugares de cada gravedad; en móvil esos recuentos van encima de la lista. Al pasar el cursor por una fila se resalta su punto en el mapa. Las páginas de Situación y Lugares siguen con `layout: stacked`; para volver al diseño anterior en la portada basta con quitar `layout: split` de `home.yaml` |
