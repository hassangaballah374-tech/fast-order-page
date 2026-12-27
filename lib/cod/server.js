import { NextResponse } from 'next/server';
import { adminClient, userFromRequest } from '../supabaseAdmin';

export const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
export const ok = (data = {}) => NextResponse.json({ ok: true, ...data });

/* التخزين المحلي مسموح بس للتطوير: لازم COD_LOCAL_STORE=1 والطلب جاي من localhost.
   الاتنين مع بعض — عشان مفيش أي طريق يفتحه على Vercel حتى لو المتغير اتحط بالغلط. */
export function localAllowed(req) {
  if (process.env.COD_LOCAL_STORE !== '1') return false;
  const host = String(req.headers.get('host') || '').split(':')[0].toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';
}

/* هوية المستخدم: من توكن Supabase بتاعه، أو مالك محلي في وضع التطوير.
   كل استعلام بعد كده بيتقيّد بـ ownerId، فمستخدم ميشوفش بيانات مستخدم تاني. */
export async function codCtx(req) {
  if (localAllowed(req)) return { mode: 'local', ownerId: 'local-dev', user: { id: 'local-dev', email: 'local@dev' } };
  let sb;
  try {
    sb = adminClient();
  } catch {
    return { error: 'السيرفر مش متظبط: مفتاح Supabase مش موجود', status: 500 };
  }
  const user = await userFromRequest(req, sb);
  if (!user) return { error: 'سجّل الدخول الأول', status: 401, auth: true };
  return { mode: 'supabase', ownerId: user.id, user, sb };
}

export function validDay(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
}
