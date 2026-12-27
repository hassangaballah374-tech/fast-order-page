import { codCtx, ok, bad } from '../../../../lib/cod/server';
import { getSettings, saveSettings } from '../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    return ok({ settings: await getSettings(ctx.ownerId, ctx.mode) });
  } catch (e) {
    return bad(e.message || 'تعذر التحميل', 500);
  }
}

export async function PATCH(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  try {
    const current = await getSettings(ctx.ownerId, ctx.mode);
    const next = await saveSettings(ctx.ownerId, { ...current, ...(body.settings || {}) }, ctx.mode);
    return ok({ settings: next });
  } catch (e) {
    return bad(e.message || 'تعذر الحفظ', 500);
  }
}
