"""Tipografía y movimiento: respaldo de la fuente, calma cuando se pide y contenido siempre a la vista."""
from pathlib import Path
import re
import unittest

RAIZ = Path(__file__).resolve().parents[1]
PAGINAS = {
    'index.html': '',
    '404.html': '/',
    'estudios-juridicos/index.html': '../',
    'guias/automatizar-correos-y-planillas/index.html': '../../',
}


def leer(ruta):
    return re.sub(r'/\*.*?\*/', '', (RAIZ / ruta).read_text(encoding='utf-8'), flags=re.S)


def quitar_bloques(css, apertura):
    """CSS sin los bloques que parten con esa regla, contando llaves."""
    while (i := css.find(apertura)) >= 0:
        fin = css.index('{', i) + 1
        nivel = 1
        while nivel:
            nivel += {'{': 1, '}': -1}.get(css[fin], 0)
            fin += 1
        css = css[:i] + css[fin:]
    return css


class TipografiaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.css = leer('styles.css')
        cls.caras = re.findall(r'@font-face\s*{(.*?)}', cls.css, re.S)

    def test_newsreader_no_bloquea_el_texto_y_viene_del_sitio(self):
        propias = [c for c in self.caras if 'font-family: Newsreader;' in c]
        self.assertEqual({re.search(r'font-style: (\w+)', c)[1] for c in propias}, {'normal', 'italic'})
        for cara in propias:
            self.assertIn('font-display: swap', cara)
            self.assertRegex(cara, r'url\("assets/fonts/newsreader(-italic)?\.woff2"\)')

    def test_cada_respaldo_local_se_ajusta_en_redonda_y_cursiva(self):
        pila = re.search(r'--serif:(.*?);', self.css, re.S)[1]
        nombres = re.findall(r'"(Respaldo [^"]+)"', pila)
        self.assertTrue(nombres)
        self.assertLess(pila.index('Newsreader'), pila.index(nombres[0]))
        self.assertTrue(pila.strip().endswith('serif'))
        for nombre in nombres:
            caras = [c for c in self.caras if f'font-family: "{nombre}"' in c]
            self.assertEqual(len(caras), 2, nombre)
            for cara in caras:
                self.assertIn('local(', cara)
                self.assertNotIn('url(', cara)
                for ajuste in ('size-adjust', 'ascent-override', 'descent-override'):
                    self.assertIn(ajuste, cara)

    def test_solo_se_precarga_la_redonda(self):
        for pagina, raiz in PAGINAS.items():
            with self.subTest(pagina=pagina):
                fuentes = re.findall(r'<link rel="preload"[^>]*as="font"[^>]*>', leer(pagina))
                self.assertEqual(len(fuentes), 1)
                self.assertIn(f'href="{raiz}assets/fonts/newsreader.woff2"', fuentes[0])
                self.assertIn('crossorigin', fuentes[0])

    def test_rotulos_en_frase_normal(self):
        for hoja in ('styles.css', 'portada.css'):
            self.assertNotIn('uppercase', leer(hoja))


class ControlesTest(unittest.TestCase):
    def test_los_hover_no_se_quedan_pegados_en_pantallas_tactiles(self):
        for hoja in ('styles.css', 'portada.css'):
            fuera = quitar_bloques(leer(hoja), '@media (hover: hover)')
            self.assertNotIn(':hover', fuera, hoja)

    def test_todas_las_paginas_piden_la_misma_version(self):
        versiones = {}
        for pagina in PAGINAS:
            for archivo, version in re.findall(r'(?:href|src)="[./]*(\w+\.(?:css|js))(\?v=\w+)?"', leer(pagina)):
                versiones.setdefault(archivo, set()).add(version)
        self.assertTrue({'styles.css', 'portada.css', 'main.js'} <= set(versiones))
        for archivo, usadas in versiones.items():
            self.assertEqual(len(usadas), 1, archivo)
            self.assertNotIn('', usadas, archivo)


if __name__ == '__main__':
    unittest.main()
