import { mergeConfig, applyOffer, effectivePrice, unitPrice, priceFor, optionImage, optionStock, mergeVariantGroups } from './storeKit';
import { bundleParts, bundleView, BUNDLE_REASON } from './bundles';
import { storeStateOf } from './billing';
import { activationOf, normalizePostFree, DEFAULT_POST_FREE, POST_FREE_KEY, FREE_ALLOWANCE, DEFAULT_FREE_KEY } from './activation';
import { ttl } from './ttl';
import { numVal } from './siteNumbers';

export async function getStoreBySlug(sb, slug) {
  const s = String(slug || '').toLowerCase().trim();
  if (!/^[a-z0-9-]{1,60}$/.test(s)) return null;
  const [{ data }, { data: kvRows }] = await Promise.all([
    sb.from('store_profiles').select('*').eq('store_slug', s).maybeSingle(),
    sb.from('platform_kv').select('key, value').in('key', ['commission_usd', POST_FREE_KEY]),
  ]);
  if (!data) return null;
  const kv = {};
  for (const r of kvRows || []) kv[r.key] = r.value;
  const mode = normalizePostFree(kv[POST_FREE_KEY]);
  /* عدّاد المنحة المجانية: كل طلب استقبله المتجر بيتحسب، ملغي أو لأ */
  const act = activationOf(data, await countStoreOrders(sb, storeKey(data)), mode);
  const row = { ...data, free_orders_used: act.used, free_allowance: act.allowance, post_free: act.mode };
  /* لو المتجر له منحة مجانية: المتبقي الفعلي بيحل محل القيمة المخزّنة (اللي بتتخصم عند التسليم بس) */
  if (act.allowance > 0) row.free_orders_left = act.remaining;
  const st = storeStatus(row, Number(kv.commission_usd) || 0, act.mode);
  return { ...row, live: st === 'ok' || st === 'due', reason: st };
}

/* حالة البيع: ok = يبيع، inactive = موقوف من الأدمن،
   due = خلص المجاني/الرصيد والواجهة لسه بتبيع ولوحة التاجر مقفولة، quota = الواجهة نفسها اتقفلت (post_free = storefront) */
export function storeStatus(s, platformCommission, postFree = DEFAULT_POST_FREE) {
  return storeStateOf(s, platformCommission, postFree);
}

/* عدد الطلبات اللي المتجر استقبلها — كل طلب بيتحسب، ملغي أو لأ (التاجر ميقدرش يسترجع المنحة بإلغاء الطلب)
   بكاش 5 ثواني زي باقي بيانات المتجر */
export const countStoreOrders = (sb, sid) => ttl(`cnt:${sid}`, 5_000, async () => {
  try {
    const { count, error } = await sb.from('orders').select('id', { count: 'exact', head: true }).eq('store_id', sid);
    if (error) return 0;
    return count || 0;
  } catch { return 0; }
});

/* شبكة أمان للتفعيل: لو متجر اتعمل ومتفعّلش أبداً (سياسة قاعدة بتمنع is_active = true من المتصفح،
   أو متجر قديم من أيام التفعيل اليدوي)، بنفتحه ونديله المنحة أول مرة يفتح التاجر لوحته.
   المتجر اللي الأدمن وقفه بعد ما اشتغل (متفعّل قبل كده أو ليه طلبات) مش بنلمسه. */
export async function ensureProvisioned(sb, store) {
  if (!store || store.is_active === true) return store;
  if (store.activated_at) return store;
  try {
    const taken = await countStoreOrders(sb, storeKey(store));
    if (taken > 0) return store;
    let allowance = FREE_ALLOWANCE;
    try {
      const { data: kv } = await sb.from('platform_kv').select('value').eq('key', DEFAULT_FREE_KEY).maybeSingle();
      const v = Math.floor(Number(kv?.value));
      if (v > 0) allowance = v;
    } catch { /* الافتراضي 25 */ }
    const { data: updated } = await sb.from('store_profiles')
      .update({ is_active: true, activated_at: new Date().toISOString(), free_orders_total: allowance, free_orders_left: allowance })
      .eq('user_id', storeKey(store)).select('*').maybeSingle();
    return updated || store;
  } catch { return store; }
}

