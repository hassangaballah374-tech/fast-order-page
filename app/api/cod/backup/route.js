import { codCtx, bad } from '../../../../lib/cod/server';
import { backup } from '../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* نسخة احتياطية كاملة كملف JSON */
export async function GET(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const data = await backup(ctx.ownerId, ctx.mode);
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="cod-backup-${stamp}.json"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return bad(e.message || 'تعذر إنشاء النسخة', 500);
  }
}
