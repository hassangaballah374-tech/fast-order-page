import { codCtx, ok, bad } from '../../../../lib/cod/server';
import { listProjects, createProject, getSettings, listDaily, listDeliveries } from '../../../../lib/cod/store';
import { projectSummary } from '../../../../lib/cod/summary';
import { sampleProject, normProject, DEF_PROJ } from '../../../../lib/cod/defaults';
import { upsertDaily, insertDeliveries } from '../../../../lib/cod/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* قائمة المشاريع + ملخص كل واحد */
export async function GET(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  try {
    const [projects, settings] = await Promise.all([listProjects(ctx.ownerId, ctx.mode), getSettings(ctx.ownerId, ctx.mode)]);
    const out = [];
    for (const p of projects) {
      const [daily, deliveries] = await Promise.all([
        listDaily(ctx.ownerId, p.id, ctx.mode),
        listDeliveries(ctx.ownerId, p.id, ctx.mode),
      ]);
      out.push(projectSummary(p, daily, deliveries, settings, []));
    }
    return ok({ projects: out, settings });
  } catch (e) {
    return bad(e.message || 'تعذر تحميل المشاريع', 500);
  }
}

/* مشروع جديد، أو مشروع مثال ببياناته */
export async function POST(req) {
  const ctx = await codCtx(req);
  if (ctx.error) return bad(ctx.error, ctx.status);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  try {
    const settings = await getSettings(ctx.ownerId, ctx.mode);
    if (body.demo) {
      const sm = sampleProject();
      const created = await createProject(ctx.ownerId, sm.project, ctx.mode);
      await upsertDaily(ctx.ownerId, created.id, sm.daily, ctx.mode);
      await insertDeliveries(ctx.ownerId, created.id, sm.deliveries, ctx.mode);
      return ok({ project: created });
    }
    const base = { ...DEF_PROJ, ...(body.project || {}), name: String(body.name || body?.project?.name || 'مشروع جديد') };
    const p = normProject({ ...base, ret: base.ret ?? settings.defReturn, handling: base.handling ?? settings.defHandling });
    const created = await createProject(ctx.ownerId, p, ctx.mode);
    return ok({ project: created });
  } catch (e) {
    return bad(e.message || 'تعذر إنشاء المشروع', 500);
  }
}