/* ملخص تفعيل المتجر للتاجر (بيستخدمه /api/dashboard/activation) */
export async function activationSnapshot(sb, store) {
  const { data: kvRows } = await sb.from('platform_kv').select('key, value').in('key', ['commission_usd', POST_FREE_KEY]);
  const kv = {};
  for (const r of kvRows || []) kv[r.key] = r.value;
  const mode = normalizePostFree(kv[POST_FREE_KEY]);
  const act = activationOf(store, await countStoreOrders(sb, storeKey(store)), mode);
  const row = { ...store, free_orders_left: act.allowance > 0 ? act.remaining : store.free_orders_left };
  const state = storeStatus(row, Number(kv.commission_usd) || 0, mode);
  return { ...act, state, live: state === 'ok' || state === 'due' };
}

/* نسخة بكاش 5 ثواني لنداءات العدّادات وحساب الإجمالي (الطلب نفسه يقرأ دايماً من القاعدة مباشرة) */
export const getStoreFast = (sb, slug) => ttl(`sbs:${String(slug || '').toLowerCase().trim()}`, 5_000, () => getStoreBySlug(sb, slug));
export const getConfigFast = (sb, storeId) => ttl(`cfgf:${storeId}`, 5_000, () => getConfig(sb, storeId));

export const storeKey = (store) => String(store.user_id);

export async function getConfig(sb, storeId) {
  const { data } = await sb.from('store_config').select('config').eq('store_id', storeId).maybeSingle();
  return mergeConfig(data?.config);
}

export async function getZones(sb, storeId) {
  const { data } = await sb.from('store_shipping_zones').select('governorate, price, eta, enabled').eq('store_id', storeId).order('governorate');
  return (data || []).filter((z) => z.enabled !== false);
}

export async function checkCoupon(sb, storeId, code, subtotal, ctx = {}) {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return { ok: false, message: '' };
  const { data } = await sb.from('store_coupons').select('*').eq('store_id', storeId).eq('code', c).maybeSingle();
  if (!data || data.enabled === false) return { ok: false, message: 'كود الخصم غير صحيح' };
  const now = new Date();
  if (data.starts_at && new Date(data.starts_at) > now) return { ok: false, message: 'كود الخصم لم يبدأ بعد' };
  if (data.ends_at && new Date(data.ends_at) < now) return { ok: false, message: 'انتهت صلاحية كود الخصم' };
  if (data.max_uses !== null && data.max_uses !== undefined && data.uses >= data.max_uses) return { ok: false, message: 'تم استهلاك كود الخصم بالكامل' };
  if (Number(data.min_order) > 0 && subtotal < Number(data.min_order)) {
    return { ok: false, message: `الحد الأدنى للطلب ${Math.round(data.min_order)} للاستفادة من الكود` };
  }
  /* شروط إضافية: محافظات معينة / الطلب الأول فقط (condition:true = رفضه لازم يوقف الطلب مش يتجاهل الكود) */
  const govs = Array.isArray(data.governorates) ? data.governorates.filter(Boolean) : [];
  if (govs.length && ctx.governorate && !govs.includes(ctx.governorate)) {
    return { ok: false, condition: true, message: `الكود ده متاح فقط في: ${govs.join('، ')}` };
  }
  if (data.first_order_only && ctx.phone) {
    const { count } = await sb.from('orders').select('id', { count: 'exact', head: true }).eq('store_id', storeId).eq('customer_phone', ctx.phone).not('status', 'in', '(cancelled,returned)');
    if ((count || 0) > 0) return { ok: false, condition: true, message: 'الكود ده للطلب الأول فقط' };
  }
  let discount = 0;
  let freeShip = false;
  if (data.kind === 'percent') discount = (subtotal * Number(data.value)) / 100;
  else if (data.kind === 'fixed') discount = Math.min(Number(data.value), subtotal);
  else if (data.kind === 'free_ship') freeShip = true;
  discount = Math.round(discount * 100) / 100;
  return { ok: true, code: c, kind: data.kind, value: Number(data.value), discount, freeShip, message: 'تم تطبيق الكود' };
}

