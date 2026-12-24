-- ============================================================================
-- المنحة المجانية (أول 25 طلب) وسلوك ما بعدها
-- ----------------------------------------------------------------------------
-- مفيش تغيير في شكل الجداول. الأعمدة كلها موجودة أصلاً:
--   store_profiles.free_orders_total / free_orders_left / is_active / activated_at
--   platform_kv (key, value)
-- الملف ده بيانات اختيارية بس — شغّله مرة واحدة من SQL Editor في Supabase.
-- الكود شغّال من غيره: لو المفتاح مش موجود، السلوك الافتراضي = 'storefront'
-- (المتجر يفضل يبيع، ولوحة التاجر هي اللي تتقفل لحين الدفع).
-- ============================================================================

-- 0) شوف المتاجر اللي هيتأثر بها الخطوة (3) قبل ما تشغّلها
select user_id, store_name, store_slug, is_active, activated_at, free_orders_total, free_orders_left, created_at
from store_profiles
where is_active is not true
  and activated_at is null
  and coalesce(free_orders_total, 0) = 0
order by created_at desc;

-- 1) سلوك ما بعد الـ25 طلب (مفتاح واحد يتحكم في الاتنين)
--    'dashboard'  = المتجر بيفضل يبيع + لوحة التاجر تتقفل لحين الدفع
--    'storefront' = المتجر نفسه يوقف عن استقبال الطلبات  ← الافتراضي
insert into platform_kv (key, value, updated_at)
values ('post_free_behavior', 'storefront', now())
on conflict (key) do update set value = excluded.value, updated_at = now();

-- 2) عدد الطلبات المجانية للمتاجر الجديدة (نفس المفتاح اللي شاشة الأدمن بتقراه)
insert into platform_kv (key, value, updated_at)
values ('default_free_orders', '25', now())
on conflict (key) do update set value = excluded.value, updated_at = now();

-- 3) المتاجر القديمة اللي اتقفلت لأنها "لسه ما اتفعّلتش" (مش لأن الأدمن وقفها):
--    بتفتح للبيع وبتاخد 25 طلب مجاني. المتجر اللي الأدمن وقفه قبل كده
--    بيكون activated_at متسجّل، فمش هيتلمس.
--    لو عايز تفتح متجر واحد بس، حدّد الـ user_id في آخر السطر.
update store_profiles
set is_active = true,
    free_orders_total = coalesce(nullif(free_orders_total, 0), 25),
    free_orders_left = coalesce(nullif(free_orders_total, 0), 25),
    activated_at = coalesce(activated_at, now())
where is_active is not true
  and activated_at is null
  and coalesce(free_orders_total, 0) = 0;
--  and user_id = '<ضع هنا user_id>'   -- لو عايز متجر واحد بس
