import json
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import urljoin, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://mmjsystems.cl/'
ROUTES = {'', 'cursos/', 'estudios-juridicos/', 'software-a-medida/',
          'agentes-de-ia/', 'guias/automatizar-correos-y-planillas/'}


class Page(HTMLParser):
    def __init__(self, filename):
        super().__init__()
        self.tags = []
        self.body = (ROOT / filename).read_text(encoding='utf-8')
        self.feed(self.body)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def values(self, tag, key, **attrs):
        return [a.get(key, '') for name, a in self.tags
                if tag == name and attrs.items() <= a.items()]


class SEO(unittest.TestCase):
    def test_canonicals(self):
        locs = [e.text for e in ET.parse(ROOT / 'sitemap.xml').iterfind('.//{*}loc')]
        self.assertCountEqual(locs, [SITE + route for route in ROUTES])
        titles, descriptions = set(), set()
        for route in sorted(ROUTES):
            page = Page(route + 'index.html')
            self.assertEqual(page.values('link', 'href', rel='canonical'), [SITE + route])
            self.assertEqual(page.values('meta', 'content', property='og:url'), [SITE + route])
            self.assertNotIn('noindex', page.values('meta','content', name='robots')[0])
            self.assertEqual(len(page.values('h1','id')), 1)
            desc, = page.values('meta', 'content', name='description')
            self.assertTrue(desc.strip())
            descriptions.add(desc)
            title = page.body.split('<title>')[1].split('</title>')[0].strip()
            self.assertTrue(title)
            titles.add(title)
            self.assertEqual(len([s for s in page.values('script','src') if 'medicion.js?v=' in s]), 1)
        self.assertEqual(len(titles),len(ROUTES))
        self.assertEqual(len(descriptions),len(ROUTES))

    def test_enlaces(self):
        links = {urljoin(SITE,url).split('#')[0] for url in Page('index.html').values('a','href')}
        self.assertTrue({SITE + route for route in ROUTES} <= links)
        self.assertIn('Excel', Page('guias/automatizar-correos-y-planillas/index.html').body)
        for route in ('software-a-medida/', 'agentes-de-ia/'):
            page = Page(route + 'index.html')
            self.assertIn(SITE+'#contacto', [urljoin(SITE+route,url) for url in page.values('a','href')])
            self.assertNotRegex(page.body.lower(), 'soporte 24/7|precisi.n garantizada|un proyecto a la vez')
            schema = json.loads(page.body.split('<script type="application/ld+json">')[1].split('</script>')[0])
            self.assertEqual(schema['url'], SITE+route)
            self.assertEqual(schema['@type'], 'Service')

    def test_exclusiones(self):
        for page in ['404.html', 'contact-api/confirmacion.html']:
            self.assertIn('noindex', Page(page).values('meta','content', name='robots')[0])
            self.assertNotIn('medicion.js', Page(page).body)

    def test_portada_procesos(self):
        self.assertIn('Automatización de procesos empresariales', Page('index.html').body.split('</title>')[0])

    def test_guia_excel(self):
        page = Page('guias/automatizar-correos-y-planillas/index.html')
        self.assertIn('Excel', page.body.split('<title>')[1].split('</title>')[0])
        self.assertIn('C-18', page.body)

    def test_version_y_destinos(self):
        versions = {}
        for route in ROUTES:
            page = Page(route + 'index.html')
            for src in filter(None, page.values('script', 'src')):
                url = urlsplit(urljoin(SITE + route, src))
                self.assertEqual(url.netloc, 'mmjsystems.cl')
                self.assertTrue((ROOT / url.path[1:]).is_file())
                self.assertRegex(url.query, r'^v=\w+$')
                versions.setdefault(url.path, set()).add(url.query)
            for href in page.values('a', 'href'):
                url = urlsplit(urljoin(SITE + route, href))
                if url.netloc != 'mmjsystems.cl' or not url.fragment:
                    continue
                target = Page(url.path[1:] + 'index.html')
                self.assertTrue(any(a.get('id') == url.fragment for _, a in target.tags), (route, href))
        for path, used in versions.items():
            self.assertEqual(len(used), 1, path)