/* يسعّر السلة بالكامل من قاعدة البيانات (لا نثق في أي سعر قادم من المتصفح) */
export async function priceCart(sb, store, cfg, { items, bump, governorate, coupon, phone }) {
  const storeId = storeKey(store);
  const errors = [];
  const raw = (Array.isArray(items) ? items : []).slice(0, 20).map((i) => ({
    product_id: String(i?.product_id ?? ''),
    bundle_id: String(i?.bundle_id ?? ''),
    qty: Math.max(1, Math.min(50, parseInt(i?.qty, 10) || 1)),
    options: i?.options && typeof i.options === 'object' ? i.options : {},
  })).filter((i) => i.product_id || i.bundle_id);
  if (!raw.length) return { errors: ['السلة فارغة'] };

  /* الباقات: بنقرا الباقة وقطعها من القاعدة. السعر والمحتوى مش جايين من المتصفح */
  const clean = raw.filter((i) => !i.bundle_id);
  const bundleCart = raw.filter((i) => i.bundle_id);
  const bundleIds = [...new Set(bundleCart.map((i) => i.bundle_id))];
  const bundleRows = new Map();
  const bundleItems = new Map();
  if (bundleIds.length) {
    const [{ data: brows }, { data: bits }] = await Promise.all([
      sb.from('store_bundles').select('*').eq('store_id', storeId).in('id', bundleIds),
      sb.from('store_bundle_items').select('*').eq('store_id', storeId).in('bundle_id', bundleIds),
    ]);
    for (const b of brows || []) bundleRows.set(String(b.id), b);
    for (const r of bits || []) {
      const k = String(r.bundle_id);
      if (!bundleItems.has(k)) bundleItems.set(k, []);
      bundleItems.get(k).push(r);
    }
    for (const list of bundleItems.values()) list.sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  }

  const ids = [...new Set(clean.map((i) => i.product_id))];
  for (const list of bundleItems.values()) for (const r of list) ids.push(String(r.product_id));
  if (bump?.product_id) ids.push(String(bump.product_id));
  const { data: prods } = await sb.from('products').select('*').eq('store_id', storeId).in('id', [...new Set(ids)]);
  const map = new Map((prods || []).map((p) => [String(p.id), mergeVariantGroups(p)]));
  const tracked = (p) => p.track_stock !== false;

  const lines = [];
  for (const it of clean) {
    const p = map.get(it.product_id);
    if (!p || (p.status && p.status !== 'active')) { errors.push('منتج غير متاح'); continue; }
    if (tracked(p)) {
      const stock = Number(p.stock_quantity) || 0;
      if (stock < it.qty) {
        errors.push(stock <= 0 ? `نفدت كمية «${p.title}»` : `المتاح من «${p.title}» ${stock} فقط`);
        continue;
      }
    }
    const groups = Array.isArray(p.variants) ? p.variants : [];
    const opts = {};
    let optOk = true;
    for (const g of groups) {
      const chosen = it.options?.[g.name];
      if (!chosen || !Array.isArray(g.values) || !g.values.includes(chosen)) { optOk = false; break; }
      opts[g.name] = chosen;
    }
    if (!optOk) { errors.push(`اختر ${groups.map((g) => g.name).join(' و ')} لـ «${p.title}»`); continue; }
    let optShort = '';
    for (const g of groups) {
      const n = optionStock(g, opts[g.name]);
      if (n !== null && n < it.qty) { optShort = n <= 0 ? `نفد «${opts[g.name]}» من «${p.title}»` : `المتاح من «${p.title}» (${opts[g.name]}) ${n} فقط`; break; }
    }
    if (optShort) { errors.push(optShort); continue; }
    /* السعر: من التركيبة اللي العميل اختارها بالظبط. لو التركيبة ملتبسة أو مالهاش سعر،
       الطلب بيتقفل عليها بدل ما يتسعّر بالسعر الأساسي (سعر غلط بيطلع على حساب التاجر). */
    const pf = priceFor(p, opts);
    if (!pf.ok) {
      const combo = groups.map((g) => opts[g.name]).join(' · ');
      errors.push(pf.source === 'conflict'
        ? `سعر «${p.title}» (${combo}) مش محدد — التركيبة دي ليها أكتر من سعر. اختار تركيبة تانية أو تواصل معنا.`
        : `سعر «${p.title}» غير محدد حالياً. تواصل معنا عبر واتساب.`);
      continue;
    }
    const price = pf.price;
    const o = applyOffer(price, it.qty, p.offers);
    lines.push({
      product_id: String(p.id), title: p.title, image: optionImage(p, opts) || (Array.isArray(p.images) ? p.images[0] || '' : ''),
      price, qty: it.qty, options: opts, line_total: o.total, offer: o.label, saved: o.saved,
      unit_cost: Number(p.cost_price) || 0, track: tracked(p),
      /* أثر السعر في الطلب: من التركيبة ولا من القيمة ولا من السعر الأساسي، والسعر الأساسي نفسه */
      price_source: pf.source, base_price: effectivePrice(p),
    });
  }

  /* الباقات: سطر واحد بسعر الباقة، ومحتواه بيتسجل معاه للعرض والتفصيل في الطلب */
  for (const it of bundleCart) {
    const b = bundleRows.get(it.bundle_id);
    if (!b || (b.status && b.status !== 'active')) { errors.push('الباقة غير متاحة'); continue; }
    const parts = bundleParts(bundleItems.get(it.bundle_id) || [], map);
    const view = bundleView(b, parts);
    if (!view.available) { errors.push(`«${view.title}»: ${BUNDLE_REASON[view.reason] || 'الباقة غير متاحة'}`); continue; }
    const maxQ = Math.max(1, Math.min(50, Number(view.max_qty) || 5));
    if (it.qty > maxQ) { errors.push(`أقصى كمية من «${view.title}» ${maxQ}`); continue; }
    /* كل قطعة لازم تكفي: كمية القطعة × كمية الباقة */
    const short = parts.find((p) => (p.track && p.stock !== null && p.stock < p.qty * it.qty) || (p.option_stock !== null && p.option_stock < p.qty * it.qty));
    if (short) { errors.push(`المتاح من «${short.title}» في «${view.title}» مش كافي`); continue; }
    const unitCost = Math.round(parts.reduce((a, p) => a + (Number(p.unit_cost) || 0) * p.qty, 0) * 100) / 100;
    lines.push({
      product_id: null, bundle_id: view.id,
      title: view.title, image: view.images[0] || (parts[0] && parts[0].image) || '',
      price: view.price, qty: it.qty, options: {},
      line_total: Math.round(view.price * it.qty * 100) / 100,
      offer: 'باقة', saved: Math.round(view.saved * it.qty * 100) / 100,
      unit_cost: unitCost, track: false, pieces: view.pieces,
      bundle: parts.map((p) => ({
        product_id: p.product_id, title: p.title, image: p.image, qty: p.qty, options: p.options,
        unit_price: p.unit_price, unit_cost: Number(p.unit_cost) || 0, track: p.track,
      })),
    });
  }

  if (bump?.product_id && !errors.length) {
    const host = clean.map((i) => map.get(i.product_id)).find((p) => p?.upsell && String(p.upsell.product_id) === String(bump.product_id));
    const bp = map.get(String(bump.product_id));
    const groups = Array.isArray(bp?.variants) ? bp.variants : [];
    const okStock = bp && (!tracked(bp) || (Number(bp.stock_quantity) || 0) >= 1);
    if (host && bp && groups.length === 0 && (!bp.status || bp.status === 'active') && okStock) {
      const pct = Math.min(90, Math.max(0, Number(host.upsell.percent) || 0));
      const price = effectivePrice(bp);
      lines.push({
        product_id: String(bp.id), title: bp.title, image: Array.isArray(bp.images) ? bp.images[0] || '' : '',
        price, qty: 1, options: {}, line_total: Math.round(price * (1 - pct / 100) * 100) / 100, offer: pct ? `عرض خاص ${pct}%` : '',
        saved: Math.round(price * (pct / 100) * 100) / 100, unit_cost: Number(bp.cost_price) || 0, track: tracked(bp), bump: true,
      });
    }
  }

  if (errors.length) return { errors: [...new Set(errors)] };

  const subtotal = Math.round(lines.reduce((a, l) => a + l.line_total, 0) * 100) / 100;
  const cp = coupon ? await checkCoupon(sb, storeId, coupon, subtotal, { governorate, phone }) : { ok: false };
  const discount = cp.ok ? cp.discount : 0;

  /* الشحن: سعر المحافظة، وبعده السعر الافتراضي من شاشة الأرقام، وبعده «يتأكد على واتساب».
     نفس المصدر اللي العميل بيقراه على الشاشة — مفيش رقمين مختلفين.
     والشحن المجاني بيتطبق بس لو مفتاحه مفتوح في شاشة الأرقام. */
  const freeOver = numVal(cfg, 'free_ship') || 0;
  const defShip = numVal(cfg, 'ship_default');
  let shipping = 0;
  let shippingPending = false;
  if (governorate) {
    const zones = await getZones(sb, storeId);
    let priced = false;
    if (zones.length) {
      const z = zones.find((x) => x.governorate === governorate);
      if (!z) return { errors: ['التوصيل غير متاح لهذه المحافظة'] };
      const zp = Number(z.price);
      if (Number.isFinite(zp) && zp >= 0) { shipping = zp; priced = true; }
    } else if (defShip != null) { shipping = defShip; priced = true; }
    const after = subtotal - discount;
    if ((freeOver > 0 && after >= freeOver) || cp.freeShip) { shipping = 0; priced = true; }
    shippingPending = !priced; /* مفيش سعر معروف: الطلب بيمشي، والشحن بيتأكد على واتساب */
  }

  const codFee = Math.max(0, Number(cfg.payment?.cod_fee) || 0);
  const total = Math.max(0, Math.round((subtotal - discount + (shippingPending ? 0 : shipping) + codFee) * 100) / 100);
  const cost = Math.round(lines.reduce((a, l) => a + l.unit_cost * l.qty, 0) * 100) / 100;
  /* إحصائيات المنتجات: سطر الباقة بيتوزّع على قطعه (كمية + إيراد بنسبة سعر كل قطعة) */
  const statLines = [];
  for (const l of lines) {
    if (Array.isArray(l.bundle) && l.bundle.length) {
      const sum = l.bundle.reduce((a, p) => a + p.unit_price * p.qty, 0) || 1;
      for (const p of l.bundle) statLines.push({ product_id: p.product_id, qty: p.qty * l.qty, revenue: Math.round((l.line_total * (p.unit_price * p.qty)) / sum * 100) / 100 });
    } else {
      statLines.push({ product_id: l.product_id, qty: l.qty, revenue: l.line_total });
    }
  }
  return { lines, statLines, subtotal, discount, shipping, shippingPending, codFee, total, cost, freeOver, coupon: cp.ok ? cp : null, couponCondition: !cp.ok && cp.condition ? cp.message : '', errors: [] };
}

