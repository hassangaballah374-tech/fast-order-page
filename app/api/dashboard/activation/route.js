import { NextResponse } from 'next/server';
import { adminClient, userFromRequest, isAdminUser } from '../../../../lib/supabaseAdmin';
import { activationSnapshot } from '../../../../lib/storeServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* ملخص تفعيل المتجر للتاجر: كام طلب مستخدم من المنحة المجانية، وكام فاضل، وهل لوحة التحكم مقفولة.
   الأدمن يقدر يقرأ أي متجر بـ store_id. */
export async function POST(req) {
  let sb;
  try { sb = adminClient(); } catch { return NextResponse.json({ ok: false, error: 'السيرفر غير مهيأ' }, { status: 500 }); }
  const user = await userFromRequest(req, sb);
  if (!user) return NextResponse.json({ ok: false, error: 'غير مصرح' }, { status: 401 });

  let body = {};
  try { body = await req.json(); } catch { /* بدون جسم */ }
  const admin = isAdminUser(user);
  const sid = admin && body.store_id ? String(body.store_id) : user.id;

  const { data: store } = await sb.from('store_profiles').select('*').eq('user_id', sid).maybeSingle();
  if (!store) return NextResponse.json({ ok: true, store: false, state: 'none' });

  const snap = await activationSnapshot(sb, store);
  return NextResponse.json({ ok: true, store: true, ...snap });
}
