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


if __name__ == '__main__':
    unittest.main()