/* خصم المخزون للمنتجات المتتبَّعة (مع تراجع كامل لو فشل أي منتج) */
const optPairs = (l) => Object.entries(l.options && typeof l.options === 'object' ? l.options : {}).filter(([g, v]) => g && v);

/* مخزون المقاس/اللون (لو التاجر حدّد له رقم). لو الدالة مش متركّبة في Supabase نتجاهلها بدل ما نوقف الطلب */
async function takeOpt(sb, l, sign) {
  const done = [];
  for (const [g, v] of optPairs(l)) {
    const { data: ok, error } = await sb.rpc('take_option_stock', { p_product: String(l.product_id), p_group: g, p_value: v, p_qty: sign * l.qty });
    if (error) continue;
    if (ok === false) { for (const d of done) await sb.rpc('take_option_stock', { p_product: String(l.product_id), p_group: d[0], p_value: d[1], p_qty: -sign * l.qty }); return false; }
    done.push([g, v]);
  }
  return true;
}

/* سطر الباقة بيتفكّ لقطعه قبل خصم المخزون: كل قطعة بكميتها × كمية الباقة */
/* سطور المخزون من عناصر الطلب كما هي متسجلة.
   سطر الباقة لازم يفضل شايل bundle، وإلا قطعه بتخصم ومترجعش أبدًا (كان بيرجّع مخزون منتج "null"). */
