#!/usr/bin/env node
/* فحص تسعير التركيبات من غير قاعدة بيانات ومن غير سيرفر.
   بياخد نسخة من lib/ في مجلد مؤقت، بيحوّلها لـ ESM، وبيشغّل دوال السيرفر الحقيقية
   (priceCart / orderRowItems) على عميل Supabase وهمي.

   التشغيل:  node scripts/variant-pricing-check.mjs
   بيرجع كود 1 لو أي فحص فشل. */
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, cpSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- 1) نسخة قابلة للتشغيل بـ node من lib/ ---------- */
function prep() {
  const tmp = mkdtempSync(path.join(tmpdir(), 'vp-'));
  cpSync(path.join(root, 'lib'), path.join(tmp, 'lib'), { recursive: true });
  writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ type: 'module' }));
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const full = path.join(dir, f);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      if (!f.endsWith('.js')) continue;
      let src = readFileSync(full, 'utf8');
      src = src.replace(/(from\s+['"])(\.[^'"]*)(['"])/g, (m, a, spec, c) => {
        if (/\.[a-z]+$/i.test(spec)) return m;
        const abs = path.resolve(path.dirname(full), spec);
        if (existsSync(abs + '.js')) return `${a}${spec}.js${c}`;
        if (existsSync(path.join(abs, 'index.js'))) return `${a}${spec}/index.js${c}`;
        return m;
      });
      writeFileSync(full, src);
    }
  };
  walk(path.join(tmp, 'lib'));
  return tmp;
}

const tmp = prep();
const storeKit = await import(pathToFileURL(path.join(tmp, 'lib/storeKit.js')).href);
const { priceCart, orderRowItems } = await import(pathToFileURL(path.join(tmp, 'lib/storeServer.js')).href);
const { bundleParts, bundleView, bundleCartLine } = await import(pathToFileURL(path.join(tmp, 'lib/bundles.js')).href);
const { mergeConfig, comboKey, priceFor, priceRange, unitPrice, hasOptionPricing, priceView, PRICE_OK, PRICE_UNAVAILABLE } = storeKit;

/* ---------- 2) عميل Supabase وهمي ---------- */
const TABLES = {};
const table = (rows, single = null) => {
  const q = {
    select: () => q, eq: () => q, in: () => q, order: () => q, limit: () => q, gte: () => q, not: () => q,
    maybeSingle: () => Promise.resolve({ data: single, error: null }),
    then: (ok, no) => Promise.resolve({ data: rows, error: null }).then(ok, no),
  };
  return q;
};
const sb = {
  from: (name) => table(TABLES[name] || [], TABLES[`${name}:one`] ?? null),
  rpc: async () => ({ data: true, error: null }),
};

/* ---------- 3) المتجر والإعدادات ---------- */
const STORE = { user_id: 'store-1', store_slug: 'spike-test', is_active: true };
const cfg = {
  ...mergeConfig({}),
  nums: { free_ship: { on: true, v: 1500 }, ship_default: { on: true, v: 60 } },
  payment: { cod_fee: 15 },
};
TABLES.store_shipping_zones = [
  { governorate: 'القاهرة', price: 50, eta: '', enabled: true },
  { governorate: 'الجيزة', price: 50, eta: '', enabled: true },
];
TABLES.store_coupons = [];
TABLES['store_coupons:one'] = { code: 'SAVE10', kind: 'percent', value: 10, enabled: true, min_order: 0, uses: 0, max_uses: null };

/* ---------- 4) المنتج: لونين × 3 مقاسات، تركيبة واحدة بسعر مختلف ---------- */
const SIZE = 'المقاس';
const COLOR = 'اللون';
const COMBO = comboKey({ [SIZE]: 'L', [COLOR]: 'أحمر' });

const shirt = {
  id: 'p-shirt', store_id: 'store-1', status: 'active', title: 'تيشيرت أوفرسايز',
  price: 300, compare_price: null, track_stock: false, stock_quantity: 100,
  price_mode: 'options',
  variants: [
    { name: SIZE, values: ['S', 'M', 'L'], prices: { L: 330 } },
    { name: COLOR, values: ['أحمر', 'أزرق'] },
  ],
  combo_prices: { [COMBO]: 350 },
  images: [], offers: [],
};

/* منتج بنفس الخيارات بس من غير أي تسعير تفصيلي — لازم يفضل زي ما هو */
const plain = {
  id: 'p-plain', store_id: 'store-1', status: 'active', title: 'تيشيرت عادي',
  price: 300, track_stock: false, stock_quantity: 100,
  variants: [{ name: SIZE, values: ['S', 'M', 'L'] }, { name: COLOR, values: ['أحمر', 'أزرق'] }],
  images: [], offers: [],
};

