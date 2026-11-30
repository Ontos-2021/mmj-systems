const test = require('node:test');
const assert = require('node:assert');
const c = require('../cursos/cursos.js');

const ok = { nombre: 'Ana Pérez', correo: 'ana@example.com', pais: 'México',
  curso: 'IA para el día a día', modalidad: 'online', comentario: '' };

test('acepta datos completos', () => assert.deepStrictEqual(c.validar(ok), []));
test('rechaza correo y modalidad inválidos', () =>
  assert.deepStrictEqual(c.validar({ ...ok, correo: 'ana', modalidad: 'x' }), ['correo', 'modalidad']));
test('exige nombre y curso', () =>
  assert.deepStrictEqual(c.validar({ ...ok, nombre: ' ', curso: '' }), ['nombre', 'curso']));
test('mailto va a clientes@ con asunto y cuerpo codificados', () => {
  const u = c.mailtoUrl(ok);
  assert.ok(u.startsWith('mailto:clientes@mmjsystems.cl?subject='));
  const texto = decodeURIComponent(u);
  assert.match(texto, /Modalidad: Online en vivo/);
  assert.match(texto, /País: México/);
  assert.match(texto, /Curso: IA para el día a día/);
});
test('modalidad mixta es válida y se describe en el mensaje', () => {
  assert.deepStrictEqual(c.validar({ ...ok, pais: 'Chile', curso: 'Abu aprende IA', modalidad: 'mixta' }), []);
  assert.match(c.construirMensaje({ ...ok, modalidad: 'mixta' }).cuerpo, /Modalidad: Mixta/);
});
test('Abu aprende IA fuerza modalidad mixta y otro curso la devuelve a online', () => {
  assert.strictEqual(c.modalidadPara('Abu aprende IA', 'online'), 'mixta');
  assert.strictEqual(c.modalidadPara('IA para el trabajo', 'mixta'), 'online');
  assert.strictEqual(c.modalidadPara('IA para el trabajo', 'presencial'), 'online');
  assert.deepStrictEqual(c.validar({ ...ok, modalidad: 'presencial' }), ['modalidad']);
});
test('Abu exige modalidad mixta y la mixta es solo para Abu', () => {
  const abu = { ...ok, pais: 'Chile', curso: 'Abu aprende IA' };
  assert.deepStrictEqual(c.validar({ ...abu, modalidad: 'mixta' }), []);
  assert.deepStrictEqual(c.validar({ ...abu, modalidad: 'online' }), ['modalidad']);
  assert.deepStrictEqual(c.validar({ ...ok, modalidad: 'mixta' }), ['modalidad']);
});
test('Abu no bloquea por país (un nieto de afuera puede inscribir a su abuelo) y el mensaje dice Santiago', () => {
  const abu = { ...ok, curso: 'Abu aprende IA', modalidad: 'mixta' };
  assert.deepStrictEqual(c.validar({ ...abu, pais: 'España' }), []);
  assert.deepStrictEqual(c.validar({ ...abu, pais: '' }), []);
  assert.match(c.construirMensaje(abu).cuerpo, /presencial en Santiago, lugar por confirmar/);
});
test('avisoPais: avisa sin bloquear si Abu viene de fuera de Chile; acepta variantes de Chile', () => {
  const abu = { ...ok, curso: 'Abu aprende IA', modalidad: 'mixta' };
  for (const p of ['Chile', 'Chile.', 'Santiago, Chile', ' CHILE ', 'CL', '', 'Santiago', 'RM', 'chilena']) assert.strictEqual(c.avisoPais({ ...abu, pais: p }), '', p);
  assert.match(c.avisoPais({ ...abu, pais: 'España' }), /solo en Santiago/);
  assert.deepStrictEqual(c.validar({ ...abu, pais: 'España' }), []);
  assert.strictEqual(c.avisoPais({ ...ok, pais: 'España' }), '');
});
test('estadoModalidades: Abu deshabilita online y presencial; otro curso deshabilita mixta', () => {
  assert.deepStrictEqual(c.estadoModalidades('Abu aprende IA', 'presencial'),
    { marcada: 'mixta', deshabilitadas: ['online'] });
  assert.deepStrictEqual(c.estadoModalidades('IA para el trabajo', 'mixta'),
    { marcada: 'online', deshabilitadas: ['mixta'] });
  assert.deepStrictEqual(c.estadoModalidades('', null), { marcada: 'online', deshabilitadas: ['mixta'] });
});
test('los demás cursos son solo online por ahora (decisión de José 30-11)', () =>
  assert.match(c.construirMensaje(ok).cuerpo, /Modalidad: Online en vivo/));
test('WhatsApp va al número de MMJ con el mensaje codificado', () => {
  const u = c.whatsappUrl(ok);
  assert.ok(u.startsWith('https://wa.me/56995391961?text='));
  assert.match(decodeURIComponent(u), /Nombre: Ana Pérez/);
});

test('cursoDesdeUrl: ?curso= preselecciona el curso de cada subnicho', () => {
  assert.strictEqual(c.cursoDesdeUrl('?curso=abu'), 'Abu aprende IA');
  assert.strictEqual(c.cursoDesdeUrl('?curso=dia'), 'IA para el día a día');
  assert.strictEqual(c.cursoDesdeUrl('?utm_source=ig&curso=trabajo'), 'IA para el trabajo');
  assert.strictEqual(c.cursoDesdeUrl('?curso=emprender'), 'IA para emprender');
  assert.strictEqual(c.cursoDesdeUrl('?curso=taller'), 'Taller gratuito: ¿Qué es la IA?');
  assert.strictEqual(c.cursoDesdeUrl('?curso=medida'), 'Curso a medida para mi empresa o grupo');
  assert.strictEqual(c.cursoDesdeUrl('?curso=<script>'), '');
  assert.strictEqual(c.cursoDesdeUrl(''), '');
});
test('desplazamientoParallax: 0 al centro, sentido contrario al scroll y con tope', () => {
  assert.strictEqual(c.desplazamientoParallax(300, 400, 1000, 0.2, 80), 0);
  assert.strictEqual(c.desplazamientoParallax(500, 400, 1000, 0.2, 80), -40);
  assert.strictEqual(c.desplazamientoParallax(100, 400, 1000, 0.2, 80), 40);
  assert.strictEqual(c.desplazamientoParallax(-2000, 400, 1000, 0.2, 80), 80);
});
