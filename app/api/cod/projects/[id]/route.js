import { codCtx, ok, bad } from '../../../../../lib/cod/server';
import { getProject, updateProject, deleteProject, getSettings, listDaily, listDeliveries, listDismissals, listProjects } from '../../../../../lib/cod/store';
import { today } from '../../../../../lib/cod/defaults';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* كل بيانات المشروع مرة واحدة: المشروع، السطور، التوصيل، تنبيهات النهارده، الإعدادات */
export async function GET(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const project = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    const [settings, daily, deliveries, dismissed] = await Promise.all([
      getSettings(ctx.ownerId, ctx.mode),
      listDaily(ctx.ownerId, params.id, ctx.mode),
      listDeliveries(ctx.ownerId, params.id, ctx.mode),
      listDismissals(ctx.ownerId, params.id, today(), ctx.mode),
    ]);
    return ok({ project, settings, daily, deliveries, dismissed });
  } catch (e) {
    return bad(e.message || 'تعذر تحميل المشروع', 500);
  }
}

/* تعديل المشروع (كل الحقول مرة واحدة — الواجهة بتبعت الحالة الكاملة) */
export async function PATCH(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  try {
    const current = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!current) return bad('المشروع مش موجود', 404);
    const next = { ...current, ...(body.project || {}) };
    const saved = await updateProject(ctx.ownerId, params.id, next, ctx.mode);
    return ok({ project: saved });
  } catch (e) {
    return bad(e.message || 'تعذر الحفظ', 500);
  }
}

export async function DELETE(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const current = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!current) return bad('المشروع مش موجود', 404);
    await deleteProject(ctx.ownerId, params.id, ctx.mode);
    return ok({ deleted: true });
  } catch (e) {
    return bad(e.message || 'تعذر الحذف', 500);
  }
}
