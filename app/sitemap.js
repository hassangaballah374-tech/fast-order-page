import { headers } from 'next/headers';
import { adminClient } from '../lib/supabaseAdmin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const PLATFORM = (process.env.PLATFORM_HOST || 'fast-order-page.vercel.app').toLowerCase();
const MAX_STORES = 2000;
const MAX_PRODUCTS = 5000;

/* متاجر الاختبار ما تدخلش الخريطة: جوجل ما يفهرشش صفحات اسمها TEST ولا يمسك 404 بعد حذفها */
const TEST_SLUG = /(^|[-_])(test|tests|audit|demo|cmp|check|sample|dummy|qa|trial)([-_]|$)|testshop|hyvtest/i;
const isTestStore = (slug) => TEST_SLUG.test(String(slug || ''));

/* sitemap حسب الدومين: على المنصة = صفحاتها + المتاجر المفعّلة، وعلى دومين متجر = المتجر ومنتجاته فقط */
export default async function sitemap() {
  const h = headers();
  const host = (h.get('x-forwarded-host') || h.get('host') || PLATFORM).split(',')[0].trim().toLowerCase();
  const origin = `https://${host}`;
  const now = new Date();
  let sb;
  try { sb = adminClient(); } catch { sb = null; }

  const onPlatform = host === PLATFORM || host.endsWith('.vercel.app') || host.startsWith('localhost');
  if (onPlatform) {
    const STATIC_DATE = new Date('2026-11-27');
    const out = ['', '/terms', '/about', '/privacy', '/contact'].map((p) => ({ url: `${origin}${p}`, lastModified: STATIC_DATE }));
    if (!sb) return out;
    const { data } = await sb.from('store_profiles').select('store_slug, user_id').eq('is_active', true).limit(MAX_STORES);
    const byId = new Map();
    for (const s of data || []) {
      if (!s.store_slug) continue;
      if (isTestStore(s.store_slug)) continue;
      const slugEnc = encodeURIComponent(s.store_slug);
      out.push({ url: `${origin}/shop/${slugEnc}`, lastModified: now });
      for (const sub of ['/products', '/catalog', '/bundles', '/looks']) out.push({ url: `${origin}/shop/${slugEnc}${sub}`, lastModified: now });
      if (s.user_id) byId.set(String(s.user_id), s.store_slug);
    }
    if (byId.size) {
      const { data: prods } = await sb.from('products').select('id, store_id, created_at').in('store_id', [...byId.keys()].slice(0, 500)).eq('status', 'active').limit(MAX_PRODUCTS);
      for (const p of prods || []) {
        const slug = byId.get(String(p.store_id));
        if (slug) out.push({ url: `${origin}/shop/${encodeURIComponent(slug)}/p/${p.id}`, lastModified: new Date(p.created_at || STATIC_DATE) });
      }
    }
    return out;
  }

  if (!sb) return [];
  const { data: dom } = await sb.from('store_domains').select('store_id, slug').eq('domain', host).maybeSingle();
  if (!dom) return [];
  const { data: sp } = await sb.from('store_profiles').select('is_active').eq('user_id', dom.store_id).maybeSingle();
  if (!sp?.is_active) return [];
  const base = `${origin}/shop/${encodeURIComponent(dom.slug)}`;
  const out = [{ url: base, lastModified: now }];
  for (const sub of ['/products', '/catalog', '/bundles', '/looks']) out.push({ url: `${base}${sub}`, lastModified: now });
  const { data: prods } = await sb.from('products').select('id, created_at').eq('store_id', dom.store_id).eq('status', 'active').limit(MAX_PRODUCTS);
  for (const p of prods || []) out.push({ url: `${base}/p/${p.id}`, lastModified: new Date(p.created_at || now) });
  return out;
}
