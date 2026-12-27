import { codCtx, ok, bad } from '../../../../lib/cod/server';
import { restore } from '../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* استرجاع نسخة احتياطية — بيستبدل بيانات المستخدم كلها */
export async function POST(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('الملف مش JSON صالح'); }
  if (!body || body.confirm !== true) return bad('محتاج تأكيد الاسترجاع');
  try {
    const res = await restore(ctx.ownerId, body.payload, ctx.mode);
    return ok(res);
  } catch (e) {
    return bad(e.message || 'تعذر الاسترجاع', 500);
  }
}
