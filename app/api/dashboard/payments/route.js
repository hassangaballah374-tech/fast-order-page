import { NextResponse } from 'next/server';
import { adminClient, userFromRequest } from '../../../../lib/supabaseAdmin';
import { rateLimit } from '../../../../lib/storeServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });

/* الحقول المسموحة لكل بوابة. secret = ما يرجعش للمتصفح أبداً (بيرجع بس: محفوظ أو لأ). */
const SPEC = {
  paymob: {
    pub: ['public_key', 'integration_card', 'integration_wallet'],
    sec: ['secret_key', 'hmac_secret'],
    need: ['public_key', 'integration_card', 'secret_key', 'hmac_secret'],
  },
  instapay: {
    pub: ['address', 'account_name', 'note'],
    sec: [],
    need: ['address'],
  },
  fawry: {
    pub: ['merchant_code', 'sandbox'],
    sec: ['security_key'],
    need: ['merchant_code', 'security_key'],
  },
};
const clean = (v) => String(v ?? '').trim().slice(0, 400);

const baseUrl = (req) => {
  const host = (process.env.PLATFORM_HOST || '').trim();
  return host ? `https://${host}` : req.nextUrl.origin;
};

export async function POST(req) {
  let sb;
  try { sb = adminClient(); } catch { return bad('السيرفر غير مهيأ', 500); }
  const user = await userFromRequest(req, sb);
  if (!user) return bad('غير مصرح', 401);
  if (!rateLimit(`payg:${user.id}`, 40, 60_000)) return bad('محاولات كثيرة، استنى شوية', 429);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }

  if (body.action === 'get') {
    const { data } = await sb.from('store_payment_gateways').select('provider, enabled, public_config, secret_config').eq('store_id', user.id);
    const out = {};
    for (const p of Object.keys(SPEC)) {
      const row = (data || []).find((r) => r.provider === p);
      out[p] = {
        enabled: !!row?.enabled,
        pub: row?.public_config || {},
        has: Object.fromEntries(SPEC[p].sec.map((k) => [k, !!(row?.secret_config || {})[k]])),
      };
    }
    const b = baseUrl(req);
    return NextResponse.json({ ok: true, gateways: out, webhooks: { paymob: `${b}/api/webhooks/paymob?s=${user.id}`, fawry: `${b}/api/webhooks/fawry?s=${user.id}` } });
  }

  if (body.action === 'save') {
    const provider = String(body.provider || '');
    const spec = SPEC[provider];
    if (!spec) return bad('بوابة غير معروفة');
    const { data: row } = await sb.from('store_payment_gateways').select('public_config, secret_config').eq('store_id', user.id).eq('provider', provider).maybeSingle();
    const pub = { ...(row?.public_config || {}) };
    const sec = { ...(row?.secret_config || {}) };
    for (const k of spec.pub) if (body.pub && k in body.pub) pub[k] = clean(body.pub[k]);
    for (const k of spec.sec) { const v = clean(body.sec?.[k]); if (v) sec[k] = v; }
    const enabled = !!body.enabled;
    if (enabled) {
      const miss = spec.need.filter((k) => !(spec.pub.includes(k) ? pub[k] : sec[k]));
      if (miss.length) return bad(`أكمل البيانات المطلوبة قبل التفعيل (${miss.join('، ')})`);
    }
    const { error } = await sb.from('store_payment_gateways').upsert({ store_id: user.id, provider, enabled, public_config: pub, secret_config: sec, updated_at: new Date().toISOString() }, { onConflict: 'store_id,provider' });
    if (error) return bad('تعذر الحفظ');
    return NextResponse.json({ ok: true });
  }

  return bad('طلب غير معروف');
}
