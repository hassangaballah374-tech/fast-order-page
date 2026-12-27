import { codCtx, ok, bad } from '../../../../../../lib/cod/server';
import { getProject, addDismissal, listDismissals } from '../../../../../../lib/cod/store';
import { today } from '../../../../../../lib/cod/defaults';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* إخفاء تنبيه لليوم — بيرجع تاني بكرة */
export async function POST(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  const key = String(body.key || '').trim();
  if (!key) return bad('محتاج مفتاح التنبيه');
  try {
    const project = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    await addDismissal(ctx.ownerId, params.id, today(), key, ctx.mode);
    const dismissed = await listDismissals(ctx.ownerId, params.id, today(), ctx.mode);
    return ok({ dismissed });
  } catch (e) {
    return bad(e.message || 'تعذر الحفظ', 500);
  }
}

export async function GET(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    return ok({ dismissed: await listDismissals(ctx.ownerId, params.id, today(), ctx.mode) });
  } catch (e) {
    return bad(e.message || 'تعذر التحميل', 500);
  }
}
