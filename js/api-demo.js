// api-demo.js — Api FALSA para demo.html: la "Barbería El Molino" de prueba, sin Supabase.
// Tiene las mismas funciones públicas que js/api.js (las que usa reserva.js), pero todo vive
// en el navegador: los turnos que reserva quien prueba la demo se guardan en su localStorage
// (para que el link del turno ande) y nunca salen del celular. No hay red ni base.
// Los horarios usan el reloj real: la demo siempre muestra los próximos días.
// Parte de la agenda aparece ocupada (de forma fija por horario) para que se vea como una
// barbería real y no como una grilla vacía.
const Api = (() => {
  const ZONA = 'America/Argentina/Buenos_Aires';
  const CLAVE = 'bt-demo';
  const SLUG = 'el-molino';
  const AJUSTES = { dias_adelante: 7, anticipacion_min: 30, paso_min: 30, cancelacion_horas: 2 };
  // Lunes (1) a sábado (6), de 9 a 13 y de 16 a 20. Domingo cerrado.
  const FRANJAS = [['09:00', '13:00'], ['16:00', '20:00']];

  const BARBERIA = {
    id: 'demo', slug: SLUG, nombre: 'Barbería El Molino',
    direccion: 'Barbería de prueba: los turnos no son reales',
    whatsapp: '', // sin número: la demo no tiene que mandar a nadie a un WhatsApp inventado
    zona_horaria: ZONA, codigo_area: '11',
    servicios: [
      { id: 's1', nombre: 'Corte', duracion_min: 30, precio: 8000 },
      { id: 's2', nombre: 'Corte y barba', duracion_min: 45, precio: 12000 },
      { id: 's3', nombre: 'Barba', duracion_min: 20, precio: 5000 },
      { id: 's4', nombre: 'Corte infantil', duracion_min: 30, precio: 6500 }
    ]
  };

  const ahora = () => Date.now();
  const servicio = (id) => BARBERIA.servicios.find((s) => s.id === id);

  function error(codigo) {
    const e = new Error(codigo);
    e.codigo = codigo;
    return e;
  }

  // ---------- Turnos de quien prueba (localStorage) ----------
  function leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { return []; }
  }
  function guardar(lista) {
    // Solo se guardan los de los últimos 14 días: la demo no acumula basura.
    const corte = ahora() - 14 * 86400000;
    try { localStorage.setItem(CLAVE, JSON.stringify(lista.filter((t) => Date.parse(t.inicio) > corte))); } catch (e) { /* sin storage: anda igual */ }
  }

  // ---------- Agenda ----------
  // Ocupado "de mentira": mismo resultado siempre para el mismo horario (no cambia al recargar).
  function ocupadoFijo(ms) {
    let h = 7;
    for (const c of String(ms / 60000)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.abs(h) % 100 < 35;
  }

  function diaSemana(fecha) {
    return new Date(fecha + 'T00:00:00Z').getUTCDay();
  }

  function horariosLibres(servId, fecha) {
    const s = servicio(servId);
    if (!s) throw error('SERVICIO_NO_EXISTE');
    if (diaSemana(fecha) === 0) return [];
    const dur = s.duracion_min * 60000;
    const paso = AJUSTES.paso_min * 60000;
    const desdeMin = ahora() + AJUSTES.anticipacion_min * 60000;
    const mios = leer().filter((t) => t.estado === 'confirmado').map((t) => [Date.parse(t.inicio), Date.parse(t.fin)]);
    const salida = [];
    FRANJAS.forEach(([desde, hasta]) => {
      const fin = Date.parse(Fechas.instante(fecha, hasta, ZONA));
      for (let m = Date.parse(Fechas.instante(fecha, desde, ZONA)); m + dur <= fin; m += paso) {
        if (m < desdeMin) continue;
        // Un turno largo pisa la grilla siguiente: se revisan todos los pasos que ocupa.
        let pisa = false;
        for (let x = m; x < m + dur; x += paso) if (ocupadoFijo(x)) pisa = true;
        if (pisa || mios.some(([a, b]) => m < b && m + dur > a)) continue;
        salida.push(new Date(m).toISOString());
      }
    });
    return salida;
  }

  function diasLibres(servId) {
    const hoy = Fechas.hoy(ZONA);
    const dias = [];
    for (let i = 0; i <= AJUSTES.dias_adelante; i++) {
      const f = Fechas.sumarDias(hoy, i);
      if (horariosLibres(servId, f).length) dias.push(f);
    }
    return dias;
  }

  function nuevoToken() {
    const b = new Uint8Array(32);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b);
    else b.forEach((_, i) => { b[i] = Math.random() * 256; });
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }

  // ---------- Lo que usa reserva.js ----------
  const res = (valor) => Promise.resolve(valor);
  const conSlug = (slug, f) => (slug === SLUG ? f() : Promise.reject(error('BARBERIA_NO_EXISTE')));

  const barberia = (slug) => res(slug === SLUG ? JSON.parse(JSON.stringify(BARBERIA)) : null);
  const dias = (slug, servId) => conSlug(slug, () => res(diasLibres(servId)));
  const horarios = (slug, servId, fecha) => conSlug(slug, () => res(horariosLibres(servId, fecha)));

  function reservar(slug, servId, inicio, nombre, telefono) {
    return conSlug(slug, () => {
      if (!horariosLibres(servId, Fechas.fecha(inicio, ZONA)).includes(inicio)) return Promise.reject(error('HORARIO_NO_DISPONIBLE'));
      const lista = leer();
      const token = nuevoToken();
      const s = servicio(servId);
      lista.push({ token, servicio: s.nombre, inicio, fin: new Date(Date.parse(inicio) + s.duracion_min * 60000).toISOString(),
        nombre: String(nombre).slice(0, 60), telefono, estado: 'confirmado' });
      guardar(lista);
      return res(token);
    });
  }

  function verTurno(token) {
    const t = leer().find((x) => x.token === token);
    if (!t) return res(null);
    const limite = Date.parse(t.inicio) - AJUSTES.cancelacion_horas * 3600000;
    return res({
      estado: t.estado, cliente_nombre: t.nombre, inicio: t.inicio, servicio: t.servicio,
      puede_cancelar: t.estado === 'confirmado' && ahora() < limite,
      barberia: { nombre: BARBERIA.nombre, direccion: BARBERIA.direccion, whatsapp: BARBERIA.whatsapp, zona_horaria: ZONA }
    });
  }

  function cancelarTurno(token) {
    const lista = leer();
    const t = lista.find((x) => x.token === token);
    if (!t) return Promise.reject(error('TURNO_NO_EXISTE'));
    t.estado = 'cancelado';
    guardar(lista);
    return res(null);
  }

  return {
    barberia, dias, horarios, reservar, verTurno, cancelarTurno,
    modoPublico: () => {},
    // reserva.js lo usa para arrancar sin ?b= y para que el link del turno siga en demo.html.
    demo: { slug: SLUG, pagina: 'demo.html' }
  };
})();

if (typeof module !== 'undefined') module.exports = Api;
