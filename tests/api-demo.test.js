// Reglas de la Api falsa de la demo (js/api-demo.js), sin navegador.
const test = require('node:test');
const assert = require('node:assert');

global.Fechas = require('../js/fechas.js');
const guardado = {};
global.localStorage = { getItem: (k) => guardado[k] || null, setItem: (k, v) => { guardado[k] = v; } };
const Api = require('../js/api-demo.js');

// Martes 1/12/2026 08:00 en Buenos Aires.
const AHORA = Date.parse('2026-12-01T08:00:00-03:00');
Date.now = () => AHORA;

test('la barbería de prueba existe solo con su slug', async () => {
  const b = await Api.barberia('el-molino');
  assert.equal(b.nombre, 'Barbería El Molino');
  assert.equal(b.whatsapp, '');
  assert.equal(await Api.barberia('otra'), null);
  await assert.rejects(Api.dias('otra', 's1'), (e) => e.codigo === 'BARBERIA_NO_EXISTE');
});

test('días: de hoy a una semana, sin domingo', async () => {
  const dias = await Api.dias('el-molino', 's1');
  assert.equal(dias[0], '2026-12-01');
  assert.ok(!dias.includes('2026-12-06'));
  assert.ok(dias.every((d) => d <= '2026-12-08'));
});

test('horarios: en la franja, con parte ocupada y nada antes de la anticipación', async () => {
  const hs = await Api.horarios('el-molino', 's1', '2026-12-02');
  const todos = 16; // 9-13 y 16-20, cada 30 min, para un corte de 30
  assert.ok(hs.length > 3 && hs.length < todos, 'libres: ' + hs.length);
  assert.ok(hs.every((h) => { const x = Fechas.hora(h, 'America/Argentina/Buenos_Aires'); return x >= '09:00' && x <= '19:30'; }));
  assert.deepEqual(await Api.horarios('el-molino', 's1', '2026-12-02'), hs, 'no cambia al volver a pedir');
  assert.deepEqual(await Api.horarios('el-molino', 's1', '2026-12-06'), []);
});

test('reservar, ver y cancelar un turno de prueba', async () => {
  const [inicio] = await Api.horarios('el-molino', 's2', '2026-12-03');
  const token = await Api.reservar('el-molino', 's2', inicio, 'Franco', '5491155550188');
  assert.match(token, /^[0-9a-f]{64}$/);
  assert.ok(!(await Api.horarios('el-molino', 's2', '2026-12-03')).includes(inicio), 'el horario se ocupa');
  await assert.rejects(Api.reservar('el-molino', 's2', inicio, 'Otro', '5491155550199'), (e) => e.codigo === 'HORARIO_NO_DISPONIBLE');
  let t = await Api.verTurno(token);
  assert.equal(t.estado, 'confirmado');
  assert.equal(t.servicio, 'Corte y barba');
  assert.equal(t.puede_cancelar, true);
  await Api.cancelarTurno(token);
  t = await Api.verTurno(token);
  assert.equal(t.estado, 'cancelado');
  assert.ok((await Api.horarios('el-molino', 's2', '2026-12-03')).includes(inicio), 'cancelado, se libera');
  assert.equal(await Api.verTurno('x'.repeat(64)), null);
  await assert.rejects(Api.cancelarTurno('nada'), (e) => e.codigo === 'TURNO_NO_EXISTE');
});
