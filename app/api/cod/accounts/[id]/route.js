import { codCtx, ok, bad } from '../../../../../lib/cod/server';
import { getAccountRow, updateAccount, deleteAccount } from '../../../../../lib/cod/store';
import { validateAccount, normalizeAccountId, MetaError } from '../../../../../lib/cod/meta';
import { encryptToken, tokenHint, tokenCryptoReady } from '../../../../../lib/cod/crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* تعديل: الاسم، المشروع، أو تجديد التوكن (بيتختبر من جديد قبل الحفظ) */
export async function PATCH(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  try {
    const row = await getAccountRow(ctx.ownerId, params.id, ctx.mode);
    if (!row) return bad('الحساب مش موجود', 404);
    const patch = {};
    if (body.label !== undefined) patch.label = String(body.label || '').slice(0, 60);
    if (body.project_id !== undefined) patch.project_id = String(body.project_id || '') || null;
    if (body.token) {
      if (!tokenCryptoReady()) return bad('السيرفر مش متظبط: COD_TOKEN_KEY مش موجود', 500);
      const accId = normalizeAccountId(body.ad_account_id || row.ad_account_id);
      const info = await validateAccount(accId, String(body.token).trim());
      patch.token_enc = encryptToken(String(body.token).trim());
      patch.token_hint = tokenHint(String(body.token));
      patch.ad_account_id = accId;
      patch.status = 'active';
      patch.last_sync_error = '';
      patch.label = patch.label || row.label || info.name;
    }
    const acc = await updateAccount(ctx.ownerId, params.id, patch, ctx.mode);
    return ok({ account: acc });
  } catch (e) {
    if (e instanceof MetaError) return bad(e.message, 400);
    return bad(e.message || 'تعذر الحفظ', 400);
  }
}

export async function DELETE(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    await deleteAccount(ctx.ownerId, params.id, ctx.mode);
    return ok({ deleted: true });
  } catch (e) {
    return bad(e.message || 'تعذر الحذف', 500);
  }
}
