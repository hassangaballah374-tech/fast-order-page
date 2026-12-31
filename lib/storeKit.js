/* ثوابت ودوال مشتركة بين لوحة التاجر والمتجر العام والـ API (بدون أي اعتماد على React أو Next) */

import { THEMES_100, FONTS_ALL } from './themes100';
import { normalizeTheme } from './designTokens';
import { INDUSTRY_THEMES } from './industryThemes';
export const GOVERNORATES = [
  ['القاهرة', 50], ['الجيزة', 50], ['الإسكندرية', 60],
  ['الدقهلية', 65], ['الغربية', 65], ['المنوفية', 65], ['القليوبية', 65], ['الشرقية', 65], ['البحيرة', 65], ['كفر الشيخ', 65], ['دمياط', 65],
  ['بورسعيد', 70], ['الإسماعيلية', 70], ['السويس', 70],
  ['الفيوم', 85], ['بني سويف', 85], ['المنيا', 85], ['أسيوط', 85], ['سوهاج', 85], ['قنا', 85], ['الأقصر', 85], ['أسوان', 85], 
  ['البحر الأحمر', 110], ['الوادي الجديد', 110], ['مطروح', 110], ['شمال سيناء', 110], ['جنوب سيناء', 110],
];

export const BOSTA_CITY = {
  'القاهرة': 'Cairo', 'الجيزة': 'Giza', 'الإسكندرية': 'Alexandria', 'الدقهلية': 'Dakahlia', 'الغربية': 'Gharbia',
  'المنوفية': 'Monufia', 'القليوبية': 'Qalyubia', 'الشرقية': 'Sharqia', 'البحيرة': 'Beheira', 'كفر الشيخ': 'Kafr El-Sheikh',
  'دمياط': 'Damietta', 'بورسعيد': 'Port Said', 'الإسماعيلية': 'Ismailia', 'السويس': 'Suez', 'الفيوم': 'Fayoum',
  'بني سويف': 'Beni Suef', 'المنيا': 'Minya', 'أسيوط': 'Assiut', 'سوهاج': 'Sohag', 'قنا': 'Qena', 'الأقصر': 'Luxor',
  'أسوان': 'Aswan', 'البحر الأحمر': 'Red Sea', 'الوادي الجديد': 'New Valley', 'مطروح': 'Matrouh',
  'شمال سيناء': 'North Sinai', 'جنوب سيناء': 'South Sinai',
};

export const STATUS = {
  pending: { ar: 'جديد', color: '#b7791f' },
  confirmed: { ar: 'مؤكد', color: '#0a7f86' },
  shipped: { ar: 'في الشحن', color: '#6b46c1' },
  delivered: { ar: 'تم التسليم', color: '#2f855a' },
  returned: { ar: 'مرتجع', color: '#c53030' },
  cancelled: { ar: 'ملغي', color: '#718096' },
};
export const LIVE_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered'];
export const COUNTED_STATUSES = ['confirmed', 'shipped', 'delivered'];

export const PLATFORM_LABEL = {
  facebook: 'فيسبوك / إنستجرام', tiktok: 'تيك توك', snapchat: 'سناب شات', google: 'جوجل', other: 'أخرى',
};

