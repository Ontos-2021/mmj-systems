"""La portada se entiende de un vistazo: un solo relato, un fondo y una imagen por idea."""
from html.parser import HTMLParser
from pathlib import Path
import re
import unittest

RAIZ = Path(__file__).resolve().parents[1]


class Titulos(HTMLParser):
    """Texto de los títulos, en orden."""

    def __init__(self):
        super().__init__()
        self.dentro, self.lista = False, []

    def handle_starttag(self, tag, attrs):
        if tag in ('h1', 'h2', 'h3'):
            self.dentro = True
            self.lista.append('')

    def handle_endtag(self, tag):
        if tag in ('h1', 'h2', 'h3'):
            self.dentro = False

    def handle_data(self, data):
        if self.dentro:
            self.lista[-1] += data


class MinimalistaTest(unittest.TestCase):
    def setUp(self):
        self.html = (RAIZ / 'index.html').read_text(encoding='utf-8')
        self.css = (RAIZ / 'portada.css').read_text(encoding='utf-8')

    def seccion(self, id_):
        return re.search(r'<section [^>]*id="%s".*?</section>' % id_, self.html, re.S)[0]

    def test_el_ejemplo_avisa_una_vez_y_termina_en_la_decision(self):
        self.assertEqual(self.html.count('Ejemplo ficticio'), 1)
        self.assertNotIn('Pendiente de revisión', self.html)

