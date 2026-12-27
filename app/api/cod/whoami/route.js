import { codCtx, ok, bad, localAllowed } from '../../../../lib/cod/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* مين اللي بيسأل: مستخدم Supabase، ولا وضع تطوير محلي */
export async function GET(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  return ok({ mode: ctx.mode, user: { id: ctx.user.id, email: ctx.user.email || '' } });
}
