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
  assert.strictEqual(c.modalidadPara('IA para el trabajo', 'presencial'), 'presencial');
});
test('Abu exige modalidad mixta y la mixta es solo para Abu', () => {
  const abu = { ...ok, pais: 'Chile', curso: 'Abu aprende IA' };
  assert.deepStrictEqual(c.validar({ ...abu, modalidad: 'mixta' }), []);
  assert.deepStrictEqual(c.validar({ ...abu, modalidad: 'online' }), ['modalidad']);
  assert.deepStrictEqual(c.validar({ ...ok, modalidad: 'mixta' }), ['modalidad']);
});
test('Abu es solo en Chile: rechaza otro país y acepta vacío o «chile»', () => {
  const abu = { ...ok, curso: 'Abu aprende IA', modalidad: 'mixta' };
  assert.deepStrictEqual(c.validar({ ...abu, pais: 'México' }), ['pais']);
  assert.deepStrictEqual(c.validar({ ...abu, pais: '' }), []);
  assert.deepStrictEqual(c.validar({ ...abu, pais: ' chile ' }), []);
  assert.deepStrictEqual(c.validar({ ...ok, pais: 'México' }), []);
});
test('estadoModalidades: Abu deshabilita online y presencial; otro curso deshabilita mixta', () => {
  assert.deepStrictEqual(c.estadoModalidades('Abu aprende IA', 'presencial'),
    { marcada: 'mixta', deshabilitadas: ['online', 'presencial'] });
  assert.deepStrictEqual(c.estadoModalidades('IA para el trabajo', 'mixta'),
    { marcada: 'online', deshabilitadas: ['mixta'] });
  assert.deepStrictEqual(c.estadoModalidades('', null), { marcada: 'online', deshabilitadas: ['mixta'] });
});
test('presencial indica Santiago', () =>
  assert.match(c.construirMensaje({ ...ok, modalidad: 'presencial' }).cuerpo, /Presencial \(Santiago\)/));
test('WhatsApp va al número de MMJ con el mensaje codificado', () => {
  const u = c.whatsappUrl(ok);
  assert.ok(u.startsWith('https://wa.me/56995391961?text='));
  assert.match(decodeURIComponent(u), /Nombre: Ana Pérez/);
});
