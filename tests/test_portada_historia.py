"""La portada cuenta una sola historia: el pedido de las 12 cajas."""
from pathlib import Path
import unittest

RAIZ = Path(__file__).resolve().parents[1]


def tramo(texto, desde, hasta):
    """Texto entre dos marcas, con los espacios normalizados."""
    return texto.partition(desde)[2].partition(hasta)[0]


class HistoriaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = ' '.join((RAIZ / 'index.html').read_text(encoding='utf-8').split())

    def test_el_ejemplo_abre_con_el_problema(self):
        ejemplo = tramo(self.html, 'id="recorrido"', 'id="capacidades"')
        self.assertIn('Bodega pide 12 cajas. <em>La orden dice 10.</em>', ejemplo)
        self.assertIn('Preparan borradores. Tu equipo revisa y decide.', self.html)
        self.assertIn('Automatiza tareas <em>sin perder el control.</em>', self.html)

    def test_las_soluciones_siguen_el_ejemplo(self):
        soluciones = tramo(self.html, 'id="capacidades"', 'id="evidencia"')
        self.assertIn('Lo que hay detrás del ejemplo', soluciones)
        self.assertIn('Un pedido deja de ser un correo más: queda claro quién responde.', soluciones)
        self.assertIn('Conectamos el correo con la orden, la planilla o el sistema, cuando es viable.', soluciones)
        self.assertIn('En el ejemplo decide Compras.', soluciones)
