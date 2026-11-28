import { NextResponse } from 'next/server';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { getStoreFast, storeKey, rateLimit, rateLimitDb, clientIp, readJson } from '../../../../lib/storeServer';
import { normalizePhone } from '../../../../lib/storeKit';
import { getT } from '../../../../lib/i18n/server';
const T = (k, v) => getT().T(k, v);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic'; 

/* تتبع الطلب للعميل: رقم الطلب + رقم الموبايل (أو الرابط السري بعد الطلب) */
export async function POST(req) {
  let body;
  try { body = await readJson(req); } catch { return NextResponse.json({ ok: false, error: T('بيانات غير صالحة') }, { status: 400 }); }
  if (!rateLimit(`track:${clientIp(req)}`, 15, 60_000)) return NextResponse.json({ ok: false, error: T('محاولات كثيرة') }, { status: 429 });

  let sb;
  try { sb = adminClient(); } catch { return NextResponse.json({ ok: false, error: T('غير متاح') }, { status: 500 }); }
  if (!(await rateLimitDb(sb, `track-db:${clientIp(req)}`, 20, 60_000))) return NextResponse.json({ ok: false, error: T('محاولات كثيرة') }, { status: 429 });
  const store = await getStoreFast(sb, body.slug);
  if (!store) return NextResponse.json({ ok: false, error: T('المتجر غير متاح') }, { status: 404 });

  /* بحث بالموبايل فقط: آخر 5 طلبات (بدون الاسم أو العنوان) */
  if (!body.token && !String(body.order_no || '').replace(/\D/g, '')) {
    const ph = normalizePhone(body.phone);
    if (!ph || ph.length < 10) return NextResponse.json({ ok: false, error: T('اكتب رقم الموبايل الذي طلبت به') });
    const { data: list } = await sb.from('orders')
      .select('order_no, status, items, total_price, courier, tracking_number, created_at')
      .eq('store_id', storeKey(store)).eq('customer_phone', ph).order('created_at', { ascending: false }).limit(5);
    if (!list || !list.length) return NextResponse.json({ ok: false, error: T('لم نجد طلبات بهذا الرقم') });
    return NextResponse.json({
      ok: true,
      list: list.map((o) => ({
        order_no: o.order_no, status: o.status, total: o.total_price, courier: o.courier, tracking_number: o.tracking_number, created_at: o.created_at,
        items: (Array.isArray(o.items) ? o.items : []).map((i) => ({ title: i.title, qty: i.qty, options: i.options })),
      })),
    });
  }

  let q = sb.from('orders').select('order_no, status, items, total_price, courier, tracking_number, created_at, updated_at, governorate, customer_name').eq('store_id', storeKey(store));
  if (body.token) q = q.eq('public_token', String(body.token));
  else {
    const no = parseInt(String(body.order_no).replace(/\D/g, ''), 10);
    if (!no) return NextResponse.json({ ok: false, error: T('اكتب رقم الطلب') });
    q = q.eq('order_no', no).eq('customer_phone', normalizePhone(body.phone));
  }
  const { data } = await q.maybeSingle();
  if (!data) return NextResponse.json({ ok: false, error: T('لم نجد طلباً بهذه البيانات') });
  /* سجل الحالات بأوقاتها (لو جدول order_status_log متشغّل؛ لو لأ بنكمّل من غيره) */
  let history = [];
  try {
    const { data: lg } = await sb.from('order_status_log').select('status, at').eq('store_id', String(storeKey(store))).eq('order_no', data.order_no).order('at', { ascending: true }).limit(30);
    if (Array.isArray(lg)) history = lg.map((x) => ({ status: x.status, at: x.at }));
  } catch { /* تجاهل */ }

  return NextResponse.json({
    ok: true,
    order: {
      order_no: data.order_no, status: data.status, total: data.total_price, courier: data.courier, tracking_number: data.tracking_number,
      created_at: data.created_at, updated_at: data.updated_at, governorate: data.governorate, history,
      first_name: String(data.customer_name || '').split(' ')[0],
      items: (Array.isArray(data.items) ? data.items : []).map((i) => ({ title: i.title, qty: i.qty, options: i.options })),
    },
  });
}
