import { codCtx, ok, bad } from '../../../../lib/cod/server';
import { listAccounts, createAccount, getProject } from '../../../../lib/cod/store';
import { validateAccount, normalizeAccountId, MetaError } from '../../../../lib/cod/meta';
import { encryptToken, tokenHint, tokenCryptoReady } from '../../../../lib/cod/crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const projectId = new URL(req.url).searchParams.get('project_id') || undefined;
    return ok({ accounts: await listAccounts(ctx.ownerId, ctx.mode, projectId) });
  } catch (e) {
    return bad(e.message || 'تعذر التحميل', 500);
  }
}

/* إضافة حساب: بنختبر التوكن بنداء حقيقي قبل أي حفظ. لو فشل، مفيش حاجة بتتخزن. */
export async function POST(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  if (!tokenCryptoReady()) return bad('السيرفر مش متظبط: COD_TOKEN_KEY مش موجود، فمش هنقدر نخزّن التوكن بأمان', 500);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  const projectId = String(body.project_id || '');
  const token = String(body.token || '').trim();
  const accountId = normalizeAccountId(body.ad_account_id);
  if (!projectId) return bad('اختار المشروع اللي الحساب بيتبع له');
  if (!accountId) return bad('رقم الحساب الإعلاني مطلوب بالشكل act_1234567890');
  if (!token) return bad('التوكن مطلوب');
  try {
    const project = await getProject(ctx.ownerId, projectId, ctx.mode);
    if (!project) return bad('المشروع مش موجود', 404);
    const info = await validateAccount(accountId, token);
    const acc = await createAccount(ctx.ownerId, {
      project_id: projectId,
      label: String(body.label || info.name || '').slice(0, 60),
      ad_account_id: accountId,
      token_enc: encryptToken(token),
      token_hint: tokenHint(token),
    }, ctx.mode);
    return ok({ account: acc, verified: { name: info.name, currency: info.currency, statusText: info.statusText } });
  } catch (e) {
    if (e instanceof MetaError) return bad(e.message, 400);
    const msg = /duplicate|unique/i.test(e.message || '') ? 'الحساب ده متضاف قبل كده' : (e.message || 'تعذر الحفظ');
    return bad(msg, 400);
  }
}
