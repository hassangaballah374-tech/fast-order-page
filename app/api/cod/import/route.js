import { codCtx, ok, bad, validDay } from '../../../../lib/cod/server';
import { getProject, saveDaily } from '../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* حفظ سطور مستوردة من CSV بعد ما المستخدم شاف المعاينة */
export async function POST(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  const projectId = String(body.project_id || '');
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (!projectId) return bad('محتاج المشروع');
  if (!rows.length) return bad('مفيش سطور تحفظها');
  if (rows.length > 5000) return bad('الملف كبير — قسّمه لأجزاء');
  const clean = rows.filter((r) => validDay(r && r.day)).map((r) => ({ ...r, source: 'csv' }));
  if (!clean.length) return bad('مفيش سطور بتاريخ صحيح');
  try {
    const project = await getProject(ctx.ownerId, projectId, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    const saved = await saveDaily(ctx.ownerId, projectId, clean, ctx.mode);
    return ok({ saved: saved.saved, skipped: saved.skipped || 0 });
  } catch (e) {
    return bad(e.message || 'تعذر الحفظ', 500);
  }
}
