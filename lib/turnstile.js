/* حماية Cloudflare Turnstile لنموذج الطلب.
   اختيارية بالكامل: لو المفتاح مش متسجّل، النموذج بيشتغل عادي من غير أي تحقق.
   - TURNSTILE_SITE_KEY (أو NEXT_PUBLIC_TURNSTILE_SITE_KEY): المفتاح العام اللي بيتحط في الصفحة
   - TURNSTILE_SECRET_KEY: المفتاح السري للتحقق على السيرفر */

const env = (k) => {
  try { return String(process.env[k] || '').trim(); } catch { return ''; }
};

export const turnstileSiteKey = () => env('TURNSTILE_SITE_KEY') || env('NEXT_PUBLIC_TURNSTILE_SITE_KEY');
export const turnstileConfigured = () => !!turnstileSiteKey() && !!env('TURNSTILE_SECRET_KEY');

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/* تحقق من التوكن. لو المفتاح السري مش موجود أو Cloudflare مش متاح، بنسمح بالطلب (fail-open)
   عشان مفتاح ناقص أو عطل خارجي ما يقفلش البيع في المتجر. */
export async function verifyTurnstile(token, ip) {
  const secret = env('TURNSTILE_SECRET_KEY');
  /* لازم المفتاحين مع بعض: لو السري متسجّل والعام لأ، مفيش ويدجت في الصفحة ومفيش توكن،
     فلو فرضنا التحقق كنا هنقفل الطلبات كلها. بنسيبها مفتوحة لحد ما المفتاحين يتسجلوا. */
  if (!secret || !turnstileSiteKey()) return { ok: true, skipped: true };
  const t = String(token || '').trim();
  if (!t) return { ok: false, reason: 'missing-token' };
  try {
    const form = new URLSearchParams({ secret, response: t.slice(0, 2048) });
    if (ip && ip !== 'unknown') form.set('remoteip', String(ip).slice(0, 64));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(VERIFY_URL, { method: 'POST', body: form, signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(timer);
    const json = await res.json().catch(() => null);
    if (json && json.success === true) return { ok: true };
    return { ok: false, reason: (json && Array.isArray(json['error-codes']) ? json['error-codes'].join(',') : 'failed') };
  } catch {
    /* Cloudflare مش متاح: منقفلش المتجر */
    return { ok: true, skipped: true, reason: 'verify-unreachable' };
  }
}