export function stockLinesFromItems(items, tracked) {
  return (Array.isArray(items) ? items : []).map((i) => {
    const base = {
      product_id: i.product_id != null && i.product_id !== '' ? String(i.product_id) : null,
      bundle_id: i.bundle_id ? String(i.bundle_id) : null,
      title: i.title, options: i.options || {}, qty: Number(i.qty) || 1,
    };
    if (Array.isArray(i.bundle) && i.bundle.length) return { ...base, bundle: i.bundle, track: false };
    return { ...base, track: tracked ? tracked.has(String(base.product_id)) : true };
  });
}

const stockPartsOf = (l) => (Array.isArray(l.bundle) && l.bundle.length
  ? l.bundle.map((b) => ({
    product_id: String(b.product_id), title: b.title,
    qty: Math.max(1, (Number(b.qty) || 1) * (Number(l.qty) || 1)),
    options: b.options || {}, track: b.track !== false,
  }))
  : [{ product_id: String(l.product_id), title: l.title, qty: l.qty, options: l.options || {}, track: l.track !== false }]);

export async function takeStockForLines(sb, lines) {
  const taken = [];
  const rollback = async () => {
    for (const t of taken) {
      if (t.track) await sb.rpc('take_stock', { p_product: t.product_id, p_qty: -t.qty });
      await takeOpt(sb, t, -1);
    }
  };
  const parts = [];
  for (const l of lines) parts.push(...stockPartsOf(l));
  for (const l of parts) {
    if (l.track) {
      const { data: ok } = await sb.rpc('take_stock', { p_product: l.product_id, p_qty: l.qty });
      if (!ok) { await rollback(); return { ok: false, failed: l.title }; }
    }
    if (!(await takeOpt(sb, l, 1))) {
      if (l.track) await sb.rpc('take_stock', { p_product: l.product_id, p_qty: -l.qty });
      await rollback();
      return { ok: false, failed: l.title };
    }
    taken.push(l);
  }
  return { ok: true, taken };
}

