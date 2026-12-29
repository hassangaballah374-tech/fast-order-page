import React from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { loadStore, publicCfg, getPages, getCategories, getPixels, getZonesPublic, getBlocks, getBundleCount, onColor } from '../../../lib/storeData';
import { themeById, FONTS, GTM_RE } from '../../../lib/storeKit';
import { packCss, patternCss, themeTokens, designFor } from '../../../lib/themes100';
import { SHOP_CSS } from '../../../components/shop/style';
import { SYS_CSS } from '../../../components/shop/systemCss';
import { DS_CSS } from '../../../components/shop/designSystem';
import { NK_CSS } from '../../../components/shop/nikeCss';
import { SHOP_BASE } from '../../../lib/themeModern';
import { pdpCss } from '../../../lib/pdpLayout';
import { fontPairHref, nightPalette, bodyFontFor } from '../../../lib/designTokens';
import { StoreProvider } from '../../../components/shop/StoreContext';
import Tracker from '../../../components/shop/tracker';
import { getT } from '../../../lib/i18n/server';
import { adminClient } from '../../../lib/supabaseAdmin';
import { storeKey } from '../../../lib/storeServer';
import { turnstileSiteKey } from '../../../lib/turnstile';
import { enabledProviders } from '../../../lib/payments';
import Shell from '../../../components/shop/Shell';
import { Blocks } from '../../../components/shop/ui'; 
 
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const ctx = await loadStore(params.slug);
  const { T } = getT();
  if (!ctx) return { title: T('المتجر غير موجود') };
  const { sb, store, cfg } = ctx;
  const title = cfg.seo.title || store.store_name || T('متجر');
  const description = cfg.seo.description || cfg.brand.tagline || '';
  /* صورة المشاركة (og:image): صورة الـSEO، وبعدها بانر المتجر، وبعدها اللوجو، وبعدها أول صورة منتج */
  const isUrl = (u) => /^https?:\/\//i.test(String(u || ''));
  let ogImage = isUrl(cfg.seo.og_image) ? cfg.seo.og_image : (isUrl(cfg.brand.banner) ? cfg.brand.banner : (isUrl(cfg.brand.logo) ? cfg.brand.logo : ''));
  if (!ogImage) {
    try {
      const { data } = await sb.from('products').select('images').eq('store_id', store.user_id).eq('status', 'active').limit(8);
      for (const row of data || []) {
        const im = Array.isArray(row.images) ? row.images.find(isUrl) : '';
        if (im) { ogImage = im; break; }
      }
    } catch { /* من غير صورة */ }
  }
  const meta = {
    title: { default: title, template: `%s | ${store.store_name || title}` },
    description,
    openGraph: { title, description, type: 'website', locale: 'ar_EG', siteName: store.store_name || title, images: ogImage ? [ogImage] : undefined },
    twitter: { card: ogImage ? 'summary_large_image' : 'summary', title, description, images: ogImage ? [ogImage] : undefined },
  };
  meta.manifest = `/shop/${store.store_slug || params.slug}/manifest.webmanifest`;
  meta.applicationName = store.store_name || title;
  meta.appleWebApp = { capable: true, title: store.store_name || title, statusBarStyle: 'default' };
  if (cfg.brand.favicon || /^https?:\/\//i.test(cfg.brand.logo || '')) meta.icons = { ...(cfg.brand.favicon ? { icon: cfg.brand.favicon } : {}), ...(/^https?:\/\//i.test(cfg.brand.logo || '') ? { apple: cfg.brand.logo } : {}) };
  if (cfg.seo.robots_index === false) meta.robots = { index: false, follow: false };
  if (cfg.tracking.google_site_verification) meta.verification = { google: cfg.tracking.google_site_verification };
  if (cfg.tracking.facebook_domain_verification) meta.other = { 'facebook-domain-verification': cfg.tracking.facebook_domain_verification };
  return meta;
}

