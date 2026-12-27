/* القيم الافتراضية وتحويل المشروع بين شكل الواجهة وشكل صف قاعدة البيانات. */

import { ANGLES } from './angles';
import { dayStr, num, pad2 } from './metrics';

export const DEF_SET = {
  currency: 'ج.م',
  defReturn: 30,
  defHandling: 0,
  retShipFollow: true,
  vatOn: false,
  vatRate: 14,
  targetMargin: 10,
  killX: 2,
  scaleStep: 20,
  scaleHours: 48,
  scaleMargin: 15,
  minDelivScale: 5,
  ctrMin: 1,
  hookMin: 25,
  holdMin: 15,
  noOrderSpend: 1000,
  creativesWeek: 6,
  buyerName: '',
};

export const DEF_FEE = {
  model: 'fixed',
  fixed: 0,
  pct: 10,
  minFee: 0,
  perOrder: 0,
  packages: [
    { name: 'Starter', spend: 10000, fee: 4000 },
    { name: 'Standard', spend: 25000, fee: 7000 },
    { name: 'Growth', spend: 60000, fee: 12000 },
  ],
};

export const DEF_PROJ = {
  name: 'مشروع جديد',
  product: '',
  category: 'general',
  cost: 0,
  ship: 0,
  price: 0,
  other: 0,
  ret: 30,
  retShip: 0,
  handling: 0,
  recovery: 0,
  fixed: 0,
  cpaTarget: 0,
  ordersDay: 10,
  testMult: 3,
  testDays: 3,
  creativesPerAngle: 2,
  angles: [0, 1, 2, 3, 4, 5],
  basis: 'target',
  scenOpt: -20,
  scenPess: 50,
  comps: ['', '', '', '', ''],
  status: 'active',
  archived: false,
  set: {},
  notes: '',
  bundles: [],
  freeShipMin: 0,
  custShip: 0,
  budget: 0,
  weekPlan: null,
  nextSteps: '',
  fee: null,
};

export const SET_NUMS = ['vatRate', 'targetMargin', 'killX', 'scaleStep', 'scaleHours', 'scaleMargin', 'minDelivScale', 'ctrMin', 'hookMin', 'holdMin', 'defReturn', 'defHandling', 'noOrderSpend', 'creativesWeek'];
export const SET_BOOLS = ['vatOn', 'retShipFollow'];

export function normSettings(s) {
  const o = { ...DEF_SET, ...(s && typeof s === 'object' ? s : {}) };
  SET_NUMS.forEach((k) => { o[k] = num(o[k]); });
  SET_BOOLS.forEach((k) => { o[k] = !!o[k]; });
  o.currency = String(o.currency || 'ج.م').slice(0, 8);
  o.buyerName = String(o.buyerName || '').slice(0, 60);
  return o;
}

export function normFee(f) {
  const o = { ...DEF_FEE, ...(f && typeof f === 'object' ? f : {}) };
  ['fixed', 'pct', 'minFee', 'perOrder'].forEach((k) => { o[k] = num(o[k]); });
  o.packages = Array.isArray(o.packages) ? o.packages.map((k) => ({ name: String(k?.name || '').slice(0, 40), spend: num(k?.spend), fee: num(k?.fee) })) : DEF_FEE.packages;
  if (!['fixed', 'pct', 'perOrder', 'hybrid'].includes(o.model)) o.model = 'fixed';
  return o;
}

export function normProject(p) {
  const q = { ...DEF_PROJ, ...(p && typeof p === 'object' ? p : {}) };
  [
    'cost', 'ship', 'price', 'other', 'ret', 'retShip', 'handling', 'recovery', 'fixed', 'cpaTarget',
    'ordersDay', 'testMult', 'testDays', 'creativesPerAngle', 'scenOpt', 'scenPess', 'freeShipMin', 'custShip', 'budget',
  ].forEach((k) => { q[k] = num(q[k]); });
  q.name = String(q.name || 'مشروع جديد').slice(0, 80);
  q.product = String(q.product || '').slice(0, 120);
  q.notes = String(q.notes || '').slice(0, 4000);
  q.nextSteps = String(q.nextSteps || '').slice(0, 4000);
  if (!['active', 'paused', 'ended'].includes(q.status)) q.status = 'active';
  q.archived = !!q.archived;
  q.comps = Array.isArray(q.comps) ? q.comps.slice(0, 5).map((x) => String(x ?? '')) : ['', '', '', '', ''];
  while (q.comps.length < 5) q.comps.push('');
  q.angles = Array.isArray(q.angles) ? q.angles.map((x) => Math.floor(num(x))).filter((i) => i >= 0 && i < ANGLES.length) : [];
  q.set = q.set && typeof q.set === 'object' ? { ...q.set } : {};
  q.bundles = Array.isArray(q.bundles)
    ? q.bundles.filter((b) => b && b.id).map((b) => ({ id: String(b.id), name: String(b.name || '').slice(0, 60), qty: num(b.qty), total: num(b.total), disc: num(b.disc), cpa: num(b.cpa) }))
    : [];
  q.fee = q.fee && typeof q.fee === 'object' ? normFee(q.fee) : null;
  q.weekPlan = q.weekPlan && Array.isArray(q.weekPlan.items) ? q.weekPlan : null;
  if (q.basis !== 'be') q.basis = 'target';
  return q;
}

