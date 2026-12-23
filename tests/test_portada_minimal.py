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

    def test_solo_la_cifra_real_cambia_de_fondo(self):
        for viejo in ('.b1-lines', '.b1-stages', '--paper-deep'):
            self.assertNotIn(viejo, self.css.partition('@container')[0])
        self.assertEqual(self.html.count('b1-band b1-proof'), 1)

    def test_la_cifra_real_va_sobre_la_foto_verde(self):
        s = self.seccion('evidencia')
        self.assertIn('class="b1-band b1-proof"', s)
        self.assertIn('assets/papel/volumen.webp', s)
        self.assertIn('assets/papel/volumen-movil.webp', s)
        self.assertIn('Las cajas son un ejemplo. <em>Esto es real.</em>', s)

    def test_la_cifra_no_desborda_al_ampliar_la_letra(self):
        regla = re.search(r'\.b1-figure strong \{.*?\}', self.css, re.S)[0]
        self.assertRegex(regla, r'clamp\(min\([\d.]+rem, \d+vw\)')

    def test_el_equipo_no_corta_palabras_en_tablet(self):
        self.assertRegex(self.css, r'@media \(max-width: 68rem\) \{\s*\.b1-team \{ grid-template-columns: minmax\(0, 1fr\)')

    def test_todo_el_texto_se_imprime_en_negro(self):
        impresion = self.css.partition('@media print')[2]
        self.assertIn('.b1-home main * { color: #000 !important; transition: none !important; }', impresion)
        self.assertIn('.b1-home .contact { background: #fff; }', impresion)

    def test_el_metodo_no_repite_boton_ni_imagen(self):
        s = self.seccion('proceso')
        self.assertNotIn('<img', s)
        self.assertNotIn('b1-cta', s)

    def test_los_titulos_cuentan_la_historia_solos(self):
        lector = Titulos()
        lector.feed(self.html)
        titulos = [' '.join(t.split()) for t in lector.lista]
        relato = [
            'Automatiza tareas sin perder el control.',
            'Bodega pide 12 cajas. La orden dice 10.',
            'El agente detecta la diferencia.',
            'Compras decide si se envía.',
            'Lo que hay detrás del ejemplo',
            'Las cajas son un ejemplo. Esto es real.',
            'Primero entendemos. Después construimos.',
            'Hablas con quien construye.',
            'Antes de partir',
            '¿Qué se atasca en tu operación?',
        ]
        self.assertEqual([t for t in titulos if t in relato], relato)
        self.assertIn('class="b1-split"', self.seccion('responsabilidad'))