/* ================= الثيمات ================= */
const THEMES_OLD = [
  { id: 'spike', name: 'سبايك نهاري', desc: 'هوية سبايك: أزرق بترولي وأبيض مع درجات أزرق فاتح', color: '#014D6F', bg: '#FFFFFF', card: '#F2F6FF', ink: '#014D6F', mut: '#5B6B7A', ln: '#D6E2F0', radius: 16, pal: 1, tint: '#DEEAF4', tint2: '#ECF3FD', deep: '#02344D' },
  { id: 'night', name: 'سبايك ليلي', desc: 'النسخة الليلية من هوية سبايك: كحلي عميق وأزرق سماوي', color: '#5BB6E0', bg: '#061C2A', card: '#0A2A3E', ink: '#E8F1F8', mut: '#8FA9BC', ln: '#16435D', radius: 16, pal: 1, tint: '#0F3650', tint2: '#082436', deep: '#02131E' },
  { id: 'fresh', name: 'منعش', desc: 'أخضر هادئ مناسب للأغذية والعناية', color: '#2f855a', bg: '#f1f8f3', card: '#ffffff', ink: '#1a2e22', mut: '#5f7568', ln: '#d9e7de', radius: 14 },
  { id: 'rose', name: 'وردي ناعم', desc: 'مناسب للتجميل والأزياء النسائية', color: '#d6336c', bg: '#fff4f7', card: '#ffffff', ink: '#3b1f2b', mut: '#8a6573', ln: '#f3d9e1', radius: 18 },
  { id: 'royal', name: 'ملكي', desc: 'بنفسجي أنيق للمنتجات الراقية', color: '#6b46c1', bg: '#f6f4ff', card: '#ffffff', ink: '#271a4a', mut: '#6c628a', ln: '#e0daf3', radius: 14 },
  { id: 'minimal', name: 'مينيمال', desc: 'أسود وأبيض بزوايا حادة', color: '#111111', bg: '#ffffff', card: '#fafafa', ink: '#111111', mut: '#6b6b6b', ln: '#e6e6e6', radius: 6 },
  { id: 'sunset', name: 'غروب', desc: 'برتقالي دافئ للمتاجر الشبابية', color: '#e08f4f', bg: '#fff7ee', card: '#ffffff', ink: '#3a2410', mut: '#8b6b4f', ln: '#f1dcc6', radius: 20 },
  { id: 'ocean', name: 'محيط', desc: 'أزرق نظيف للإلكترونيات', color: '#1d6fb8', bg: '#f1f7fd', card: '#ffffff', ink: '#12263a', mut: '#5a7189', ln: '#d6e5f3', radius: 12 },
];
/* الثيمات القديمة تحتفظ بنفس المعرّفات (المتاجر الحالية لا تتأثر) + 100 ثيم جديد بشخصيات مختلفة */
const OLD_THEMES = THEMES_OLD.map((t) => ({ ...t, p: 'clean', pat: 'none', cat: 'كلاسيكي', dark: t.id === 'night' }));
/* كل الثيمات بتعدي على نفس التطبيع: لوحة ليلية وحقول كاملة، عشان مفيش شاشة تقع على حقل ناقص */
export const THEMES = [...OLD_THEMES, ...INDUSTRY_THEMES, ...THEMES_100].map(normalizeTheme);
export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

export const FONTS = FONTS_ALL;
/* ================= أقسام الصفحة الرئيسية ================= */
export const HOME_SECTION_TYPES = {
  hero: { ar: 'البانر الرئيسي', icon: '\u{1F5BC}\u{FE0F}' },
  trust: { ar: 'مميزات الثقة (شحن، دفع عند الاستلام...)', icon: '\u{1F6E1}\u{FE0F}' },
  categories: { ar: 'الأقسام', icon: '\u{1F5C2}\u{FE0F}' },
  featured: { ar: 'منتجات مميزة', icon: '⭐' },
  bestsellers: { ar: 'الأكثر مبيعاً', icon: '\u{1F525}' },
  newest: { ar: 'وصل حديثاً', icon: '🆕' },
  banner: { ar: 'بانر ترويجي', icon: '\u{1F4E2}' },
  testimonials: { ar: 'آراء العملاء', icon: '\u{1F4AC}' },
  blocks: { ar: 'عناصر UI Blocks', icon: '\u{1F9F1}' },
  newsletter: { ar: 'اشتراك النشرة', icon: '\u{2709}\u{FE0F}' },
  looks: { ar: 'تسوّق الإطلالة (Shop the look)', icon: '\u{1F457}' },
  bundles: { ar: 'باقات المنتجات', icon: '\u{1F381}' },
  fitting: { ar: 'غرفة القياس', icon: '\u{1FA9E}' },
  showcases: { ar: 'التشكيلات (تخطيطات خاصة)', icon: '\u{2728}' },
};

export const DEFAULT_HOME_SECTIONS = [
  { id: 'hero', type: 'hero', enabled: true, title: 'أهلاً بك في متجرنا', subtitle: 'منتجات مختارة بعناية، والدفع عند الاستلام', image: '', button_text: 'تسوّق الآن', button_link: '#products' },
  { id: 'trust', type: 'trust', enabled: true, title: '', subtitle: '' },
  { id: 'categories', type: 'categories', enabled: true, title: 'تسوّق حسب القسم', subtitle: '' },
  { id: 'featured', type: 'featured', enabled: true, title: 'منتجات مميزة', subtitle: '', limit: 8 },
  { id: 'bundles', type: 'bundles', enabled: true, title: 'باقات المنتجات', subtitle: 'أكتر من منتج مع بعض بسعر واحد', limit: 8 },
  { id: 'bestsellers', type: 'bestsellers', enabled: true, title: 'الأكثر مبيعاً', subtitle: '', limit: 8 },
  { id: 'testimonials', type: 'testimonials', enabled: true, title: 'آراء عملائنا', subtitle: '', limit: 6 },
  { id: 'newsletter', type: 'newsletter', enabled: true, title: 'اشترك ليصلك كل جديد', subtitle: 'عروض حصرية تصلك أولاً' },
];

