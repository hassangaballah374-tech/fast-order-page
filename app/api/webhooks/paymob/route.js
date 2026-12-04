// يستقبل إشعار Paymob (Transaction Processed) ويأكّد الدفع.
// الأمان: بنتحقق من HMAC-SHA512 بسر التاجر + نطابق المبلغ + نتأكد إن الطلب بتاع نفس المتجر. أي حاجة غلط = بنتجاهلها.
import { NextResponse } from 'next/server';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { rateLimit, clientIp } from '../../../../lib/storeServer';
import { logEvent } from '../../../../lib/events';
import { getGateway, paymobHmacOk, finalizePaid } from '../../../../lib/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ok = () => NextResponse.json({ ok: true });

export async function POST(req) {
  if (!rateLimit(`pmw:${clientIp(req)}`, 120, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const url = new URL(req.url);
  const sid = url.searchParams.get('s') || '';
  const hmac = url.searchParams.get('hmac') || '';
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  if (!sid || body?.type !== 'TRANSACTION' || !body.obj) return ok();

  let sb;
  try { sb = adminClient(); } catch { return NextResponse.json({ ok: false }, { status: 500 }); }
  const gw = await getGateway(sb, sid, 'paymob');
  if (!gw?.enabled) return ok();

  const obj = body.obj;
  if (!paymobHmacOk(obj, hmac, gw.sec.hmac_secret)) {
    await logEvent(sb, { level: 'warn', source: 'payment', message: 'Paymob: توقيع HMAC غير صحيح', store_id: sid });
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  /* لازم عملية ناجحة ومكتملة وغير مسترجعة */
  if (obj.success !== true || obj.pending === true || obj.is_refunded === true || obj.is_voided === true || obj.error_occured === true) return ok();

  const orderId = String(obj.order?.merchant_order_id || obj.payment_key_claims?.extra?.order_id || '');
  if (!orderId) return ok();
  const { data: o } = await sb.from('orders').select('id, total_price, payment_method, payment_status').eq('id', orderId).eq('store_id', sid).maybeSingle();
  if (!o || o.payment_method !== 'paymob') return ok();
  if (Number(obj.amount_cents) !== Math.round(Number(o.total_price) * 100)) {
    await logEvent(sb, { level: 'warn', source: 'payment', message: `Paymob: المبلغ مش مطابق للطلب ${orderId}`, store_id: sid, meta: { got: obj.amount_cents, want: Math.round(Number(o.total_price) * 100) } });
    return ok();
  }
  const { data: sp } = await sb.from('store_profiles').select('store_slug').eq('user_id', sid).maybeSingle();
  const hostEnv = (process.env.PLATFORM_HOST || '').trim();
  await finalizePaid(sb, { storeId: sid, orderId: o.id, ref: obj.id, origin: hostEnv ? `https://${hostEnv}` : url.origin, slug: sp?.store_slug || '' });
  return ok();
}
