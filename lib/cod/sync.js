/* مزامنة حساب إعلاني: سحب الصرف اليومي من Meta وكتابته في نفس جدول السطور.
   نفس الدالة بيستخدمها زرار «زامن دلوقتي» والكرون اليومي، فالسلوك واحد. */

import { decryptToken } from './crypto';
import { fetchInsights, MetaError, daysBack, yesterday, accountDisplayId } from './meta';
import { getAccountRow, updateAccount, saveDaily, getProject } from './store';

export async function syncAccount({ ownerId, accountId, mode, days = 1 }) {
  const row = await getAccountRow(ownerId, accountId, mode);
  if (!row) return { ok: false, kind: 'account', error: 'الحساب مش موجود' };
  if (!row.project_id) return { ok: false, kind: 'account', error: 'الحساب مش مربوط بمشروع' };
  const project = await getProject(ownerId, row.project_id, mode);
  if (!project) return { ok: false, kind: 'account', error: 'المشروع بتاع الحساب مش موجود' };

  const until = yesterday();
  const n = Math.max(1, Math.min(90, Math.floor(days) || 1));
  const since = n > 1 ? daysBack(n) : until;

  let token;
  try {
    token = decryptToken(row.token_enc);
  } catch (e) {
    const msg = 'مش قادرين نفك تشفير التوكن. امسح الحساب وضيفه تاني بالتوكن.';
    await updateAccount(ownerId, accountId, { last_sync_at: new Date().toISOString(), last_sync_status: 'error', last_sync_error: msg }, mode);
    return { ok: false, kind: 'token', error: msg };
  }

  let rows;
  try {
    rows = await fetchInsights({ adAccountId: row.ad_account_id, token, since, until });
  } catch (e) {
    const err = e instanceof MetaError ? e : new MetaError(String(e.message || e));
    const msg = err.message;
    const patch = {
      last_sync_at: new Date().toISOString(),
      last_sync_day: until,
      last_sync_status: 'error',
      last_sync_error: msg,
      last_sync_rows: 0,
    };
    if (err.kind === 'token') patch.status = 'token_expired';
    else if (err.kind === 'perm' || err.kind === 'account') patch.status = 'error';
    await updateAccount(ownerId, accountId, patch, mode);
    return { ok: false, kind: err.kind, error: msg };
  }

  const label = String(row.label || '').trim() || `Meta ${accountDisplayId(row.ad_account_id)}`;
  const daily = rows.map((r) => ({
    day: r.day,
    ad: label,
    angle: -1,
    spend: r.spend,
    impr: r.impr,
    clicks: r.clicks,
    atc: r.atc,
    orders: r.orders,
    v3: r.v3,
    v15: 0,
    deliv: 0,
    ret: 0,
    comments: 0,
    likes: 0,
    shares: 0,
    purchase_value: r.purchase_value || 0,
    source: 'api',
  }));

  const res = await saveDaily(ownerId, row.project_id, daily, mode);
  await updateAccount(ownerId, accountId, {
    last_sync_at: new Date().toISOString(),
    last_sync_day: until,
    last_sync_status: 'ok',
    last_sync_error: '',
    last_sync_rows: res.saved,
    status: 'active',
  }, mode);
  return { ok: true, rows: res.saved, skipped: res.skipped || 0, since, until };
}