export const BLOCK_KINDS = {
  announcement: { ar: 'شريط إعلان', icon: '\u{1F4E3}' },
  countdown: { ar: 'عدّاد تنازلي لعرض', icon: '⏳' },
  trust: { ar: 'مميزات / شارات ثقة', icon: '\u{1F6E1}\u{FE0F}' },
  faq: { ar: 'أسئلة شائعة', icon: '\u{2753}' },
  image: { ar: 'صورة بانر', icon: '\u{1F5BC}\u{FE0F}' },
  video: { ar: 'فيديو يوتيوب', icon: '\u{1F3AC}' },
  text: { ar: 'نص حر', icon: '\u{1F4DD}' },
};
export const BLOCK_PLACEMENTS = {
  home_top: 'أعلى الرئيسية',
  home_bottom: 'أسفل الرئيسية',
  product_top: 'أعلى صفحة المنتج',
  product_bottom: 'أسفل صفحة المنتج',
  checkout_top: 'أعلى صفحة الدفع',
  footer: 'قبل الفوتر',
};

/* ================= الإعدادات الافتراضية ================= */
export const DEFAULT_CONFIG = {
  brand: { theme: 'spike', color: '#014D6F', font: 'Cairo', radius: 16, columns: 4, card_style: 'soft', btn_shape: '', btn_size: '', theme_names: {}, logo: '', favicon: '', banner: '', tagline: '', announcement: '', announcement_link: '', ann_color: '', hero_scale: '', hero_hide: '', hero_ink: '', hero_font: '', night_toggle: true, pdp_order: [], pdp_hide: [] },
  home: { sections: DEFAULT_HOME_SECTIONS },
  contact: { whatsapp: '', phone: '', email: '', address: '' },
  social: { instagram: '', facebook: '', tiktok: '', youtube: '' },
  checkout: { areas: true, phone2: true, email: false, note: true, address2: false, show_images: true, button_text: 'اطلب الآن · الدفع عند الاستلام', terms_text: '', trust_text: 'الدفع عند الاستلام · معاينة قبل الدفع', one_page: true },
  thankyou: { title: 'تم استلام طلبك \u{1F389}', message: 'شكراً لثقتك! سيتصل بك فريقنا خلال ساعات لتأكيد الطلب.', show_wa_confirm: true, show_track: true, show_share: true, redirect_url: '' },
  payment: { cod_fee: 0 },
  shipping: { free_over: 0, default_price: 60, show_progress: true, courier_cost: 0 },
  protection: { validate_phone: true, block_duplicate_hours: 6, max_orders_per_phone_day: 3, min_fill_seconds: 3, flag_high_value: 3000 },
  seo: { title: '', description: '', og_image: '', robots_index: true },
  policies: { returns: '', about: '' },
  tracking: { gtm_id: '', google_site_verification: '', facebook_domain_verification: '' },
  scarcity: { enabled: true, text: 'باقي {n} قطع فقط!' }, /* الحد من شاشة الأرقام أو شاشة الندرة — مفيش رقم افتراضي */
  popup: { enabled: false, position: 'bottom-start', text: '{name} من {gov} اشترى «{product}» منذ {ago}' },
  downsell: { enabled: false, trigger: 'exit', coupon_code: '', title: 'استنى! عندنا لك هدية', body: 'استخدم كود الخصم الآن وأكمل طلبك بسعر أقل.' },
  retarget: { welcome_back: true, welcome_text: 'أهلاً بعودتك! \u{1F44B}', coupon_code: '', cart_reminder: true, abandoned_msg: 'أهلاً {name} \u{1F44B} لاحظنا إنك نسيت طلبك في {store}. كمّله دلوقتي{coupon_line}' },
  cross: { show_on_product: true, show_in_cart: true, title: 'كمّل طلبك بـ', max_items: 4 },
  whatsapp: { enabled: true, message: 'مرحباً، عندي استفسار عن منتج في متجركم', show_on_product: true },
  wa_templates: {
    confirm: 'أهلاً {name} \u{1F44B} بنأكد طلبك رقم {order_no} من {store} بقيمة {total}. هل نؤكد الشحن؟',
    shipped: 'طلبك رقم {order_no} من {store} خرج للشحن \u{1F69A} رقم التتبع: {tracking}',
    abandoned: 'أهلاً {name} \u{1F44B} لاحظنا إنك نسيت طلبك في {store}. كمّله دلوقتي{coupon_line}',
    promo: 'أهلاً {name} \u{1F381} عندنا عرض جديد في {store}: {link}',
    review: 'شكراً لتسوقك من {store} \u{1F64F} ممكن تقيّم تجربتك؟ {link}',
  },
  verify: { mode: 'whatsapp', flag_risk: true, threshold: 40, message: 'أهلاً {name}، لتأكيد طلبك رقم {order_no} من {store} من فضلك رد بكلمة (تأكيد).' },
  feed: { brand: '', condition: 'new', google_category: '', include_out_of_stock: false },
  catalog: { title: 'كتالوج المنتجات', show_prices: true, wa_button: true },
  browse: { style: 'orbit', by_cat: {}, flip: true },
  looks: { enabled: true, title: 'تسوّق الإطلالة', items: [] },
  bundles: { enabled: true, title: 'الباقات' },
  spin: { enabled: true, items: {} },
  fitting: { enabled: false, title: 'غرفة القياس', builtin: true, ai: { enabled: false }, models: [], items: {} },
  showcases: { items: [] },
  sizing: { enabled: false, default_chart: '', charts: [], assign: {} },
  domain: { custom_domain: '' },
  currency: 'ج.م',
};

