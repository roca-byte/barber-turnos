# barber-turnos

Reserva de turnos online para barberías. Cada barbería tiene su link
(`index.html?b=<slug>`): el cliente elige servicio, día y horario, y recibe un link para
ver o cancelar su turno. El barbero maneja la agenda desde `panel.html`.

Frontend en HTML, CSS y JavaScript puro (sin frameworks ni build) y backend en
Supabase (Postgres con RLS y funciones). Sin cuentas para el cliente.

## Direcciones

- **Para barberos (presentación y contacto):** https://roca-byte.github.io/barber-turnos/barberos.html.
  La dirección pelada (sin `?b=` ni `?t=`) lleva acá.
- **Demo:** https://roca-byte.github.io/barber-turnos/demo.html, una barbería de prueba para ver
  cómo reserva un cliente. No usa la base: los turnos quedan solo en ese navegador.
- **Cliente:** `https://roca-byte.github.io/barber-turnos/index.html?b=<slug>`, donde `<slug>`
  es el nombre corto de la barbería (por ejemplo, `lo-de-tito`).
- **Panel del barbero:** https://roca-byte.github.io/barber-turnos/panel.html

<p align="center"><img src="docs/img/demo.gif" alt="Un cliente reserva y el barbero lo ve en su agenda" width="280"></p>

Videos de 1 y casi 3 minutos: [cómo reserva el cliente](docs/video/cliente-reserva.mp4) y
[el panel del barbero](docs/video/panel-barbero.mp4).

## Documentación

- [`docs/GUIA.md`](docs/GUIA.md): guía de uso con capturas para el barbero y para el cliente,
  más la parte del administrador (alta de barberías, publicar en GitHub Pages, qué hacer si
  Supabase pausa el proyecto).
- [`DESARROLLO.md`](DESARROLLO.md): cómo trabajar en el código y correr las pruebas.
- Diseño completo: `docs/superpowers/specs/2026-11-22-barber-turnos-design.md`.

## Licencia

[GNU AGPL-3.0 o posterior](LICENSE). Podés usar, estudiar, cambiar y compartir el código;
si lo ofrecés como servicio por internet (aunque sea modificado), tenés que publicar el
código completo de tu versión bajo la misma licencia. Por eso cada pantalla tiene un link
"Código fuente".

Las librerías de `vendor/` mantienen su propia licencia (MIT):
[supabase-js](https://github.com/supabase/supabase-js) y
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator).
