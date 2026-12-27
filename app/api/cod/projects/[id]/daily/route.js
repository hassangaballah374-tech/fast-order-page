import { codCtx, ok, bad, validDay } from '../../../../../../lib/cod/server';
import { getProject, saveDaily, deleteDaily, listDaily } from '../../../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* سجل الإعلانات للمشروع */
export async function GET(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const project = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    return ok({ daily: await listDaily(ctx.ownerId, params.id, ctx.mode) });
  } catch (e) {
    return bad(e.message || 'تعذر التحميل', 500);
  }
}

/* إضافة/تحديث يوم إعلان. نفس اليوم ونفس الإعلان بيتحدّثوا مش بيتكرروا. */
export async function POST(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  const rows = Array.isArray(body.rows) ? body.rows : [body.row || body];
  const clean = rows.filter((r) => validDay(r && r.day));
  if (!clean.length) return bad('التاريخ مطلوب بصيغة YYYY-MM-DD');
  if (clean.length > 2000) return bad('عدد السطور كبير — قسّم الاستيراد');
  try {
    const project = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    const saved = await saveDaily(ctx.ownerId, params.id, clean, ctx.mode);
    return ok({ saved: saved.saved, skipped: saved.skipped || 0 });
  } catch (e) {
    return bad(e.message || 'تعذر الحفظ', 500);
  }
}

export async function DELETE(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return bad('محتاج id السطر');
  try {
    await deleteDaily(ctx.ownerId, id, ctx.mode);
    return ok({ deleted: true });
  } catch (e) {
    return bad(e.message || 'تعذر الحذف', 500);
  }
}
