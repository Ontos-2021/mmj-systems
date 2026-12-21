const assert = require('node:assert/strict');
const test = require('node:test');

function portada() {
  try {
    return require('../portada.js');
  } catch (error) {
    if (error.code === 'MODULE_NOT_FOUND' && error.message.includes("'../portada.js'")) {
      assert.fail('falta el módulo de recorrido de la portada');
    }
    throw error;
  }
}

test('el avance depende solo de la posición en un intervalo acotado', () => {
  const { progressAt } = portada();
  for (const [y, expected] of [[50, 0], [100, 0], [180, 0.25], [260, 0.5], [420, 1], [450, 1]]) {
    assert.equal(progressAt(y, 100, 420), expected);
  }
  assert.equal(progressAt(260, 420, 420), 0);
});

test('la pose es continua y se recupera al invertir el sentido del scroll', () => {
  const { poseAt } = portada();
  const stages = Array.from({ length: 1001 }, (_, i) => i / 1000);
  // El segundo parámetro de poseAt es profundidad, no el índice que entrega map.
  const down = stages.map(p => poseAt(p));
  const up = [...stages].reverse().map(p => poseAt(p)).reverse();
  for (let i = 0; i < stages.length; i++) assert.deepEqual(up[i], down[i], `vuelta en ${stages[i]}`);
  assert.ok(down[310].signal > down[130].signal, 'las señales avanzan');
  assert.ok(down[600].tile.x < down[0].tile.x, 'la pinza traslada la pieza');
  for (let i = 1; i < down.length; i++) {
    for (const part of ['elbow', 'wrist', 'tile']) {
      assert.ok(Math.hypot(down[i][part].x - down[i - 1][part].x, down[i][part].y - down[i - 1][part].y) < 2,
        `salto de ${part} en ${i / 1000}`);
    }
  }
});

test('la pieza ocupa el asiento exacto y no sigue al brazo de vuelta', () => {
  const { poseAt } = portada();
  assert.notDeepEqual(poseAt(.62).tile, { x: 444, y: 344 });
  for (const p of [.66, .75, .82, .9, 1]) assert.deepEqual(poseAt(p).tile, { x: 444, y: 344 });
  assert.ok(poseAt(1).wrist.y < poseAt(.66).wrist.y);
  assert.ok(poseAt(1).jaw > poseAt(.66).jaw);
});

test('la pinza entra por la derecha, suelta en vertical y sale sin arrastrar la pieza', () => {
  const { poseAt } = portada();
  assert.ok(poseAt(0).tile.x > 680, 'la apertura solo muestra el circuito');
  assert.ok(poseAt(1).wrist.x > 700, 'la marca queda despejada');
  const seated = poseAt(.66);
  const lifted = poseAt(.75);
  assert.equal(lifted.wrist.x, seated.wrist.x);
  assert.ok(lifted.wrist.y < seated.wrist.y);
  assert.ok(lifted.jaw > seated.jaw);
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    const { wrist, elbow, tile } = poseAt(p);
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    assert.ok(Math.abs(distance(elbow, wrist) - 178) < 1e-6, `antebrazo en ${p}`);
    assert.ok(Math.abs(distance(elbow, { x: 758, y: 198 }) - 178) < 1e-6, `brazo en ${p}`);
    if (p <= .66) {
      assert.equal(tile.x, wrist.x);
      assert.equal(tile.y, wrist.y + 74);
    }
  }
});

test('la escena permanece quieta con movimiento reducido, ahorro de datos o poca altura', () => {
  const { canMove } = portada();
  const defaults = { reduced: false, saveData: false, height: 900 };
  assert.equal(canMove(defaults), true);
  for (const overrides of [{ reduced: true }, { saveData: true }, { height: 479 }]) {
    assert.equal(canMove({ ...defaults, ...overrides }), false);
  }
  assert.equal(canMove({ ...defaults, height: 480 }), true);
});

test('las capas se separan sin saltos y dejan la marca libre al final', () => {
  const { poseAt } = portada();
  for (const span of [24, 64]) {
    const start = poseAt(0, span);
    assert.equal(start.near, span);
    assert.equal(start.far, -span / 2);
    for (let i = 0; i <= 100; i++) {
      const { near, far, signal, charge, finish } = poseAt(i / 100, span);
      assert.ok(Math.abs(near) <= span && Math.abs(far) <= span / 2);
      assert.ok(Math.abs(near + far * 2) < .001);
      assert.ok([signal, charge, finish].every(n => n >= 0 && n <= 1));
    }
    assert.equal(poseAt(.5, span).near, 0);
    assert.equal(poseAt(1, span).finish, 1);
  }
});

