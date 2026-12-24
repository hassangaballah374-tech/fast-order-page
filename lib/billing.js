/* منطق التسعير بالعمولة (مشترك بين السيرفر ولوحة التاجر ولوحة الأدمن).
   العمولة بتتخصم لما الطلب يتسلّم بس (قاعدة البيانات: sql/commission_on_delivery.sql). الطلب المُسلَّم يستهلك المجاني أولاً ثم يخصم العمولة من الرصيد. الاشتراك الشهري الساري = طلبات بلا خصم. */
import { DEFAULT_POST_FREE, POST_FREE, normalizePostFree } from './activation';

export const DEFAULT_COMMISSION = 0.02;
const n = (v) => Number(v) || 0;

/* عمولة المنصة الحالية (تُحمَّل مرة من الإعدادات في المتصفح) */
let PC = 0;
export const setPlatformCommission = (v) => { PC = n(v); };

export const commissionOf = (s, platform = PC) => {
  const own = s && s.commission_usd != null && s.commission_usd !== '' ? n(s.commission_usd) : 0;
  return own > 0 ? own : n(platform) > 0 ? n(platform) : DEFAULT_COMMISSION;
};
export const monthlyActive = (s) => !!(s && s.subscription_ends_at && new Date(s.subscription_ends_at).getTime() > Date.now());

export const freeLeft = (s) => Math.max(0, Math.floor(n(s?.free_orders_left)));
/* الطلبات المتبقية = المجانية + ما يغطيه الرصيد. null = غير محدود (اشتراك شهري ساري) */
export const ordersLeft = (s, platform = PC) => (monthlyActive(s) ? null : freeLeft(s) + Math.floor(n(s?.wallet_balance_usd) / commissionOf(s, platform) + 1e-9));
/* إجمالي الطلبات التي يغطيها كل ما حصل عليه التاجر (مجاني + مشحون) */
export const ordersCovered = (s, platform = PC) => Math.max(0, Math.floor(n(s?.free_orders_total))) + Math.floor(n(s?.wallet_topped_usd) / commissionOf(s, platform) + 1e-9);

/* inactive = المتجر موقوف من الأدمن، ok = يبيع،
   quota = خلص المجاني/الرصيد والواجهة نفسها اتقفلت (post_free = storefront)،
   due = خلص المجاني/الرصيد والواجهة لسه بتبيع ولوحة التاجر هي اللي مقفولة (post_free = dashboard، الافتراضي) */
export function storeStateOf(s, platform = PC, postFree = DEFAULT_POST_FREE) {
  if (!s || s.is_active !== true) return 'inactive';
  if (monthlyActive(s) || freeLeft(s) > 0) return 'ok';
  if (n(s.wallet_balance_usd) + 1e-9 >= commissionOf(s, platform)) return 'ok';
  return normalizePostFree(postFree) === POST_FREE.STOREFRONT ? 'quota' : 'due';
}

export const toEgp = (usd, rate) => Math.round(n(usd) * n(rate) * 100) / 100;
export const usdFmt = (v) => `$${n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const egpFmt = (v) => `${n(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ج.م`;
