import { NextResponse } from 'next/server';
import { adminClient } from '../../../../lib/supabaseAdmin';
import { rateLimit } from '../../../../lib/storeServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* العميل بيسجّل رقم عملية التحويل (انستا باي) على طلبه. التحقق بالتوكن العام للطلب. */
export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* فاضي */ }
  const token = String(body.token || '').slice(0, 120);
  const ref = String(body.ref || '').replace(/[^\w\-\s.@]/g, '').trim().slice(0, 40);
  if (!token || ref.length < 4) return NextResponse.json({ ok: false, error: 'اكتب رقم العملية (4 خانات على الأقل)' }, { status: 400 });
  if (!rateLimit(`payref:${token}`, 6, 60_000)) return NextResponse.json({ ok: false, error: 'محاولات كثيرة، استنى شوية' }, { status: 429 });
  let sb; try { sb = adminClient(); } catch { return NextResponse.json({ ok: false }, { status: 500 }); }
  const { data } = await sb.from('orders').update({ payment_ref: ref }).eq('public_token', token).eq('payment_method', 'instapay').eq('payment_status', 'awaiting').select('id').maybeSingle();
  return data ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: 'تعذر تسجيل الرقم' }, { status: 404 });
}
