import { NextResponse } from 'next/server';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { getStoreFast, getConfigFast, storeKey, priceCart, rateLimit, clientIp, readJson } from '../../../../lib/storeServer';
import { getT } from '../../../../lib/i18n/server';
const T = (k, v) => getT().T(k, v);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* معاينة السعر النهائي (منتجات + عرض + كوبون + شحن + رسوم) من السيرفر */
export async function POST(req) {
  let body; 
  try { body = await readJson(req); } catch { return NextResponse.json({ ok: false, error: T('بيانات غير صالحة') }, { status: 400 }); }
  if (!rateLimit(`quote:${clientIp(req)}`, 90, 60_000)) return NextResponse.json({ ok: false, error: T('محاولات كثيرة') }, { status: 429 });

  let sb;
  try { sb = adminClient(); } catch { return NextResponse.json({ ok: false, error: T('المتجر غير مهيأ') }, { status: 500 }); }
  const store = await getStoreFast(sb, body.slug);
  if (!store) return NextResponse.json({ ok: false, error: T('المتجر غير متاح') }, { status: 404 });
  const cfg = await getConfigFast(sb, storeKey(store));

  const priced = await priceCart(sb, store, cfg, { items: body.items, bump: body.bump, governorate: body.governorate, coupon: body.coupon });
  if (priced.errors?.length) return NextResponse.json({ ok: false, error: priced.errors[0] });

  let couponMsg = '';
  if (body.coupon) couponMsg = priced.coupon ? T('تم تطبيق الكود ✓') : (priced.couponCondition || T('كود الخصم غير صالح أو لا ينطبق على طلبك'));
  const after = priced.subtotal - priced.discount;
  const remainingFree = priced.freeOver > 0 ? Math.max(0, Math.round((priced.freeOver - after) * 100) / 100) : null;

  return NextResponse.json({
    ok: true, subtotal: priced.subtotal, discount: priced.discount, shipping: priced.shippingPending ? null : priced.shipping, shipping_pending: !!priced.shippingPending, cod_fee: priced.codFee, total: priced.total,
    free_over: priced.freeOver || 0, remaining_free: remainingFree,
    lines: priced.lines.map((l) => ({ product_id: l.product_id, bundle_id: l.bundle_id || null, title: l.title, qty: l.qty, line_total: l.line_total, saved: l.saved, offer: l.offer, bump: !!l.bump, pieces: l.pieces || null, bundle: l.bundle ? l.bundle.map((b) => ({ product_id: b.product_id, title: b.title, qty: b.qty })) : null })),
    coupon: priced.coupon ? { code: priced.coupon.code, freeShip: priced.coupon.freeShip } : null, couponMsg,
  });
}
