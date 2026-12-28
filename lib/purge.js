/* حذف بيانات المتجر في مدى تاريخ — منطق واحد بيستخدمه السيرفر بس.
   الهدف: اللي بيتحذف هو نفس اللي الشاشات بتقراه، عشان الأرقام تنزل فعلاً بعد الحذف. */

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/* فرق توقيت القاهرة عن UTC بالدقايق في لحظة معينة (مصر بترجع التوقيت الصيفي، فمينفعش نفترض +02 ثابتة) */
function cairoOffset(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo', hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date).reduce((a, p) => { a[p.type] = p.value; return a; }, {});
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour) % 24, Number(parts.minute), Number(parts.second));
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

/* أول لحظة في اليوم (بتوقيت القاهرة) كـ ISO */
export function cairoDayStart(day) {
  const base = Date.parse(`${day}T00:00:00Z`);
  let t = base - cairoOffset(new Date(base)) * 60000;
  const off2 = cairoOffset(new Date(t));
  if (off2 !== cairoOffset(new Date(base))) t = base - off2 * 60000;
  return new Date(t).toISOString();
}

/* آخر لحظة في اليوم (بتوقيت القاهرة) كـ ISO */
export function cairoDayEnd(day) {
  const next = new Date(Date.parse(`${day}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  return new Date(Date.parse(cairoDayStart(next)) - 1).toISOString();
}

export const isDay = (s) => DAY.test(String(s || ''));

/* أنواع البيانات اللي المستخدم بيختار منها. مفيش نوع خارج القائمة دي. */
export const PURGE_TYPES = ['orders', 'carts', 'dailyStats', 'productStats', 'adSpend'];
export const cleanTypes = (types) => (Array.isArray(types) ? types : []).map(String).filter((t, i, a) => PURGE_TYPES.includes(t) && a.indexOf(t) === i);

/* الجداول اللي بتغذي أرقام شاشة الإحصائيات، وكل واحد بيتفلتر بعموده الزمني الصح.
   بتبني الأنواع المختارة بس — اللي مش مختار مبيوصلوش أي استعلام. */
export function purgeTargets({ storeId, from, to, types = [], productId = null }) {
  const want = new Set(cleanTypes(types));
  const sid = String(storeId);
  /* حذف إحصائيات منتج واحد: جدول المنتج بس — مفيش لمس للطلبات ولا لعدّادات المتجر */
  if (productId) {
    if (!want.has('productStats')) return [];
    return [{ key: 'productStats', table: 'store_product_stats', column: 'day', gte: from, lte: to, filters: [['product_id', String(productId)]], storeId: sid }];
  }
  const out = [];
  if (want.has('orders')) out.push({ key: 'orders', table: 'orders', column: 'created_at', gte: cairoDayStart(from), lte: cairoDayEnd(to), filters: [] });
  if (want.has('carts')) out.push({ key: 'carts', table: 'abandoned_carts', column: 'created_at', gte: cairoDayStart(from), lte: cairoDayEnd(to), filters: [] });
  if (want.has('dailyStats')) out.push({ key: 'dailyStats', table: 'store_daily_stats', column: 'day', gte: from, lte: to, filters: [] });
  if (want.has('productStats')) out.push({ key: 'productStats', table: 'store_product_stats', column: 'day', gte: from, lte: to, filters: [] });
  /* مصروف الإعلانات بيدخل في صافي الربح اللي في نفس الشاشة، فبيتحذف بنفس المدى */
  if (want.has('adSpend')) out.push({ key: 'adSpend', table: 'store_ad_spend', column: 'spend_date', gte: from, lte: to, filters: [] });
  return out.map((t) => ({ ...t, storeId: sid }));
}

/* عدّاد الصفوف المطابقة (معاينة) أو حذفها فعلاً، وجمع الأرقام لكل جدول */
export async function purgeStoreData(sb, opts) {
  const targets = purgeTargets(opts);
  const counts = {};
  const deleted = {};
  for (const t of targets) {
    if (opts.dryRun) {
      let q = sb.from(t.table).select('*', { count: 'exact', head: true }).eq('store_id', t.storeId).gte(t.column, t.gte).lte(t.column, t.lte);
      for (const [k, v] of t.filters) q = q.eq(k, v);
      const { count, error } = await q;
      if (error) throw new Error(`${t.table}: ${error.message}`);
      counts[t.key] = Number(count) || 0;
    } else {
      let q = sb.from(t.table).delete().eq('store_id', t.storeId).gte(t.column, t.gte).lte(t.column, t.lte);
      for (const [k, v] of t.filters) q = q.eq(k, v);
      const { data, error } = await q.select('*');
      if (error) throw new Error(`${t.table}: ${error.message}`);
      deleted[t.key] = (data || []).length;
      counts[t.key] = deleted[t.key];
    }
  }
  return { counts, deleted };
}
