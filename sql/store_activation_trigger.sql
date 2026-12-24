-- ============================================================================
-- تفعيل المتجر: المتجر الجديد يبدأ شغّال من لحظة إنشاء الصف
-- ----------------------------------------------------------------------------
-- المشكلة اللي اتأكدت من الداتابيز الحقيقية (24 ديسمبر 2026):
--   تريجر trg_guard_store_profiles بينادي public.guard_store_profiles()،
--   وعلى INSERT بيعمل new := jsonb_populate_record(... 'is_active', false ...)
--   بالقوة لكل متجر جديد بيتعمل من المتصفح. يعني أي متجر بيسجل بيبدأ موقوف،
--   وأي محاولة لتفعيله من السيرفر بعد كده بتصطدم بنفس التريجر.
--   (ده مش RLS — السياسات مش بتقدر تكتب قيمة، والتريجر هو اللي بيكتبها.)
--
-- الحل: نفس الدالة، بس المتجر الجديد يتسجل شغّال + activated_at = now().
--   الحماية القديمة زي ما هي: التاجر لسه مش قادر يغيّر is_active بنفسه على
--   UPDATE، والأدمن والـ service role لسه بيعدّوا من غير قيود.
--
-- ملاحظة: في تريجر تاني على نفس الجدول اسمه trg_new_store_defaults
--   بيدّي free_orders_left و free_orders_total من platform_kv.default_free_orders،
--   وبيلف بعد guard_store_profiles (الترتيب أبجدي) وبيكتب الاتنين بنفس القيمة،
--   وبوديه اتأكدنا منه: مش بيمس is_active خالص.
--   السطرين بتوع free_orders_total في الدالة زيادة احتياطية — لو حد شال
--   trg_new_store_defaults يوم، المنحة تفضل متسقة.
-- ============================================================================


-- ============================ جزء 1: تشخيص (قراءة فقط) ====================

-- 1.1 التريجرات على الجدول + اسم الدالة اللي بينادي عليها
select
  t.tgname                 as trigger_name,
  t.tgenabled              as enabled,
  pg_get_triggerdef(t.oid) as trigger_definition,
  p.proname                as function_name,
  p.prosrc                 as function_source
from pg_trigger t
join pg_proc p on p.oid = t.tgfoid
where t.tgrelid = 'public.store_profiles'::regclass
  and not t.tgisinternal
order by t.tgname;

-- 1.2 سياسات RLS على نفس الجدول (للتأكد إن المشكلة مش في السياسات)
select policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'store_profiles'
order by cmd, policyname;

-- 1.3 أعمدة التفعيل والمنحة (القيم الافتراضية ونوع البيانات)
select column_name, data_type, column_default, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'store_profiles'
  and column_name in ('is_active', 'activated_at', 'free_orders_total', 'free_orders_left');


-- ============================ جزء 2: الإصلاح ==============================
-- مكتوب على الدالة الحقيقية زي ما رجعت من الداتابيز. الفرق عن الأصل:
--   سطر الـ INSERT بقى 'is_active', true ومعه 'activated_at', now().

CREATE OR REPLACE FUNCTION public.guard_store_profiles()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  k text;
  o jsonb; n jsonb;
  dflt text;
begin
  -- استدعاءات من داخل دوال/تريجرز تانية (الفوترة بالعمولة) والسيرفر والـ SQL Editor
  if pg_trigger_depth() > 1 then return new; end if;
  if auth.uid() is null then return new; end if;
  if public.is_spike_admin() or auth.email() = 'hassanhosny2007@gmail.com' then return new; end if;
  if exists (
    select 1 from public.admin_users a
    where a.email = auth.email()
      and ((a.permissions ->> 'manage_finance') = 'true' or (a.permissions ->> 'manage_stores') = 'true')
  ) then return new; end if;

  if tg_op = 'INSERT' then
    -- متجر جديد: بيفتح فورًا وبياخد المنحة المجانية، والباقة starter والرصيد صفر
    new := jsonb_populate_record(new, jsonb_build_object(
      'is_active', true, 'plan_type', 'starter', 'wallet_balance_usd', 0,
      'commission_usd', null, 'orders_used', 0, 'subscription_ends_at', null,
      'activated_at', now()));
    select value into dflt from public.platform_kv where key = 'default_free_orders';
    if dflt ~ '^\d+$' then
      -- بنحدد الاتنين مع بعض عشان المنحة تفضل متسقة لو ترتيب التريجرات اتغير يوم
      new := jsonb_populate_record(new, jsonb_build_object(
        'free_orders_left', dflt::int, 'free_orders_total', dflt::int));
    end if;
    return new;
  end if;

  o := to_jsonb(old); n := to_jsonb(new);
  for k in select jsonb_object_keys(n) loop
    if (k in ('id', 'user_id', 'is_active', 'plan_type', 'created_at', 'orders_used')
        or k ~* '(wallet|balance|commission|free_orders|subscription|plan_|role|is_admin|verified|blocked|banned)')
       and (o -> k) is distinct from (n -> k) then
      raise exception 'غير مسموح بتعديل الحقل % من حساب التاجر', k using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$function$;


-- ============================ جزء 3: تحقق بعد التشغيل ====================
-- سجّل حساب تاجر جديد وبعدها شوف آخر المتاجر:

-- select store_slug, is_active, activated_at, free_orders_left, free_orders_total
-- from public.store_profiles
-- order by created_at desc
-- limit 5;

-- الرجوع لأي وقت: نفس الدالة بس 'is_active', false بدل true.
