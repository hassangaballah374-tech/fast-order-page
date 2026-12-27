import { codCtx, ok, bad, validDay } from '../../../../../../lib/cod/server';
import { getProject, insertDeliveries, deleteDelivery, listDeliveries } from '../../../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    return ok({ deliveries: await listDeliveries(ctx.ownerId, params.id, ctx.mode) });
  } catch (e) {
    return bad(e.message || 'تعذر التحميل', 500);
  }
}

export async function POST(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  try {
    const project = await getProject(ctx.ownerId, params.id, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    /* إدخال سريع بالأعداد: {day, counts:{delivered, returned, postponed, pending}} */
    let rows = [];
    if (body.counts && validDay(body.day)) {
      Object.keys(body.counts).forEach((k) => {
        const n = Math.min(500, Math.max(0, Math.floor(+body.counts[k] || 0)));
        for (let i = 0; i < n; i++) rows.push({ day: body.day, status: k, done_day: null, city: '', amount: 0, courier: '' });
      });
    } else {
      rows = Array.isArray(body.rows) ? body.rows : [body.row || body];
      rows = rows.filter((r) => validDay(r && r.day));
    }
    if (!rows.length) return bad('محتاج تاريخ وعدد أو طلب');
    if (rows.length > 600) return bad('عدد كبير مرة واحدة');
    const saved = await insertDeliveries(ctx.ownerId, params.id, rows, ctx.mode);
    return ok({ saved: saved.length });
  } catch (e) {
    return bad(e.message || 'تعذر الحفظ', 500);
  }
}

export async function DELETE(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return bad('محتاج id الطلب');
  try {
    await deleteDelivery(ctx.ownerId, id, ctx.mode);
    return ok({ deleted: true });
  } catch (e) {
    return bad(e.message || 'تعذر الحذف', 500);
  }
}
