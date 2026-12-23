// Prueba de punta a punta de la demo (demo.html) y de la página para barberos (barberos.html).
//   node tests/e2e-demo.js [carpeta-de-capturas]
// La demo no usa Supabase: se verifica que no salga NINGÚN pedido fuera del servidor local.
// Reloj fijo en el martes 1/12/2026 08:00 de Buenos Aires, navegador en Asia/Tokyo.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { PREFIJO, AHORA, servidor, verificador } = require('./e2e-util');

const V = verificador();
const ok = V.ok;
const CAPTURAS = process.argv[2];

async function nuevaPagina(browser, base, opciones = {}) {
  const ctx = await browser.newContext({
    viewport: opciones.viewport || { width: 390, height: 844 }, isMobile: !opciones.viewport, hasTouch: true,
    timezoneId: 'Asia/Tokyo', locale: 'es-AR', serviceWorkers: 'block', acceptDownloads: true
  });
  await ctx.clock.install({ time: AHORA });
  const page = await ctx.newPage();
  page.errores = [];
  page.afuera = [];
  page.on('pageerror', (e) => page.errores.push(e.message));
  // Todo lo que no sea el servidor local se corta y se anota.
  await ctx.route('**/*', (r) => {
    if (r.request().url().startsWith(base)) return r.continue();
    page.afuera.push(r.request().url());
    return r.abort();
  });
  return page;
}

async function foto(page, nombre, fullPage) {
  if (!CAPTURAS) return;
  fs.mkdirSync(CAPTURAS, { recursive: true });
  await page.screenshot({ path: path.join(CAPTURAS, nombre + '.png'), fullPage: !!fullPage });
}

