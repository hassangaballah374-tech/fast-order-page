import { NextResponse } from 'next/server';
import { adminClient, userFromRequest, isAdminUser, staffAllows } from '../../../../lib/supabaseAdmin';
import { purgeStoreData, isDay, cleanTypes } from '../../../../lib/purge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

/* حذف بيانات متجر في مدى تاريخ، للأنواع اللي المستخدم اختارها بس.
   بيتنفذ بالسيرفر (service role) عشان الحذف ميفشلش بصمت لو الـRLS ماسمحش،
   وبنرجّع عدد الصفوف المحذوفة في كل نوع عشان الرسالة تقول الحقيقة. */
export async function POST(req) {
  let sb;
  try { sb = adminClient(); } catch { return bad('السيرفر غير مهيأ', 500); }
  const user = await userFromRequest(req, sb);
  if (!user) return bad('غير مصرح', 401);

  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }

  const storeId = String(body.store_id || user.id);
  let allowed = isAdminUser(user) || storeId === user.id;
  if (!allowed) allowed = await staffAllows(sb, user, storeId, 'orders');
  if (!allowed) return bad('غير مصرح', 403);

  const from = String(body.from || '');
  const to = String(body.to || '');
  if (!isDay(from) || !isDay(to) || from > to) return bad('حدّد مدى تاريخ صحيح');
  if ((Date.parse(to) - Date.parse(from)) / 86400000 > 366) return bad('المدى أطول من سنة');

  const types = cleanTypes(body.types);
  if (!types.length) return bad('اختار نوع بيانات واحد على الأقل');
  const productId = body.product_id ? String(body.product_id) : null;
  if (productId && !types.includes('productStats')) return bad('اختار إحصائيات المنتجات');

  const dryRun = body.dry_run === true;

  try {
    const res = await purgeStoreData(sb, { storeId, from, to, types, productId, dryRun });
    return NextResponse.json({ ok: true, dry_run: dryRun, from, to, types, ...res });
  } catch (e) {
    return bad(e?.message || 'تعذر الحذف', 500);
  }
}
