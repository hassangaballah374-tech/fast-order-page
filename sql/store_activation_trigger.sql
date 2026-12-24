-- ============================================================================
-- تفعيل المتجر: المتجر الجديد يبدأ شغّال من لحظة إنشاء الصف
-- ----------------------------------------------------------------------------
-- السبب: في تريجر على public.store_profiles بيمنع التاجر من تغيير is_active
-- (رسالته: "غير مسموح بتعديل الحقل is_active من حساب التاجر"، SQLSTATE 42501)،
-- وبيتصرف على INSERT بطريقة بتخلي المتجر الجديد مش مفعّل — فالطلب بيترفض
-- رغم إن الصف اتعمل ومعاه منحة الطلبات المجانية.
--
-- الملف جزئين:
--   جزء 1: تشخيص (قراءة فقط) — شغّله الأول وشوف اسم الدالة وبوديها.
--   جزء 2: الإصلاح (CREATE OR REPLACE) — محتاج اسم الدالة الحقيقي من جزء 1.
-- ============================================================================


-- ============================ جزء 1: تشخيص (قراءة فقط) ====================

-- 1.1 التريجرات على الجدول + اسم الدالة اللي بينادي عليها
select
  t.tgname                as trigger_name,
  t.tgenabled             as enabled,
  pg_get_triggerdef(t.oid) as trigger_definition,
  p.proname               as function_name,
  p.prosrc                as function_source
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
  and column_name in ('is_active', 'activated_at', 'free_orders_total', 'free_orders_left')
order by column_name;

-- 1.4 المتاجر اللي حالياً مش مفعّلة وملهاش تاريخ تفعيل (المتاجر اللي هيتأثر بها الإصلاح)
select user_id, store_name, store_slug, is_active, activated_at, free_orders_total, created_at
from public.store_profiles
where is_active is not true
order by created_at desc
limit 50;


-- ==================== جزء 2: الإصلاح (بعد قراءة جزء 1) ====================

-- ⚠️ قبل ما تشغّل ده:
--   * بدّل <TRIGGER_FUNCTION_NAME> باسم الدالة اللي ظهر في 1.1 (عمود function_name).
--   * لو دالة التريجر الأصلية بتعمل حاجات تانية غير is_active (مثلاً بتحط قيم
--     افتراضية للمنحة أو للـ activated_at)، رجّع السطور دي جوه الدالة زي ما هي،
--     وسيب الجزء الخاص بـ is_active زي ما هو تحت.
--   * لو فيه أكتر من تريجر على الجدول، شوف 1.1 وطبّق على اللي بيلمس is_active بس.

create or replace function public.<TRIGGER_FUNCTION_NAME>()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  -- الخدمة (service_role) هي اللي بتكتب التفعيل من السيرفر، والتاجر لأ
  v_service boolean := coalesce(auth.role(), '') = 'service_role';
begin
  -- 1) متجر جديد: بيبدأ شغّال من لحظة إنشاء الصف
  if tg_op = 'INSERT' then
    if not v_service then
      new.is_active := true;
      new.activated_at := coalesce(new.activated_at, now());
    end if;
    return new;
  end if;

  -- 2) تحديث: التاجر ممنوع يغيّر is_active بنفسه (نفس الرسالة القديمة)
  if tg_op = 'UPDATE' and new.is_active is distinct from old.is_active and not v_service then
    raise exception 'غير مسموح بتعديل الحقل is_active من حساب التاجر'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- ملاحظة: CREATE OR REPLACE بيحافظ على التريجر نفسه (مش محتاج تعيد إنشاءه)،
-- لأن التريجر بينادي على الدالة بالاسم. لو الدالة اسمها اتغير، لازم:
--   drop trigger if exists <TRIGGER_NAME> on public.store_profiles;
--   create trigger <TRIGGER_NAME> before insert or update on public.store_profiles
--     for each row execute function public.<TRIGGER_FUNCTION_NAME>();


-- ==================== بعد الإصلاح: تحقق سريع ====================

-- المتاجر القديمة اللي لسه مش مفعّلة (لو عايز تفتحها مرة واحدة):
-- update public.store_profiles
-- set is_active = true, activated_at = coalesce(activated_at, now()),
--     free_orders_total = coalesce(nullif(free_orders_total, 0), 25),
--     free_orders_left  = coalesce(nullif(free_orders_total, 0), 25)
-- where is_active is not true;

-- ملاحظة مهمة: بعد الإصلاح، فرع الكود بيقدر يعتمد على القاعدة نفسها،
-- وشرط الأمان اللي في السيرفر (ensureProvisioned) بيفضل موجود كشبكة أمان
-- ومش بيتنفّذ أصلاً لو الصف اتعمل مفعّل.
