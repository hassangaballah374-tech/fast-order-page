-- ============================================================================
-- باقات المنتجات: أكتر من منتج في عرض واحد بسعر واحد
-- ----------------------------------------------------------------------------
-- شغّله مرة واحدة في Supabase → SQL Editor. آمن لإعادة التشغيل.
--
-- الجداول جديدة ومش بتلمس أي جدول موجود:
--   store_bundles       = الباقة (الاسم، الصور، السعر، الحالة)
--   store_bundle_items  = القطع اللي جوه الباقة + الكمية + الخيار المثبّت (مقاس/لون)
--
-- التسعير والمخزون بيتحسبوا في السيرفر (lib/storeServer.js → priceCart)،
-- والمتجر بيقرا بالسيرفر (SERVICE_ROLE_KEY) فمش محتاج قراءة عامة (anon).
-- لوحة التاجر بتقرا وتكتب بجلسة المستخدم، فمحتاجة سياسات RLS زي products.
-- ============================================================================

-- 1) الباقات
create table if not exists public.store_bundles (
  id uuid primary key default gen_random_uuid(),
  store_id text not null,
  title text not null,
  description text not null default '',
  images jsonb not null default '[]'::jsonb,
  price numeric(12, 2) not null default 0,
  compare_price numeric(12, 2),
  status text not null default 'active',
  sort_order integer not null default 0,
  show_home boolean not null default true,
  max_qty integer not null default 5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists store_bundles_store_idx on public.store_bundles (store_id, status, sort_order);

-- 2) قطع الباقة
create table if not exists public.store_bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.store_bundles(id) on delete cascade,
  store_id text not null,
  product_id text not null,
  qty integer not null default 1,
  options jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists store_bundle_items_bundle_idx on public.store_bundle_items (bundle_id, sort_order);
create index if not exists store_bundle_items_product_idx on public.store_bundle_items (product_id);

-- 3) حماية الصفوف: نفس سياسات products (المالك / الأدمن / موظف المتجر)
--    دوال spike_is_admin و spike_is_staff_of بتيجي من sql/security_rls.sql
alter table public.store_bundles enable row level security;

drop policy if exists "store_bundles_select_own" on public.store_bundles;
drop policy if exists "store_bundles_insert_own" on public.store_bundles;
drop policy if exists "store_bundles_update_own" on public.store_bundles;
drop policy if exists "store_bundles_delete_own" on public.store_bundles;

create policy "store_bundles_select_own" on public.store_bundles for select to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "store_bundles_insert_own" on public.store_bundles for insert to authenticated
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "store_bundles_update_own" on public.store_bundles for update to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text))
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "store_bundles_delete_own" on public.store_bundles for delete to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin());

alter table public.store_bundle_items enable row level security;

drop policy if exists "store_bundle_items_select_own" on public.store_bundle_items;
drop policy if exists "store_bundle_items_insert_own" on public.store_bundle_items;
drop policy if exists "store_bundle_items_update_own" on public.store_bundle_items;
drop policy if exists "store_bundle_items_delete_own" on public.store_bundle_items;

create policy "store_bundle_items_select_own" on public.store_bundle_items for select to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "store_bundle_items_insert_own" on public.store_bundle_items for insert to authenticated
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "store_bundle_items_update_own" on public.store_bundle_items for update to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text))
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "store_bundle_items_delete_own" on public.store_bundle_items for delete to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin());

-- 4) تأكيد سريع بعد التشغيل
select b.store_id, b.title, b.price, b.status, count(i.id) as pieces
from public.store_bundles b
left join public.store_bundle_items i on i.bundle_id = b.id
group by b.id
order by b.created_at desc
limit 20;
