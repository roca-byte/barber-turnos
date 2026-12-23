# Turnos para Barberías

App para que una barbería **reciba reservas de turnos por internet**. El cliente entra al link
de la barbería, elige servicio, día y horario, y listo: **no tiene que crear una cuenta**. El
barbero ve y maneja su agenda desde un panel propio.

[Video: cómo reserva el cliente (1 min)](docs/video/cliente-reserva.mp4) · [Video: el panel del barbero (3 min)](docs/video/panel-barbero.mp4) · [Guía de uso](docs/GUIA.md)

<p align="center"><img src="docs/img/demo.gif" alt="Un cliente reserva y el barbero lo ve en su agenda" width="280"></p>

## Para qué sirve

Reemplaza los turnos por WhatsApp o por teléfono. La barbería comparte su link y el cliente
reserva solo, a cualquier hora, viendo únicamente los horarios libres. Así se evitan los
turnos superpuestos y los mensajes de ida y vuelta.

## Cómo se usa

**El cliente**

1. Entra al link de la barbería.
2. Elige el servicio, el día y el horario, y escribe su nombre y su WhatsApp.
3. Recibe un link para ver su turno o cancelarlo si no puede ir.

**El barbero**

1. Se registra solo en `registro.html` (su barbería queda pausada hasta que se aprueba) y entra al panel con su email y contraseña (se instala en el celular como una app).
2. Ve la agenda del día y marca cada turno como Atendido, No vino o Cancelado.
3. Carga turnos a mano, bloquea horarios y ve qué clientes faltan seguido.
4. Arma sus servicios (duración y precio) y su horario semanal, y comparte su link o un QR
   impreso para el mostrador.

Cada barbería tiene su propio link y solo ve sus turnos. El paso a paso con capturas, para el
barbero, el cliente y el administrador, está en la [guía de uso](docs/GUIA.md).

## Direcciones

- **Para barberos (presentación y contacto):** https://roca-byte.github.io/barber-turnos/barberos.html.
  La dirección pelada (sin `?b=` ni `?t=`) lleva acá.
- **Demo:** https://roca-byte.github.io/barber-turnos/demo.html, una barbería de prueba para ver
  cómo reserva un cliente. No usa la base: los turnos quedan solo en ese navegador.
- **Cliente:** `https://roca-byte.github.io/barber-turnos/index.html?b=<slug>`, donde `<slug>`
  es el nombre corto de la barbería (por ejemplo, `lo-de-tito`).
- **Panel del barbero:** https://roca-byte.github.io/barber-turnos/panel.html

## Tus datos

- El cliente deja solo su nombre y su WhatsApp: no crea cuenta ni contraseña.
- Los turnos se guardan en una base de datos (Supabase) donde **cada barbería ve solo lo
  suyo**. Esa regla la hace cumplir la base de datos, no solo la pantalla.

## Hecha con

HTML, CSS y JavaScript puros, sin frameworks ni build. La base de datos es Supabase (Postgres
con RLS y funciones). Cómo trabajar en el código y correr las pruebas: [DESARROLLO.md](DESARROLLO.md).

## Licencia

© 2026 Maximiliano Roca. [GNU AGPL-3.0 o posterior](LICENSE).

Podés usar, estudiar, cambiar y compartir el código. Si lo ofrecés como servicio por internet
(aunque sea modificado), tenés que publicar el código completo de tu versión bajo la misma
licencia. Por eso cada pantalla tiene un link "Código fuente".

Las librerías de `vendor/` mantienen su propia licencia (MIT):
[supabase-js](https://github.com/supabase/supabase-js) y
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator).

---

Más proyectos en [github.com/roca-byte](https://github.com/roca-byte)
