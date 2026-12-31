/* باقات المنتجات: أكتر من منتج في عرض واحد بسعر واحد.
   التخزين: store_bundles + store_bundle_items (sql/bundles.sql).
   الخيارات (مقاس/لون) بتتثبّت من التاجر وقت بناء الباقة، فالعميل بيضيف الباقة زي ما هي.
   السعر والمخزون النهائي بيتحسبوا على السيرفر (lib/storeServer.js → priceCart) — الدوال هنا للعرض والتحقق. */
import { effectivePrice, priceView, optionImage, optionStock } from './storeKit';

export const BUNDLE_MAX_ITEMS = 12;
export const BUNDLE_DEFAULT_MAX_QTY = 5;
export const BUNDLE_MAX_QTY = 50;
export const BUNDLE_STATUS = ['active', 'draft'];

const asInt = (v, d = 1) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/* سبب إن الباقة مش متاحة للعرض (نص جاهز للترجمة) */
export const BUNDLE_REASON = {
  empty: 'الباقة مش متاحة حالياً',
  missing: 'فيه قطعة في الباقة مش متاحة',
  options: 'الباقة محتاجة تحديد المقاس/اللون من لوحة المتجر',
  stock: 'نفدت كمية قطعة من الباقة',
  price: 'سعر الباقة مش متظبط',
};

