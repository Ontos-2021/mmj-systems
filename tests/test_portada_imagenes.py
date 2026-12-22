"""Imágenes de papel de la portada: medidas, peso, carga y procedencia."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
PAPEL = {
    'correos': (900, 600, 70),
    'datos': (900, 600, 70),
    'equipo': (900, 600, 70),
    'volumen': (2000, 858, 160),
    'volumen-movil': (900, 900, 90),
    'proceso': (1000, 1250, 130),
    'cierre': (1000, 1000, 100),
}
ORIGEN_IA = b'trainedAlgorithmicMedia'


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.nodes = []

    def handle_starttag(self, tag, attrs):
        self.nodes.append((tag, dict(attrs)))


class PortadaImagenesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = (ROOT / 'index.html').read_text(encoding='utf-8')
        page = Page()
        page.feed(cls.text)
        cls.nodes = page.nodes

    def test_archivos_con_medida_peso_y_procedencia(self):
        for nombre, (ancho, alto, kb) in PAPEL.items():
            with self.subTest(nombre=nombre):
                data = (ROOT / f'assets/papel/{nombre}.webp').read_bytes()
                self.assertEqual(data[12:16], b'VP8X')
                medida = tuple(int.from_bytes(data[i:i + 3], 'little') + 1 for i in (24, 27))
                self.assertEqual(medida, (ancho, alto))
                self.assertLessEqual(len(data), kb * 1024)
                self.assertIn(ORIGEN_IA, data)

    def test_cada_imagen_reserva_su_lugar_y_carga_al_acercarse(self):
        usadas = {}
        for tag, attrs in self.nodes:
            ruta = attrs.get('src') or attrs.get('srcset') or ''
            if tag in ('img', 'source') and ruta.startswith('assets/papel/'):
                usadas[Path(ruta).stem] = attrs
                if tag == 'img':
                    self.assertEqual((attrs.get('loading'), attrs.get('decoding'), attrs.get('alt')), ('lazy', 'async', ''))
        self.assertEqual(set(usadas), set(PAPEL))
        for nombre, attrs in usadas.items():
            self.assertEqual((int(attrs['width']), int(attrs['height'])), PAPEL[nombre][:2])

    def test_reemplaza_la_foto_generica_y_avisa_que_es_ia(self):
        self.assertNotIn('proceso-editorial', self.text)
        self.assertIn('Imágenes de papel creadas con IA', self.text)

    def test_tarjeta_para_compartir(self):
        meta = {a.get('property') or a.get('name'): a.get('content') for t, a in self.nodes if t == 'meta'}
        url = 'https://mmjsystems.cl/assets/og-portada.jpg'
        self.assertEqual((meta['og:image'], meta['twitter:image']), (url, url))
        self.assertEqual((meta['og:image:width'], meta['og:image:height']), ('1200', '630'))
        data = (ROOT / 'assets/og-portada.jpg').read_bytes()
        self.assertLessEqual(len(data), 200 * 1024)
        self.assertIn(ORIGEN_IA, data)


if __name__ == '__main__':
    unittest.main()
