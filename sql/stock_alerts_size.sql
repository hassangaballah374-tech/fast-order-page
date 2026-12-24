-- تنبيه لكل مقاس على حدة: الرقم بيتسجل على مقاس واحد من منتج واحد
alter table public.stock_alerts add column if not exists size text not null default '';
-- القيد القديم كان (store_id, product_id, phone) فكان بيمنع رقم واحد يسجل أكتر من مقاس
alter table public.stock_alerts drop constraint if exists stock_alerts_store_id_product_id_phone_key;
create unique index if not exists stock_alerts_store_product_size_phone
  on public.stock_alerts (store_id, product_id, size, phone);