/* تنظيف اللي جاي من شاشة التاجر قبل الحفظ */
export function cleanBundle(b) {
  const title = String(b?.title || '').trim().slice(0, 120);
  const price = Math.max(0, Number(b?.price) || 0);
  const compare = Math.max(0, Number(b?.compare_price) || 0);
  const items = [];
  for (const it of Array.isArray(b?.items) ? b.items : []) {
    const product_id = String(it?.product_id || '');
    if (!product_id) continue;
    const qty = Math.max(1, Math.min(20, asInt(it?.qty, 1)));
    const options = {};
    for (const [k, v] of Object.entries(it?.options && typeof it.options === 'object' ? it.options : {})) {
      const name = String(k).slice(0, 40);
      const val = String(v).slice(0, 60);
      if (name && val) options[name] = val;
    }
    const at = items.findIndex((x) => x.product_id === product_id);
    if (at >= 0) { items[at] = { ...items[at], qty: Math.min(20, items[at].qty + qty) }; continue; }
    items.push({ product_id, qty, options });
  }
  return {
    title,
    description: String(b?.description || '').slice(0, 2000),
    images: (Array.isArray(b?.images) ? b.images : []).map(String).filter((u) => /^https?:\/\//i.test(u)).slice(0, 6),
    price,
    compare_price: compare > price ? compare : null,
    status: BUNDLE_STATUS.includes(b?.status) ? b.status : 'active',
    sort_order: Number(b?.sort_order) || 0,
    show_home: b?.show_home !== false,
    max_qty: Math.max(1, Math.min(BUNDLE_MAX_QTY, asInt(b?.max_qty, BUNDLE_DEFAULT_MAX_QTY))),
    items: items.slice(0, BUNDLE_MAX_ITEMS),
  };
}

/* قطع الباقة كمنتجات حقيقية (منتجات محذوفة بتتشال، والخيار المثبّت بيتحقق) */
export function bundleParts(items, byId) {
  const out = [];
  for (const it of items || []) {
    const p = byId.get(String(it.product_id));
    if (!p) continue;
    const groups = Array.isArray(p.variants) ? p.variants : [];
    const opts = {};
    let optsOk = true;
    for (const g of groups) {
      const v = it.options && it.options[g.name];
      if (!v || !Array.isArray(g.values) || !g.values.includes(v)) { optsOk = false; break; }
      opts[g.name] = v;
    }
    let optStock = null;
    if (optsOk) for (const g of groups) { const n = optionStock(g, opts[g.name]); if (n !== null) optStock = optStock === null ? n : Math.min(optStock, n); }
    out.push({
      product_id: String(p.id),
      title: p.title || '',
      image: (optsOk ? optionImage(p, opts) : '') || (Array.isArray(p.images) ? p.images[0] || '' : ''),
      qty: Math.max(1, Math.min(20, asInt(it.qty, 1))),
      options: opts,
      /* سعر القطعة في الباقة + علم «مش واضح»: التركيبة المقفولة سعرها مخمّن،
         فما بندخّلوش في أي مجموع بنعرضه، وبنسجّل إنه مقفول عشان الواجهة تقول كده */
      unit_price: optsOk ? priceView(p, opts).unit : effectivePrice(p),
      price_blocked: optsOk && !priceView(p, opts).ok,
      unit_cost: Number(p.cost_price) || 0,
      track: p.track_stock !== false,
      stock: p.track_stock === false ? null : Number(p.stock_quantity) || 0,
      option_stock: optStock,
      active: !p.status || p.status === 'active',
      needs_options: !optsOk,
    });
  }
  return out;
}

/* شكل الباقة للعرض: مجموع القطع، الوفر، وهل هي متاحة */
export function bundleView(b, parts) {
  const list = (parts || []).filter((p) => p.active);
  /* قطعة سعرها مش واضح ⇒ مجموع القطع نفسه مش معروف: مفيش رقم ولا ادعاء وفر */
  const blocked = list.some((p) => p.price_blocked);
  const partsTotal = blocked ? null : r2(list.reduce((a, p) => a + p.unit_price * p.qty, 0));
  const price = Math.max(0, Number(b?.price) || 0);
  const saved = blocked ? 0 : Math.max(0, r2(partsTotal - price));
  let reason = '';
  if (!list.length) reason = 'empty';
  else if (list.length !== (parts || []).length) reason = 'missing';
  else if (list.some((p) => p.needs_options)) reason = 'options';
  else if (list.some((p) => p.track && p.stock !== null && p.stock < p.qty)) reason = 'stock';
  else if (list.some((p) => p.option_stock !== null && p.option_stock < p.qty)) reason = 'stock';
  else if (!(price > 0)) reason = 'price';
  return {
    id: String(b.id),
    title: b.title || '',
    description: b.description || '',
    images: Array.isArray(b.images) ? b.images.filter(Boolean) : [],
    price,
    compare_price: Number(b.compare_price) || 0,
    show_home: b.show_home !== false,
    max_qty: Math.max(1, Math.min(BUNDLE_MAX_QTY, asInt(b.max_qty, BUNDLE_DEFAULT_MAX_QTY))),
    sort_order: Number(b.sort_order) || 0,
    items: list.map((p) => ({ product_id: p.product_id, title: p.title, image: p.image, qty: p.qty, options: p.options, unit_price: p.unit_price, price_blocked: !!p.price_blocked, track: p.track, stock: p.stock })),
    pieces: list.reduce((a, p) => a + p.qty, 0),
    parts_total: partsTotal,
    parts_blocked: blocked,
    saved,
    saved_pct: !blocked && partsTotal > 0 ? Math.round((saved / partsTotal) * 100) : 0,
    available: !reason,
    reason,
  };
}

/* سطر السلة: الباقة بتتضاف مرة واحدة بسعرها، ومحتواها بيتسجل معاها للعرض */
export function bundleCartLine(v, qty = 1) {
  return {
    bundle_id: v.id,
    title: v.title,
    image: (v.images && v.images[0]) || (v.items[0] && v.items[0].image) || '',
    price: v.price,
    qty: Math.max(1, Math.min(v.max_qty || BUNDLE_DEFAULT_MAX_QTY, asInt(qty, 1))),
    options: {},
    max_qty: v.max_qty || BUNDLE_DEFAULT_MAX_QTY,
    bundle: v.items.map((i) => ({ product_id: i.product_id, title: i.title, qty: i.qty, options: i.options, unit_price: i.unit_price, price_blocked: !!i.price_blocked, image: i.image })),
  };
}
