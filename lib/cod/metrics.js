/* كل حسابات الأداة. دوال خالصة (pure): نفس الكود بيشتغل في السيرفر وفي المتصفح،
   ومفيش فيها أي وصول لشبكة أو تخزين — عشان الأرقام تتحسب بنفس الطريقة في كل مكان.
   المنطق ده هو قيمة المنتج: اتنقل من نموذج المستخدم اللي كان شغّال، بنفس المعادلات. */

import { ANGLES, CATS } from './angles';

export const num = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const fin = (x) => (Number.isFinite(x) ? x : 0);

/* تنسيق الأرقام: أرقام لاتينية بفواصل، لأن دي اللغة اللي السوق بيقراها في الأرقام */
export function fmt(x) {
  if (!Number.isFinite(x)) return '—';
  let v = x;
  if (Math.abs(v) < 0.005) v = 0;
  const a = Math.abs(v);
  return v.toLocaleString('en-US', { maximumFractionDigits: a < 10 ? 2 : a < 100 ? 1 : 0 });
}
export const money = (x, s) => (Number.isFinite(x) ? `${fmt(x)} ${(s && s.currency) || 'ج.م'}` : '—');
export const pct = (x) => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : '—');
export const xr = (x) => (Number.isFinite(x) ? `${x.toFixed(2)}x` : '—');

