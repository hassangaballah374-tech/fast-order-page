-- حقول المقاس والقصّة والقياسات لكل منتج (اختيارية كلها: أي خانة فاضية ما بتتعرضش في المتجر)
alter table public.products add column if not exists fit_type text;
alter table public.products add column if not exists fit_note text;
alter table public.products add column if not exists model_height numeric;
alter table public.products add column if not exists model_size text;
alter table public.products add column if not exists measurements jsonb;

comment on column public.products.fit_type is 'regular | slim | oversized | relaxed';
comment on column public.products.fit_note is 'سطر قصير عن القصّة يظهر تحت المقاسات';
comment on column public.products.model_height is 'طول الموديل بالسنتيمتر';
comment on column public.products.model_size is 'المقاس اللي لابسه الموديل';
comment on column public.products.measurements is '{ "<size>": { "chest": cm, "length": cm } }';
