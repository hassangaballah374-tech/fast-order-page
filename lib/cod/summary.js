/* ملخص المشروع: بيستخدمه الـ API في قائمة المشاريع، وبيستخدمه الداشبورد
   في المتصفح — نفس الدوال، فالأرقام متطابقة في المكانين. */

import { aggFull, econ, metrics, groupRows, verdict, alertsFor, courierStats, dayStr, dayDiff, inRange, rangeDays, num } from './metrics';
import { normSettings, monthStart, today } from './defaults';

/* إعدادات المشروع الفعلية = العام + أي تعديل خاص بالمشروع */
export function effSet(project, settings) {
  const base = normSettings(settings);
  const over = project && project.set && typeof project.set === 'object' ? project.set : {};
  return normSettings({ ...base, ...over });
}

export const inDays = (list, days) => list.filter((e) => inRange(e, days));

export function projectAlerts(project, daily, deliveries, settings, dismissedKeys) {
  const s = effSet(project, settings);
  const ec = econ(project, s);
  const all = daily || [];
  const tot = aggFull(all, ec);
  const weekStart = dayStr(new Date(Date.now() - 6 * 86400000));
  const recent = all.filter((e) => e.day >= weekStart);
  const week = aggFull(recent, ec);
  const month = aggFull(all.filter((e) => e.day >= monthStart()), ec);
  const cs = courierStats(deliveries || [], project.ret);
  const last = all.reduce((m, e) => (e.day > m ? e.day : m), '');
  const scale = groupRows(recent, 'ads', ec, s, project).filter((r) => r.v === 'scale').map((r) => r.name);

  const list = alertsFor({
    cur: s.currency,
    vatOn: !!s.vatOn,
    cpa: tot.cpa,
    beCpa: ec.beCpa,
    orders: tot.orders,
    noOrderSpend: num(s.noOrderSpend),
    spendWk: week.spend,
    ordersWk: week.orders,
    roasAfter: tot.roasAfter,
    beRoasAfter: ec.beRoasAfter,
    resolved: cs.resolved,
    realRet: cs.realRet,
    expRet: cs.expRet,
    budget: num(project.budget),
    monthSpend: month.spend,
    daysSince: last ? Math.max(0, dayDiff(last, today())) : 0,
    scaleNames: scale,
    scaleStep: s.scaleStep,
    scaleHours: s.scaleHours,
  });
  const off = dismissedKeys || [];
  return { all: list, visible: list.filter((a) => off.indexOf(a.key) < 0) };
}

/* ملخص خفيف لمشروع — لكارت قائمة المشاريع */
export function projectSummary(project, daily, deliveries, settings, dismissedKeys) {
  const s = effSet(project, settings);
  const ec = econ(project, s);
  const all = daily || [];
  const t = today();
  const todayRows = all.filter((e) => e.day === t);
  const weekStart = dayStr(new Date(Date.now() - 6 * 86400000));
  const weekRows = all.filter((e) => e.day >= weekStart);
  const tot = aggFull(all, ec);
  const day = aggFull(todayRows, ec);
  const week = aggFull(weekRows, ec);
  const al = projectAlerts(project, all, deliveries, settings, dismissedKeys);
  const days = rangeDays(all, 7);
  const series = days.map((d) => aggFull(all.filter((e) => e.day === d), ec));
  return {
    id: project.id,
    name: project.name,
    product: project.product,
    category: project.category,
    status: project.status,
    archived: project.archived,
    price: num(project.price),
    today: { spend: day.spend, orders: day.orders, profit: day.profit },
    week: { spend: week.spend, orders: week.orders, profit: week.profit, deliv: week.deliv },
    totals: { spend: tot.spend, orders: tot.orders, deliv: tot.deliv, ret: tot.ret, profit: tot.profit, roasAfter: tot.roasAfter, roasBefore: tot.roasBefore, cpa: tot.cpa },
    beCpa: ec.beCpa,
    beRoasAfter: ec.beRoasAfter,
    profitDeliv: ec.profitDeliv,
    verdict: all.length ? verdict(tot, project, ec, s) : null,
    alerts: al.visible.length,
    alertTop: al.visible[0] ? al.visible[0].title : '',
    rows: all.length,
    currency: s.currency,
    spark: {
      spend: series.map((x) => x.spend),
      orders: series.map((x) => x.orders),
      profit: series.map((x) => x.profit),
    },
  };
}

/* سلسلة يومية للسباركلاين */
export function sparkSeries(list, days, ec, pick) {
  return days.map((d) => {
    const a = aggFull(list.filter((e) => e.day === d), ec);
    return pick(a);
  });
}

export { rangeDays, metrics, econ, aggFull, groupRows, verdict };
