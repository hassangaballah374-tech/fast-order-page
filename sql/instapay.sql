-- إضافة انستا باي كوسيلة دفع (تحويل يدوي بيأكده التاجر) في جدول بوابات الدفع.
-- بيشيل أي قيد check قديم على عمود provider (كان بيسمح بـ paymob و fawry بس) وبيحط قيد جديد فيه instapay.
-- آمن لو اتشغّل أكتر من مرة.
do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_class t on t.oid = con.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'store_payment_gateways' and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%provider%'
  loop
    execute format('alter table public.store_payment_gateways drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.store_payment_gateways
  add constraint store_payment_gateways_provider_check check (provider in ('paymob', 'fawry', 'instapay'));
