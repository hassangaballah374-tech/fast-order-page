-- وزن القماش بالجرام لكل منتج (اختياري)
alter table public.products add column if not exists fabric_gsm integer;
comment on column public.products.fabric_gsm is 'وزن القماش بالجرام للمتر المربع، اختياري';
