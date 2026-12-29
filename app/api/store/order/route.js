import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { logEvent } from '../../../../lib/events';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { getStoreBySlug, storeKey, getConfig, rateLimitDb, priceCart, takeStockForLines, restoreStockForLines, orderRowItems, rateLimit, clientIp, readJson } from '../../../../lib/storeServer';
import { normalizePhone, isValidEgPhone } from '../../../../lib/storeKit';
import { runAfter } from '../../../../lib/after';
import { sendCapiPurchase } from '../../../../lib/capi';
import { getFlow } from '../../../../lib/storeData';
import { sendWaConfirm } from '../../../../lib/waCloud';
import { autoShipBosta } from '../../../../lib/bostaShip';
import { netLevel } from '../../../../lib/netRisk';
import { verifyTurnstile } from '../../../../lib/turnstile';
import { getT, getLang } from '../../../../lib/i18n/server';
import { getGateway, startPaymob, startFawry } from '../../../../lib/payments';
import { currencyCode } from '../../../../lib/siteNumbers';
const T = (k, v) => getT().T(k, v);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req) {
  let body;
  try { body = await readJson(req); } catch { return fail(T('بيانات غير صالحة')); }

  const ip = clientIp(req);
  if (!rateLimit(`order:${ip}`, 15, 60_000)) return fail(T('محاولات كثيرة، حاول بعد دقيقة'), 429);

  /* حماية البوت (اختيارية): لو TURNSTILE_SECRET_KEY مش متسجّل، أو Cloudflare مش متاح، بنكمّل الطلب عادي */
  const bot = await verifyTurnstile(body.ts || body.turnstile, ip);
  if (!bot.ok) return fail(T('تعذر التحقق إنك مش روبوت. حدّث الصفحة وحاول تاني.'), 403);

  let sb;
  try { sb = adminClient(); } catch { return fail(T('المتجر غير مهيأ بعد'), 500); }

  if (!(await rateLimitDb(sb, `order-db:${ip}`, 20, 60_000))) return fail(T('محاولات كثيرة، حاول بعد دقيقة'), 429);
  /* حد ساعي لكل IP (واسع عشان شبكات الموبايل المشتركة في مصر)؛ الحماية الأساسية هي حد الرقم بالأسفل */
  if (!(await rateLimitDb(sb, `order-h:${ip}`, 120, 3_600_000))) return fail(T('محاولات كثيرة، حاول بعد قليل'), 429);
  const store = await getStoreBySlug(sb, body.slug);
  if (!store) return fail(T('المتجر غير متاح'), 404);
  if (!store.live) return fail(T('الطلبات متوقفة مؤقتاً في هذا المتجر. تواصل مع صاحب المتجر.'), 403);
  const sid = storeKey(store);
  /* حد إضافي لكل متجر: بيمنع البوتات الموزّعة اللي بتلف على IPs كتير */
  if (!(await rateLimitDb(sb, `order-st:${sid}`, 90, 60_000))) return fail(T('محاولات كثيرة، حاول بعد دقيقة'), 429);
  const cfg = await getConfig(sb, sid);
  const prot = cfg.protection;

  const c = body.customer || {};
  const name = String(c.name || '').trim().slice(0, 120);
  const phone = normalizePhone(c.phone);
  if (phone && !(await rateLimitDb(sb, `order-ph:${storeKey(store)}:${phone}`, 5, 3_600_000))) return fail(T('محاولات كثيرة بنفس الرقم، حاول بعد قليل'), 429);
  const governorate = String(c.governorate || '').trim();
  const areaOn = cfg.checkout.areas !== false;
  const centerN = areaOn ? String(c.center || '').trim().slice(0, 80) : '';
  const villageN = areaOn ? (c.village === '__other' ? String(c.villageOther || '').trim().slice(0, 80) : String(c.village || '').trim().slice(0, 80)) : '';
  const address = [centerN, villageN, String(c.address || '').trim(), cfg.checkout.address2 ? String(c.address2 || '').trim() : ''].filter(Boolean).join(' - ').slice(0, 400);
  const detailLen = String(c.address || '').trim().length;
  const notes = String(c.notes || '').trim().slice(0, 500);
  /* رقم موبايل إضافي (اختياري): لو اتكتب لازم يكون رقم مصري صحيح، ولو غلط بنتجاهله ونعلّم الطلب بدل ما نرفض العميل */
  const phone2Raw = String(c.phone2 || '').trim();
  const phone2N = phone2Raw ? normalizePhone(phone2Raw) : '';
  const phone2Ok = !phone2Raw || isValidEgPhone(phone2N);
  const phone2 = phone2Ok ? phone2N : '';
  const email = cfg.checkout.email ? String(c.email || '').trim().slice(0, 120) : '';

  const payment = ['paymob', 'fawry', 'instapay'].includes(body.payment) ? body.payment : '';
  if (body.hp) return NextResponse.json({ ok: true, order_no: 0, token: '', total: 0 });

  const phoneOk = isValidEgPhone(phone);
  if (name.length < 2) return fail(T('اكتب اسمك بالكامل'));
  if (prot.validate_phone && !phoneOk) return fail(T('رقم الموبايل غير صحيح (اكتب 11 رقم يبدأوا بـ 01)'));
  if (!governorate) return fail(T('اختر المحافظة'));
  if (detailLen < 6) return fail(T('اكتب العنوان بالتفصيل'));

  const since = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  const [blockedRes, priced, recentRes, historyRes, otpRes, netRes] = await Promise.all([
    sb.from('store_blocklist').select('id').eq('store_id', sid).eq('phone', phone).eq('kind', 'order').maybeSingle(),
    priceCart(sb, store, cfg, { items: body.items, bump: body.bump, governorate, coupon: body.coupon, phone }),
    sb.from('orders')
      .select('id, status, items, public_token, order_no, created_at')
      .eq('store_id', sid).eq('customer_phone', phone)
      .gte('created_at', since(Math.max(24, Number(prot.block_duplicate_hours) || 12)))
      .order('created_at', { ascending: false }).limit(30),
    sb.from('orders').select('status').eq('store_id', sid).eq('customer_phone', phone).in('status', ['returned', 'cancelled']).limit(5),
    sb.from('store_blocklist').select('id').eq('store_id', sid).eq('phone', phone).eq('kind', 'otp').maybeSingle(),
    sb.rpc('network_risk_for', { p_phones: [phone] }),
  ]);
  if (blockedRes.data) return fail(T('تعذر إتمام الطلب حالياً. تواصل معنا عبر واتساب.'), 403);
  if (priced.errors?.length) return fail(priced.errors[0]);
  if (priced.couponCondition) return fail(T('{1}. شيل كود الخصم وكمّل الطلب.', [priced.couponCondition]));
  let gw = null;
  if (payment) {
    gw = await getGateway(sb, sid, payment);
    if (!gw?.enabled) return fail(T('وسيلة الدفع دي غير متاحة حالياً، اختر الدفع عند الاستلام.'));
  }
  /* الدفع الأونلاين: من غير رسوم الدفع عند الاستلام */
  const online = !!gw;
  const orderCodFee = online ? 0 : priced.codFee;
  const orderTotal = online ? Math.max(0, Math.round((priced.total - priced.codFee) * 100) / 100) : priced.total;
  const recent = recentRes.data;
  const history = historyRes.data;
  const otpHit = otpRes.data;

  const recentList = recent || [];
  let heldUntil = null;
  const dupHours = Number(prot.block_duplicate_hours) || 0;
  /* بصمة الطلب: المنتج/الباقة + الكمية + الخيارات. الكمية جزء منها عشان العميل اللي بيطلب
     نفس المنتج بكمية مختلفة مايتحسبش «طلب مكرر» ويتوقف طلبه. */
  const sigOf = (l) => `${l.bundle_id ? `bundle:${l.bundle_id}` : String(l.product_id)}x${Number(l.qty) || 1}${Object.keys(l.options || {}).length ? ':' + JSON.stringify(l.options) : ''}`;
  const myIds = priced.lines.map(sigOf).sort().join(',');
  if (dupHours > 0) {
    const dup = recentList.find((o) => o.status !== 'cancelled' && new Date(o.created_at) > new Date(since(dupHours))
      && (Array.isArray(o.items) ? o.items.map(sigOf).sort().join(',') : '') === myIds);
    if (dup) heldUntil = new Date(Date.now() + dupHours * 3600 * 1000).toISOString();
  }

  const todayCount = recentList.filter((o) => new Date(o.created_at) > new Date(since(24))).length;
  /* طلبات كتير بنفس الرقم في دقايق = سكريبت أو حد بيجرّب. علامة خطر، مش منع. */
  const last10 = recentList.filter((o) => new Date(o.created_at) > new Date(Date.now() - 10 * 60 * 1000)).length;
  const maxDay = Number(prot.max_orders_per_phone_day) || 0;
  if (maxDay > 0 && todayCount >= maxDay) return fail(T('وصلت للحد الأقصى من الطلبات اليوم. تواصل معنا عبر واتساب.'), 429);

  let risk = 0;
  const flags = [];
  const fillMs = Number(body.t) || 0;
  if (fillMs > 0 && fillMs < (Number(prot.min_fill_seconds) || 0) * 1000) { risk += 30; flags.push('fast_submit'); }
  if (Number(prot.flag_high_value) > 0 && orderTotal >= Number(prot.flag_high_value)) { risk += 20; flags.push('high_value'); }
  if (name.length < 4 || /\d/.test(name)) { risk += 15; flags.push('weird_name'); }
  if (detailLen < 12) { risk += 15; flags.push('short_address'); }
  if (todayCount >= 1) { risk += 15; flags.push('repeat_today'); }
  if (todayCount >= 3) { risk += 20; flags.push('repeat_high'); }
  if (last10 >= 2) { risk += 25; flags.push('rapid_orders'); }
  /* سجل الرقم: إلغاءات ومرتجعات سابقة = علامة خطر، مش منع للطلب */
  const hist = history || [];
  const cancelledN = hist.filter((h) => h.status === 'cancelled').length;
  const returnedN = hist.filter((h) => h.status === 'returned').length;
  if (cancelledN >= 1) { risk += 25; flags.push('cancelled_history'); }
  if (returnedN >= 2) { risk += 40; flags.push('returns_history'); }
  if (!phoneOk) { risk += 25; flags.push('bad_phone'); }
  if (!phone2Ok) { risk += 15; flags.push('bad_phone2'); }
  if (otpHit) { risk += 40; flags.push('otp_blocked'); }
  const nl = netLevel(netRes?.error ? null : (netRes?.data || [])[0]);
  if (nl === 'high') { risk += 35; flags.push('network_high'); } else if (nl === 'mid') { risk += 15; flags.push('network_returns'); }
  if (priced.shippingPending) flags.push('shipping_pending'); /* الشحن بيتأكد على واتساب */
  risk = Math.min(100, risk);
  if (heldUntil) { flags.push('duplicate_hold'); risk = Math.min(100, risk + 20); }
  if ((cfg.verify.flag_risk && risk >= (Number(cfg.verify.threshold) || 40)) || otpHit) flags.push('needs_verify');

  const stock = await takeStockForLines(sb, priced.lines);
  if (!stock.ok) return fail(T('نفدت كمية «{1}» للتو', [stock.failed]));

  const token = crypto.randomBytes(16).toString('hex');
  const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
  const safeUtm = {};
  for (const k of ['source', 'medium', 'campaign', 'content', 'ref', 'funnel', 'flow', 'ab']) if (utm[k]) safeUtm[k] = String(utm[k]).slice(0, 80);
  safeUtm.lang = getLang(); /* لغة العميل وقت الطلب: الرسائل بتتبعت له بنفس اللغة */

  const row = {
    store_id: sid, customer_name: name, customer_phone: phone, phone2: phone2 || null, email: email || null,
    governorate, address, notes: notes || null,
    items: orderRowItems(priced.lines),
    subtotal: priced.subtotal, discount: priced.discount, shipping_cost: priced.shipping, cod_fee: orderCodFee, total_price: orderTotal, cost_total: priced.cost,
    coupon_code: priced.coupon?.code || null, utm: safeUtm, risk_score: risk, flags, status: 'pending', source: 'storefront', public_token: token, hold_until: heldUntil,
    ...(online ? { payment_method: payment, payment_status: 'awaiting' } : {}),
  };

  const { data: created, error } = await sb.from('orders').insert([row]).select('id, order_no, public_token').single();
  if (error) {
    await restoreStockForLines(sb, stock.taken);
    console.error('ORDER_INSERT_ERROR', error.message, error.details, error.hint);
    await logEvent(sb, { source: 'order', message: `فشل تسجيل طلب: ${error.message}`, store_id: sid, meta: { code: error.code, details: error.details, hint: error.hint } });
    return fail(T('تعذر تسجيل الطلب، حاول مرة أخرى'), 500);
  }

  /* دفع أونلاين: نجهّز رابط/كود الدفع قبل أي حاجة تانية. لو فشل نلغي الطلب ونرجّع المخزون. */
  let pay = null;
  if (online) {
    const hostEnv = (process.env.PLATFORM_HOST || '').trim();
    const origin = hostEnv ? `https://${hostEnv}` : new URL(req.url).origin;
    const notifyUrl = `${origin}/api/webhooks/${payment}?s=${encodeURIComponent(String(sid))}`;
    const o = { id: created.id, order_no: created.order_no, store_id: sid, total: orderTotal };
    const cust = { name, phone, email, governorate, address };
    const res = payment === 'instapay'
      ? { ok: true }
      : payment === 'paymob'
      ? await startPaymob({ gw, order: o, customer: cust, notifyUrl, currency: currencyCode(cfg), redirectUrl: `${origin}/shop/${store.store_slug}/thank-you?paid=1` })
      : await startFawry({ gw, order: o, customer: cust, notifyUrl, currency: currencyCode(cfg) });
    if (!res.ok) {
      await sb.from('orders').update({ status: 'cancelled', payment_status: 'failed' }).eq('id', created.id);
      await restoreStockForLines(sb, stock.taken);
      await logEvent(sb, { source: 'payment', message: `فشل بدء الدفع (${payment}): ${res.error}`, store_id: sid, meta: { detail: res.detail || '' } });
      return fail(T('تعذر بدء الدفع الأونلاين الآن. جرّب الدفع عند الاستلام أو حاول لاحقاً.'), 502);
    }
    if (res.ref) await sb.from('orders').update({ payment_ref: res.ref }).eq('id', created.id);
    pay = payment === 'instapay'
      ? { type: 'instapay', address: String(gw.pub.address || '').slice(0, 120), name: String(gw.pub.account_name || '').slice(0, 120), note: String(gw.pub.note || '').slice(0, 300), amount: orderTotal, order_no: created.order_no }
      : payment === 'paymob' ? { type: 'redirect', url: res.url } : { type: 'fawry_ref', reference: res.reference, expires: res.expires };
  }

  await Promise.all([
    priced.coupon?.code ? sb.rpc('claim_coupon', { p_store: sid, p_code: priced.coupon.code }) : null,
    sb.from('abandoned_carts').update({ recovered: true, updated_at: new Date().toISOString() }).eq('store_id', sid).eq('phone', phone),
    sb.rpc('bump_store_stat', { p_store: sid, p_visits: 0, p_carts: 0, p_checkouts: 0, p_cross: priced.lines.some((l) => l.bump) ? 1 : 0 }),
  ]);

  /* إحصائيات الشراء لكل منتج (سطر الباقة بيتوزّع على قطعه) */
  try {
    for (const l of priced.statLines || priced.lines) await sb.rpc('bump_product_stat', { p_store: String(sid), p_product: String(l.product_id), p_views: 0, p_carts: 0, p_checkouts: 0, p_purchases: 1, p_units: l.qty, p_revenue: l.revenue != null ? l.revenue : l.line_total });
  } catch { /* لا نوقف الطلب */ }

  /* اختبار A/B: نسب الطلب للنسخة اللي الزائر شافها */
  try {
    const ab = String(safeUtm.ab || '');
    if (/^[0-9a-f-]{36}\.[a-d]$/.test(ab)) { const [tid, vid] = ab.split('.'); await sb.rpc('bump_ab', { p_store: String(sid), p_test: tid, p_variant: vid, p_view: 0, p_order: 1, p_revenue: orderTotal }); }
  } catch { /* لا نوقف الطلب */ }

  /* إحصائية خطوة الطلب داخل الفانل الكامل (لو الطلب جاي من فانل) */
  try {
    const fl = body.flow && typeof body.flow === 'object' ? body.flow : null;
    if (fl && fl.slug && fl.step) {
      const flow = await getFlow(sb, sid, String(fl.slug));
      const st = flow?.steps.find((x) => x.id === String(fl.step) && x.type === 'landing');
      if (st) await sb.rpc('bump_flow_step', { p_store: String(sid), p_flow: flow.id, p_step: st.id, p_view: 0, p_pass: 1, p_decline: 0, p_revenue: orderTotal });
    }
  } catch { /* لا نوقف الطلب */ }

  if (!heldUntil && !online) await runAfter(sendWaConfirm(sb, sid, { ...row, id: created.id, order_no: created.order_no }));
  if (!heldUntil && !online) await runAfter(autoShipBosta(sb, sid, { ...row, id: created.id, order_no: created.order_no }, 'immediate'));

  const eventId = `order-${created.order_no}`;
  if (!online) await runAfter(sendCapiPurchase(sb, sid, {
    order: { ...row },
    ip, ua: req.headers.get('user-agent') || '',
    url: `${new URL(req.url).origin}/shop/${store.store_slug}/thank-you`,
    eventId, currency: currencyCode(cfg),
  }));

  return NextResponse.json({ ok: true, order_no: created.order_no, token: created.public_token, total: orderTotal, event_id: eventId, held: !!heldUntil, hold_until: heldUntil, pay });
}
