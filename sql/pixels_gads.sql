-- يسمح بمنصة جديدة (gads = جوجل أدز) في جدول البكسلات لو فيه قيد check على عمود platform.
-- آمن لو اتشغّل أكتر من مرة.
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_class t on t.oid = con.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'store_pixels' and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%platform%'
  loop
    execute format('alter table public.store_pixels drop constraint %I', c.conname);
  end loop;
end $$;
