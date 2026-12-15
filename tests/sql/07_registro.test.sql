-- Registro propio: registrar_barberia crea la barbería pausada con todo lo del alta manual.

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'uc@x.test'),
  ('00000000-0000-0000-0000-0000000000d1', 'ud@x.test'),
  ('00000000-0000-0000-0000-0000000000e1', 'ue@x.test');
-- Ya existe una barbería con el slug que va a querer usar el primero.
insert into barberias (slug, nombre) values ('lo-de-tito', 'Lo de Tito');

create function public.t_err(q text) returns text language plpgsql as $$
begin execute q; return null;
exception when others then return sqlerrm; end $$;
grant execute on function public.t_err(text) to anon, authenticated;

-- ---------- anon no puede registrar ----------
set role anon;
do $$
begin
  assert public.t_err($q$select public.registrar_barberia('Lo de Tito', '11 2511-4402')$q$) like 'permission denied%', 'anon registró';
end $$;
reset role;

-- ---------- sin sesión (authenticated sin sub) ----------
set role authenticated;
select set_config('request.jwt.claim.sub', '', false);
do $$
begin
  assert public.t_err($q$select public.registrar_barberia('Lo de Tito', '11 2511-4402')$q$) = 'NO_AUTORIZADO', 'sin usuario';
end $$;

-- ---------- uC se registra ----------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
do $$
begin
  assert public.t_err($q$select public.registrar_barberia('X', '11 2511-4402')$q$) = 'NOMBRE_INVALIDO', 'nombre corto';
  assert public.t_err($q$select public.registrar_barberia('Lo de Tito', '123')$q$) = 'TELEFONO_INVALIDO', 'teléfono malo';
  assert public.registrar_barberia('  Lo de Tito  ', '011 15 2511-4402') = 'lo-de-tito-2', 'slug con sufijo';
  assert public.t_err($q$select public.registrar_barberia('Otra', '11 2511-4402')$q$) = 'YA_REGISTRADO', 'segunda barbería';
end $$;
reset role;

do $$
declare b record;
begin
  select * into b from barberias where slug = 'lo-de-tito-2';
  assert b.activa = false, 'nace pausada';
  assert b.nombre = 'Lo de Tito', 'nombre sin espacios';
  assert b.whatsapp = '5491125114402', 'whatsapp normalizado';
  assert (select count(*) from miembros where barberia_id = b.id and user_id = '00000000-0000-0000-0000-0000000000c1') = 1, 'miembro';
  assert (select count(*) from barberos where barberia_id = b.id) = 1, 'un barbero';
  assert (select count(*) from servicios where barberia_id = b.id and nombre = 'Corte' and duracion_min = 30) = 1, 'servicio Corte';
  assert (select count(*) from horarios where barberia_id = b.id) = 12, 'lunes a sábado, dos franjas';
end $$;

-- Pausada: el público no la ve.
set role anon;
do $$
begin
  assert public.barberia_publica('lo-de-tito-2') is null, 'pausada no es pública';
end $$;
reset role;

-- ---------- tildes y nombres raros ----------
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
do $$
begin
  assert public.registrar_barberia('Peluquería Ñandú & Cía.', '+54 9 11 3863-9232') = 'peluqueria-nandu-cia', 'slug sin tildes';
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
do $$
begin
  assert public.registrar_barberia('¡¡ ✂ !!', '1138639232') = 'barberia', 'slug de respaldo';
end $$;
reset role;

-- El barbero no puede aprobarse solo: activa no está entre las columnas que puede cambiar.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
do $$
begin
  assert public.t_err($q$update public.barberias set activa = true where slug = 'lo-de-tito-2'$q$) like 'permission denied%', 'se autoaprobó';
end $$;
reset role;
