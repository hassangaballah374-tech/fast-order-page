/* تكامل Meta Marketing API — قراءة الصرف اليومي من حساب إعلاني.
   نسخة الـAPI من المتغير META_GRAPH_VERSION (الافتراضي v26.0، أحدث نسخة وقت الكتابة).
   كل الأخطاء بترجع برسالة عربية مفهومة + نوع الخطأ، عشان الواجهة تعرف تعرض إيه. */

const VERSION = process.env.META_GRAPH_VERSION || 'v26.0';
const BASE = `https://graph.facebook.com/${VERSION}`;

export const GRAPH_VERSION = VERSION;

export class MetaError extends Error {
  constructor(message, { kind = 'other', code = 0, subcode = 0, type = '', raw = '' } = {}) {
    super(message);
    this.kind = kind;      // token | perm | rate | account | net | other
    this.code = code;
    this.subcode = subcode;
    this.type = type;
    this.raw = raw;
  }
}

/* أرقام الأخطاء اللي Meta بترجعها، ومترجمة لحاجة المستخدم يعملها */
function translate(err) {
  const code = Number(err?.code || 0);
  const sub = Number(err?.error_subcode || 0);
  const msg = String(err?.message || '');
  if (code === 190 || sub === 463 || sub === 467) {
    return new MetaError('التوكن غلط أو انتهت صلاحيته. اعمل توكن جديد من Meta وجدّده هنا.', { kind: 'token', code, subcode: sub, raw: msg });
  }
  if (code === 200 || code === 10 || code === 294 || /ads_read/i.test(msg)) {
    return new MetaError('التوكن مفيهوش صلاحية ads_read. لما تعمل التوكن اختار ads_read (و ads_management لو هتعدّل حملات).', { kind: 'perm', code, subcode: sub, raw: msg });
  }
  if (code === 4 || code === 17 || code === 32 || code === 613 || code === 80004 || code === 80000) {
    return new MetaError('Meta وقفت الطلبات مؤقتاً (حد الاستخدام). استنى شوية وجرّب تاني.', { kind: 'rate', code, subcode: sub, raw: msg });
  }
  if (code === 100) {
    return new MetaError('رقم الحساب الإعلاني مش صح. خده من Ads Manager بالشكل act_1234567890.', { kind: 'account', code, subcode: sub, raw: msg });
  }
  if (code === 2635 || /unsupported get request/i.test(msg)) {
    return new MetaError('الحساب الإعلاني مش متاح للتوكن ده. تأكد إن التوكن من نفس شركة الحساب.', { kind: 'account', code, subcode: sub, raw: msg });
  }
  return new MetaError(`Meta رجّعت خطأ: ${msg || code}`, { kind: 'other', code, subcode: sub, raw: msg });
}

export function normalizeAccountId(v) {
  const s = String(v || '').trim();
  const digits = s.replace(/^act_/i, '').replace(/\D/g, '');
  return digits ? `act_${digits}` : '';
}

export function accountDisplayId(v) {
  return String(v || '').replace(/^act_/i, '');
}

async function graphGet(path, params, token, { timeoutMs = 20000 } = {}) {
  const url = new URL(`${BASE}${path}`);
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  });
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
      signal: ac.signal,
    });
  } catch (e) {
    clearTimeout(timer);
    throw new MetaError('مش قادرين نوصل لـMeta دلوقتي. جرّب تاني بعد شوية.', { kind: 'net', raw: String(e && e.message) });
  }
  clearTimeout(timer);
  let body = null;
  try { body = await res.json(); } catch { body = null; }
  if (!res.ok || (body && body.error)) {
    if (body && body.error) throw translate(body.error);
    if (res.status === 429) throw new MetaError('Meta وقفت الطلبات مؤقتاً (حد الاستخدام). جرّب بعد شوية.', { kind: 'rate', code: 429 });
    throw new MetaError(`Meta ردّت بحالة ${res.status}.`, { kind: 'other', code: res.status });
  }
  return body || {};
}

const ACCOUNT_STATUS = {
  1: 'شغّال', 2: 'موقوف', 3: 'مستحق غير مدفوع', 7: 'تحت المراجعة', 8: 'تحت المراجعة',
  9: 'فترة سماح', 100: 'مقفول جزئياً', 101: 'مقفول', 201: 'شغّال', 202: 'مقفول',
};

