-- SPIKE: تفعيل حماية الصفوف (RLS) على الأوردرات والمنتجات + غلق قائمة ملفات البكت للعامة
-- شغّله مرة واحدة في Supabase → SQL Editor. آمن لإعادة التشغيل.
-- كل كود السيرفر (/api/store/*, الشوب, السيتماب) بيستخدم SERVICE_ROLE_KEY فبيتخطى الـRLS ومش هيتأثر.
-- المتصفح (لوحة التاجر / الأدمن / الموظف) بيستخدم جلسة المستخدم، والسياسات دي بتسمح له بالمطلوب بس.

-- 0) جدول فريق العمل (لو مش موجود: كان بيطلع 404 في اللوحة). المالك بيدير الدعوات، والموظف بيقرا دعوته هو بس.
create table if not exists public.store_staff (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  staff_email text not null,
  perms jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.store_staff enable row level security;
drop policy if exists "store_staff_own" on public.store_staff;
drop policy if exists "store_staff_self_read" on public.store_staff;
create policy "store_staff_own" on public.store_staff for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "store_staff_self_read" on public.store_staff for select to authenticated
  using (lower(coalesce(staff_email, '')) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 1) دوال مساعدة
create or replace function public.spike_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) in ('hassanhosny2007@gmail.com');
$$;

-- (لو جدول store_staff موجود عندك بأعمدة مختلفة، الدالة بتقرا staff_email أو email)
create or replace function public.spike_is_staff_of(sid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.store_staff s
    where s.owner_id::text = sid
      and coalesce((to_jsonb(s) ->> 'active')::boolean, true)
      and lower(coalesce(to_jsonb(s) ->> 'staff_email', to_jsonb(s) ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 2) orders
alter table public.orders enable row level security;
drop policy if exists "orders_select_own" on public.orders;
drop policy if exists "orders_update_own" on public.orders;
drop policy if exists "orders_delete_own" on public.orders;
create policy "orders_select_own" on public.orders for select to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "orders_update_own" on public.orders for update to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text))
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "orders_delete_own" on public.orders for delete to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin());
-- مفيش INSERT للمتصفح: الأوردر بيتكتب من السيرفر بس.

-- 3) products (الشوب بيقرأ بالسيرفر، فمفيش قراءة عامة)
alter table public.products enable row level security;
drop policy if exists "products_select_own" on public.products;
drop policy if exists "products_insert_own" on public.products;
drop policy if exists "products_update_own" on public.products;
drop policy if exists "products_delete_own" on public.products;
create policy "products_select_own" on public.products for select to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "products_insert_own" on public.products for insert to authenticated
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "products_update_own" on public.products for update to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text))
  with check (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));
create policy "products_delete_own" on public.products for delete to authenticated
  using (store_id::text = auth.uid()::text or public.spike_is_admin() or public.spike_is_staff_of(store_id::text));

-- 4) البكت store-assets: شيل أي سياسة SELECT للعامة (الروابط المباشرة بتفضل شغالة لأن البكت public)
do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT'
      and (qual ilike '%store-assets%')
      and (roles::text ilike '%anon%' or roles::text ilike '%public%')
  loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;
end $$;
drop policy if exists "store_assets_read_auth" on storage.objects;
create policy "store_assets_read_auth" on storage.objects for select to authenticated using (bucket_id = 'store-assets');

-- 5) تأكد: لازم الاستعلامات دي تتنفذ من غير خطأ، وبعدها اختبر من المتصفح بالمفتاح العام (لازم يرجع [] )
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('orders', 'products');
