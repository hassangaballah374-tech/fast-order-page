// يستقبل إشعار فوري. الإشعار نفسه مجرد "تنبيه": مبنصدّقش اللي فيه، وبنسأل سيرفر فوري بطلب موقّع
// (status v2) عن حالة الطلب، ومش بنأكّد الدفع إلا لو رجع PAID بمبلغ مطابق.
import { NextResponse } from 'next/server';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { rateLimit, clientIp } from '../../../../lib/storeServer';
import { logEvent } from '../../../../lib/events';
import { getGateway, fawryStatus, finalizePaid } from '../../../../lib/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ok = () => NextResponse.json({ ok: true });

export async function POST(req) {
  if (!rateLimit(`fww:${clientIp(req)}`, 120, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });
  const url = new URL(req.url);
  const sid = url.searchParams.get('s') || '';
  let body;
  try { body = await req.json(); } catch { return ok(); }
  const orderId = String(body?.merchantRefNumber || body?.merchantRefNum || '').trim();
  if (!sid || !orderId) return ok();

  let sb;
  try { sb = adminClient(); } catch { return NextResponse.json({ ok: false }, { status: 500 }); }
  const gw = await getGateway(sb, sid, 'fawry');
  if (!gw?.enabled) return ok();
  const { data: o } = await sb.from('orders').select('id, total_price, payment_method, payment_status').eq('id', orderId).eq('store_id', sid).maybeSingle();
  if (!o || o.payment_method !== 'fawry' || o.payment_status === 'paid') return ok();

  const st = await fawryStatus({ gw, orderId: o.id });
  const paid = st && Number(st.statusCode) === 200 && String(st.orderStatus || '').toUpperCase() === 'PAID' && Number(st.paymentAmount) >= Number(o.total_price) - 0.001;
  if (!paid) {
    if (st) await logEvent(sb, { level: 'info', source: 'payment', message: `فوري: الطلب ${o.id} لسه غير مدفوع`, store_id: sid, meta: { status: st.orderStatus, code: st.statusCode } });
    return ok();
  }
  const { data: sp } = await sb.from('store_profiles').select('store_slug').eq('user_id', sid).maybeSingle();
  const hostEnv = (process.env.PLATFORM_HOST || '').trim();
  await finalizePaid(sb, { storeId: sid, orderId: o.id, ref: st.referenceNumber, origin: hostEnv ? `https://${hostEnv}` : url.origin, slug: sp?.store_slug || '' });
  return ok();
}
