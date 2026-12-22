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

    def test_separa_el_ejemplo_del_trabajo_hecho(self):
        evidencia = tramo(self.html, 'id="evidencia"', 'id="proceso"')
        self.assertIn('Las cajas son un ejemplo. Esto es real.', evidencia)

    def test_el_metodo_parte_con_las_personas_y_explica_la_pieza(self):
        metodo = tramo(self.html, 'id="proceso"', 'id="responsabilidad"')
        self.assertIn('Miramos con tu equipo dónde se traba el trabajo', metodo)
        self.assertIn('El plan es tuyo, aunque no sigas con MMJ.', metodo)
        self.assertIn('La pieza de arcilla marca dónde decide una persona.', metodo)

    def test_jose_cuenta_por_que_existe_mmj(self):
        equipo = tramo(self.html, 'id="responsabilidad"', 'id="preguntas"')
        self.assertEqual(equipo.count('<blockquote'), 1)
        self.assertIn('donde aprendí a escuchar primero', equipo)
        self.assertIn('Armé MMJ con Rubén y David para tener otra mirada y apoyo de ingeniería en las operaciones.', equipo)
        self.assertIn('Socio fundador · Desarrollador de software', equipo)
        self.assertNotIn('Buenos Aires', self.html)

    def test_el_cierre_vuelve_a_la_operacion_del_visitante(self):
        contacto = tramo(self.html, 'id="contacto"', '</section>')
        self.assertIn('¿Qué se atasca en tu operación?', contacto)
        self.assertIn('¿Un pedido que no calza?', contacto)
        self.assertIn('La primera conversación es sin costo.', contacto)

    def test_la_descripcion_social_cuenta_el_ejemplo(self):
        frase = 'Un pedido dice 12 cajas y la orden dice 10. El software junta los datos, el agente redacta la consulta y tu equipo decide.'
        self.assertEqual(self.html.count(frase), 2)