export function mergeConfig(c) {
  const out = {};
  const src = c && typeof c === 'object' ? c : {};
  for (const k of Object.keys(DEFAULT_CONFIG)) {
    const d = DEFAULT_CONFIG[k];
    if (d && typeof d === 'object' && !Array.isArray(d)) {
      out[k] = { ...d, ...(src[k] && typeof src[k] === 'object' ? src[k] : {}) };
    } else {
      out[k] = src[k] ?? d;
    }
  }
  if (!Array.isArray(out.home.sections) || !out.home.sections.length) out.home.sections = DEFAULT_HOME_SECTIONS;
  return out;
}

/* ================= دوال عامة ================= */
export const money = (n, c = 'ج.م') => `${Math.round(Number(n) || 0).toLocaleString('en-US')} ${c}`;
export const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[^\d.\-]/g, '')); return Number.isFinite(n) ? n : 0; };
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function normalizePhone(raw) {
  let s = String(raw || '').replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[^\d+]/g, '');
  if (s.startsWith('+20')) s = '0' + s.slice(3);
  else if (s.startsWith('0020')) s = '0' + s.slice(4);
  else if (s.startsWith('20') && s.length === 12) s = '0' + s.slice(2);
  else if (/^1[0125]\d{8}$/.test(s)) s = '0' + s;
  return s;
}
export const isValidEgPhone = (p) => /^01[0125]\d{8}$/.test(p);
export const intlPhone = (phone) => { const p = normalizePhone(phone); return p.startsWith('0') ? '2' + p : p; };


/* إصلاح الرسائل اللي الإيموشن فيها اتبوّظ (ترميز غلط / رموز بديلة) + قص آمن لا يكسر الإيموشن */
export function fixEmoji(t) {
  let s = String(t ?? '');
  if (/[\u00C3\u00C2\u00D8\u00D9\u00F0]/.test(s) && !/[\u0600-\u06FF]/.test(s.replace(/[\u00D8\u00D9]/g, ''))) {
    try { const b = Uint8Array.from(Array.from(s, (c) => c.charCodeAt(0) & 255)); s = new TextDecoder('utf-8').decode(b); } catch { /* تجاهل */ }
  }
  return s.replace(/\uFFFD+/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, '').replace(/(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1');
}
export const cutText = (t, n) => Array.from(String(t ?? '')).slice(0, n).join('');

export const waLink = (phone, text) => `https://wa.me/${intlPhone(phone)}?text=${encodeURIComponent(fixEmoji(text))}`;

/* قوالب واتساب الإنجليزي: بتتبعت لو العميل طلب والموقع على English، وبس لو التاجر ما غيّرش القالب الافتراضي */
export const WA_EN = {
  confirm: 'Hi {name} \u{1F44B} we are confirming your order #{order_no} from {store} totaling {total}. Shall we ship it?',
  shipped: 'Your order #{order_no} from {store} is on its way \u{1F69A} Tracking number: {tracking}',
  abandoned: 'Hi {name} \u{1F44B} we noticed you left your order at {store}. Complete it now{coupon_line}',
  promo: 'Hi {name} \u{1F381} we have a new offer at {store}: {link}',
  review: 'Thanks for shopping at {store} \u{1F64F} would you rate your experience? {link}',
  verify: 'Hi {name}, to confirm your order #{order_no} from {store} please reply with (confirm).',
};
export const WA_CHOICES = {
  ar: '\n\n\u{1F447} اختار رد واحد:\n1 \u{2705} تمام، أأكد الطلب\n2 \u{274C} لا، ألغي الطلب',
  en: '\n\n\u{1F447} Please choose one reply:\n1 \u{2705} Yes, confirm my order\n2 \u{274C} No, cancel my order',
};

export function fillTemplate(tpl, vars) {
  return fixEmoji(tpl).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''));
}

