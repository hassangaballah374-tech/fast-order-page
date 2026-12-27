import { codCtx, bad } from '../../../../../lib/cod/server';
import { allAccounts } from '../../../../../lib/cod/store';
import { syncAccount } from '../../../../../lib/cod/sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/* الكرون اليومي (vercel.json): بيجيب أمس لكل حساب مربوط، ويسجّل نتيجة كل واحد.
   محمي بـCRON_SECRET — Vercel بيبعته في Authorization: Bearer. */
export async function GET(req) {
  const secret = String(process.env.CRON_SECRET || '');
  const auth = String(req.headers.get('authorization') || '');
  const local = (await codCtx(req)).mode === 'local';
  if (!local) {
    if (!secret) return bad('CRON_SECRET مش متظبط على السيرفر', 500);
    if (auth !== `Bearer ${secret}`) return bad('غير مصرح', 401);
  }
  try {
    const rows = await allAccounts('supabase');
    const results = [];
    for (const acc of rows.slice(0, 100)) {
      const res = await syncAccount({ ownerId: acc.owner_id, accountId: acc.id, mode: 'supabase', days: 1 });
      results.push({ id: acc.id, ok: !!res.ok, rows: res.rows || 0, error: res.error || '' });
    }
    return Response.json({ ok: true, count: results.length, results });
  } catch (e) {
    return bad(e.message || 'الكرون فشل', 500);
  }
}