(async () => {
  const srv = await servidor();
  const ORIGEN = `http://127.0.0.1:${srv.address().port}`;
  const BASE = ORIGEN + PREFIJO;
  const browser = await chromium.launch();
  const vista = (p) => p.textContent('#vista');

  // ════ Demo: reserva completa ════
  console.log('Demo: reserva completa');
  let page = await nuevaPagina(browser, ORIGEN);
  await page.goto(BASE + 'demo.html');
  await page.waitForSelector('[data-servicio="s1"]');
  let t = await vista(page);
  ok(t.includes('Barbería El Molino') && t.includes('Corte y barba'), 'sin ?b= abre la barbería de prueba con sus servicios');
  ok((await page.textContent('.aviso-demo')).includes('Esto es una demo'), 'avisa que es una demo');
  ok(await page.locator('#vista a[href^="https://wa.me/"]').count() === 0, 'la barbería de prueba no tiene botón de WhatsApp');
  await foto(page, 'demo-1-servicios');

  await page.click('[data-servicio="s2"]');
  await page.waitForSelector('[data-dia]');
  const dias = await page.$$eval('[data-dia]', (bs) => bs.map((b) => b.dataset.dia));
  ok(dias[0] === '2026-12-01' && !dias.includes('2026-12-06'), 'ofrece desde hoy y saltea el domingo: ' + dias.join(', '));
  await page.click('[data-dia="2026-12-01"]');
  await page.waitForSelector('[data-hora]');
  const horas = await page.$$eval('[data-hora]', (bs) => bs.map((b) => b.textContent.trim()));
  ok(horas.length >= 3 && horas.length < 15, 'muestra algunos horarios libres y otros ocupados (' + horas.length + ')');
  ok(horas.every((h) => h >= '09:00' && h <= '19:15'), 'los horarios están en la zona de la barbería, no en la de Tokyo: ' + horas.join(' '));
  await foto(page, 'demo-2-horarios');
  const elegido = await page.getAttribute('[data-hora]', 'data-hora');
  await page.click('[data-hora="' + elegido + '"]');
  await page.fill('#nombre', 'Franco Delgado');
  await page.fill('#telefono', '11 5555-0188');
  await page.click('#btn-reservar');
  await page.waitForSelector('#btn-calendario');
  t = await vista(page);
  ok(t.includes('¡Listo, Franco Delgado!'), 'confirma la reserva');
  const link = await page.getAttribute('.enlace a', 'href');
  ok(link.startsWith(BASE + 'demo.html?t='), 'el link del turno sigue en la demo: ' + link);
  await foto(page, 'demo-3-confirmacion');

  // El horario reservado ya no se ofrece.
  await page.goto(BASE + 'demo.html');
  await page.click('[data-servicio="s2"]');
  await page.click('[data-dia="2026-12-01"]');
  await page.waitForSelector('[data-hora]');
  ok(await page.locator('[data-hora="' + elegido + '"]').count() === 0, 'el horario reservado deja de aparecer');

  // Ver y cancelar desde el link.
  await page.goto(link);
  await page.waitForSelector('#btn-cancelar');
  t = await vista(page);
  ok(t.includes('Confirmado') && t.includes('Corte y barba') && t.includes('Franco Delgado'), 'el link muestra el turno confirmado');
  await page.click('#btn-cancelar');
  await page.click('#btn-cancelar-si');
  await page.waitForFunction(() => document.getElementById('vista').textContent.includes('Cancelado'));
  ok(true, 'el turno de prueba se puede cancelar');
  await page.goto(BASE + 'demo.html?t=' + 'b'.repeat(64));
  await page.waitForFunction(() => document.getElementById('vista').textContent.includes('No encontramos este turno'));
  ok(true, 'token desconocido: "No encontramos este turno"');
  ok(page.afuera.length === 0, 'la demo no hizo ningún pedido fuera del sitio: ' + page.afuera.join(', '));
  ok(page.errores.length === 0, 'sin errores de JavaScript: ' + page.errores.join(' | '));
  await page.context().close();

  // ════ Página para barberos ════
  console.log('Página para barberos');
  page = await nuevaPagina(browser, ORIGEN);
  await page.goto(BASE + 'barberos.html');
  ok((await page.textContent('h1')).includes('Tus clientes sacan turno solos'), 'tiene el título');
  ok(await page.locator('a[data-whatsapp]:visible').count() === 0, 'sin número cargado, los botones de WhatsApp no se muestran');
  ok(await page.locator('a[href="./demo.html"]').count() === 1 && await page.locator('a[href="./registro.html"]').count() === 1, 'enlaza a la demo y al registro');
  ok(await page.locator('a[href="https://github.com/roca-byte/barber-turnos"]').count() === 1, 'tiene el link al código fuente (AGPL)');
  const rotas = [];
  for (const src of await page.$$eval('img', (is) => is.map((i) => i.getAttribute('src')))) {
    const r = await page.request.get(new URL(src, page.url()).href);
    if (!r.ok()) rotas.push(src);
  }
  for (const href of ['./docs/video/cliente-reserva.mp4', './docs/video/panel-barbero.mp4', './registro.html', './demo.html']) {
    const r = await page.request.get(new URL(href, page.url()).href);
    if (!r.ok()) rotas.push(href);
  }
  ok(rotas.length === 0, 'imágenes, videos y páginas enlazadas existen: ' + rotas.join(', '));
  await foto(page, 'barberos-celu', true);
  await page.click('text=Probar la demo');
  await page.waitForSelector('[data-servicio="s1"]');
  ok(page.url().endsWith('/demo.html'), '"Probar la demo" abre la demo');
  ok(page.afuera.length === 0, 'sin pedidos fuera del sitio: ' + page.afuera.join(', '));
  ok(page.errores.length === 0, 'sin errores de JavaScript: ' + page.errores.join(' | '));
  await page.context().close();

  // Con número: los botones arman el link de WhatsApp con el mensaje.
  page = await nuevaPagina(browser, ORIGEN);
  await page.route('**/barberos.html', async (r) => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'barberos.html'), 'utf8').replace("var WHATSAPP = '';", "var WHATSAPP = '+54 9 11 5555-0100';");
    r.fulfill({ contentType: 'text/html', body: html });
  });
  await page.goto(BASE + 'barberos.html');
  const hrefs = await page.$$eval('a[data-whatsapp]', (as) => as.map((a) => a.href));
  ok(hrefs.length === 2 && hrefs.every((h) => h.startsWith('https://wa.me/5491155550100?text=Hola')), 'con número, los dos botones van a wa.me con el mensaje');
  await page.context().close();

  page = await nuevaPagina(browser, ORIGEN, { viewport: { width: 1280, height: 800 } });
  await page.goto(BASE + 'barberos.html');
  await foto(page, 'barberos-compu', true);
  await page.context().close();

  // ════ Dirección pelada ════
  page = await nuevaPagina(browser, ORIGEN);
  await page.goto(BASE);
  await page.waitForURL(/\/barberos\.html$/);
  ok(true, 'la dirección sin parámetros lleva a barberos.html');
  await page.context().close();

  await browser.close();
  srv.close();
  console.log(V.fallas ? `\n${V.fallas} falla(s)` : '\nTodo bien');
  process.exit(V.fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