export function shortNum(v) {
  const a = Math.abs(v);
  if (a >= 10000) return `${Math.round(v / 1000)}k`;
  if (a >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return fmt(Math.round(v * 10) / 10);
}

/* ---------- اقتصاد الطلب ---------- */
export function econ(p, s) {
  const r = clamp01(num(p.ret) / 100);
  const d = 1 - r;
  const rec = clamp01(num(p.recovery) / 100);
  const rs = s.retShipFollow ? num(p.ship) : num(p.retShip);
  const vat = s.vatOn ? num(s.vatRate) / 100 : 0;
  const pf = 1 + vat;
  const price = num(p.price);
  const cost = num(p.cost);
  const ship = num(p.ship);
  const other = num(p.other);
  const hand = num(p.handling);
  const cpa = num(p.cpaTarget);
  const fixed = num(p.fixed);
  const m = clamp01(num(s.targetMargin) / 100);

  const revD = d * price;
  const prodCost = cost * (1 - r * rec);
  const shipRet = r * rs;
  const handCost = r * hand;
  const contrib = revD - prodCost - ship - shipRet - handCost - other;
  const adPaid = cpa * pf;
  const profitPlaced = contrib - adPaid;
  const profitDeliv = d > 0 ? profitPlaced / d : NaN;
  const unitBefore = d > 0 ? contrib / d : NaN;
  const beCpa = contrib / pf;
  const safeCpa = (contrib - m * revD) / pf;
  const beRoasAfter = contrib > 0 && revD > 0 ? revD / contrib : NaN;
  const beRoasPlat = contrib > 0 ? price / contrib : NaN;
  const costs = prodCost + ship + shipRet + handCost + other;
  const floor = d > 0 && m < 1 ? (costs + adPaid) / (d * (1 - m)) : NaN;
  const beUnits = profitDeliv > 0 && d > 0 ? fixed / profitDeliv : NaN;
  const bePlaced = Number.isFinite(beUnits) ? beUnits / d : NaN;

  return {
    r, d, rec, rs, pf, vat, price, cost, ship, other, hand, revD, prodCost, shipRet, handCost,
    contrib, adPaid, profitPlaced, profitDeliv, unitBefore, beCpa, safeCpa, beRoasAfter,
    beRoasPlat, floor, beUnits, bePlaced, margin: m,
  };
}

/* ---------- أرقام يوم واحد ---------- */
export function metrics(e, ec) {
  const spend = num(e.spend);
  const paid = spend * ec.pf;
  const impr = num(e.impr);
  const v3 = num(e.v3);
  const v15 = num(e.v15);
  const clicks = num(e.clicks);
  const atc = num(e.atc);
  const orders = num(e.orders);
  const deliv = num(e.deliv);
  const ret = num(e.ret);
  const pending = Math.max(0, orders - deliv - ret);
  const rev = deliv * ec.price;
  const cost = ec.cost * (orders - ret * ec.rec) + ec.ship * orders + ec.rs * ret + ec.hand * ret + ec.other * orders;
  const profit = rev - cost - paid;
  return {
    spend, paid, impr, v3, v15, clicks, atc, orders, deliv, ret, pending, rev, cost, profit,
    cpm: impr > 0 ? (spend / impr) * 1000 : NaN,
    ctr: impr > 0 ? clicks / impr : NaN,
    hook: impr > 0 ? v3 / impr : NaN,
    hold: v3 > 0 && v15 > 0 ? v15 / v3 : NaN,
    atcRate: clicks > 0 ? atc / clicks : NaN,
    /* CPA اللي بيتعرض وبيتقارن بنقطة التعادل = أساس Meta (صرف ÷ طلبات، من غير ضريبة)،
       لأن ده نفس الرقم اللي بيظهر في Ads Manager. التكلفة النقدية (بالضريبة) ليها حقل لوحدها
       وبتتستخدم في الربح بس. */
    cpa: orders > 0 ? spend / orders : NaN,
    cpaCash: orders > 0 ? paid / orders : NaN,
    cpaBase: orders > 0 ? spend / orders : NaN,
    roasBefore: paid > 0 ? (orders * ec.price) / paid : NaN,
    roasAfter: paid > 0 ? rev / paid : NaN,
  };
}

export const SUMK = ['spend', 'paid', 'impr', 'v3', 'v15', 'clicks', 'atc', 'orders', 'deliv', 'ret', 'pending', 'rev', 'cost', 'profit'];

/* مجموع قائمة سطور + المعدلات المشتقة */
export function aggFull(list, ec) {
  const a = {};
  SUMK.forEach((k) => { a[k] = 0; });
  list.forEach((e) => {
    const m = metrics(e, ec);
    SUMK.forEach((k) => { a[k] += fin(m[k]); });
  });
  a.cpm = a.impr > 0 ? (a.spend / a.impr) * 1000 : NaN;
  a.ctr = a.impr > 0 ? a.clicks / a.impr : NaN;
  a.hook = a.impr > 0 ? a.v3 / a.impr : NaN;
  a.hold = a.v3 > 0 && a.v15 > 0 ? a.v15 / a.v3 : NaN;
  a.atcRate = a.clicks > 0 ? a.atc / a.clicks : NaN;
  a.cpa = a.orders > 0 ? a.spend / a.orders : NaN;
  a.cpaCash = a.orders > 0 ? a.paid / a.orders : NaN;
  a.cpaBase = a.cpa;
  a.roasBefore = a.paid > 0 ? (a.orders * ec.price) / a.paid : NaN;
  a.roasAfter = a.paid > 0 ? a.rev / a.paid : NaN;
  a.n = list.length;
  return a;
}

/* ---------- الحكم على الإعلان ---------- */
export function verdict(m, p, ec, s) {
  const target = num(p.cpaTarget);
  if (m.orders === 0) {
    return target > 0 && m.spend > 0 && m.spend > s.killX * target ? 'stop' : 'watch';
  }
  if (
    m.deliv >= s.minDelivScale &&
    Number.isFinite(ec.beRoasAfter) &&
    Number.isFinite(m.roasAfter) &&
    m.roasAfter >= ec.beRoasAfter * (1 + s.scaleMargin / 100) &&
    m.profit > 0
  ) return 'scale';
  if (m.profit >= -0.01) return 'good';
  if (m.pending > m.orders * 0.5) return 'watch';
  if (target > 0 && Number.isFinite(m.cpaBase) && m.cpaBase <= target * 1.25) return 'watch';
  return 'stop';
}

export function warnings(m, s) {
  const w = [];
  if (Number.isFinite(m.ctr) && m.ctr * 100 < s.ctrMin) w.push(`CTR تحت الحد (${s.ctrMin}%): الناس مش بتضغط على الإعلان.`);
  if (Number.isFinite(m.hook) && m.hook * 100 < s.hookMin) w.push(`Hook rate تحت الحد (${s.hookMin}%): أول 3 ثواني مش بتوقف الناس.`);
  if (Number.isFinite(m.hold) && m.hold * 100 < s.holdMin) w.push(`Hold rate تحت الحد (${s.holdMin}%): الناس بتسيب بعد البداية.`);
  return w;
}

export function action(v, m, s) {
  if (v === 'scale') return `زوّد الميزانية ${s.scaleStep}% (من ${money(m.spend, s)} لـ ${money(m.spend * (1 + s.scaleStep / 100), s)}) وراجع بعد ${s.scaleHours} ساعة.`;
  if (v === 'stop') return 'وقّف الإعلان ده، وحوّل الميزانية لأحسن إعلان عندك.';
  if (v === 'watch') return 'متزودش ميزانيته دلوقتي. سيبه يكمل يوم كمان، وراجع الهوك والمرتجعات.';
  return 'سيب الميزانية زي ما هي، واختبر زاوية جديدة جنبه.';
}

/* ---------- تجميع حسب إعلان أو زاوية ---------- */
export function groupRows(list, mode, ec, s, p) {
  const g = {};
  const names = {};
  list.forEach((e) => {
    let k;
    let nm;
    if (mode === 'angles') {
      k = String(e.angle == null ? -1 : e.angle);
      nm = +k >= 0 && ANGLES[+k] ? ANGLES[+k].name : 'بدون زاوية';
    } else {
      nm = String(e.ad || '').trim() || 'بدون اسم';
      k = nm;
    }
    if (!g[k]) { g[k] = []; names[k] = nm; }
    g[k].push(e);
  });
  return Object.keys(g).map((k) => {
    const a = aggFull(g[k], ec);
    return { key: k, name: names[k], a, v: verdict(a, p, ec, s) };
  }).sort((x, y) => fin(y.a.profit) - fin(x.a.profit));
}

/* ---------- الأسعار ---------- */
export function quantile(arr, q) {
  const a = arr.slice().sort((x, y) => x - y);
  if (!a.length) return NaN;
  const pos = (a.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return a[lo] + (a[hi] - a[lo]) * (pos - lo);
}

export function priceStats(list) {
  if (list.length < 2) return null;
  const a = list.slice().sort((x, y) => x - y);
  const sum = a.reduce((t, x) => t + x, 0);
  return { n: a.length, min: a[0], max: a[a.length - 1], avg: sum / a.length, med: quantile(a, 0.5), p25: quantile(a, 0.25), p75: quantile(a, 0.75) };
}

export function psychPrice(low) {
  if (!(low > 0)) return NaN;
  let c = Math.ceil(low / 50) * 50 - 1;
  if (c < low) c += 50;
  return c;
}

export function priceVerdict(my, st) {
  if (!st || !(my > 0)) return null;
  if (my > st.p75) return 'high';
  if (my < st.p25) return 'low';
  return 'fair';
}

/* ---------- الزوايا والخطة ---------- */
export function hookText(t, p) {
  const c = CATS[p.category] || CATS.general;
  const prod = p.product && String(p.product).trim() ? String(p.product).trim() : 'المنتج';
  return t.replace(/\{p\}/g, prod).replace(/\{pain\}/g, c.pain).replace(/\{obj\}/g, c.obj).replace(/\{demo\}/g, c.demo).replace(/\{proof\}/g, c.proof);
}

export function plan(p) {
  const angs = (p.angles || []).slice().sort((a, b) => a - b);
  const per = Math.max(1, num(p.creativesPerAngle));
  return { angs, count: angs.length, per, total: angs.length * per };
}

export function winnerAngles(rows) {
  return rows.filter((r) => (r.v === 'scale' || r.v === 'good') && +r.key >= 0 && ANGLES[+r.key]).map((r) => +r.key);
}

export function weekSeq(angles, winners) {
  const base = angles && angles.length ? angles.slice() : [0, 1, 2, 3, 4, 5, 6];
  const seq = [];
  (winners || []).forEach((w) => { if (ANGLES[w] && seq.indexOf(w) < 0) seq.push(w); });
  base.forEach((a) => { if (ANGLES[a] && seq.indexOf(a) < 0) seq.push(a); });
  return seq;
}

export function weeklyPlan(p, count, winners) {
  const seq = weekSeq(p.angles, winners);
  const n = Math.min(40, Math.max(1, Math.floor(num(count)) || 1));
  const items = [];
  if (!seq.length) return items;
  for (let i = 0; i < n; i++) {
    const a = seq[i % seq.length];
    const lap = Math.floor(i / seq.length);
    const hk = ANGLES[a].hooks;
    items.push({ angle: a, hook: hookText(hk[lap % hk.length], p), format: ANGLES[a].fmt, status: 'planned' });
  }
  return items;
}

/* ---------- العروض (الباندل) ---------- */
export function bundleRow(p, ec, opt, isBase) {
  const qty = Math.min(50, Math.max(1, Math.round(num(opt.qty)) || 1));
  const list = ec.price * qty;
  const total = num(opt.total) > 0 ? num(opt.total) : list * (1 - clamp01(num(opt.disc) / 100));
  const shipFee = num(p.freeShipMin) > 0 && total >= num(p.freeShipMin) ? 0 : Math.max(0, num(p.custShip));
  const orderRev = total + shipFee;
  const revD = ec.d * orderRev;
  const prodCost = qty * ec.cost * (1 - ec.r * ec.rec);
  const contrib = revD - prodCost - ec.ship - ec.shipRet - ec.handCost - ec.other;
  const cpa = num(opt.cpa) > 0 ? num(opt.cpa) : num(p.cpaTarget);
  const adPaid = cpa * ec.pf;
  const profitPlaced = contrib - adPaid;
  const profitDeliv = ec.d > 0 ? profitPlaced / ec.d : NaN;
  const beOrders = profitDeliv > 0 ? num(p.fixed) / profitDeliv : NaN;
  return {
    name: String(opt.name || `${qty} قطع`), qty, total, shipFee, orderRev, unitRev: orderRev / qty, revD, prodCost,
    contrib, cpa, adPaid, profitPlaced, profitDeliv, beCpa: contrib / ec.pf,
    beRoasAfter: contrib > 0 && revD > 0 ? revD / contrib : NaN,
    beOrders, beUnits: Number.isFinite(beOrders) ? beOrders * qty : NaN, base: !!isBase,
  };
}

export function bundleCompare(p, ec) {
  const base = bundleRow(p, ec, { name: 'قطعة واحدة من غير عرض', qty: 1, total: ec.price }, true);
  const rows = (p.bundles || []).filter((b) => b && num(b.qty) > 0).map((b) => bundleRow(p, ec, b, false));
  const all = [base].concat(rows);
  let best = null;
  all.forEach((r) => { if (Number.isFinite(r.profitPlaced) && (!best || r.profitPlaced > best.profitPlaced)) best = r; });
  return { base, rows, all, best };
}

/* ---------- التوصيل ---------- */
export const hasKey = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function parseDay(s) {
  const q = String(s || '').split('-');
  return new Date(+q[0], +q[1] - 1, +q[2]);
}
export const pad2 = (n) => String(n).padStart(2, '0');
export function dayStr(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
export function dayDiff(a, b) { return Math.round((parseDay(b) - parseDay(a)) / 86400000); }
export const dateOk = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

export function daysBetween(from, to) {
  const out = [];
  if (!dateOk(from) || !dateOk(to)) return out;
  const d = parseDay(from);
  const end = parseDay(to);
  while (d <= end && out.length < 400) {
    out.push(dayStr(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function courierStats(list, expRetPct) {
  const c = { total: list.length, delivered: 0, returned: 0, postponed: 0, pending: 0, dayCount: 0 };
  let daySum = 0;
  list.forEach((d) => {
    const st = d && hasKey({ delivered: 1, returned: 1, postponed: 1, pending: 1 }, d.status) ? d.status : 'pending';
    c[st]++;
    if (st === 'delivered' && d.day && d.done_day) {
      const diff = dayDiff(d.day, d.done_day);
      if (Number.isFinite(diff) && diff >= 0) { daySum += diff; c.dayCount++; }
    }
  });
  c.resolved = c.delivered + c.returned;
  c.deliveryRate = c.resolved > 0 ? c.delivered / c.resolved : NaN;
  c.realRet = c.resolved > 0 ? c.returned / c.resolved : NaN;
  c.expRet = clamp01(num(expRetPct) / 100);
  c.gap = Number.isFinite(c.realRet) ? c.realRet - c.expRet : NaN;
  c.avgDays = c.dayCount > 0 ? daySum / c.dayCount : NaN;
  return c;
}

/* ---------- التنبيهات ---------- */
export function alertsFor(x) {
  const out = [];
  const cur = x.cur || 'ج.م';
  const cpaEps = Number.isFinite(x.beCpa) ? Math.max(0.01, Math.abs(x.beCpa) * 0.002) : 0;
  if (x.orders > 0 && Number.isFinite(x.cpa) && Number.isFinite(x.beCpa) && x.cpa - x.beCpa > cpaEps) {
    const base = x.vatOn ? ' (الاتنين على أساس Meta، من غير ضريبة)' : '';
    out.push({ key: 'cpaAbove', sev: 'high', title: 'الـCPA فوق نقطة التعادل',
      text: `الـCPA ${fmt(x.cpa)} ${cur} ونقطة التعادل ${fmt(x.beCpa)} ${cur}${base}.`,
      action: 'قلل تكلفة الإعلان، أو وقّف اللي بيعلى فوق التعادل.' });
  }
  if (x.noOrderSpend > 0 && num(x.spendWk) > x.noOrderSpend && num(x.ordersWk) === 0) {
    out.push({ key: 'noOrders', sev: 'high', title: 'صرف من غير طلبات',
      text: `صرفت ${fmt(x.spendWk)} ${cur} في الأيام السبعة دي ومفيش ولا طلب.`,
      action: 'راجع الإعلانات اللي صرفت، ووقّف اللي مفهوش طلبات.' });
  }
  if (x.orders > 0 && Number.isFinite(x.roasAfter) && Number.isFinite(x.beRoasAfter) && x.roasAfter < x.beRoasAfter * 0.998) {
    out.push({ key: 'roasLow', sev: 'high', title: 'ROAS بعد المرتجع تحت التعادل',
      text: `الـROAS ${xr(x.roasAfter)} والتعادل ${xr(x.beRoasAfter)}.`,
      action: 'اخفض الـCPA أو قلل المرتجع قبل ما تزوّد الميزانية.' });
  }
  if (x.resolved >= 10 && Number.isFinite(x.realRet) && x.realRet > x.expRet + 0.05) {
    out.push({ key: 'retHigh', sev: 'mid', title: 'المرتجع الحقيقي أعلى من المتوقع',
      text: `المرتجع الحقيقي ${pct(x.realRet)} والمتوقع ${pct(x.expRet)}.`,
      action: 'راجع المناطق وشركة الشحن، وحدّث نسبة المرتجع من تاب التوصيل.' });
  }
  if (x.budget > 0 && x.monthSpend >= x.budget * 0.85) {
    out.push({ key: 'budget', sev: x.monthSpend >= x.budget ? 'high' : 'mid', title: 'الميزانية قربت تخلص',
      text: `صرفت ${fmt(x.monthSpend)} ${cur} من ${fmt(x.budget)} ${cur} للشهر.`,
      action: 'حدد ميزانية جديدة، أو وقّف الإعلانات الأضعف.' });
  }
  if (x.daysSince >= 2) {
    out.push({ key: 'noData', sev: 'low', title: `مفيش بيانات من ${x.daysSince} أيام`,
      text: `آخر يوم متسجّل من ${x.daysSince} أيام.`,
      action: 'سجّل أرقام الأيام اللي فاتت، وتأكد إن الإعلانات شغالة.' });
  }
  if (x.scaleNames && x.scaleNames.length) {
    out.push({ key: 'scale', sev: 'good', title: 'إعلان جاهز للتكبير',
      text: x.scaleNames.join('، ') + '.',
      action: `زوّد الميزانية ${x.scaleStep}% وراجع بعد ${x.scaleHours} ساعة.` });
  }
  return out;
}

/* ---------- الأتعاب ---------- */
export function feeFor(cfg, spend, deliv) {
  const c = cfg || {};
  const sp = Math.max(0, num(spend));
  const dl = Math.max(0, num(deliv));
  let out;
  if (c.model === 'pct') out = Math.max(num(c.minFee), (num(c.pct) / 100) * sp);
  else if (c.model === 'perOrder') out = num(c.perOrder) * dl;
  else if (c.model === 'hybrid') out = num(c.fixed) + (num(c.pct) / 100) * sp;
  else out = num(c.fixed);
  return Number.isFinite(out) && out > 0 ? out : 0;
}

export const feeRate = (fee, spend) => (spend > 0 && Number.isFinite(fee) ? fee / spend : NaN);

export function quoteFee(cfg, pkgs, spend, deliv) {
  const sp = Math.max(0, num(spend));
  const fee = feeFor(cfg, sp, deliv);
  const list = (pkgs || []).filter((k) => k && num(k.spend) > 0).slice().sort((a, b) => num(a.spend) - num(b.spend));
  let pick = null;
  list.forEach((k) => { if (!pick && num(k.spend) >= sp) pick = k; });
  return { fee, rate: feeRate(fee, sp), pick, over: !pick && list.length > 0 && sp > 0 };
}

/* ---------- تجهيز بيانات الداشبورد ---------- */
export function rangeDays(list, range) {
  if (range === 'all') {
    const dates = list.map((e) => e.day).filter(dateOk).sort();
    if (!dates.length) return daysBetween(dayStr(new Date(Date.now() - 6 * 86400000)), dayStr(new Date()));
    return daysBetween(dates[0], dates[dates.length - 1]);
  }
  const n = Math.max(1, Math.floor(num(range)) || 7);
  const out = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    out.push(dayStr(d));
  }
  return out;
}

export function inRange(e, days) {
  if (!days.length) return false;
  return e.day >= days[0] && e.day <= days[days.length - 1];
}

/* سلسلة يومية للرسوم: صرف، إيراد، ربح، طلبات، CPA */
export function dailySeries(list, days, ec) {
  return days.map((d) => aggFull(list.filter((e) => e.day === d), ec));
}
