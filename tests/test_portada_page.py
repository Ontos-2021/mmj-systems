"""Contrato estático del prototipo de portada (sin dependencias)."""
from html.parser import HTMLParser
from pathlib import Path
import unittest


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.nodes = []

    def handle_starttag(self, tag, attrs):
        self.nodes.append((tag, dict(attrs)))


class PortadaPageTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = (Path(__file__).resolve().parents[1] / 'index.html').read_text(encoding='utf-8')
        cls.page = Page()
        cls.page.feed(cls.text)

    def test_apertura_tiene_dos_pilares_con_la_misma_semantica(self):
        pillars = [tag for tag, attrs in self.page.nodes if 'data-b1-pillar' in attrs]
        self.assertEqual(pillars, ['h2', 'h2'])
        self.assertEqual(sum(tag == 'h1' for tag, _ in self.page.nodes), 1)
        self.assertIn('Software a medida', self.text)
        self.assertIn('Agentes de IA gobernados', self.text)

    def test_una_escena_local_sin_video(self):
        self.assertEqual([tag for tag, attrs in self.page.nodes if 'data-b1-stage' in attrs], ['svg'])
        self.assertEqual([tag for tag, attrs in self.page.nodes if 'data-b1-piece' in attrs], ['g'])
        self.assertNotIn('story.js', self.text)
        self.assertNotIn('.mp4', self.text)
        self.assertNotIn('video', [tag for tag, _ in self.page.nodes])
        for tag, attrs in self.page.nodes:
            for url in (attrs.get('src', ''), *(attrs.get('srcset', '') or '').split()):
                self.assertFalse(url.startswith(('http:', 'https:', '//')), url)

    def test_circuito_parte_del_simbolo_y_sostiene_el_borde(self):
        original = Page()
        original.feed((Path(__file__).resolve().parents[1] / 'assets/convergencia-iii.svg').read_text())
        mark = next(a['d'] for tag, a in original.nodes if tag == 'path')
        paths = {a.get('id'): a for tag, a in self.page.nodes if tag == 'path'}
        self.assertIn('b1-mark', paths)
        self.assertEqual(paths['b1-mark']['d'], mark)
        self.assertEqual(sum(a.get('pathlength') == '1' for a in paths.values()), 3)
        piece = next(a for t, a in self.page.nodes if t == 'rect' and a.get('stroke') == '#faf5e9')
        self.assertEqual((piece['stroke-width'], piece['vector-effect']), ('2', 'non-scaling-stroke'))
        self.assertEqual((piece['width'], piece['height']), ('72', '80'))
        parts = [a['data-part'] for _, a in self.page.nodes if 'data-part' in a]
        self.assertEqual(len(set(parts)), len(parts))
        self.assertTrue({'near', 'far', 'tile', 'pulse', 'wrist', 'left', 'right'} <= set(parts))

    def test_anclas_originales_y_recurso_aislado(self):
        ids = [attrs['id'] for _, attrs in self.page.nodes if 'id' in attrs]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(set('contenido inicio recorrido problema capacidades evidencia proceso empezar preguntas responsabilidad contacto'.split()) <= set(ids))
        sources = {attrs.get('src') for tag, attrs in self.page.nodes if tag == 'script'}
        self.assertIn('portada.js', {(s or '').split('?')[0] for s in sources})
        self.assertIn('main.js', sources)

    def test_evidencia_breve_conserva_el_estado_de_cada_trabajo(self):
        item = ' '.join(self.text.partition('id="evidencia"')[2].partition('</section>')[0].split())
        for state in ('Proyecto interno', 'piloto avanzado', 'Experiencia previa de José', 'sin implementación formal'):
            self.assertIn(state, item)
        self.assertNotIn('nunca sale', self.text)

    def test_condiciones_comerciales_siguen_a_la_vista(self):
        text = ' '.join(self.text.split())
        self.assertIn('La primera conversación es gratis.', text)
        self.assertIn('El diagnóstico es pagado y sabes el precio antes de contratarlo.', text)
        self.assertIn('se cotizan aparte, por etapas', text)
        self.assertIn('No prometemos plazos sin estimar', text)
        self.assertIn('ni soporte 24/7', text)

    def test_ejemplo_distingue_actores_y_compara_cantidades(self):
        self.assertIn('Ejemplo ficticio', self.text)
        phases = [attrs['data-b1-phase'] for _, attrs in self.page.nodes if 'data-b1-phase' in attrs]
        self.assertEqual(phases, ['software', 'agente', 'compras'])
        quantities = {key: int(value) for _, attrs in self.page.nodes for key, value in attrs.items()
                      if key in ('data-pedido', 'data-orden', 'data-diferencia')}
        self.assertEqual(quantities.get('data-pedido'), 12)
        self.assertEqual(quantities['data-diferencia'], quantities['data-pedido'] - quantities['data-orden'])
        self.assertIn('Compras decide si se envía', self.text)
