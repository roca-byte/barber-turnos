-- Aprobar barberías que se registraron solas (registro.html). Nacen pausadas (activa = false)
-- y no aparecen para los clientes hasta que se aprueban acá. Se pega en el SQL Editor de
-- Supabase.

-- 1. Ver las pendientes, la más nueva arriba, con el email y el WhatsApp para contactarlas.
select b.slug, b.nombre, b.whatsapp, u.email, b.creado
from barberias b
join miembros m on m.barberia_id = b.id
join auth.users u on u.id = m.user_id
where not b.activa
order by b.creado desc;

-- 2. Aprobar una: cambiá el slug y corré solo esta línea.
-- update barberias set activa = true where slug = 'nombre-de-la-barberia';

-- Para rechazarla, dejala pausada (no hagas nada) o borrá el usuario en
-- Authentication -> Users. Su link público para clientes es:
-- https://roca-byte.github.io/barber-turnos/index.html?b=<slug>
