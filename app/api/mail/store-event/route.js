import { NextResponse } from 'next/server';
import { adminClient, userFromRequest, isAdminUser } from '../../../../lib/supabaseAdmin';
import { sendMail, layout, esc } from '../../../../lib/mail';

export const dynamic = 'force-dynamic';
 
/* POST { type: 'welcome', lang }        ← التاجر نفسه (توكنه) بعد تأكيد الإيميل
   POST { type: 'activated', store_id }  ← الأدمن بعد تفعيل متجر
   كل إيميل بيتبعت مرة واحدة (علامة في user_metadata). فشل الإرسال ما بيكسرش أي شيء. */
export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* فاضي */ }
  const sb = adminClient();
  const user = await userFromRequest(req, sb);
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;

  if (body.type === 'welcome') {
    const meta = user.user_metadata || {};
    if (meta.welcome_sent) return NextResponse.json({ ok: true, already: true });
    const en = body.lang === 'en';
    const { data: sp } = await sb.from('store_profiles').select('store_name, store_slug, is_active').eq('user_id', user.id).maybeSingle();
    const name = esc(meta.full_name || sp?.owner_name || '');
    const store = esc(sp?.store_name || sp?.store_slug || '');
    const waiting = sp && sp.is_active === false;
    const lines = en
      ? [`Hi ${name},`, `Welcome to SPIKE! Your email is confirmed${store ? ` and your store <b>${store}</b> is created` : ''}.`,
        waiting ? '<b>Your store is waiting for activation.</b> Our team reviews new stores, and we will email you as soon as it is active. You can already sign in and set up your products.' : 'You can sign in now and start adding products.']
      : [`أهلاً ${name}،`, `مرحباً بيك في سبايك! تم تأكيد بريدك${store ? ` وإنشاء متجرك <b>${store}</b>` : ''}.`,
        waiting ? '<b>متجرك في انتظار التفعيل.</b> فريقنا بيراجع المتاجر الجديدة وهنبعتلك إيميل أول ما يتفعّل. تقدر تسجّل دخولك من دلوقتي وتجهّز منتجاتك.' : 'تقدر تسجّل دخولك دلوقتي وتبدأ تضيف منتجاتك.'];
    const r = await sendMail({
      to: user.email,
      subject: en ? 'Welcome to SPIKE' : 'مرحباً بيك في سبايك',
      html: layout({ rtl: !en, title: en ? 'Welcome to SPIKE' : 'مرحباً بيك في سبايك', lines, btn: { label: en ? 'Open dashboard' : 'افتح لوحة التحكم', url: `${origin}/dashboard` }, foot: 'SPIKE' }),
      text: lines.join('\n').replace(/<[^>]+>/g, ''),
    });
    if (r.ok) { try { await sb.auth.admin.updateUserById(user.id, { user_metadata: { ...meta, welcome_sent: true } }); } catch { /* تجاهل */ } }
    return NextResponse.json({ ok: !!r.ok, skipped: !!r.skipped, error: r.error });
  }

  if (body.type === 'activated') {
    if (!isAdminUser(user)) return NextResponse.json({ ok: false, error: 'forbidden' }, { status: 403 });
    const { data: sp } = await sb.from('store_profiles').select('user_id, store_name, store_slug, is_active').eq('id', body.store_id).maybeSingle();
    if (!sp || sp.is_active !== true) return NextResponse.json({ ok: false, error: 'not active' }, { status: 400 });
    const { data: ow } = await sb.auth.admin.getUserById(sp.user_id);
    const ou = ow?.user;
    if (!ou?.email) return NextResponse.json({ ok: false, error: 'no email' }, { status: 404 });
    const meta = ou.user_metadata || {};
    if (meta.activation_mailed) return NextResponse.json({ ok: true, already: true });
    const store = esc(sp.store_name || sp.store_slug || '');
    const lines = [`خبر حلو! متجرك <b>${store}</b> اتفعّل وبقى جاهز لاستقبال الطلبات.`, 'ادخل لوحة التحكم، ضيف منتجاتك وشارك رابط متجرك مع عملائك.'];
    const r = await sendMail({
      to: ou.email, subject: 'تم تفعيل متجرك على سبايك',
      html: layout({ rtl: true, title: 'متجرك اتفعّل 🎉', lines, btn: { label: 'افتح لوحة التحكم', url: `${origin}/dashboard` }, foot: 'SPIKE' }),
      text: lines.join('\n').replace(/<[^>]+>/g, ''),
    });
    if (r.ok) { try { await sb.auth.admin.updateUserById(sp.user_id, { user_metadata: { ...meta, activation_mailed: true } }); } catch { /* تجاهل */ } }
    return NextResponse.json({ ok: !!r.ok, skipped: !!r.skipped, error: r.error });
  }

  return NextResponse.json({ ok: false, error: 'bad type' }, { status: 400 });
}
