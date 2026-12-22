"""El sitio público muestra un solo correo de contacto, el del dominio."""
from pathlib import Path
import unittest

RAIZ = Path(__file__).resolve().parents[1]
ARCHIVOS = ('index.html', '404.html', 'estudios-juridicos/index.html', 'main.js')


class CorreoContactoTest(unittest.TestCase):
    def test_el_correo_visible_es_el_del_dominio(self):
        for ruta in ARCHIVOS:
            with self.subTest(ruta=ruta):
                texto = (RAIZ / ruta).read_text(encoding='utf-8')
                self.assertIn('clientes@mmjsystems.cl', texto)
                self.assertNotIn('@gmail.com', texto)


if __name__ == '__main__':
    unittest.main()
