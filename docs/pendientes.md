# Pendientes antes de lanzar

- [ ] **Enlace de donación.** `donate_url` en `src/data/campaign.json` es un marcador (`https://whydonate.com/fundraising/PLACEHOLDER`). Si WhyDonate da un enlace distinto para la donación mensual, va en `donate_monthly_url`.
- [ ] **Estimaciones.** Las cuatro filas de `estimates.json` son precios aproximados puestos por desarrollo. Hay que validarlas con alguien en Ecuador.
- [ ] **Compromisos de transparencia.** La página de transparencia promete publicar recibos y también las comisiones de plataforma y de transferencia. Confirmar que se va a hacer así o ajustar el texto en `src/content/pages/transparency.yaml`.
- [ ] **Coordenadas.** Las de `locations.json` son aproximadas, del centro de cada población. Conviene comprobarlas en un mapa.
- [ ] **Fotos propias** de San Vicente y del resto de lugares, y de las primeras entregas.
- [ ] **Publicaciones de Instagram** para cada lugar (tabla `stream`). Hoy está vacía: con o sin consentimiento se muestran las fuentes y las etiquetas.
- [ ] **Revisar fotos candidatas.** Las filas de `gallery` con `published: false` y `id` `commons-*` las añadió la búsqueda automática y esperan revisión.
- [ ] **Permiso para fotos de impacto** de San Vicente, Esmeraldas y Santa Cruz (GAD municipales, Bomberos de Manta). Con permiso por escrito pueden ir en la portada.
- [ ] **Puntos de acopio.** Los tres publicados son anuncios institucionales (`official`). Ninguno está verificado por contactos propios todavía.
- [ ] **Contactos en sitio.** Solo San Vicente tiene `field_contact: true`.
- [ ] **Canal de contacto.** `contact_email` e `instagram_url` de `campaign.json` están vacíos. Al rellenarlos aparecen en el pie de página; mientras tanto el sitio remite a WhyDonate. Recomendable antes de lanzar, porque con las publicaciones de Instagram el sitio trata datos de visitantes y deberían poder escribir para ejercer sus derechos.
- [ ] **Dominio.** Con GitHub Pages la dirección incluye el nombre de la cuenta. Un dominio propio o Vercel lo evita.
