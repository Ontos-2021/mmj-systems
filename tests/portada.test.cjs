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
    style: {},
    getBoundingClientRect() {
      reads++;
      return { top: 100, width: 600, height: 500 };
    }
  };
  const styles = {};
  const svg = {
    parentElement: box,
    style: styles,
    getBoundingClientRect: box.getBoundingClientRect,
    querySelectorAll: () => 'camera lens near far upper lower wrist left right tile'.split(' ')
      .map(part => ({ dataset: { part }, setAttribute() {} }))
  };
  const win = {
    scrollY: 0,
    get innerWidth() { reads++; return 1440; },
    get innerHeight() { reads++; return 900; },
    navigator: {},
    getComputedStyle() { reads++; return { height: '900px' }; },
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
    getComputedStyle: () => ({ height: '900px' }),
    matchMedia: query => query.includes('prefers-reduced-motion') ? quiet : { matches: false },
    addEventListener(type, cb) { events.set(type, cb); },
    removeEventListener(type) { events.delete(type); },
    requestAnimationFrame: cb => frames.push(cb), cancelAnimationFrame() {}
  };
  const box = (top, height) => ({
    style: {}, removeAttribute() {},
    getBoundingClientRect: () => ({ top: top - win.scrollY, height, width: 540 })
  });
  const parts = 'camera lens near far upper lower wrist left right tile'.split(' ');
  const svg = {
    ...box(100, 500), parentElement: box(100, 500),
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

// Arnés para montar la portada real con DOM y cuadros simulados. Las cajas usan
// coordenadas de documento y responden al scroll. El reloj avanza a 60 Hz y sus
// marcas coinciden con performance.now(), el de la ventana y el global. Un reloj
// por prueba; cada montaje es una ventana con su propia cola de cuadros.
const PARTES = 'camera lens near far upper lower wrist left right tile'.split(' ');

function relojDeCuadros(t) {
  let ahora = 1000;
  const colas = new Set();
  t.mock.method(performance, 'now', () => ahora);
  return {
    get ahora() { return ahora; },
    cola() {
      const pedidos = new Map();
      let id = 0, pico = 0;
      colas.add(pedidos);
      return {
        get pendientes() { return pedidos.size; },
        get pico() { return pico; },
        pedir: cb => { pedidos.set(++id, cb); pico = Math.max(pico, pedidos.size); return id; },
        cancelar: n => { pedidos.delete(n); }
      };
    },
    cuadro(hz = 60) {
      ahora += 1000 / hz;
      for (const pedidos of colas) {
        const lote = [...pedidos.values()];
        pedidos.clear();
        for (const cb of lote) cb(ahora);
      }
    }
  };
}

function nodo(extra = {}) {
  const atributos = new Map(), reglas = new Map();
  const style = {
    get cssText() { return [...reglas].map(regla => regla.join(':')).join(';'); },
    set cssText(texto) {
      reglas.clear();
      for (const regla of String(texto).split(';')) {
        const i = regla.indexOf(':');
        if (i > 0) reglas.set(regla.slice(0, i).trim(), regla.slice(i + 1).trim());
      }
    },
    setProperty: (nombre, valor) => { reglas.set(nombre, String(valor)); },
    getPropertyValue: nombre => reglas.get(nombre) ?? ''
  };
  return {
    dataset: {}, style,
    getAttribute: nombre => atributos.get(nombre) ?? null,
    setAttribute: (nombre, valor) => { atributos.set(nombre, String(valor)); },
    removeAttribute: nombre => { if (nombre === 'style') style.cssText = ''; atributos.delete(nombre); },
    toggleAttribute: (nombre, si) => { if (si) atributos.set(nombre, ''); else atributos.delete(nombre); },
    ...extra
  };
}

function montarPortada(reloj, scrollY) {
  const raf = reloj.cola(), oyentes = new Map();
  const caja = (top, height, width) => nodo({
    getBoundingClientRect: () => ({ top: top - win.scrollY, height, width })
  });
  const partes = Object.fromEntries(PARTES.map(part => [part, nodo({ dataset: { part } })]));
  const figura = caja(100, 500, 600);
  const svg = Object.assign(caja(100, 500, 600),
    { parentElement: figura, querySelectorAll: () => Object.values(partes) });
  const internos = new Map([['[data-b1-stage]', svg], ['.b1-verdict', caja(2100, 500, 600)]]);
  const b1 = nodo({ querySelector: selector => internos.get(selector) ?? null });
  const doc = {
    documentElement: nodo(),
    querySelector: selector => (selector === '[data-portada]' ? b1 : null),
    querySelectorAll: () => []
  };
  const win = {
    scrollY, innerWidth: 1440, innerHeight: 900, svh: 900, navigator: {},
    getComputedStyle: () => ({ height: `${win.svh}px` }),
    performance: { now: () => reloj.ahora },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: raf.pedir, cancelAnimationFrame: raf.cancelar,
    addEventListener: (tipo, cb) => { oyentes.set(tipo, (oyentes.get(tipo) ?? new Set()).add(cb)); },
    removeEventListener: (tipo, cb) => { oyentes.get(tipo)?.delete(cb); }
  };
  const emitir = tipo => { for (const cb of [...(oyentes.get(tipo) ?? [])]) cb({ type: tipo }); };
  portada().mount(doc, win);
  return {
    ventana: win, emitir,
    get pendientes() { return raf.pendientes; },
    get pico() { return raf.pico; },
    desplazar(y) { win.scrollY = y; emitir('scroll'); },
    // Lo que hace el navegador con position: sticky, más lo que agrega el script.
    enPantalla() {
      const px = nombre => parseFloat(figura.style.getPropertyValue(nombre));
      const libre = 100 - win.scrollY;
      const sosten = Math.min(px('--track'), Math.max(0, px('--hold') - libre));
      return libre + sosten + parseFloat(svg.style.getPropertyValue('translate').split(' ')[1]);
    },
    foto: () => ({
      figura: figura.style.cssText,
      traslado: svg.style.getPropertyValue('translate'),
      piezaX: Number(/^translate\((\S+) /.exec(partes.tile.getAttribute('transform'))?.[1]),
      brazoX: Number(/^translate\((\S+) /.exec(partes.wrist.getAttribute('transform'))?.[1]),
      estado: {
        estilo: svg.style.cssText,
        partes: Object.fromEntries(PARTES.map(parte => [parte, partes[parte].getAttribute('transform')]))
      }
    })
  };
}

test('un paso de rueda mueve la escena con el scroll y desliza la pieza en varios cuadros', t => {
  const reloj = relojDeCuadros(t);
  // Con esta geometría (la de las pruebas anteriores), a 800 px la pieza va por la
  // mitad de su tramo en X y 40 px de rueda son cerca del 2 % del recorrido.
  const escena = montarPortada(reloj, 800);
  const destino = montarPortada(reloj, 840).foto(); // la página abierta ya en el destino
  const antes = escena.foto();
  assert.ok(antes.piezaX - destino.piezaX > 5, 'configuración: el paso de rueda no mueve la pieza en X');
  assert.notEqual(antes.traslado, destino.traslado, 'configuración: el paso de rueda no mueve la escena');

  const evento = reloj.ahora;
  escena.desplazar(840);
  const cuadros = []; // sin más eventos: solo pasan cuadros
  while (escena.pendientes && cuadros.length < 60) {
    reloj.cuadro();
    cuadros.push({ ms: reloj.ahora - evento, ...escena.foto() });
  }
  assert.ok(escena.pico <= 1, `hubo ${escena.pico} cuadros pedidos a la vez`);
  assert.ok(cuadros.length > 0, 'el paso de rueda no pide ningún cuadro');
  assert.deepEqual(cuadros.map(c => c.traslado), cuadros.map(() => destino.traslado),
    'la escena se desfasa del scroll');
  const avance = cuadros.map(c => (antes.piezaX - c.piezaX) / (antes.piezaX - destino.piezaX));
  const intermedios = avance.filter(a => a > 0 && a < 1).length;
  assert.ok(intermedios >= 2, `la pieza salta de x=${antes.piezaX.toFixed(1)} a x=${destino.piezaX.toFixed(1)} ` +
    `con ${intermedios} cuadros intermedios (mínimo 2); avance por cuadro: ${avance.map(a => a.toFixed(2)).join(' ')}`);
  const vuelta = avance.findIndex((a, i) => !(a >= (avance[i - 1] ?? 0) && a <= 1));
  assert.equal(vuelta, -1, `la pieza se pasa o retrocede en el cuadro ${vuelta + 1}`);
  const ultimo = cuadros.at(-1);
  assert.deepEqual(ultimo.estado, destino.estado, 'el último cuadro no deja la pose exacta');
  // El límite anterior (150 ms) describía la rampa lineal de 80 ms, que frenaba en seco.
  // El resorte llega casi igual de rápido y usa el resto para frenar sin que se note.
  const casi = cuadros.find((c, i) => avance[i] >= .9);
  assert.ok(casi.ms <= 200, `el 90 % del paso tarda ${casi.ms.toFixed(1)} ms (máximo 200)`);
  assert.ok(ultimo.ms <= 400, `los cuadros siguen hasta los ${ultimo.ms.toFixed(1)} ms (máximo 400)`);
  assert.equal(escena.pendientes, 0, 'queda un cuadro pedido al terminar');
});

test('el scroll rápido y continuo nunca da un paso de brazo mayor que sin suavizado', t => {
  const reloj = relojDeCuadros(t);
  // 60 px por cuadro (unos 3600 px/s, rueda rápida o AvPág) durante 25 cuadros y luego quieto.
  const ys = Array.from({ length: 26 }, (_, i) => 100 + 60 * i);
  const directo = ys.map(y => montarPortada(reloj, y).foto().brazoX);
  // El peor paso de 60 px sin suavizado, empiece donde empiece (no solo en los múltiplos de 60).
  const curva = Array.from({ length: 301 }, (_, i) => montarPortada(reloj, 100 + 5 * i).foto().brazoX);
  const pasoDirecto = Math.max(...curva.slice(12).map((x, i) => Math.abs(x - curva[i])));
  assert.ok(pasoDirecto > 5, 'configuración: el scroll no mueve el brazo');
  const escena = montarPortada(reloj, ys[0]);
  const xs = [escena.foto().brazoX];
  for (const y of ys.slice(1)) { escena.desplazar(y); reloj.cuadro(); xs.push(escena.foto().brazoX); }
  for (let n = 0; escena.pendientes && n < 60; n++) { reloj.cuadro(); xs.push(escena.foto().brazoX); }
  const pasos = xs.slice(1).map((x, i) => Math.abs(x - xs[i]));
  const peor = Math.max(...pasos);
  assert.ok(peor <= pasoDirecto + 1e-6, `paso máximo del brazo ${peor.toFixed(1)} frente a ${pasoDirecto.toFixed(1)} ` +
    `sin suavizado; pasos: ${pasos.map(x => x.toFixed(0)).join(' ')}`);
  assert.equal(xs.at(-1), directo.at(-1), 'no termina en la pose exacta');
  assert.equal(escena.pendientes, 0, 'queda un cuadro pedido al terminar');
});

test('la máquina la sostiene el navegador: al desplazar, el script casi no la mueve', t => {
  const reloj = relojDeCuadros(t);
  const escena = montarPortada(reloj, 0);
  const { figura } = escena.foto();
  // Recorrido de siempre con esta geometría: de 0 a 1864 px de scroll baja 2000 px.
  const esperado = y => 100 - y + Math.min(1, y / 1864) * 2000;
  const traslado = () => parseFloat(escena.foto().traslado.split(' ')[1]);
  for (let y = 100, antes = traslado(); y <= 2400; y += 100) {
    escena.desplazar(y);
    reloj.cuadro();
    // Un cuadro tarde, el error visible es lo que mueve el script en ese paso.
    assert.ok(Math.abs(traslado() - antes) <= 10, `el script corrige ${Math.abs(traslado() - antes).toFixed(1)} px en ${y}`);
    assert.ok(Math.abs(escena.enPantalla() - esperado(y)) < .01, `fuera del recorrido en ${y}`);
    antes = traslado();
  }
  assert.equal(escena.foto().figura, figura, 'desplazar no cambia la maquetación');
});

test('con pasos de rueda irregulares el brazo no frena en seco, a 60 y a 120 Hz', t => {
  const reloj = relojDeCuadros(t);
  const pausas = [4, 11, 7, 13, 4, 12, 8, 5]; // en sesentavos de segundo
  const finales = [60, 120].map(hz => {
    const escena = montarPortada(reloj, 700);
    const xs = [escena.foto().brazoX];
    let y = 700;
    for (const pausa of pausas) {
      escena.desplazar(y += 40);
      for (let n = 0; n < pausa * hz / 60; n++) { reloj.cuadro(hz); xs.push(escena.foto().brazoX); }
    }
    const pasos = xs.slice(1).map((x, i) => xs[i] - x);
    assert.ok(pasos.every(paso => paso > 0), `el brazo se detiene entre pasos a ${hz} Hz`);
    const pasoDeRueda = (xs[0] - xs.at(-1)) / pausas.length;
    const tiron = Math.max(...pasos.slice(1).map((paso, i) => Math.abs(paso - pasos[i])));
    assert.ok(tiron < pasoDeRueda * .2, `tirón de ${tiron.toFixed(1)} a ${hz} Hz con pasos de ${pasoDeRueda.toFixed(1)}`);
    return xs.at(-1);
  });
  assert.ok(Math.abs(finales[0] - finales[1]) < 1, `la pose depende de los Hz: ${finales}`);
});

test('esconder la barra del navegador móvil no mueve la máquina ni corta el brazo', t => {
  const reloj = relojDeCuadros(t);
  const escena = montarPortada(reloj, 800);
  escena.desplazar(860);
  reloj.cuadro();
  const antes = escena.foto();
  escena.ventana.innerHeight += 56;
  escena.emitir('resize');
  assert.deepEqual(escena.foto(), antes);
  assert.equal(escena.pendientes, 1, 'el suavizado sigue con un solo cuadro pedido');
  // Un cambio real de tamaño sí vuelve a medir y muestra la pose exacta.
  escena.ventana.svh = 700;
  escena.emitir('resize');
  assert.notEqual(escena.foto().figura, antes.figura);
  while (escena.pendientes) reloj.cuadro();
  const exacta = escena.foto();
  escena.emitir('pageshow');
  assert.deepEqual(escena.foto(), exacta);
});