/* اختبار حقيقي قبل الحفظ: بنقرا بيانات الحساب نفسه. لو التوكن غلط أو ناقص ads_read
   الطلب ده بيرجع خطأ مترجم، ومبنحفظش أي حاجة. */
export async function validateAccount(adAccountId, token) {
  const id = normalizeAccountId(adAccountId);
  if (!id) throw new MetaError('رقم الحساب الإعلاني مطلوب بالشكل act_1234567890.', { kind: 'account' });
  if (!String(token || '').trim()) throw new MetaError('التوكن مطلوب.', { kind: 'token' });
  const data = await graphGet(`/${id}`, { fields: 'name,account_status,currency,timezone_name' }, token);
  return {
    id,
    name: String(data.name || ''),
    currency: String(data.currency || ''),
    timezone: String(data.timezone_name || ''),
    status: Number(data.account_status || 0),
    statusText: ACCOUNT_STATUS[Number(data.account_status || 0)] || '',
  };
}

const PURCHASE_TYPES = ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase', 'onsite_web_purchase', 'web_in_store_purchase'];

function actionValue(list, types) {
  if (!Array.isArray(list)) return 0;
  for (const t of types) {
    const hit = list.find((a) => a && a.action_type === t);
    if (hit) return Number(hit.value || 0);
  }
  return 0;
}

/* سطور يومية من act_<id>/insights — level=account و time_increment=1 */
export async function fetchInsights({ adAccountId, token, since, until }) {
  const id = normalizeAccountId(adAccountId);
  if (!id) throw new MetaError('رقم الحساب الإعلاني مش صح.', { kind: 'account' });
  if (!since || !until) throw new MetaError('محتاجين الفترة (من/إلى).', { kind: 'other' });

  const params = {
    level: 'account',
    time_increment: 1,
    fields: 'spend,impressions,clicks,inline_link_clicks,actions,action_values',
    time_range: { since, until },
    limit: 100,
  };
  const rows = [];
  let body = await graphGet(`/${id}/insights`, params, token);
  let guard = 0;
  while (body && guard < 12) {
    (body.data || []).forEach((d) => {
      const day = String(d.date_start || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      rows.push({
        day,
        spend: Number(d.spend || 0),
        impr: Math.round(Number(d.impressions || 0)),
        clicks: Math.round(Number(d.inline_link_clicks != null ? d.inline_link_clicks : d.clicks || 0)),
        atc: Math.round(actionValue(d.actions, ['add_to_cart', 'offsite_conversion.fb_pixel_add_to_cart', 'omni_add_to_cart'])),
        orders: Math.round(actionValue(d.actions, PURCHASE_TYPES)),
        v3: Math.round(actionValue(d.actions, ['video_view'])),
        purchase_value: Number(actionValue(d.action_values, PURCHASE_TYPES) || 0),
      });
    });
    const next = body?.paging?.next;
    if (!next) break;
    guard++;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 20000);
    let res;
    try {
      res = await fetch(next, { headers: { Accept: 'application/json' }, cache: 'no-store', signal: ac.signal });
    } catch (e) {
      clearTimeout(timer);
      throw new MetaError('انقطع الاتصال بـMeta أثناء قراءة الصفحات.', { kind: 'net', raw: String(e && e.message) });
    }
    clearTimeout(timer);
    let nb = null;
    try { nb = await res.json(); } catch { nb = null; }
    if (nb && nb.error) throw translate(nb.error);
    body = nb;
  }
  return rows;
}

/* يوم أمس بتوقيت القاهرة — الحسابات بتقفل يومها بعد منتصف الليل */
export function yesterday() {
  const now = new Date();
  const cairo = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  cairo.setDate(cairo.getDate() - 1);
  const p = (n) => String(n).padStart(2, '0');
  return `${cairo.getFullYear()}-${p(cairo.getMonth() + 1)}-${p(cairo.getDate())}`;
}

export function daysBack(n) {
  const now = new Date();
  const cairo = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  cairo.setDate(cairo.getDate() - n);
  const p = (x) => String(x).padStart(2, '0');
  return `${cairo.getFullYear()}-${p(cairo.getMonth() + 1)}-${p(cairo.getDate())}`;
}