export default async function ShopLayout({ children, params }) {
  const ctx = await loadStore(params.slug);
  if (!ctx) notFound();
  const { sb, store, sid, cfg } = ctx;

  const [pages, categories, pixels, zones, blocks, bundleCount] = await Promise.all([
    getPages(sb, sid), getCategories(sb, sid), getPixels(sb, sid), getZonesPublic(sb, sid), getBlocks(sb, sid), getBundleCount(sb, sid),
  ]);

  const b = cfg.brand;
  const th = themeById(b.theme);
  /* ثيمات هوية سبايك (pal) بتاخد لونها الأساسي من الثيم؛ اللون القديم الافتراضي (التركواز) يتعامل كأنه غير محدد */
  const customColor = /^#[0-9a-fA-F]{3,8}$/.test(b.color || '') && !(th.pal && /^#0a7f86$/i.test(b.color)) ? b.color : '';
  const color = customColor || th.color;
  /* ألوان مخصصة من التاجر: خلفية ونص (اختياري). الكارت والخط الفاصل والنص الخافت بيتحسبوا منهم */
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixc = (a, c, t) => { const x = hx(a); const y = hx(c); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const cBg = HEX.test(b.bg || '') ? b.bg : '';
  const cInk = HEX.test(b.ink || '') ? b.ink : '';
  const bgC = cBg || th.bg; const inkC = cInk || th.ink;
  const lumOf = (h) => { const [r, g, bl] = hx(h).map((v) => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const dk = lumOf(bgC) < 0.35;
  const themeVars = (cBg || cInk) ? {
    '--bg': bgC, '--ink': inkC,
    '--card': cBg ? (dk ? mixc(bgC, '#ffffff', 0.07) : mixc(bgC, '#ffffff', 0.65)) : th.card,
    '--ln': mixc(bgC, inkC, dk ? 0.22 : 0.13), '--mut': mixc(inkC, bgC, 0.42),
  } : {};
  /* ثيمات سبايك (pal) بتستخدم درجات ثابتة للهيرو والفوتر؛ لو اللون مخصص نشتق الدرجات منه */
  const palVars = th.pal && customColor && HEX.test(customColor) ? { '--deep': customColor, '--tint': mixc(customColor, '#ffffff', 0.86), '--tint2': mixc(customColor, '#ffffff', 0.92) } : {};
  const font = FONTS.includes(b.font) ? b.font : (th.font || 'Cairo');
  const bodyFont = bodyFontFor(font);
  /* لوحة ليلية لكل ثيم (مش لهوية سبايك بس): الوضع الليلي كان بيقلب كل الثيمات على نفس الكحلي */
  const night = th.dark ? null : (th.n || nightPalette(th));
  /* قيم الثيم الفعلية من مصدر واحد: نفس الدالة اللي شاشة الثيمات بتعرضها */
  const TK = themeTokens(th, b);
  const radius = TK.radius;
  /* عدد أعمدة المنتجات: لحد 8 زي ما التاجر بيختار، وعندنا نسخة أضيق للشاشات الأصغر */
  const cols = Math.max(2, Math.min(8, Number(b.columns) || 4));
  const colsSm = Math.max(2, Math.min(6, cols));
  /* لون شريط الإعلان: اختياري من شاشة التصميم. لو فاضي، الشريط يرجع لسلوك الثيم زي ما كان.
     لون النص بيتحسب تلقائي (أبيض/أسود) حسب سطوع اللون المختار عشان يبان دايمًا. */
  const annC = HEX.test(b.ann_color || '') ? b.ann_color : '';
  const style = {
    '--c': TK.color, '--onc': onColor(TK.color), '--bg': TK.bg, '--card': th.card, '--ink': TK.ink, '--mut': th.mut, '--ln': th.ln,
    ...(th.pal ? { '--tint': th.tint, '--tint2': th.tint2, '--deep': th.deep } : {}),
    ...(night ? { '--n-bg': night.bg, '--n-card': night.card, '--n-ink': night.ink, '--n-mut': night.mut, '--n-ln': night.ln, '--n-tint': night.tint, '--n-tint2': night.tint2, '--n-deep': night.deep, '--n-c': night.c, '--n-onc': night.onc, '--n-btn': night.c, '--n-onbtn': night.onc } : {}),
    ...themeVars, ...palVars,
    ...(customColor ? { '--btn': TK.color, '--onbtn': onColor(TK.color) } : {}),
    ...(annC ? { '--ann-bg': annC, '--ann-ink': onColor(annC) } : {}),
    '--r': `${radius}px`, '--cols': cols, '--cols-sm': colsSm, '--font': `'${font}'`, '--font-display': `'${font}'`, '--font-body': `'${bodyFont}'`, colorScheme: th.dark ? 'dark' : 'light',
  };
  /* الهيرو مخفي: كلاس على الغلاف عشان أول قسم يطلع لفوق ومايسيبش فراغ مكان الهيرو */
  const heroOff = b.hero_hide === 'hide';
  const cls = `spk ${b.card_style === 'outline' ? 'outline' : b.card_style === 'flat' ? 'flat' : 'soft'}${annC ? ' ann-custom' : ''}${heroOff ? ' hero-off' : ''}`;
  const inFrame = headers().get('sec-fetch-dest') === 'iframe';
  const gtm = store.live && !inFrame && GTM_RE.test(String(cfg.tracking.gtm_id || '').trim()) ? String(cfg.tracking.gtm_id).trim() : '';
  const pubCfg = publicCfg(cfg);
  /* مفتاح Turnstile العام (اختياري): لو مش متسجّل، نموذج الطلب بيشتغل عادي من غير ويدجت */
  pubCfg.turnstile = { site_key: turnstileSiteKey() };
  /* ترتيب صفحة المنتج الخاص بالثيم (مثلاً shopcom): الشاشة بتقراه عشان تعرف أي ليّاوت ترسم */
  pubCfg.themeLayout = designFor(th.id).layout || '';
  if (store.whatsapp_button === false) pubCfg.whatsapp = { ...pubCfg.whatsapp, enabled: false };
  /* بوابات الدفع الأونلاين المفعّلة (أسماء فقط، من غير أي مفاتيح) */
  pubCfg.payments = [];
  try { if (store.live) pubCfg.payments = await enabledProviders(adminClient(), storeKey(store)); } catch { /* الدفع عند الاستلام بس */ }
  const L = getT();
  const footerPages = pages.filter((p) => p.in_footer).map((p) => ({ title: p.title, slug: p.slug }));

  return (
    <div className={cls} style={style} data-p={th.p || 'clean'} data-pat={th.pat || 'none'} data-ob="1" data-ds="2" data-btn={TK.btnShape} data-bs={TK.btnSize} data-dk={th.dark ? '1' : '0'} data-pal={th.pal ? '1' : '0'} data-dk0={th.dark ? '1' : '0'} dir={L.dir} lang={L.lang} suppressHydrationWarning>
      {b.night_toggle !== false ? <script dangerouslySetInnerHTML={{ __html: `try{var r=document.currentScript.parentNode;if(localStorage.getItem('spike_mode_'+${JSON.stringify(String(store.store_slug)).replace(/</g, '\\u003c')})==='night'){r.setAttribute('data-mode','night');r.setAttribute('data-dk','1')}}catch(e){}` }} /> : null}
      {/* الترتيب مقصود: الأساس ← النظام ← شخصية الثيم ونقشه ← طبقة نظام التصميم v2 (بترقّي كل الثيمات) */}
      <style dangerouslySetInnerHTML={{ __html: SHOP_CSS + SHOP_BASE + SYS_CSS + (th.p ? packCss(th.p) : '') + (th.pat && th.pat !== 'none' ? patternCss(th.pat) : '') + DS_CSS + NK_CSS + pdpCss(b) }} />
       <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={fontPairHref(font)} />
      {/* خط الواجهة المرجعي (Nike layer): عربي ولاتيني من عائلة واحدة، رخصة OFL — محتاج وزن 500 */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
      {/* وجه العرض: Fraunces للإنجليزي، Cairo 900 للعربي — واحد بس بيتحمّل، وبيتبعت من السيرفر مع أول بايت */}
      {L.lang === 'en'
        ? <link id="spk-fraunces" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..700&display=swap" />
        : <link id="spk-cairo900" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@900&display=swap" />}
      <StoreProvider slug={store.store_slug} name={store.store_name || ''} cfg={pubCfg} pages={footerPages} categories={categories} zones={zones} live={store.live} reason={store.reason} hasBundles={bundleCount > 0 && cfg.bundles.enabled !== false}>
        <Tracker pixels={store.live && !inFrame ? pixels : []} gtm={gtm} />
        <Shell footerExtra={<Blocks list={blocks.filter((x) => x.placement === 'footer')} />}>{children}</Shell>
      </StoreProvider>
    </div>
  );
}
