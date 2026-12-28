/* الدفع الأونلاين: Paymob (Intention API + Unified Checkout) وفوري (Pay at Fawry).
   كل المفاتيح بتتقرا من store_payment_gateways على السيرفر بس. أي تأكيد دفع بيتم بعد تحقق من السيرفر (HMAC لـ Paymob، واستعلام موقّع لفوري). */
import crypto from 'crypto';
import { sendWaConfirm } from './waCloud';
import { autoShipBosta } from './bostaShip';
import { sendCapiPurchase } from './capi';
import { runAfter } from './after';
import { logEvent } from './events';

export const PROVIDERS = ['paymob', 'fawry', 'instapay'];

export async function getGateway(sb, storeId, provider) {
  if (!PROVIDERS.includes(provider)) return null;
  const { data } = await sb.from('store_payment_gateways').select('enabled, public_config, secret_config').eq('store_id', storeId).eq('provider', provider).maybeSingle();
  if (!data) return null;
  return { enabled: !!data.enabled, pub: data.public_config || {}, sec: data.secret_config || {} };
}

/* أي بوابات مفعّلة لمتجر (للعرض في صفحة الطلب): بترجع أسماء فقط، مفيش مفاتيح */
export async function enabledProviders(sb, storeId) {
  const { data } = await sb.from('store_payment_gateways').select('provider, enabled, public_config, secret_config').eq('store_id', storeId).eq('enabled', true);
  return (data || []).filter((r) => (r.provider === 'instapay' ? !!String(r.public_config?.address || '').trim() : r.provider === 'paymob' ? r.secret_config?.secret_key && r.secret_config?.hmac_secret && r.public_config?.public_key && r.public_config?.integration_card : r.secret_config?.security_key && r.public_config?.merchant_code)).map((r) => r.provider);
}

const sha256 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(String(a || '').toLowerCase()), y = Buffer.from(String(b || '').toLowerCase()); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };
const cents = (n) => Math.round(Number(n) * 100);

/* ───────── Paymob ───────── */
const PAYMOB_API = 'https://accept.paymob.com/v1/intention/';
const PAYMOB_CHECKOUT = 'https://eg.checkout.paymob.com/';

