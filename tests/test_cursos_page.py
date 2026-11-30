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
    def test_idioma_y_noindex(self):
        self.assertTrue(find("html", lang="es"))
        self.assertTrue(find("meta", name="robots", content="noindex, nofollow"))

    def test_cinco_cursos(self):
        self.assertEqual(len([a for t, a in P.tags if t == "article" and "data-curso" in a]), 5)

    def test_abu_aprende_ia(self):
        self.assertTrue(find("section", id="abu"))
        self.assertTrue(find("article", **{"data-curso": "Abu aprende IA"}))
        self.assertTrue(find("option", value="Abu aprende IA"))
        self.assertNotIn("boleta", HTML.lower())

    def test_formulario_completo(self):
        self.assertTrue(find("form", id="preinscripcion"))
        nombres = {a.get("name") for t, a in P.tags if t in ("input", "select", "textarea")}
        self.assertTrue({"nombre", "correo", "pais", "curso", "modalidad", "comentario"} <= nombres)

    def test_cada_tarjeta_tiene_opcion(self):
        tarjetas = {a["data-curso"] for t, a in P.tags if t == "article" and "data-curso" in a}
        opciones = {a.get("value") for t, a in P.tags if t == "option" and a.get("value")}
        self.assertTrue(tarjetas <= opciones, tarjetas - opciones)

    def test_sin_recursos_externos(self):
        for t, a in P.tags:
            self.assertFalse((a.get("src") or "").startswith("http"), a)
            if t == "link" and a.get("rel") == "stylesheet":
                self.assertFalse(a["href"].startswith("http"), a)

    def test_script(self):
        self.assertTrue(find("script", src="/cursos/cursos.js"))

    def test_sin_promesas_que_no_cumplimos(self):
        for frase in ("certificado oficial", "garantizado", "alumnos satisfechos", "sence"):
            self.assertNotIn(frase, HTML.lower())


if __name__ == "__main__":
    unittest.main()
