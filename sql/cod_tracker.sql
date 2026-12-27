-- ============================================================================
--  أداة تتبع إعلانات الدفع عند الاستلام (COD) — /cod
--  نفّذ الملف ده كامل في Supabase → SQL Editor → New query → Run.
--  آمن إنك تشغّله أكتر من مرة (كل الأوامر if not exists).
--
--  الجداول كلها ببادئة cod_ عشان متتعارضش مع جداول المتجر الموجودة
--  (store_profiles, store_orders, ...).
--
--  الوصول: السيرفر بس، بمفتاح service role (lib/supabaseAdmin.js).
--  مفيش وصول مباشر من المتصفح: RLS مفعّل، وكل الصلاحيات مسحوبة من anon
--  و authenticated. كل صف مربوط بـ owner_id، والـ API بيحدد الـ owner_id
--  من توكن المستخدم (lib/cod/server.js) قبل أي قراءة أو كتابة.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1) المشاريع — مشروع لكل منتج
--    الأعمدة اللي بتتقرأ/تتفلتر في الاستعلامات بس هي أعمدة حقيقية؛
--    باقي إعدادات المنتج (التكلفة، الشحن، المرتجع، العروض، خطة الأسبوع...)
--    في data jsonb، وبيتقرأ ويكتب من دالة واحدة في lib/cod/store.js.
-- ---------------------------------------------------------------------------
create table if not exists cod_projects (
  id          uuid primary key default gen_random_uuid(),
  owner_id    text not null,
  name        text not null default 'مشروع جديد',
  product     text not null default '',
  category    text not null default 'general',
  status      text not null default 'active'
              check (status in ('active', 'paused', 'ended')),
  archived    boolean not null default false,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists cod_projects_owner_idx
  on cod_projects (owner_id, archived, created_at desc);

-- ---------------------------------------------------------------------------
-- 2) سطر إعلان ليوم — الصرف والأرقام اليومية لكل إعلان
--    unique (project_id, day, ad) بيخلي استيراد CSV يتكرر بأمان:
--    نفس اليوم ونفس الإعلان بيتحدّث بدل ما يتكرر.
-- ---------------------------------------------------------------------------
create table if not exists cod_daily (
  id          uuid primary key default gen_random_uuid(),
  owner_id    text not null,
  project_id  uuid not null references cod_projects(id) on delete cascade,
  day         date not null,
  ad          text not null default '',
  angle       integer not null default -1,
  spend       numeric(12, 2) not null default 0 check (spend >= 0),
  impr        integer not null default 0 check (impr >= 0),
  v3          integer not null default 0 check (v3 >= 0),
  v15         integer not null default 0 check (v15 >= 0),
  clicks      integer not null default 0 check (clicks >= 0),
  atc         integer not null default 0 check (atc >= 0),
  orders      integer not null default 0 check (orders >= 0),
  deliv       integer not null default 0 check (deliv >= 0),
  ret         integer not null default 0 check (ret >= 0),
  comments    integer not null default 0 check (comments >= 0),
  likes       integer not null default 0 check (likes >= 0),
  shares      integer not null default 0 check (shares >= 0),
  purchase_value numeric(12, 2) not null default 0,
  source      text not null default 'manual' check (source in ('manual', 'csv', 'api')),
  created_at  timestamptz not null default now(),
  unique (project_id, day, ad)
);

create index if not exists cod_daily_project_day_idx
  on cod_daily (project_id, day desc);
create index if not exists cod_daily_owner_idx
  on cod_daily (owner_id, day desc);

-- ---------------------------------------------------------------------------
-- 3) سجل التوصيل — طلب بحالته، لتتبع المرتجع الحقيقي
-- ---------------------------------------------------------------------------
create table if not exists cod_deliveries (
  id          uuid primary key default gen_random_uuid(),
  owner_id    text not null,
  project_id  uuid not null references cod_projects(id) on delete cascade,
  day         date not null,
  status      text not null default 'pending'
              check (status in ('delivered', 'returned', 'postponed', 'pending')),
  done_day    date,
  city        text not null default '',
  amount      numeric(12, 2) not null default 0,
  courier     text not null default '',
  created_at  timestamptz not null default now()
);

