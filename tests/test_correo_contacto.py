"""El sitio público muestra un solo correo de contacto, el del dominio."""
from pathlib import Path
import re
import unittest

RAIZ = Path(__file__).resolve().parents[1]
ARCHIVOS = ('index.html', '404.html', 'estudios-juridicos/index.html', 'main.js')


class CorreoContactoTest(unittest.TestCase):
    def test_whatsapp_comercial(self):
        paginas = ('index.html', '404.html', 'estudios-juridicos/index.html',
                   'agentes-de-ia/index.html', 'software-a-medida/index.html',
                   'guias/automatizar-correos-y-planillas/index.html', 'cursos/index.html')
        for ruta in paginas:
            with self.subTest(ruta=ruta):
                html = (RAIZ / ruta).read_text(encoding='utf-8')
                links = re.findall(r'href="https://wa[.]me/([^"?]+)[^"]*">([^<]+)</a>', html)
                cantidad = 2 if ruta == 'cursos/index.html' else 1
                self.assertEqual(links, [('56939086367', 'WhatsApp +56 9 3908 6367')] * cantidad)

    def test_el_correo_visible_es_el_del_dominio(self):
        for ruta in ARCHIVOS:
            with self.subTest(ruta=ruta):
                texto = (RAIZ / ruta).read_text(encoding='utf-8')
                self.assertIn('clientes@mmjsystems.cl', texto)
                self.assertNotIn('@gmail.com', texto)


if __name__ == '__main__':
    unittest.main()