test('desplazar agrupa por cuadro, sin volver a medir la página', () => {
  const { mount } = portada();
  let reads = 0;
  const events = new Map();
  const frames = [];
  const box = {
    getBoundingClientRect() {
      reads++;
      return { top: 100, width: 600, height: 500 };
    }
  };
  const styles = {};
  const svg = {
    parentElement: box,
    style: styles,
    querySelectorAll: () => 'camera lens near far upper lower wrist left right tile'.split(' ')
      .map(part => ({ dataset: { part }, setAttribute() {} }))
  };
  const win = {
    scrollY: 0,
    get innerWidth() { reads++; return 1440; },
    get innerHeight() { reads++; return 900; },
    navigator: {},
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: cb => frames.push(cb),
    cancelAnimationFrame() {},
    addEventListener(type, cb, options) { events.set(type, { cb, options }); }
  };
  const verdict = { getBoundingClientRect: () => ({ top: 2100, width: 600, height: 500 }) };
  const root = { querySelector: selector => selector === '[data-b1-stage]' ? svg : verdict };
  mount({
    querySelector: () => root,
    documentElement: { toggleAttribute() {} },
    querySelectorAll: () => [{ ...box, style: { setProperty() {} } }]
  }, win);
  const initial = styles.cssText;
  const scroll = events.get('scroll');
  assert.equal(scroll.options.passive, true);
  reads = 0;
  win.scrollY = 100;
  scroll.cb();
  win.scrollY = 500;
  scroll.cb();
  assert.equal(frames.length, 1);
  frames[0]();
  assert.notEqual(styles.cssText, initial);
  assert.equal(reads, 0);
});

test('las cuatro fotos siguen la ventana en ambos sentidos aun después del encastre', () => {
  const { mount } = portada();
  const events = new Map();
  const frames = [];
  const quiet = { matches: false, addEventListener(_, cb) { this.change = cb; } };
  const win = {
    innerWidth: 1440, innerHeight: 900, scrollY: 0, navigator: {},
    matchMedia: query => query.includes('prefers-reduced-motion') ? quiet : { matches: false },
    addEventListener(type, cb) { events.set(type, cb); },
    removeEventListener(type) { events.delete(type); },
    requestAnimationFrame: cb => frames.push(cb), cancelAnimationFrame() {}
  };
  const box = (top, height) => ({
    getBoundingClientRect: () => ({ top: top - win.scrollY, height, width: 540 })
  });
  const parts = 'camera lens near far upper lower wrist left right tile'.split(' ');
  const svg = {
    parentElement: box(100, 500), style: {}, removeAttribute() {},
    querySelectorAll: () => parts.map(part => ({
      dataset: { part }, setAttribute() {}, removeAttribute() {}
    }))
  };
  const root = { querySelector: s => s === '[data-b1-stage]' ? svg : box(2100, 500) };
  const photos = [300, 450, 450, 540].map((height, i) => ({
    ...box(3600 + i * 1800, height),
    style: { setProperty(name, value) { this[name] = value; } }
  }));
  const html = { toggleAttribute(name, enabled) { this[name] = enabled; } };
  mount({
    documentElement: html, querySelector: () => root,
    querySelectorAll: s => s === '[data-depth-photo]' ? photos : []
  }, win);
  assert.equal(html['data-depth-motion'], true, 'activar el recorte original');
  for (const direction of [1, -1]) {
    for (const photo of direction === 1 ? photos : [...photos].reverse()) {
      const { top, height } = photo.getBoundingClientRect();
      const start = win.scrollY + top - win.innerHeight;
      for (const delta of [-.25, 0, .25]) {
        const offset = delta * direction;
        win.scrollY = start + (.5 + offset) * (win.innerHeight + height);
        events.get('scroll')();
        frames.shift()();
        assert.equal(Number(photo.style['--photo-offset']), offset || 0);
      }
    }
  }
  quiet.matches = true;
  quiet.change();
  assert.equal(html['data-depth-motion'], false, 'volver al encuadre estático');
  quiet.matches = false;
  quiet.change();
  assert.equal(html['data-depth-motion'], true);
  assert.equal(Number(photos[0].style['--photo-offset']), -.25);
});

test('sin escenario de portada no se toca el navegador', () => {
  const { mount } = portada();
  const doc = { querySelector: () => null };
  const win = new Proxy({}, { get() { assert.fail('la página ajena no se debe tocar'); } });
  assert.doesNotThrow(() => mount(doc, win));
});
