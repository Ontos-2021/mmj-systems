import unittest
from html.parser import HTMLParser
from pathlib import Path

HTML = (Path(__file__).resolve().parent.parent / "cursos" / "index.html").read_text(encoding="utf-8")


class _P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


P = _P()
P.feed(HTML)


def find(tag, **attrs):
    return [a for t, a in P.tags if t == tag and all(a.get(k) == v for k, v in attrs.items())]


class PaginaCursos(unittest.TestCase):
    def test_idioma_e_indexacion(self):
        self.assertTrue(find("html", lang="es"))
        self.assertTrue(find("meta", name="robots", content="index, follow, max-image-preview:large"))

    def test_cinco_cursos(self):
        self.assertEqual(len([a for t, a in P.tags if t == "article" and "data-curso" in a]), 5)

    def test_abu_aprende_ia(self):
        self.assertTrue(find("section", id="abu"))
        self.assertTrue(find("article", **{"data-curso": "Abu aprende IA"}))
        self.assertTrue(find("option", value="Abu aprende IA"))
        for palabra in ("boleta", "factura", "sii"):
            self.assertNotRegex(HTML.lower(), r"\b" + palabra + r"\b")

    def test_otros_cursos_solo_online(self):
        # Decisión de José (30-11-2026): por ahora solo Abu tiene clase presencial
        self.assertFalse(find("input", name="modalidad", value="presencial"))
        self.assertNotIn("presencial $", HTML)
        self.assertNotIn("79.990", HTML)  # ex precio presencial ($59.990 sigue como online)
        self.assertNotIn("en tu oficina", HTML)
        self.assertNotIn("cursos-presencial.webp", HTML)

    def test_abu_modalidad_mixta_y_temario(self):
        self.assertTrue(find("input", name="modalidad", value="mixta"))
        self.assertTrue(find("article", id="curso-abu"))
        self.assertTrue(find("a", href="#curso-abu", **{"data-abrir": "curso-abu"}))

    def test_abu_precio_y_alcance(self):
        self.assertIn("$49.990 CLP</b> · solo en Santiago", HTML)
        # Decisión de José (30-11): la parte presencial de Abu es solo en Santiago, lugar por confirmar
        self.assertGreaterEqual(HTML.lower().count("solo en santiago"), 5)
        self.assertNotIn("solo en chile", HTML.lower())

    def test_radios_deshabilitados_se_distinguen(self):
        self.assertIn(".radios label:has(input:disabled)", HTML)

    def test_foco_formulario_no_usa_amarillo(self):
        import re
        regla = re.search(r"#preinscripcion :focus-visible\{([^}]*)\}", HTML)
        self.assertTrue(regla)
        self.assertNotIn("#ffd27a", regla.group(1).lower())

    def test_sin_afirmaciones_absolutas(self):
        for frase in ("no se rompe nada", "no cambia tu cuenta", "si yo aprendí"):
            self.assertNotIn(frase, HTML.lower())

    def test_cada_boton_elegir_tiene_opcion(self):
        botones = {a["data-elegir"] for t, a in P.tags if "data-elegir" in a}
        opciones = {a.get("value") for t, a in P.tags if t == "option" and a.get("value")}
        self.assertTrue(botones <= opciones, botones - opciones)

    def test_formulario_completo(self):
        self.assertTrue(find("form", id="preinscripcion"))
        nombres = {a.get("name") for t, a in P.tags if t in ("input", "select", "textarea")}
        self.assertTrue({"nombre", "correo", "pais", "curso", "modalidad", "comentario"} <= nombres)

    def test_cada_tarjeta_tiene_opcion(self):
        tarjetas = {a["data-curso"] for t, a in P.tags if t == "article" and "data-curso" in a}
        opciones = {a.get("value") for t, a in P.tags if t == "option" and a.get("value")}
        self.assertTrue(tarjetas <= opciones, tarjetas - opciones)

    def test_imagenes_locales_con_alt_y_tamano(self):
        raiz = Path(__file__).resolve().parent.parent
        imgs = [a for t, a in P.tags if t == "img"]
        self.assertGreaterEqual(len(imgs), 7)
        for a in imgs:
            self.assertIn("alt", a, a)
            self.assertTrue(a.get("width") and a.get("height"), a)
            self.assertTrue(a["src"].startswith("/assets/"), a)
            self.assertTrue((raiz / a["src"].lstrip("/")).is_file(), a["src"])
        self.assertTrue((raiz / "assets/cursos-og.jpg").is_file())

    def test_canonica_en_dominio_principal(self):
        # El subdominio cursos.mmjsystems.cl no tiene DNS: la dirección canónica es la del dominio principal (José, 18-12).
        self.assertTrue(find('link', rel='canonical', href='https://mmjsystems.cl/cursos/'))
        self.assertNotIn('cursos.mmjsystems.cl', HTML)

    def test_vista_social_cursos(self):
        texto = 'Ilustración: una mujer de pelo canoso y blazer revisa su computador en una oficina.'
        self.assertTrue(find('meta', property='og:image:alt', content=texto))
        self.assertTrue(find('meta', property='og:image', content='https://mmjsystems.cl/assets/cursos-og.jpg'))
        self.assertTrue(find('meta', property='og:image:width', content='1200'))
        self.assertTrue(find('meta', property='og:image:height', content='630'))

    def test_preinscripcion_no_es_envio(self):
        self.assertIn('Revisa el mensaje y envíalo desde WhatsApp o tu correo.', HTML)
        self.assertIn('La preinscripción no asegura el cupo. Lo confirmas con el pago cuando acordemos grupo y horario.', HTML)
        self.assertNotIn('Reserva tu cupo hoy y decide cuando tengas las fechas.', HTML)

    def test_sin_reservar_cupo_ambiguo(self):
        texto = HTML.lower()
        self.assertNotIn('reservar cupo', texto)
        self.assertNotIn('reservar mi cupo', texto)
        self.assertNotIn('reserva tu cupo', texto)
        self.assertNotIn('reserva hoy', texto)
        self.assertIn('>Preinscribirme</a>', HTML)

    def test_sin_promesas_sin_respaldo(self):
        texto = HTML.lower()
        self.assertNotIn('grabaci', texto)
        self.assertNotIn('usd', texto)
        self.assertIn('si faltas a la clase presencial de abu aprende ia', texto)
        self.assertNotIn('si faltas a una clase', texto)
        self.assertNotIn('dólares', texto)
        self.assertNotIn('fuera de chile</span>', texto)
        self.assertIn('socio fundador de mmj systems', texto)

    def test_secciones_con_foto_y_sin_iconos(self):
        # Pedido de José 18-12: cada parte de los cursos lleva una foto relacionada, nunca íconos ni SVG.
        import re
        self.assertNotIn('<svg', HTML)
        for nombre in ('mod-online', 'mod-mixta', 'paso-1', 'paso-2', 'paso-3', 'taller', 'empresas',
                       'preguntas', 'det-dia', 'det-trabajo', 'det-emprender'):
            fotos = find('img', src=f'/assets/cursos-{nombre}.webp')
            self.assertEqual(len(fotos), 1, nombre)
            self.assertTrue(fotos[0]['alt'].startswith('Ilustración: '), nombre)
        self.assertTrue(find('img', src='/assets/cursos-cierre.webp', alt=''))
        css = HTML.replace(' ', '')
        for clase in ('.kicker', '.etiqueta'):
            regla = re.search(re.escape(clase) + r'\{[^}]*\}', css).group(0)
            self.assertNotIn('uppercase', regla, clase)

    def test_parallax_respeta_movimiento_reducido(self):
        self.assertTrue([a for t, a in P.tags if "data-parallax" in a])
        self.assertIn("prefers-reduced-motion:reduce", HTML.replace(" ", ""))

    def test_fotos_declaradas_ilustrativas(self):
        # Las fotos son generadas: no se presentan como alumnos reales ni hay testimonios
        self.assertIn('Las escenas de alumnos y clases son ilustraciones generadas con IA. No muestran alumnos reales.', HTML)
        self.assertNotIn('Fotografías ilustrativas, salvo las del equipo.', HTML)
        for nombre in ('hero', 'abu', 'online', 'dia', 'trabajo', 'emprender'):
            fotos = find('img', src=f'/assets/cursos-{nombre}.webp')
            self.assertTrue(fotos)
            for foto in fotos:
                self.assertTrue(foto['alt'].startswith('Ilustración: '), foto['alt'])
                self.assertNotRegex(foto['alt'].lower(), 'ejecutiva|instructor|profesional con experiencia')
        for frase in ("testimonio", "nuestros alumnos", "alumnos felices"):
            self.assertNotIn(frase, HTML.lower())

    def test_voz_de_any_autorizada(self):
        # Ana María (Any) aprobó por WhatsApp foto, texto y firma (José, 04-12-2026);
        # en público aparece como «Ana María Mercado», no con su apodo
        self.assertIn('id="any"', HTML)
        self.assertIn("Ana María Mercado, capacitadora de Abu aprende IA", HTML)
        self.assertNotRegex(HTML, r"\bAny\b")
        # Cada uno con su propia foto, no juntos en una sola imagen (José, 09-12-2026)
        self.assertTrue(find("img", src="/assets/cursos-ana-maria.webp"))
        self.assertTrue(find("img", src="/assets/cursos-jose.webp"))
        self.assertIn("<strong>José Mercado</strong> Socio fundador de MMJ Systems", HTML)
        self.assertIn("Foto de José Mercado con el fondo editado con inteligencia artificial.", HTML)
        # la foto de Ana María es real: la nota no la etiqueta como IA (Veedor R11)
        self.assertNotIn("Retratos creados", HTML)
        self.assertIn("más vigente que nunca", HTML)
        # el texto citado no agrega cosas que ella no dijo
        self.assertNotIn("todos los días", HTML.lower())

    def test_selector_por_perfil_lleva_a_cada_curso(self):
        destinos = {a.get("href") for t, a in P.tags if t == "a" and "perfil" in (a.get("class") or "")}
        self.assertEqual(destinos, {"#curso-abu", "#curso-dia", "#curso-trabajo", "#curso-emprender"})
        ids = {a.get("id") for t, a in P.tags if t == "article"}
        self.assertTrue({d[1:] for d in destinos} <= ids)

    def test_contenido_visible_sin_scroll(self):
        # Las capturas de página completa (Safari en iPhone, vistas previas) no hacen scroll:
        # nada puede depender del scroll para verse (decisión 30-11, tras el PDF de José).
        import re
        css = HTML.replace(" ", "")
        self.assertIsNone(re.search(r"\.aparece\{[^}]*opacity:0", css))
        self.assertNotIn('loading="lazy"', HTML)
        self.assertNotIn("will-change", HTML)
        js = (Path(__file__).resolve().parent.parent / "cursos" / "cursos.js").read_text(encoding="utf-8")
        for fuente in (HTML, js):
            self.assertNotIn("aparece", fuente)

    def test_sin_recursos_externos(self):
        for t, a in P.tags:
            self.assertFalse((a.get("src") or "").startswith("http"), a)
            if t == "link" and a.get("rel") == "stylesheet":
                self.assertFalse(a["href"].startswith("http"), a)

    def test_script(self):
        self.assertTrue(any(a.get("src", "").startswith("/cursos/cursos.js?v=") for a in find("script")))

    def test_sin_promesas_que_no_cumplimos(self):
        for frase in ("certificado oficial", "garantizado", "alumnos satisfechos", "sence"):
            self.assertNotIn(frase, HTML.lower())


if __name__ == "__main__":
    unittest.main()
