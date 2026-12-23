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

    def test_soluciones_es_una_lista_con_una_imagen(self):
        s = self.seccion('capacidades')
        self.assertEqual((s.count('<img'), s.count('<li>')), (1, 3))
        self.assertIn('La pieza de arcilla marca dónde decide una persona.', s)

    def test_un_solo_fondo_debajo_del_ejemplo(self):
        for viejo in ('.b1-proof', '.b1-volume', '.b1-lines', '.b1-stages', '--paper-deep'):
            self.assertNotIn(viejo, self.css.partition('@container')[0])

    def test_la_cifra_real_va_sola(self):
        s = self.seccion('evidencia')
        self.assertNotIn('<img', s)
        self.assertIn('Las cajas son un ejemplo. <em>Esto es real.</em>', s)

    def test_el_metodo_no_repite_boton_ni_imagen(self):
        s = self.seccion('proceso')
        self.assertNotIn('<img', s)
        self.assertNotIn('b1-cta', s)

