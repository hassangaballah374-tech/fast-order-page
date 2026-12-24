/* حالة تفعيل المتجر: أول 25 طلب مجاني، وبعدها السلوك بيتحدد من مفتاح واحد.
   المفتاح: platform_kv.post_free_behavior = 'storefront' (الافتراضي) أو 'dashboard'
   - storefront: المتجر نفسه بيقف عن استقبال الطلبات لحد ما التاجر يدفع.
     ده الافتراضي لأن التاجر ممكن يجهّز المتجر والمنتج ويشغّل إعلانات وما يفتحش اللوحة تاني،
     فقفل اللوحة لوحدها مش بيمنع أوردرات جديدة.
   - dashboard: الواجهة بتفضل تبيع، ولوحة التاجر هي اللي تتقفل لحين الدفع (للتجربة، مش الافتراضي)
   المتجر الموقوف يدوياً من الأدمن (is_active = false) بيتقفل في الحالتين. */

export const FREE_ALLOWANCE = 25; /* عدد الطلبات المجانية لأي متجر جديد */
export const WARN_AT = 20; /* بعد كام طلب نبدأ نحذّر التاجر */
export const POST_FREE_KEY = 'post_free_behavior';
export const DEFAULT_FREE_KEY = 'default_free_orders'; /* نفس المفتاح اللي شاشة الأدمن بتستخدمه */
export const POST_FREE = { DASHBOARD: 'dashboard', STOREFRONT: 'storefront' };
export const DEFAULT_POST_FREE = POST_FREE.STOREFRONT;

const num = (v) => Number(v) || 0;

/* مفتاح السلوك: أي قيمة غير معروفة بترجع للافتراضي (storefront) */
export const normalizePostFree = (v) => {
  const k = String(v ?? '').trim().toLowerCase();
  if (k === POST_FREE.DASHBOARD) return POST_FREE.DASHBOARD;
  if (k === POST_FREE.STOREFRONT) return POST_FREE.STOREFRONT;
  return DEFAULT_POST_FREE;
};

/* عدد الطلبات المجانية الممنوحة للمتجر (0 = متجر قديم من غير منحة، سلوكه زي ما هو) */
export const allowanceOf = (s) => {
  const v = Math.floor(num(s?.free_orders_total));
  return v > 0 ? v : 0;
};

const leftOf = (s) => {
  const v = s?.free_orders_left;
  if (v === null || v === undefined || v === '') return null;
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(0, n) : null;
};

/* ملخص الحالة: كام طلب اتاخد من المنحة، وكام فاضل.
   taken = عدد الطلبات اللي المتجر استقبلها — كل طلب بيتحسب حتى لو اتلغى بعد كده
   (عشان التاجر ما يقدرش يرجّع المنحة بإلغاء الطلبات).
   بناخد الأكبر بين (المنحة - المتبقي في القاعدة) و (الطلبات اللي اتاخدت فعلاً)،
   عشان العدّاد يتحرك مع كل طلب حتى لو خصم المنحة في القاعدة بيحصل عند التسليم بس. */
export function activationOf(store, taken = 0, mode = DEFAULT_POST_FREE) {
  const allowance = allowanceOf(store);
  const left = leftOf(store);
  const byLeft = left === null ? 0 : Math.max(0, allowance - left);
  const used = allowance > 0 ? Math.max(byLeft, Math.max(0, Math.floor(num(taken)))) : Math.max(0, Math.floor(num(taken)));
  const remaining = Math.max(0, allowance - used);
  return {
    allowance,
    used,
    remaining,
    over: allowance > 0 && remaining === 0,
    warn: allowance > 0 && used >= Math.min(WARN_AT, allowance),
    mode: normalizePostFree(mode),
    suspended: !store || store.is_active !== true,
  };
}

/* القيمة اللي بنعرضها للتاجر: { used, allowance, remaining } بوضوح */
export const usageText = (a) => (a && a.allowance > 0 ? { used: a.used, allowance: a.allowance, remaining: a.remaining, warn: a.warn } : null);
