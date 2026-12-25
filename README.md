# MMJ Systems

Sitio público de MMJ Systems.

**Web:** https://mmjsystems.cl/

Este repositorio contiene el sitio estático (actualmente publicado mediante
GitHub Pages) y una imagen Nginx para desplegarlo también en Coolify.
Por defecto no se carga analítica ni se instalan cookies de estadísticas.

## Vista local

```bash
python3 -m http.server --bind 127.0.0.1 8123
```

Abrir `http://127.0.0.1:8123/`, `http://127.0.0.1:8123/estudios-juridicos/` o
`http://127.0.0.1:8123/guias/automatizar-correos-y-planillas/`.
En local y en dominios de vista previa el formulario simula el envío;
solo envía mensajes en los dominios de producción.

## Estructura

- `index.html` — contenido y estructura semántica.
- `estudios-juridicos/index.html` — documentos al día en cada caso de un estudio jurídico.
- `guias/automatizar-correos-y-planillas/index.html` — guía para elegir, probar y medir un flujo.
- `styles.css` — sistema visual y responsive.
- `main.js` — menú móvil y envío del formulario.
- `portada.js` y `portada.css` — recorrido y diseño de inicio.
- `agentes-de-ia/`, `software-a-medida/` — servicios. `cursos/` — formación.
- `assets/` — logo Convergencia III (variante web de tres entradas), retratos,
  imágenes WebP e imagen para compartir. `logo-mmj.png` se deriva del SVG de
  Convergencia III para los datos estructurados. Se conserva el SVG original.
- `assets/fonts/` — Newsreader (titulares), IBM Plex Sans (texto) y Manrope (solo Cursos)
  en WOFF2, con sus licencias OFL. Si falta Newsreader, `styles.css` usa una serif del
  sistema ajustada a sus medidas.
- `assets/recorrido/` — toma ilustrativa generada con Higgsfield Seedance 2.5,
  en H.264 sin audio, en versiones de escritorio y móvil. Los pósteres WebP
  son el primer fotograma de cada versión. Se descarga solo el video
  correspondiente al ancho y al acercarse a los capítulos con el scroll.
- `assets/profundidad/` — fondo e imágenes ilustrativas de Señales y Diagnóstico,
  generadas con Higgsfield y guardadas como WebP en tamaños adaptados al ancho.
- `contact-api/` — endpoint del formulario para el servidor Hetzner
  (ver `contact-api/README.md`). Solo biblioteca estándar de Python.
- `CNAME`, `robots.txt`, `sitemap.xml`, `404.html` — publicación en
  GitHub Pages con dominio propio.

La historia se puede leer sin el video (vista estática, movimiento reducido,
ahorro de datos cuando el navegador lo indica, error de video o sin JavaScript).

## Origen de las consultas

El formulario y los textos preparados en Cursos incluyen solo las etiquetas de
campaña admitidas en `medicion.js`. Los enlaces `data-carry-campaign` mantienen
esas etiquetas en el mismo origen, sin almacenamiento de campaña. Ejemplo:
`/cursos/?curso=abu&utm_source=instagram&utm_medium=social&utm_campaign=cursos&utm_content=abu-ia`.
No usar nombres, correos ni identificadores de personas en parámetros. No añadir
UTM al tráfico orgánico o enlaces de navegación sin campaña.
Si el navegador lo permite, el mensaje incluye la sección interna anterior o,
sin canal de campaña, el nombre de un sitio de referencia reconocido. No se guarda
la URL completa. No es atribución de primer contacto ni prueba de una búsqueda.

### Google Analytics 4 opcional

- Flujo web configurado con consentimiento previo. Revisar la información de privacidad,
  propiedad y flujo web de MMJ. Desactivar medición mejorada completa (en especial
  enlaces y formularios), señales de Google, publicidad y recogida de datos de usuarios.
  No instalar otra etiqueta en paralelo. Probar con un doble local, nunca contactos reales.
- Para desactivar, dejar vacío el ID público en `medicion.js` y ajustar la prueba del flujo
  publicado. Versionar el script en las seis páginas. Solo se admite HTTPS en el dominio raíz.
  La elección de estadísticas se guarda en localStorage. Sin aceptación no se carga
  Google. Se cambia al pie. Se omiten URL de referencia completa, parámetros libres y fragmentos.
- Validar en Tiempo real y en la red del navegador: sin consentimiento, cero peticiones;
  con consentimiento, una `page_view`, `generate_lead` solo si el servidor acepta el
  formulario sin trampa antispam, `email_click` y `whatsapp_click` solo intención.
  Marcar únicamente `generate_lead` como evento clave. La aceptación del servidor no
  prueba recepción ni venta. Conciliar aparte con consultas e inscripciones reales.
- Pruebas: `python3 -m unittest discover -s tests` y `node --test tests/*.cjs`.

## SEO y validación tras publicar

- Confirmar propiedad en Search Console, preferir dominio verificado o el prefijo
  `https://mmjsystems.cl/`. No modificar DNS ni publicar un token sin autorización.
- Las seis páginas tienen títulos, descripciones y canónicas propios, y se
  incluyen en `sitemap.xml`. El contenido está disponible sin JavaScript.
- La portada declara `Organization` y `WebSite`; los servicios, `Service`;
  la guía, `Article`. No se declaran precios ni datos de contacto no verificados.
- En Nginx, `www.mmjsystems.cl` redirige al dominio canónico y los demás hosts de
  vista previa reciben `X-Robots-Tag: noindex, nofollow`. El proxy debe preservar
  el encabezado `Host`; no bloquees el rastreo del HTML en `robots.txt`, para que
  un buscador pueda leer el `noindex`.
- Después de una publicación autorizada, verificar `https://mmjsystems.cl/sitemap.xml`,
  enviarlo en Search Console e inspeccionar las seis URLs. Revisar indexación,
  impresiones, clics y consultas por página, filtrando Chile. No requiere
  instalar píxeles ni cookies.

## Vertical escuelas (dado de baja)

- El 11-12-2026 se dio de baja «Planilla Aguinaldo Express»: no llegaron pedidos.
- `escuelas.mmjsystems.cl` y `/escuelas` redirigen (308) a la portada. Mientras el
  dominio siga en Coolify, el certificado se mantiene; quitar el registro DNS
  `A escuelas` y el dominio en Coolify es un paso aparte.

## Publicar

- GitHub Pages sigue sirviendo `mmjsystems.cl` desde `main` hasta cambiar DNS.
- Coolify: crear aplicación desde repositorio público `Ontos-2021/mmj-systems`,
  rama `main`, build pack **Dockerfile** en la raíz (`/Dockerfile`), contexto
  raíz y puerto interno **80**. No requiere variables ni volumen. Asignar un
  subdominio de prueba HTTPS, comprobar que funciona y recién entonces decidir
  la migración del dominio principal. `Dockerfile` incluye solo el frontend;
  `contact-api/` es un recurso separado y el formulario seguirá usando
  `https://api.mmjsystems.cl/contacto` (con fallback por correo si no responde).
- Para la publicación anterior en Pages: el push a `main` publica en Pages;
  `CNAME` y la configuración del dominio apuntan a `mmjsystems.cl`.
