-- Registro propio de barberías (registro.html). El barbero crea su cuenta con Supabase Auth
-- y después llama a esta RPC, que arma todo lo que antes hacía docs/alta-barberia.sql a mano.
-- La barbería nace PAUSADA (activa = false): no aparece para los clientes hasta que el admin
-- la aprueba con docs/aprobar-barberia.sql. Mientras tanto el barbero ya puede entrar al
-- panel y cargar servicios y horarios.

create or replace function public.registrar_barberia(p_nombre text, p_whatsapp text)
returns text
language plpgsql volatile security definer set search_path = public, app as $$
declare
  v_user     uuid := auth.uid();
  v_nombre   text := btrim(coalesce(p_nombre, ''));
  v_whatsapp text;
  v_base     text;
  v_slug     text;
  v_n        int := 1;
  v_barberia uuid;
  v_barbero  uuid;
begin
  if v_user is null then raise exception 'NO_AUTORIZADO'; end if;
  -- Una cuenta, una barbería: si ya es miembro de alguna, no se crea otra.
  if exists (select 1 from miembros where user_id = v_user) then raise exception 'YA_REGISTRADO'; end if;
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 60 then raise exception 'NOMBRE_INVALIDO'; end if;
  v_whatsapp := app.normalizar_telefono(p_whatsapp, '11');
  if v_whatsapp is null then raise exception 'TELEFONO_INVALIDO'; end if;

  -- Slug a partir del nombre: sin tildes, minúsculas, números y guiones. Si ya existe,
  -- se le agrega -2, -3... Así el barbero no tiene que inventarlo.
  v_base := lower(translate(v_nombre, 'ÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛÑáàäâéèëêíìïîóòöôúùüûñ',
                                      'AAAAEEEEIIIIOOOOUUUUNaaaaeeeeiiiioooouuuun'));
  v_base := btrim(regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'), '-');
  v_base := btrim(left(v_base, 34), '-');
  if char_length(v_base) < 3 then v_base := 'barberia'; end if;
  v_slug := v_base;
  while exists (select 1 from barberias where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into barberias (slug, nombre, whatsapp, activa)
  values (v_slug, v_nombre, v_whatsapp, false)
  returning id into v_barberia;

  -- Lo mismo que el alta manual: un barbero con el nombre de la barbería, el servicio
  -- "Corte" de 30 minutos y lunes a sábado de 9 a 13 y de 16 a 20. Todo se cambia desde el panel.
  insert into barberos (barberia_id, nombre) values (v_barberia, v_nombre) returning id into v_barbero;
  insert into miembros (user_id, barberia_id) values (v_user, v_barberia);
  insert into servicios (barberia_id, nombre, duracion_min, orden) values (v_barberia, 'Corte', 30, 1);
  insert into horarios (barberia_id, barbero_id, dia_semana, desde, hasta)
  select v_barberia, v_barbero, d, f.desde, f.hasta
  from generate_series(1, 6) as d,
       (values ('09:00'::time, '13:00'::time), ('16:00'::time, '20:00'::time)) as f(desde, hasta);

  return v_slug;
end $$;
revoke execute on function public.registrar_barberia(text, text) from public;
revoke execute on function public.registrar_barberia(text, text) from anon;
grant execute on function public.registrar_barberia(text, text) to authenticated;
