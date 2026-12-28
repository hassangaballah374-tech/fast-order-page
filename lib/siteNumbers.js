/* كل رقم أو شرط في المتجر بيتحكم فيه التاجر: القيمة، شرط يظهر معاها، ومفتاح إظهار/إخفاء.
   التخزين: cfg.nums = { [key]: { on, v, c } }
   - v فاضي أو on مقفول ⇒ الرقم مش موجود، والمتجر مايعرضش أي حاجة (ولا صفر ولا شرطة).
   - القيم الافتراضية هي نفس أرقام النهاردة، والمفاتيح اللي بتظهر فعلاً بتبدأ مفتوحة،
     فالمتجر بيفضل زي ما هو لحظة التركيب. */

export const NUM_DEFS = [
  { k: 'free_ship', g: 'shipping', v: 1500, on: true, legacy: (cfg) => cfg?.shipping?.free_over },
  { k: 'ship_default', g: 'shipping', v: 60, on: true, legacy: (cfg) => cfg?.shipping?.default_price },
  { k: 'delivery_days', g: 'shipping', v: '', on: false, cond: true },
  { k: 'returns_days', g: 'policies', v: '', on: false, cond: true },
  { k: 'size_exchange', g: 'policies', v: '', on: false, text: true, days: true },
  { k: 'first_code', g: 'offer', v: '', on: false, text: true, cond: true },
  { k: 'scarcity_threshold', g: 'product', v: '', on: false, legacy: (cfg) => cfg?.scarcity?.threshold },
  { k: 'low_stock', g: 'product', v: 2, on: false },
  { k: 'size_unit', g: 'product', v: 1, on: false, flag: true },
  { k: 'qty_max', g: 'cart', v: 50, on: true },
  { k: 'protect_dup_hours', g: 'protection', v: 6, on: true, legacy: (cfg) => cfg?.protection?.block_duplicate_hours },
  { k: 'protect_max_orders', g: 'protection', v: 3, on: true, legacy: (cfg) => cfg?.protection?.max_orders_per_phone_day },
  { k: 'protect_min_fill', g: 'protection', v: 3, on: true, legacy: (cfg) => cfg?.protection?.min_fill_seconds },
  { k: 'protect_high_value', g: 'protection', v: 3000, on: true, legacy: (cfg) => cfg?.protection?.flag_high_value },
  { k: 'popup_delay', g: 'timing', v: '', on: false, legacy: (cfg) => cfg?.popup?.delay },
  { k: 'popup_interval', g: 'timing', v: '', on: false, legacy: (cfg) => cfg?.popup?.interval },
  { k: 'downsell_delay', g: 'timing', v: '', on: false, legacy: (cfg) => cfg?.downsell?.delay_seconds },
  { k: 'popup_max', g: 'timing', v: '', on: false, legacy: (cfg) => cfg?.popup?.max_per_visit },
  { k: 'currency_code', g: 'money', v: 'EGP', on: true, text: true },
  { k: 'announcement_en', g: 'text', v: '', on: false, text: true },
];

const DEF = (key) => NUM_DEFS.find((x) => x.k === key) || {};

/* بيرجع { on, v, c } — v = رقم أو نص، أو null لو الخانة فاضية أو المفتاح مقفول */
export function numOf(cfg, key) {
  const d = DEF(key);
  const box = (cfg && cfg.nums && cfg.nums[key]) || null;
  const legacyV = typeof d.legacy === 'function' ? d.legacy(cfg) : undefined;
  const legacySet = legacyV !== undefined && legacyV !== null && legacyV !== '';
  /* من غير صندوق على شاشة الأرقام: قيمة قديمة حطها التاجر بنفسه = مفتوح.
     مفيش قيمة خالص = مقفول، مهما كان نوع الرقم. */
  let on = box && box.on !== undefined ? !!box.on : (box ? d.on !== false : (legacySet ? true : d.on !== false));
  let v = box && box.v !== undefined && box.v !== '' ? box.v : (box ? '' : (legacySet ? legacyV : d.v));
  if (v === undefined || v === null || v === '') v = box ? '' : d.v;
  const c = box && box.c ? String(box.c) : '';
  if (d.text) {
    const s = v === '' || v === null || v === undefined ? '' : String(v).trim();
    return { on: on && !!s, v: s || null, c };
  }
  const n = Number(v);
  const ok = Number.isFinite(n) && n > 0;
  return { on: on && ok, v: ok ? n : null, c };
}

/* رقم جاهز للعرض، أو null لو مش مفعّل/فاضي */
export const numVal = (cfg, key) => { const r = numOf(cfg, key); return r.on ? r.v : null; };
export const numCond = (cfg, key) => { const r = numOf(cfg, key); return r.on ? r.c : ''; };
export const numText = (cfg, key) => { const r = numOf(cfg, key); return r.on && typeof r.v === 'string' ? r.v : null; };

/* كود العملة للبكسلات والـ JSON-LD: من المتجر، وأي متجر قديم لسه على EGP */
export function currencyCode(cfg) {
  const r = numOf(cfg, 'currency_code');
  return r.on && r.v ? String(r.v).toUpperCase().slice(0, 3) : 'EGP';
}