/* السعر الفعلي: لو انتهى عرض الفلاش يرجع السعر لسعر المقارنة */
export function effectivePrice(p, now = Date.now()) {
  const price = Number(p?.price) || 0;
  const cmp = Number(p?.compare_price) || 0;
  if (p?.sale_ends_at && cmp > price && new Date(p.sale_ends_at).getTime() < now) return cmp;
  return price;
}
/* سعر خاص لكل قيمة (مقاس/لون): group.prices = { [القيمة]: سعر }.
   السعر الخاص يحلّ محل السعر الأساسي. لو أكتر من قيمة مختارة لها سعر مختلف من غير سعر تركيبة،
   السعر بيبقى ملتبس وبنقفل التركيبة بدل ما نخمّن (شوف priceFor). */
export function optionPrices(p) {
  const out = [];
  for (const g of Array.isArray(p?.variants) ? p.variants : []) {
    if (g && g.prices && typeof g.prices === 'object') {
      for (const v of Object.keys(g.prices)) { const n = Number(g.prices[v]); if (n > 0 && (g.values || []).includes(v)) out.push(n); }
    }
  }
  return out;
}
/* ===== التسعير التفصيلي =====
   price_mode: 'single' = سعر واحد للكل (بيتجاهل أسعار الخيارات) / 'options' = تفصيلي /
   'auto' أو فاضي = توافق للخلف: تفصيلي لو المنتج عنده أي سعر خيار أو تركيبة.
   combo_prices: { "المقاس=M|اللون=أحمر": 340 } — سعر نهائي لتركيبة كاملة (أي عدد خيارات).
   المفتاح بأسماء الخيارات مرتّبة أبجديًا عشان مايتأثرش بترتيب الخيارات. */
export const PRICE_MODES = ['auto', 'single', 'options'];
export const comboKey = (opts) => Object.keys(opts || {})
  .filter((k) => opts[k] !== '' && opts[k] !== null && opts[k] !== undefined)
  .sort().map((k) => `${k}=${opts[k]}`).join('|');

export function comboPriceOf(p, opts) {
  const map = p && p.combo_prices && typeof p.combo_prices === 'object' ? p.combo_prices : null;
  const groups = Array.isArray(p?.variants) ? p.variants : [];
  if (!map || !groups.length) return 0;
  if (!groups.every((g) => opts && opts[g.name])) return 0;
  const n = Number(map[comboKey(opts)]);
  return n > 0 ? n : 0;
}

/* هل المنتج عنده أي تسعير تفصيلي محفوظ؟ (سعر قيمة أو سعر تركيبة)
   شاشة المنتج بتفتح على «سعر لكل خيار» لو ده صحيح، مش على «سعر واحد للكل».
   «سعر واحد للكل» بيلغي أسعار الخيارات في المتجر، فالشاشة ما تفتحش على وضع مش شغّال بيه. */
export function hasOptionPricing(p) {
  if (p && p.price_mode === 'single') return false;
  const gs = Array.isArray(p?.variants) ? p.variants : [];
  if (gs.some((g) => g && g.prices && typeof g.prices === 'object' && Object.keys(g.prices).length > 0)) return true;
  return !!(p?.combo_prices && typeof p.combo_prices === 'object' && Object.keys(p.combo_prices).length > 0);
}

