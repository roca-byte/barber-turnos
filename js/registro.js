// registro.js — el barbero registra su barbería solo (registro.html). Crea la cuenta con
// Supabase Auth y después llama a registrar_barberia, que deja la barbería PAUSADA hasta que
// el admin la apruebe. Los datos de la barbería viajan también en la metadata del usuario:
// si el proyecto pide confirmar el email, el signUp no devuelve sesión y el panel termina el
// registro la primera vez que el barbero entra (Panel.iniciar).
const Registro = (() => {
  const vista = () => document.getElementById('vista');
  const esc = Html.esc;
  const aviso = (msg) => (msg ? `<p class="error" role="alert">${esc(msg)}</p>` : '');
  const PANEL = './panel.html';

  function pantallaForm(msg, d) {
    d = d || {};
    vista().innerHTML = `<h1>Registrá tu barbería</h1>
      <p class="sub">Gratis durante la prueba. Tus clientes van a reservar solos desde un link, sin crear cuenta.</p>
      ${aviso(msg)}
      <form id="form-registro" class="tarjeta" novalidate>
        <div class="campo"><label for="nombre">Nombre de la barbería</label>
          <input id="nombre" type="text" autocomplete="organization" maxlength="60" value="${esc(d.nombre || '')}" required>
          <small>Así lo van a ver tus clientes.</small></div>
        <div class="campo"><label for="whatsapp">WhatsApp de la barbería</label>
          <input id="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="11 2345-6789" value="${esc(d.whatsapp || '')}" required></div>
        <div class="campo"><label for="email">Tu email</label>
          <input id="email" type="email" inputmode="email" autocomplete="username" value="${esc(d.email || '')}" required>
          <small>Con este email vas a entrar a tu panel.</small></div>
        <div class="campo"><label for="clave">Contraseña</label>
          <input id="clave" type="password" autocomplete="new-password" minlength="8" required>
          <small>Al menos 8 caracteres.</small></div>
        <button class="boton" id="btn-registrar" type="submit">Registrar mi barbería</button>
      </form>
      <p class="sub">¿Ya tenés cuenta? <a href="${PANEL}">Entrá a tu panel</a>.</p>`;
  }

  function pantallaListo() {
    vista().innerHTML = `<h1>¡Listo!</h1>
      <div class="tarjeta">
        <p>Tu barbería quedó registrada. La revisamos y te avisamos por WhatsApp cuando esté activa; hasta entonces no aparece para tus clientes.</p>
        <p>Mientras tanto ya podés entrar a tu panel y cargar tus servicios, tus precios y tu horario.</p>
        <a class="boton" href="${PANEL}">Ir a mi panel</a>
      </div>`;
  }

  function pantallaConfirmar(email) {
    vista().innerHTML = `<h1>Revisá tu email</h1>
      <div class="tarjeta">
        <p>Te mandamos un mail a <strong>${esc(email)}</strong> para confirmar tu cuenta.</p>
        <p>Cuando lo confirmes, entrá a tu panel con tu email y tu contraseña: ahí termina el registro.</p>
        <a class="boton secundario" href="${PANEL}">Ir a mi panel</a>
      </div>`;
  }

  // Los errores de Supabase Auth llegan en inglés: se traducen por su texto.
  function mensajeAuth(err) {
    const m = (err && err.message) || '';
    if (/already registered|already exists/i.test(m)) return 'Ya hay una cuenta con ese email. Entrá a tu panel.';
    if (/password/i.test(m)) return 'La contraseña tiene que tener al menos 8 caracteres.';
    if (/invalid.*email|email.*invalid/i.test(m)) return 'Revisá el email: no parece válido.';
    if (/rate limit|too many/i.test(m)) return 'Hubo muchos registros seguidos. Probá en un rato.';
    if (/signups? not allowed|disabled/i.test(m)) return 'El registro está cerrado por ahora.';
    return 'No pudimos registrarte. Revisá tu conexión y probá de nuevo.';
  }

  let enviando = false;
  async function enviar(e) {
    e.preventDefault();
    if (enviando) return;
    const d = {
      nombre: document.getElementById('nombre').value.trim(),
      whatsapp: document.getElementById('whatsapp').value.trim(),
      email: document.getElementById('email').value.trim(),
      clave: document.getElementById('clave').value
    };
    if (d.nombre.length < 2) return pantallaForm('Escribí el nombre de la barbería.', d);
    const wa = Telefono.normalizar(d.whatsapp, '11');
    if (!wa) return pantallaForm(Html.mensajeError('TELEFONO_INVALIDO'), d);
    if (!/^\S+@\S+\.\S+$/.test(d.email)) return pantallaForm('Revisá el email: no parece válido.', d);
    if (d.clave.length < 8) return pantallaForm('La contraseña tiene que tener al menos 8 caracteres.', d);

    enviando = true;
    document.getElementById('btn-registrar').disabled = true;
    let cuenta;
    try {
      cuenta = await Api.registrarse(d.email, d.clave, d.nombre, wa);
    } catch (err) {
      enviando = false;
      return pantallaForm(mensajeAuth(err), d);
    }
    if (!cuenta.session) { enviando = false; return pantallaConfirmar(d.email); }
    try {
      await Api.registrarBarberia(d.nombre, wa);
    } catch (err) {
      enviando = false;
      // La cuenta ya existe: el panel reintenta el registro con la metadata al entrar.
      if (err.codigo === 'YA_REGISTRADO') return pantallaListo();
      return pantallaForm(Html.mensajeError(err.codigo) + ' Tu cuenta quedó creada: entrá a tu panel para terminar.', d);
    }
    enviando = false;
    pantallaListo();
  }

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'form-registro') enviar(e);
  });
  pantallaForm();
  return { pantallaForm };
})();