create index if not exists cod_deliveries_project_idx
  on cod_deliveries (project_id, day desc);

-- ---------------------------------------------------------------------------
-- 3ب) حسابات Meta الإعلانية — التوكن مشفّر بـAES-256-GCM بمفتاح من COD_TOKEN_KEY
--     التوكن مبيترجعش للعميل أبداً، ولا بيتكتب في أي لوج.
-- ---------------------------------------------------------------------------
create table if not exists cod_ad_accounts (
  id               uuid primary key default gen_random_uuid(),
  owner_id         text not null,
  project_id       uuid references cod_projects(id) on delete cascade,
  label            text not null default '',
  ad_account_id    text not null,
  token_enc        text not null,
  token_hint       text not null default '',
  status           text not null default 'active'
                   check (status in ('active', 'token_expired', 'error')),
  last_sync_at     timestamptz,
  last_sync_day    date,
  last_sync_status text,
  last_sync_error  text,
  last_sync_rows   integer,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (owner_id, ad_account_id)
);

create index if not exists cod_ad_accounts_project_idx
  on cod_ad_accounts (project_id);

-- ---------------------------------------------------------------------------
-- 4) إخفاء التنبيهات — التنبيه بيتخفي لليوم بس وبيرجع تاني بكرة
-- ---------------------------------------------------------------------------
create table if not exists cod_alert_dismissals (
  id          uuid primary key default gen_random_uuid(),
  owner_id    text not null,
  project_id  uuid not null references cod_projects(id) on delete cascade,
  day         date not null,
  alert_key   text not null,
  created_at  timestamptz not null default now(),
  unique (project_id, day, alert_key)
);

create index if not exists cod_alert_dismissals_lookup_idx
  on cod_alert_dismissals (project_id, day);

-- ---------------------------------------------------------------------------
-- 5) الإعدادات العامة — صف واحد لكل مستخدم
-- ---------------------------------------------------------------------------
create table if not exists cod_settings (
  owner_id    text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at بيتحدّث لوحده
-- ---------------------------------------------------------------------------
create or replace function cod_touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists cod_ad_accounts_touch on cod_ad_accounts;
create trigger cod_ad_accounts_touch
  before update on cod_ad_accounts
  for each row execute function cod_touch_updated_at();

drop trigger if exists cod_projects_touch on cod_projects;
create trigger cod_projects_touch
  before update on cod_projects
  for each row execute function cod_touch_updated_at();

-- ---------------------------------------------------------------------------
-- الحماية: RLS مفعّل على كل الجداول، ومفيش أي policy للمستخدم العادي.
-- يعني anon key و authenticated key مش قادرين يقرأوا أو يكتبوا أي صف.
-- السيرفر بيوصل بمفتاح service role اللي بيتخطى RLS، وهو اللي بيحدد
-- owner_id من توكن المستخدم — فمفيش مستخدم يقدر يشوف بيانات مستخدم تاني.
-- ---------------------------------------------------------------------------
alter table cod_projects          enable row level security;
alter table cod_daily             enable row level security;
alter table cod_deliveries        enable row level security;
alter table cod_ad_accounts        enable row level security;
alter table cod_alert_dismissals  enable row level security;
alter table cod_settings          enable row level security;

revoke all on table cod_projects          from anon, authenticated;
revoke all on table cod_daily             from anon, authenticated;
revoke all on table cod_deliveries        from anon, authenticated;
revoke all on table cod_ad_accounts        from anon, authenticated;
revoke all on table cod_alert_dismissals  from anon, authenticated;
revoke all on table cod_settings          from anon, authenticated;

-- لو احتجت يوم من الأيام تقرأ من المتصفح مباشرة بمفتاح anon (مش مستخدم دلوقتي)،
-- فعّل السياسة دي وسيب الباقي زي ما هو:
--
-- create policy cod_projects_owner_read on cod_projects
--   for select to authenticated
--   using (owner_id = auth.uid()::text);
