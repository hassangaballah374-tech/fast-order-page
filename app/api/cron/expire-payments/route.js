import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { logEvent } from '../../../../lib/events';
import { restoreStockForLines } from '../../../../lib/storeServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y); };
const LIMIT = 100;

/* إلغاء الطلبات الأونلاين اللي ما اتدفعتش وإرجاع المخزون:
   Paymob بعد ساعتين، فوري بعد 49 ساعة (كود الدفع صالح 48). الحماية: CRON_SECRET (Authorization: Bearer). */
export async function GET(req) {
  const secret = process.env.CRON_SECRET || '';
  const auth = String(req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!secret || !same(secret, auth)) return NextResponse.json({ ok: false }, { status: 401 });
  let sb; try { sb = adminClient(); } catch { return NextResponse.json({ ok: false }, { status: 500 }); }

  const cut = { paymob: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), fawry: new Date(Date.now() - 49 * 3600 * 1000).toISOString() };
  let n = 0;
  for (const method of ['paymob', 'fawry']) {
    const { data: rows } = await sb.from('orders').select('id, store_id, items, status').eq('payment_method', method).eq('payment_status', 'awaiting').lte('created_at', cut[method]).limit(LIMIT);
    for (const o of rows || []) {
      /* update مشروط: لو الدفع وصل في نفس اللحظة مش هيتلغي */
      const { data: done } = await sb.from('orders').update({ status: 'cancelled', payment_status: 'failed' }).eq('id', o.id).eq('payment_status', 'awaiting').select('id').maybeSingle();
      if (!done) continue;
      try {
        const items = Array.isArray(o.items) ? o.items : [];
        const ids = [...new Set(items.map((i) => String(i.product_id)))];
        const tracked = new Set();
        if (ids.length) {
          const { data: prods } = await sb.from('products').select('id, track_stock').in('id', ids);
          (prods || []).forEach((p) => { if (p.track_stock !== false) tracked.add(String(p.id)); });
        }
        const lines = items.map((i) => ({ product_id: String(i.product_id), qty: Number(i.qty) || 1, title: i.title, options: i.options || {}, track: tracked.has(String(i.product_id)) }));
        await restoreStockForLines(sb, lines);
      } catch { /* لا نوقف */ }
      n += 1;
    }
  }
  if (n) await logEvent(sb, { level: 'info', source: 'payment', message: `إلغاء ${n} طلب أونلاين غير مدفوع` });
  return NextResponse.json({ ok: true, cancelled: n });
}