/* الخيارات اللي بنفس الاسم: التاجر ممكن يضيف «لون» مرتين، كل مرة بقيمة واحدة.
   الاختيار في المتجر والسيرفر مخزّن باسم الخيار، فاسمين متكررين بيخلّوا الاختيار واحد للاتنين
   (تدوس على لون في المجموعة التانية، يتحرك الأول كمان). بنندمجهم في خيار واحد بنفس القيم
   والأسعار والمخزون والصور. لو كل الأسماء مختلفة، الدالة بترجع المنتج زي ما هو. */
export function mergeVariantGroups(p) {
  const groups = Array.isArray(p?.variants) ? p.variants : null;
  if (!groups || groups.length < 2) return p;
  const out = [];
  const byKey = new Map();
  let changed = false;
  for (const g of groups) {
    const name = String(g?.name || '').trim();
    const key = name.toLowerCase();
    const prev = key ? byKey.get(key) : null;
    if (!prev) {
      const copy = { ...g, name, values: Array.isArray(g?.values) ? [...g.values] : [] };
      if (key) byKey.set(key, copy);
      out.push(copy);
      continue;
    }
    changed = true;
    for (const v of (Array.isArray(g?.values) ? g.values : [])) if (!prev.values.includes(v)) prev.values.push(v);
    for (const f of ['stock', 'prices', 'images']) {
      const src = g?.[f];
      if (!src || typeof src !== 'object') continue;
      prev[f] = { ...(prev[f] && typeof prev[f] === 'object' ? prev[f] : {}), ...src };
    }
  }
  return changed ? { ...p, variants: out } : p;
}

export function priceMode(p) {
  const m = p && p.price_mode;
  if (m === 'single' || m === 'options') return m;
  const combos = p && p.combo_prices && typeof p.combo_prices === 'object' ? Object.keys(p.combo_prices).length : 0;
  return optionPrices(p).length || combos ? 'options' : 'single';
}

export function hasOptionPrices(p) { return priceMode(p) === 'options' && (optionPrices(p).length > 0 || Object.keys(p?.combo_prices || {}).length > 0); }

/* ===== سعر التركيبة المختارة =====
   نتيجة واحدة بيفهمها المتجر والسيرفر مع بعض، عشان مفيش رقمين مختلفين:
     source 'base'     = السعر الأساسي (منتج سعر واحد للكل، أو قبل ما العميل يختار، أو تركيبة مالهاش سعر خاص)
     source 'option'   = سعر القيمة الواحدة (مقاس أو لون)
     source 'combo'    = سعر التركيبة الكاملة (المقاس + اللون مع بعض) — بيغلب سعر القيمة
     source 'conflict' = أكتر من قيمة لها سعر مختلف من غير سعر تركيبة: ملتبس، مش بنخمّن سعر
     source 'noprice'  = مفيش سعر خالص (السعر الأساسي صفر)
   التركيبة الملتبسة أو اللي مالهاش سعر بترجع ok:false، والطلب بيتقفل عليها بدل ما يتسعّر غلط. */
export function priceFor(p, opts, now = Date.now()) {
  const base = effectivePrice(p, now);
  const groups = Array.isArray(p?.variants) ? p.variants.filter((g) => g && Array.isArray(g.values) && g.values.length) : [];
  const baseOnly = { ok: base > 0, price: base, source: base > 0 ? 'base' : 'noprice' };
  if (!groups.length || priceMode(p) === 'single') return baseOnly;
  /* قبل ما العميل يختار كل الخيارات: السعر الأساسي للعرض بس */
  if (!groups.every((g) => opts && opts[g.name])) return baseOnly;
  const combo = comboPriceOf(p, opts);
  if (combo > 0) return { ok: true, price: combo, source: 'combo' };
  const picked = [];
  for (const g of groups) {
    const v = opts[g.name];
    const n = Number(g?.prices?.[v]);
    if (n > 0 && g.values.includes(v)) picked.push(n);
  }
  const uniq = [...new Set(picked)];
  if (uniq.length === 1) return { ok: true, price: uniq[0], source: 'option' };
  if (uniq.length > 1) {
    /* أكتر من قيمة لها سعر مختلف ومفيش سعر للتركيبة.
       'options' = التاجر فعّل التسعير التفصيلي بنفسه، فبنقفل التركيبة بدل ما نخمّن سعر.
       'auto' = بيانات قديمة من غير ما حد يختار الوضع (منتجات بتتباع بالفعل):
       بنحافظ على السلوك القديم — الأعلى — عشان منتج بيبيع ما يقفش فجأة. */
    return p && p.price_mode === 'options'
      ? { ok: false, price: Math.max(...uniq), source: 'conflict' }
      : { ok: true, price: Math.max(...uniq), source: 'option' };
  }
  return baseOnly;
}

