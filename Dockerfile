FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html 404.html robots.txt sitemap.xml styles.css main.js story.js portada.css portada.js medicion.js /usr/share/nginx/html/
COPY estudios-juridicos/ /usr/share/nginx/html/estudios-juridicos/
COPY cursos/ /usr/share/nginx/html/cursos/
COPY software-a-medida/ /usr/share/nginx/html/software-a-medida/
COPY agentes-de-ia/ /usr/share/nginx/html/agentes-de-ia/
COPY guias/ /usr/share/nginx/html/guias/
COPY assets/ /usr/share/nginx/html/assets/

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
