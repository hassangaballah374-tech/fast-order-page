import { codCtx, ok, bad } from '../../../../../../lib/cod/server';
import { getProject, updateProject, getSettings, listDaily } from '../../../../../../lib/cod/store';
import { econ, groupRows, winnerAngles, weeklyPlan } from '../../../../../../lib/cod/metrics';
import { effSet } from '../../../../../../lib/cod/summary';
import { today } from '../../../../../../lib/cod/defaults';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* توليد خطة كرييتف الأسبوع: الزوايا الفايزة الأول، وكل كرييتف له هوك وشكل */
export async function POST(req, { params }) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const [project, settings, daily] = await Promise.all([
      getProject(ctx.ownerId, params.id, ctx.mode),
      getSettings(ctx.ownerId, ctx.mode),
      listDaily(ctx.ownerId, params.id, ctx.mode),
    ]);
    if (!project) return bad('المشروع مش موجود', 404);
    const s = effSet(project, settings);
    const ec = econ(project, s);
    const winners = winnerAngles(groupRows(daily, 'angles', ec, s, project));
    const items = weeklyPlan(project, s.creativesWeek, winners);
    const next = { ...project, weekPlan: { at: today(), items } };
    const saved = await updateProject(ctx.ownerId, params.id, next, ctx.mode);
    return ok({ project: saved, items: items.length, winners });
  } catch (e) {
    return bad(e.message || 'تعذر توليد الخطة', 500);
  }
}