export function overridePrice(p, opts, now = Date.now()) {
  const r = priceFor(p, opts, now);
  return r.source === 'base' || r.source === 'noprice' ? 0 : r.price;
}
/* السعر النهائي للوحدة حسب الاختيارات (يُستخدم في المتجر والسيرفر).
   للعرض: بيرجّع رقم دايماً. اللي بيبيع لازم يسأل priceFor().ok الأول. */
export function unitPrice(p, opts, now = Date.now()) {
  return priceFor(p, opts, now).price;
}

/* ===== قيمة العرض =====
   الشريط السفلي وسطر «إجمالي المنتجات» وسطر السلة كلهم بيقروا السعر من هنا، عشان ما يبقاش
   فيه رقم في مكان وحالة «غير متاح» في مكان تاني. التركيبة المقفولة بترجع state
   PRICE_UNAVAILABLE مع unit/total = null: مفيش رقم خالص، والواجهة بتطبع نفس رسالة الصفحة. */
export const PRICE_OK = 'ok';
export const PRICE_UNAVAILABLE = 'unavailable';
export function priceView(p, opts, qty = 1, now = Date.now()) {
  const pf = priceFor(p, opts, now);
  const q = Math.max(1, Math.floor(Number(qty) || 1));
  if (!pf.ok) return { state: PRICE_UNAVAILABLE, ok: false, source: pf.source, unit: null, total: null, saved: 0, label: '' };
  const offer = applyOffer(pf.price, q, p && p.offers);
  return { state: PRICE_OK, ok: true, source: pf.source, unit: pf.price, total: offer.total, saved: offer.saved, label: offer.label };
}

/* كل تركيبات المنتج وسعر كل واحدة — لمعاينة المحرر ولحساب «من X» في الكروت.
   بترجع [] لو المنتج سعره واحد للكل أو عدد التركيبات أكبر من الحد. */
export function comboMatrix(p, now = Date.now(), max = 240) {
  const groups = Array.isArray(p?.variants) ? p.variants.filter((g) => g && String(g.name || '').trim() && Array.isArray(g.values) && g.values.length) : [];
  if (!groups.length || priceMode(p) === 'single') return [];
  let n = 1;
  for (const g of groups) n *= g.values.length;
  if (n > max) return [];
  let rows = [{}];
  for (const g of groups) {
    const next = [];
    for (const row of rows) for (const v of g.values) next.push({ ...row, [g.name]: v });
    rows = next;
  }
  return rows.map((o) => {
    const r = priceFor(p, o, now);
    return { key: comboKey(o), label: groups.map((g) => o[g.name]).join(' · '), opts: o, price: r.price, source: r.source, ok: r.ok };
  });
}

/* أقل/أعلى سعر ممكن للمنتج (لعرض «من X» في الكروت).
   في الوضع التفصيلي بنحسب من التركيبات الفعلية، فـ«من» ما تقولش رقم مش موجود. */
export function priceRange(p, now = Date.now()) {
  const base = effectivePrice(p, now);
  if (priceMode(p) === 'single') return { ok: base > 0, min: base, max: base, varies: false };
  const rows = comboMatrix(p, now);
  /* التركيبة المقفولة (ok:false) مالهاش سعر، فما تدخلش في «من/إلى».
     قبل كده كان السعر المخمّن بيدخل النطاق، فالكارت يقول «من X» لرقم مش موجود. */
  const all = rows.length
    ? rows.filter((r) => r.ok).map((r) => r.price).filter((n) => n > 0)
    : [base, ...optionPrices(p), ...Object.values(p?.combo_prices && typeof p.combo_prices === 'object' ? p.combo_prices : {}).map(Number).filter((n) => n > 0)];
  /* كل التركيبات مقفولة: مفيش نطاق سعر نعرضه */
  if (rows.length && !all.length) return { ok: false, min: 0, max: 0, varies: false };
  if (!all.length) return { ok: base > 0, min: base, max: base, varies: false };
  const min = Math.min(...all), max = Math.max(...all);
  return { ok: true, min, max, varies: min !== max };
}
/* مخزون لكل قيمة: group.stock = { [القيمة]: عدد } — لو القيمة مالهاش رقم يبقى مفيش حد خاص بيها */
export function optionStock(g, v) {
  if (!g || !g.stock || typeof g.stock !== 'object' || !(v in g.stock)) return null;
  const n = Number(g.stock[v]);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : null;
}
export const valueSoldOut = (g, v) => optionStock(g, v) === 0;
/* أقصى كمية متاحة حسب الاختيارات الحالية (null = بلا حد من الخيارات) */
export function optionAvail(p, opts) {
  let m = null;
  for (const g of Array.isArray(p?.variants) ? p.variants : []) {
    const n = optionStock(g, opts?.[g.name]);
    if (n !== null) m = m === null ? n : Math.min(m, n);
  }
  return m;
}
export function saleActive(p, now = Date.now()) {
  const cmp = Number(p?.compare_price) || 0;
  return cmp > (Number(p?.price) || 0) && (!p?.sale_ends_at || new Date(p.sale_ends_at).getTime() >= now);
}