export async function restoreStockForLines(sb, lines) {
  for (const l of lines) {
    for (const p of stockPartsOf(l)) {
      if (p.track) await sb.rpc('take_stock', { p_product: p.product_id, p_qty: -p.qty });
      await takeOpt(sb, p, -1);
    }
  }
}

export function orderRowItems(lines) {
  return lines.map((l) => ({
    product_id: l.product_id, title: l.title, image: l.image, price: l.price, qty: l.qty, options: l.options,
    line_total: l.line_total, offer: l.offer, bump: !!l.bump, unit_cost: l.unit_cost,
    /* لما السعر يجي من المقاس/اللون: بنسجّل مصدره والسعر الأساسي، عشان الطلب يوضّح ليه السعر مختلف */
    ...(l.price_source && l.price_source !== 'base' ? { price_source: l.price_source, base_price: Number(l.base_price) || 0 } : {}),
    ...(l.bundle_id ? {
      bundle_id: l.bundle_id,
      bundle: (l.bundle || []).map((b) => ({ product_id: b.product_id, title: b.title, qty: b.qty, options: b.options, unit_price: b.unit_price })),
    } : {}),
  }));
}

const hits = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) {
    /* ننظّف المفاتيح القديمة بس (بدل مسح الكل اللي كان بيصفّر عدّاد أي حد بيهاجم) */
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 120_000) hits.delete(k);
    if (hits.size > 5000) { let n = hits.size - 4000; for (const k of hits.keys()) { hits.delete(k); if (--n <= 0) break; } }
  }
  return arr.length <= max;
}

/* حد معدّل مشترك بين كل النسخ (عبر دالة rl_hit في Supabase). لو الدالة مش متشغّلة أو فيها خطأ، بنرجع للعدّاد المحلي. */
export async function rateLimitDb(sb, key, max, windowMs) {
  if (!rateLimit(key, max, windowMs)) return false; /* الفحص المحلي الأول (بدون شبكة) */
  try {
    const { data, error } = await sb.rpc('rl_hit', { p_key: key, p_window_s: Math.max(1, Math.round(windowMs / 1000)), p_max: max });
    if (error || typeof data !== 'boolean') return true;
    return data;
  } catch { return true; }
}

/* قراءة JSON بحد أقصى للحجم (افتراضي 64KB): بيمنع إغراق السيرفر بطلبات ضخمة. يرمي خطأ لو الحجم أو الصيغة غلط. */
export async function readJson(req, max = 65536) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > max) throw new Error('payload too large');
  const text = await req.text();
  if (text.length > max) throw new Error('payload too large');
  return JSON.parse(text);
}

export function clientIp(req) {
  const f = req.headers.get('x-forwarded-for') || '';
  return f.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
}