/* صف قاعدة البيانات → مشروع للواجهة. المصدر الوحيد للحقول المروّمة هو الأعمدة،
   وباقي الإعدادات في data — فمفيش نسختين من نفس القيمة. */
export function projectFromRow(row) {
  if (!row) return null;
  const data = row.data && typeof row.data === 'object' ? row.data : {};
  return normProject({
    ...data,
    id: row.id,
    name: row.name,
    product: row.product,
    category: row.category,
    status: row.status,
    archived: row.archived,
    created_at: row.created_at,
    updated_at: row.updated_at,
  });
}

export function rowFromProject(p, ownerId) {
  const q = normProject(p);
  const { id, name, product, category, status, archived, created_at, updated_at, ...rest } = q;
  return {
    owner_id: ownerId,
    name: q.name,
    product: q.product,
    category: q.category,
    status: q.status,
    archived: q.archived,
    data: rest,
  };
}

/* مشروع مثال — نفس فكرة النموذج، بأرقام واقعية لسيروم. بيستخدمه زرار
   «مشروع مثال» عشان أي حد يشوف الأداة شغالة ببيانات قبل ما يدخل أرقامه. */
export function sampleProject() {
  const p = {
    ...DEF_PROJ,
    name: 'سيروم فيتامين سي (مثال)',
    product: 'سيروم فيتامين سي',
    category: 'beauty',
    cost: 150,
    ship: 60,
    price: 399,
    other: 0,
    ret: 30,
    retShip: 60,
    handling: 15,
    recovery: 0,
    fixed: 5000,
    cpaTarget: 35,
    ordersDay: 12,
    comps: ['299', '379', '449', '', ''],
    budget: 30000,
    notes: 'مثال جاهز: عدّل الأرقام على منتجك، أو امسح المشروع وابدأ من الأول.',
  };
  const ads = [
    { name: 'فيديو مشكلة وحل 1', angle: 0, base: [700, 46000, 12500, 3400, 560, 98, 15, 11, 4] },
    { name: 'فيديو بنت بتجرب', angle: 2, base: [520, 28000, 7400, 2900, 470, 66, 13, 11, 2] },
    { name: 'صورة قبل وبعد', angle: 1, base: [430, 21000, 1300, 220, 64, 5, 1, 1, 0] },
    { name: 'عرض آخر الأسبوع', angle: 3, base: [380, 24000, 2000, 260, 150, 16, 4, 3, 1] },
  ];
  const rows = [];
  const today = new Date();
  for (let i = 27; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const day = dayStr(d);
    const dow = d.getDay();
    ads.forEach((a, ai) => {
      /* تذبذب بسيط وثابت الشكل: الموجة على حسب اليوم والإعلان */
      const wave = 1 + 0.22 * Math.sin((i + ai * 2.2) / 2.6) + 0.1 * Math.cos(i / 1.7 + ai);
      const weekend = dow === 5 || dow === 6 ? 1.12 : 1;
      const f = wave * weekend;
      const spend = Math.round(a.base[0] * f);
      const impr = Math.round(a.base[1] * f);
      const v3 = Math.round(a.base[2] * f);
      const v15 = Math.round(a.base[3] * f);
      const clicks = Math.round(a.base[4] * f);
      const atc = Math.round(a.base[5] * f);
      const orders = Math.round(a.base[6] * f);
      const deliv = Math.max(0, Math.min(orders, Math.round(a.base[7] * f)));
      const ret = Math.max(0, Math.min(orders - deliv, Math.round(a.base[8] * f)));
      rows.push({
        day, ad: a.name, angle: a.angle, spend, impr, v3, v15, clicks, atc,
        orders, deliv, ret, comments: Math.round(orders / 3), likes: Math.round(orders * 2), shares: Math.round(orders / 6),
        source: 'manual',
      });
    });
  }
  const deliveries = rows.slice(-10).flatMap((r, i) => {
    const out = [];
    for (let k = 0; k < Math.min(3, r.deliv); k++) {
      out.push({ day: r.day, status: 'delivered', done_day: r.day, city: ['القاهرة', 'الجيزة', 'الإسكندرية', 'المنصورة'][(i + k) % 4], amount: 399, courier: 'بوسطة' });
    }
    for (let k = 0; k < Math.min(2, r.ret); k++) {
      out.push({ day: r.day, status: 'returned', done_day: r.day, city: ['أسيوط', 'سوهاج'][(i + k) % 2], amount: 399, courier: 'أرامكس' });
    }
    return out;
  });
  return { project: p, daily: rows, deliveries };
}

export const today = () => dayStr(new Date());
export const addDays = (n) => {
  const d = new Date();
  return dayStr(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
export const monthStart = () => `${today().slice(0, 8)}01`;
export { pad2 };