/* أفضل عرض كمية: offers = [{qty, percent}] أو [{qty, total}] */
export function applyOffer(price, qty, offers) {
  const base = price * qty;
  let best = { total: base, label: '' };
  for (const o of Array.isArray(offers) ? offers : []) {
    const q = Number(o.qty) || 0;
    if (!q || qty < q) continue;
    let total = base;
    if (o.percent) total = base * (1 - Number(o.percent) / 100);
    else if (o.total) total = Number(o.total) * Math.floor(qty / q) + price * (qty % q);
    if (total < best.total) best = { total, label: o.label || '' };
  }
  return { total: Math.round(best.total * 100) / 100, saved: Math.round((base - best.total) * 100) / 100, label: best.label };
}

export function toCSV(rows, columns) {
  const esc = (v) => {
    let s = v === null || v === undefined ? '' : String(v);
    /* حماية من CSV/Formula injection: الاسم أو العنوان جاي من نموذج عام، لو بدأ بـ = + - @ إكسل هيعتبره معادلة.
       الأرقام والتليفونات الصريحة (مثل +201012345678 أو -5) بتفضل زي ما هي. */
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d[\d\s.,-]*$/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(',')).join('\n');
  return '﻿' + head + '\n' + body;
}

export function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

export function trackUrl(courier, no) {
  if (!no) return '';
  if (courier === 'bosta') return `https://bosta.co/tracking-shipment/?lang=ar&trackingNumber=${encodeURIComponent(no)}`;
  if (courier === 'aramex') return `https://www.aramex.com/eg/en/track/results?ShipmentNumber=${encodeURIComponent(no)}`;
  return '';
}

export const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export function ago(d, tx) {
  const T = tx || ((k, v) => String(k).replace(/\{1\}/g, v ? v[0] : ''));
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 90) return T('لحظات');
  if (s < 3600) return T('{1} دقيقة', [Math.round(s / 60)]);
  if (s < 86400) return T('{1} ساعة', [Math.round(s / 3600)]);
  return T('{1} يوم', [Math.round(s / 86400)]);
}

export const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export const GTM_RE = /^GTM-[A-Z0-9]{4,12}$/;
export const safeUrl = (u) => {
  const s = String(u || '').trim();
  if (!s) return '';
  if (s.startsWith('/') || s.startsWith('#')) return s;
  return /^https?:\/\//i.test(s) ? s : '';
};
export const youtubeId = (u) => {
  const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
};


/* ===== صور الخيارات (مثلاً صورة لكل لون): variants[i].images = { القيمة: رابط } ===== */
export const isHttpUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u);
/* صورة المنتج بحسب الاختيارات الحالية، أو '' لو مفيش */
export function optionImage(p, opts) {
  for (const g of (p && p.variants) || []) {
    const u = g && g.images && opts ? g.images[opts[g.name]] : '';
    if (isHttpUrl(u)) return u;
  }
  return '';
}
/* أول خيار له صور (غالباً اللون) */
export function swatchGroup(p) {
  return ((p && p.variants) || []).find((g) => g && g.images && (g.values || []).some((v) => isHttpUrl(g.images[v]))) || null;
}

/* الصورة الثانية = ظهر المنتج: لو القلب شغّال بتتشال من المعرض وتظهر بس لما العميل يضغط على المنتج */
export function splitImages(p, flip = true) {
  const im = (p && Array.isArray(p.images) ? p.images : []).filter(Boolean);
  if (flip && im.length >= 2) return { list: [im[0], ...im.slice(2)], back: im[1] };
  return { list: im, back: '' };
}
