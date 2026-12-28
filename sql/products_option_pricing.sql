-- ============================================================================
-- التسعير التفصيلي للمنتجات: سعر واحد للكل / سعر لكل قيمة / سعر لكل تركيبة
-- ----------------------------------------------------------------------------
-- شغّله مرة واحدة في Supabase → SQL Editor. آمن لإعادة التشغيل.
--
-- مفيش تغيير في شكل الجداول الموجودة: العمودين جداد على products بس، وكل حاجة
-- تانية (أسعار القيم ومخزونها) متخزنة أصلًا في products.variants.
--
--   price_mode    'auto'    = توافق للخلف: تفصيلي لو المنتج عنده أي سعر خيار أو تركيبة
--                 'single'  = سعر واحد للكل (أسعار الخيارات بتتجاهل)
--                 'options' = سعر لكل قيمة + سعر لكل تركيبة
--   combo_prices  { "المقاس=M|اللون=أحمر": 340 }  ← سعر نهائي لتركيبة كاملة
--                 المفتاح بأسماء الخيارات مرتّبة أبجديًا، فترتيب الخيارات مش مؤثر.
--
-- السعر النهائي بيتحسب في السيرفر (lib/storeServer.js → priceCart) وفي المتصفح
-- بنفس الدالة (lib/storeKit.js → unitPrice/priceRange)، فمفيش رقمين مختلفين.
-- ============================================================================

alter table public.products add column if not exists price_mode text default 'auto';
alter table public.products add column if not exists combo_prices jsonb not null default '{}'::jsonb;

-- تأكيد سريع: المنتجات اللي عندها تسعير تفصيلي
select id, title, price, price_mode,
       (select count(*) from jsonb_object_keys(coalesce(combo_prices, '{}'::jsonb))) as combos
from public.products
where price_mode = 'options'
   or coalesce(combo_prices, '{}'::jsonb) <> '{}'::jsonb
order by updated_at desc nulls last
limit 20;