export async function startPaymob({ gw, order, customer, notifyUrl, redirectUrl, currency }) {
  const ids = [Number(gw.pub.integration_card), Number(gw.pub.integration_wallet)].filter((n) => Number.isFinite(n) && n > 0);
  if (!ids.length || !gw.sec.secret_key || !gw.pub.public_key) return { ok: false, error: 'bad_config' };
  const amount = cents(order.total);
  const [first, ...rest] = String(customer.name || 'Customer').trim().split(/\s+/);
  const body = {
    amount, currency: String(currency || 'EGP'), payment_methods: ids,
    items: [{ name: `Order ${order.order_no}`, amount, description: `Order ${order.order_no}`, quantity: 1 }],
    billing_data: {
      first_name: first || 'Customer', last_name: rest.join(' ') || 'NA', email: customer.email || 'noreply@example.com',
      phone_number: customer.phone || 'NA', country: 'EG', city: customer.governorate || 'NA', street: customer.address || 'NA', building: 'NA', floor: 'NA', apartment: 'NA',
    },
    special_reference: String(order.id), extras: { order_id: String(order.id), store: String(order.store_id) },
    notification_url: notifyUrl, redirection_url: redirectUrl,
  };
  try {
    const res = await fetch(PAYMOB_API, { method: 'POST', headers: { Authorization: `Token ${gw.sec.secret_key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.client_secret) return { ok: false, error: 'provider_error', detail: JSON.stringify(j).slice(0, 300) };
    return { ok: true, url: `${PAYMOB_CHECKOUT}?publicKey=${encodeURIComponent(gw.pub.public_key)}&clientSecret=${encodeURIComponent(j.client_secret)}`, ref: String(j.intention_order_id || j.id || '') };
  } catch (e) { return { ok: false, error: 'network', detail: String(e.message || e).slice(0, 200) }; }
}

/* ترتيب الحقول حسب وثائق Paymob لـ Transaction Processed callback */
const HMAC_KEYS = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id', 'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending', 'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success'];
const dig = (o, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
export function paymobHmacOk(obj, hmac, secret) {
  if (!obj || !hmac || !secret) return false;
  const str = HMAC_KEYS.map((k) => { const v = dig(obj, k); return v == null ? '' : String(v); }).join('');
  const calc = crypto.createHmac('sha512', secret).update(str, 'utf8').digest('hex');
  return safeEq(calc, hmac);
}

/* ───────── Fawry (Pay at Fawry: كود دفع) ───────── */
const fawryBase = (gw) => (gw.pub.sandbox === '1' ? 'https://atfawry.fawrystaging.com' : 'https://www.atfawry.com');

export async function startFawry({ gw, order, customer, notifyUrl, currency }) {
  const code = gw.pub.merchant_code, key = gw.sec.security_key;
  if (!code || !key) return { ok: false, error: 'bad_config' };
  const amount = Number(Number(order.total).toFixed(2));
  const ref = String(order.id);
  const method = 'PayAtFawry';
  const signature = sha256(`${code}${ref}${''}${method}${amount.toFixed(2)}${key}`);
  const body = {
    merchantCode: code, merchantRefNum: ref, customerMobile: customer.phone, customerEmail: customer.email || 'noreply@example.com', customerName: customer.name || undefined,
    amount, currencyCode: String(currency || 'EGP'), language: 'ar-eg', description: `Order ${order.order_no}`,
    chargeItems: [{ itemId: String(order.order_no), description: `Order ${order.order_no}`, price: amount, quantity: 1 }],
    paymentMethod: method, paymentExpiry: Date.now() + 48 * 3600 * 1000, orderWebHookUrl: notifyUrl, signature,
  };
  try {
    const res = await fetch(`${fawryBase(gw)}/ECommerceWeb/Fawry/payments/charge`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || Number(j.statusCode) !== 200 || !j.referenceNumber) return { ok: false, error: 'provider_error', detail: JSON.stringify(j).slice(0, 300) };
    return { ok: true, reference: String(j.referenceNumber), expires: body.paymentExpiry, ref: String(j.referenceNumber) };
  } catch (e) { return { ok: false, error: 'network', detail: String(e.message || e).slice(0, 200) }; }
}

/* حالة طلب فوري من سيرفر فوري نفسه (مش من اللي جاي في الـ webhook). */
export async function fawryStatus({ gw, orderId }) {
  const code = gw.pub.merchant_code, key = gw.sec.security_key;
  if (!code || !key) return null;
  const signature = sha256(`${code}${orderId}${key}`);
  const url = `${fawryBase(gw)}/ECommerceWeb/Fawry/payments/status/v2?merchantCode=${encodeURIComponent(code)}&merchantRefNumber=${encodeURIComponent(orderId)}&signature=${signature}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const j = await res.json().catch(() => null);
    return res.ok ? j : null;
  } catch { return null; }
}

/* ───────── بعد تأكيد الدفع ───────── */
/* بيعلّم الطلب مدفوع مرة واحدة بس (idempotent) وبعدين يشغّل اللي كان متأجل: واتساب، شحن بوسطة، CAPI. */
export async function finalizePaid(sb, { storeId, orderId, ref, origin, slug }) {
  const { data: o } = await sb.from('orders').update({ payment_status: 'paid', ...(ref ? { payment_ref: String(ref) } : {}) })
    .eq('id', orderId).eq('store_id', storeId).eq('payment_status', 'awaiting').select('*').maybeSingle();
  if (!o) return false;
  await logEvent(sb, { level: 'info', source: 'payment', message: `دفع مؤكد للطلب ${o.order_no}`, store_id: storeId, meta: { method: o.payment_method, ref } }).catch(() => {});
  if (!o.hold_until) {
    await runAfter(sendWaConfirm(sb, storeId, o));
    await runAfter(autoShipBosta(sb, storeId, o, 'immediate'));
  }
  await runAfter(sendCapiPurchase(sb, storeId, { order: o, ip: '', ua: '', url: `${origin}/shop/${slug}/thank-you`, eventId: `order-${o.order_no}` }));
  return true;
}
