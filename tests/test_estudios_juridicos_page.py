"""La página de estudios jurídicos ofrece documentos al día, sin promesas de más."""
from pathlib import Path
import re
import unittest

RAIZ = Path(__file__).resolve().parents[1]


def texto_de(ruta):
    """Texto del HTML sin etiquetas y con los espacios normalizados."""
    html = (RAIZ / ruta).read_text(encoding='utf-8')
    return ' '.join(re.sub(r'<[^>]+>', '', html).split())


class EstudiosJuridicosPageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (RAIZ / 'estudios-juridicos/index.html').read_text(encoding='utf-8')
        cls.texto = texto_de('estudios-juridicos/index.html')

    def test_encabezado(self):
        self.assertIn('<title>Documentos al día para estudios jurídicos | MMJ Systems</title>', self.html)
        self.assertIn('La lista de documentos de cada caso, al día.', self.texto)
        self.assertIn('"name": "Automatización de documentos para estudios jurídicos"', self.html)
        self.assertNotIn('Del correo a un pendiente con', self.html)

    def test_ejemplo_ficticio(self):
        self.assertIn('Ejemplo ficticio', self.texto)
        for documento, estado in (
            ('Escritura', 'Recibida'),
            ('Dominio vigente', 'Por revisar'),
            ('Gravámenes', 'Falta pedir'),
        ):
            with self.subTest(documento=documento):
                self.assertIn(f'<dt>{documento}</dt><dd>{estado}</dd>', self.html)
        self.assertIn('Pedido preparado. El estudio decide si se envía.', self.texto)

    def test_como_funciona(self):
        for paso in (
            'Definir la lista de cada tipo de caso',
            'Anotar lo que va llegando',
            'Preparar el pedido de lo que falta',
        ):
            with self.subTest(paso=paso):
                self.assertIn(f'<h3>{paso}</h3>', self.html)
        self.assertIn('La propuesta no incluye envíos automáticos a clientes', self.texto)

    def test_diagnostico_y_preguntas(self):
        self.assertIn('Reconstruimos el recorrido de los documentos.', self.texto)
        self.assertIn('No es un caso de éxito ni una medición de ahorro en un estudio.', self.texto)
        for pregunta in (
            '¿En qué se diferencia de un software jurídico?',
            '¿Y si lo que se acumula son los correos?',
        ):
            with self.subTest(pregunta=pregunta):
                self.assertIn(f'<summary>{pregunta}</summary>', self.html)

    def test_contacto(self):
        self.assertIn('¿Qué documentos les cuesta más reunir?', self.texto)
        self.assertIn('data-contact-source="Estudios jurídicos"', self.html)
        self.assertIn(
            'mailto:clientes@mmjsystems.cl?subject=Documentos%20para%20un%20estudio%20jur%C3%ADdico',
            self.html,
        )
        for ancla in ('contenido', 'ejemplo', 'flujo', 'diagnostico', 'privacidad', 'contacto'):
            with self.subTest(ancla=ancla):
                self.assertEqual(self.html.count(f'id="{ancla}"'), 1)

    def test_sin_promesas_prohibidas(self):
        for patron in (r'24/7', r'garantiz', r'\bUF\b', r'\$\s?\d', r'\d\s?%', r'\b(podés|tenés|querés)\b'):
            with self.subTest(patron=patron):
                self.assertIsNone(re.search(patron, self.texto, re.IGNORECASE))

    def test_guia_describe_el_ejemplo_actual(self):
        guia = texto_de('guias/automatizar-correos-y-planillas/index.html')
        self.assertIn('donde el equipo revisa cada documento antes de pedir lo que falta.', guia)
        self.assertNotIn('confirma la causa y el responsable antes de registrar', guia)


if __name__ == '__main__':
    unittest.main()
