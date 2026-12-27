import { codCtx, ok, bad } from '../../../../../../lib/cod/server';
import { syncAccount } from '../../../../../../lib/cod/sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* زامن دلوقتي: افتراضياً بيجيب أمس، وممكن ياخد days لملء آخر أسبوع/شهر */
export async function POST(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body = {};
  try { body = await req.json(); } catch { body = {}; }
  try {
    const res = await syncAccount({ ownerId: ctx.ownerId, accountId: params.id, mode: ctx.mode, days: body.days || 1 });
    if (!res.ok) return bad(res.error, res.kind === 'rate' ? 429 : 400);
    return ok(res);
  } catch (e) {
    return bad(e.message || 'تعذر التزامن', 500);
  }
}
