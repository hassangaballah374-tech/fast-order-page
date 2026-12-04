-- بوابات الدفع الأونلاين (Paymob / Fawry): إعدادات كل تاجر.
-- المفاتيح السرية (secret_config) محمية: مفيش أي policy للمتصفح، يعني الوصول للسيرفر فقط (service role) عبر /api/dashboard/payments.
begin;

create table if not exists public.store_payment_gateways (
  store_id      uuid        not null,
  provider      text        not null check (provider in ('paymob', 'fawry')),
  enabled       boolean     not null default false,
  public_config jsonb       not null default '{}'::jsonb,
  secret_config jsonb       not null default '{}'::jsonb,
  updated_at    timestamptz not null default now(),
  primary key (store_id, provider)
);

alter table public.store_payment_gateways enable row level security;
revoke all on public.store_payment_gateways from anon, authenticated;

-- أعمدة الدفع في الطلبات (هتستخدم في الجزء 2). الطلبات القديمة = كاش عند الاستلام.
alter table public.orders add column if not exists payment_method text not null default 'cod';
alter table public.orders add column if not exists payment_status text not null default 'unpaid';
alter table public.orders add column if not exists payment_ref text;

commit;