/* منتج ملتبس: المقاس واللون الاتنين لهم سعر، ومفيش سعر للتركيبة */
const clash = {
  id: 'p-clash', store_id: 'store-1', status: 'active', title: 'تيشيرت ملتبس',
  price: 300, track_stock: false, stock_quantity: 100,
  price_mode: 'options',
  variants: [
    { name: SIZE, values: ['M', 'L'], prices: { L: 330 } },
    { name: COLOR, values: ['أحمر', 'أزرق'], prices: { أحمر: 320 } },
  ],
  images: [], offers: [],
};

/* نفس المنتج الملتبس بس على الوضع القديم 'auto' (منتج اتعمل قبل ما الوضع يتحدد): لازم يفضل بيبيع */
const legacy = { ...clash, id: 'p-legacy', title: 'تيشيرت قديم', price_mode: undefined };
delete legacy.price_mode;

TABLES.products = [shirt, plain, clash, legacy];

/* ---------- 5) الفحوص ---------- */
let failed = 0;
const eq = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} ${label}: ${JSON.stringify(got)}${ok ? '' : `  (المتوقع ${JSON.stringify(want)})`}`);
};
const optsOf = (size, color) => ({ [SIZE]: size, [COLOR]: color });

console.log('\n— سعر التركيبة الواحدة —');
eq('S / أزرق (مالهاش سعر خاص) = السعر الأساسي', priceFor(shirt, optsOf('S', 'أزرق')), { ok: true, price: 300, source: 'base' });
eq('L / أزرق (سعر المقاس) = 330', priceFor(shirt, optsOf('L', 'أزرق')), { ok: true, price: 330, source: 'option' });
eq('L / أحمر (سعر التركيبة) = 350', priceFor(shirt, optsOf('L', 'أحمر')), { ok: true, price: 350, source: 'combo' });
eq('قبل ما العميل يختار = السعر الأساسي', priceFor(shirt, {}), { ok: true, price: 300, source: 'base' });
eq('منتج من غير تسعير تفصيلي = السعر الأساسي', priceFor(plain, optsOf('L', 'أحمر')), { ok: true, price: 300, source: 'base' });
eq('«سعر واحد للكل» بيتجاهل أسعار الخيارات', priceFor({ ...shirt, price_mode: 'single' }, optsOf('L', 'أحمر')), { ok: true, price: 300, source: 'base' });
eq('تركيبة ملتبسة في «سعر لكل خيار» = مقفولة (مش سعر مخمّن)', priceFor(clash, optsOf('L', 'أحمر')), { ok: false, price: 330, source: 'conflict' });
eq('نفس التركيبة على الوضع القديم auto = الأعلى (زي السلوك القديم، وما بتقفش)', priceFor(legacy, optsOf('L', 'أحمر')), { ok: true, price: 330, source: 'option' });
eq('سعر صفر = مقفول', priceFor({ ...plain, price: 0 }, optsOf('S', 'أحمر')), { ok: false, price: 0, source: 'noprice' });
eq('نطاق السعر «من/إلى» من التركيبات الفعلية', priceRange(shirt), { ok: true, min: 300, max: 350, varies: true });
eq('unitPrice للعرض بيرجّع رقم', unitPrice(shirt, optsOf('L', 'أحمر')), 350);
eq('hasOptionPricing بيحترم «سعر واحد للكل»', hasOptionPricing({ ...shirt, price_mode: 'single' }), false);

console.log('\n— السلة والطلب (دوال السيرفر الحقيقية) —');
const cart = {
  items: [
    { product_id: 'p-shirt', qty: 2, options: optsOf('L', 'أحمر') },
    { product_id: 'p-shirt', qty: 1, options: optsOf('L', 'أزرق') },
    { product_id: 'p-shirt', qty: 1, options: optsOf('S', 'أحمر') },
  ],
  governorate: 'القاهرة', coupon: 'SAVE10',
};
const priced = await priceCart(sb, STORE, cfg, cart);
eq('أخطاء', priced.errors, []);
eq('أسعار السطور', priced.lines.map((l) => l.price), [350, 330, 300]);
eq('إجمالي السطور', priced.lines.map((l) => l.line_total), [700, 330, 300]);
eq('المجموع الفرعي', priced.subtotal, 1330);
eq('خصم 10%', priced.discount, 133);
eq('الشحن (القاهرة)', priced.shipping, 50);
eq('رسوم الدفع عند الاستلام', priced.codFee, 15);
eq('الإجمالي', priced.total, 1262);

const rec = orderRowItems(priced.lines);
eq('سطر الطلب 1', { price: rec[0].price, qty: rec[0].qty, line_total: rec[0].line_total, options: rec[0].options, price_source: rec[0].price_source, base_price: rec[0].base_price },
  { price: 350, qty: 2, line_total: 700, options: optsOf('L', 'أحمر'), price_source: 'combo', base_price: 300 });
eq('سطر الطلب 2', { price: rec[1].price, price_source: rec[1].price_source, base_price: rec[1].base_price }, { price: 330, price_source: 'option', base_price: 300 });
eq('سطر الطلب 3 (سعر أساسي: مفيش حقول زيادة)', { price: rec[2].price, price_source: rec[2].price_source }, { price: 300, price_source: undefined });

console.log('\n— السلة من غير تركيبة بسعرها —');
const legacyCart = await priceCart(sb, STORE, cfg, { items: [{ product_id: 'p-legacy', qty: 1, options: optsOf('L', 'أحمر') }], governorate: 'القاهرة' });
eq('المنتج القديم الملتبس بيفضل بيبيع بالأعلى', legacyCart.errors, []);
eq('سعره = الأعلى (330)', legacyCart.lines[0] && legacyCart.lines[0].price, 330);

const blocked = await priceCart(sb, STORE, cfg, { items: [{ product_id: 'p-clash', qty: 1, options: optsOf('L', 'أحمر') }], governorate: 'القاهرة' });
eq('الطلب بيتقفل على التركيبة الملتبسة', blocked.errors.length, 1);
console.log(`   رسالة الخطأ: ${blocked.errors[0]}`);

console.log('\n— «هتدفع كام عند الباب» = سعر التركيبة × الكمية + الشحن + رسوم الاستلام —');
const door = await priceCart(sb, STORE, cfg, { items: [{ product_id: 'p-shirt', qty: 2, options: optsOf('L', 'أحمر') }], governorate: 'القاهرة' });
const unit = door.lines[0].price, q = door.lines[0].qty;
/* نفس حساب بلوك «هتدفع كام عند الباب»: سعر التركيبة × الكمية + الشحن + رسوم الدفع عند الاستلام */
const doorTotal = Math.round((unit * q + door.shipping + door.codFee) * 100) / 100;
eq('سعر التركيبة', unit, 350);
eq('الإجمالي عند الباب (350×2 + 50 شحن + 15 رسوم)', doorTotal, 765);
eq('يطابق إجمالي الطلب بالظبط', doorTotal, door.total);

console.log('\n— منتج من غير تسعير تفصيلي: نفس السلوك القديم —');
const old = await priceCart(sb, STORE, cfg, { items: [{ product_id: 'p-plain', qty: 2, options: optsOf('L', 'أحمر') }], governorate: 'القاهرة' });
eq('سعر السطر', old.lines[0].price, 300);
eq('المجموع الفرعي', old.subtotal, 600);
eq('الإجمالي (600 + 50 شحن + 15 رسوم)', old.total, 665);

console.log('\n— الشريط السفلي على تركيبة مقفولة —');
/* الشريط السفلي وسطر «إجمالي المنتجات» وسطر السلة كلهم بيقروا السعر من priceView.
   التركيبة الملتبسة لازم ترجّع حالة «غير متاح» مع مفيش رقم — مش رقم مخمّن. */
const blockedBar = priceView(clash, optsOf('L', 'أحمر'), 2);
eq('حالة الشريط السفلي على تركيبة مقفولة', blockedBar.state, PRICE_UNAVAILABLE);
eq('قيمة الشريط السفلي = مفيش رقم', blockedBar.total, null);
eq('الشريط السفلي عمره ما يطبع رقم على تركيبة مقفولة', typeof blockedBar.total === 'number', false);
eq('سعر الوحدة كمان مفيش', blockedBar.unit, null);
eq('نفس التركيبة على الوضع القديم auto بيفضل رقم (ما بتقفش)', priceView(legacy, optsOf('L', 'أحمر'), 2).total, 660);
eq('تركيبة مسعّرة: سطر الإجمالي = سعر التركيبة × الكمية', priceView(shirt, optsOf('L', 'أحمر'), 2).total, 700);
eq('ونفس رقم سطر السلة من السيرفر', priceView(shirt, optsOf('L', 'أحمر'), 2).total, priced.lines[0].line_total);
eq('عرض الكمية (offers) بيتحسب من نفس السعر', priceView({ ...shirt, offers: [{ qty: 2, total: 600 }] }, optsOf('L', 'أحمر'), 2).total, 600);
eq('منتج سعره صفر: الشريط السفلي «غير متاح» كمان', priceView({ ...plain, price: 0 }, optsOf('S', 'أحمر'), 1).state, PRICE_UNAVAILABLE);

console.log('\n— صفحة المنتج ما بتقراش السعر من غير ok —');
/* حارس على النمط نفسه: أي قراءة مباشرة لسعر الحل في صفحة المنتج (من غير ما تسأل ok)
   بترجّع الرقم المخمّن للشريط السفلي. الصفحة لازم تعدّي على priceView بس. */
const pdp = readFileSync(path.join(root, 'components/shop/ProductView.jsx'), 'utf8');
eq('صفحة المنتج بتاخد السعر من priceView', /priceView\(p, opts, qty\)/.test(pdp), true);
eq('مفيش قراءة مباشرة لسعر الحل (pf.price / offer.total / unitPrice)', /\bpf\.price\b|\boffer\.total\b|\bunitPrice\(/.test(pdp), false);

console.log('\n— نطاق «من/إلى» ما بيحسبش التركيبة المقفولة —');
/* منتج كل تركيبته ملتبسة: مفيش أي سعر نعرضه، فالنطاق نفسه مقفول */
const allBlocked = {
  id: 'p-allblocked', store_id: 'store-1', status: 'active', title: 'تيشيرت مقفول',
  price: 300, track_stock: false, stock_quantity: 100, price_mode: 'options',
  variants: [
    { name: SIZE, values: ['M', 'L'], prices: { M: 310, L: 340 } },
    { name: COLOR, values: ['أحمر', 'أزرق'], prices: { أحمر: 320, أزرق: 330 } },
  ],
  images: [], offers: [],
};
eq('نطاق منتج كل تركيباته مقفولة = مفيش سعر', priceRange(allBlocked), { ok: false, min: 0, max: 0, varies: false });
eq('نطاق المنتج الملتبس بيتحسب من التركيبات المسعّرة بس', priceRange(clash), { ok: true, min: 300, max: 330, varies: true });
eq('التركيبة المقفولة في نفس المنتج', priceFor(clash, optsOf('L', 'أحمر')).ok, false);

console.log('\n— الباقات: قطعة مقفولة ما تدخلش في مجموع —');
const bundle = { id: 'b-1', title: 'باقة تجربة', price: 500, status: 'active', max_qty: 5 };
const byId = new Map([[shirt.id, shirt], [clash.id, clash]]);
const okParts = bundleParts([{ product_id: 'p-shirt', qty: 1, options: optsOf('L', 'أحمر') }], byId);
const okView = bundleView(bundle, okParts);
eq('باقة سليمة: مجموع القطع = سعر التركيبة', okView.parts_total, 350);
eq('باقة سليمة: الباقة متاحة', okView.available, true);
const mixParts = bundleParts([
  { product_id: 'p-shirt', qty: 1, options: optsOf('L', 'أحمر') },
  { product_id: 'p-clash', qty: 1, options: optsOf('L', 'أحمر') },
], byId);
eq('القطعة المقفولة معلّمة في الباقة', mixParts[1].price_blocked, true);
const mixView = bundleView(bundle, mixParts);
eq('مجموع القطع مش رقم', mixView.parts_total, null);
eq('مفيش ادعاء وفر', mixView.saved, 0);
eq('نسبة الوفر مش رقم', mixView.saved_pct, 0);
eq('الباقة نفسها لسه بتتباع بسعرها', mixView.available, true);
eq('سطر الباقة في السلة شايل العلم', bundleCartLine(mixView, 1).bundle.some((i) => i.price_blocked), true);

console.log('\n— كل سطح بيع بيعدّي على priceView —');
/* حارس نمط: أي سطح بيقرأ سعر من unitPrice/overridePrice بيرجّع الرقم المخمّن
   للتركيبة المقفولة. كل الأسطح لازم تعدّي على priceView (اللي بيسأل ok الأول). */
const SURFACES = [
  'components/shop/ProductView.jsx',
  'components/shop/LandingView.jsx',
  'components/shop/FunnelView.jsx',
  'components/shop/OrbitView.jsx',
  'components/shop/browseKit.jsx',
  'components/shop/ui.jsx',
  'components/shop/LooksView.jsx',
  'components/shop/RunwayView.jsx',
  'components/shop/StudioView.jsx',
  'components/shop/FittingRoom.jsx',
  'components/dash/screens/Bundles.jsx',
];
for (const f of SURFACES) {
  const src = readFileSync(path.join(root, f), 'utf8');
  eq(`${f}: بيعدّي على priceView`, /priceView\(/.test(src), true);
  eq(`${f}: مفيش قراءة سعر من غير ok`, /\bunitPrice\(|\boverridePrice\(/.test(src), false);
}
const bundlesSrc = readFileSync(path.join(root, 'lib/bundles.js'), 'utf8');
eq('lib/bundles.js: بيعدّي على priceView', /priceView\(/.test(bundlesSrc), true);
eq('lib/bundles.js: مفيش unitPrice', /\bunitPrice\(/.test(bundlesSrc), false);

console.log(`\n${failed ? `❌ فشل ${failed} فحص` : '✅ كل الفحوص نجحت'}\n`);
process.exit(failed ? 1 : 0);
