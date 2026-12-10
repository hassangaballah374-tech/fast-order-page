import { NextResponse } from 'next/server';
import { adminClient, userFromRequest, isAdminUser } from '../../../../lib/supabaseAdmin';
import { rateLimit } from '../../../../lib/storeServer';
import { createHash, randomInt } from 'node:crypto';
import { sendMail, mailReady, layout } from '../../../../lib/mail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ ok: false, error }, { status });
const AR = '٠١٢٣٤٥٦٧٨٩';
const digits = (v) => String(v || '').replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/[^\d]/g, '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const codeHash = (uid, email, code) => createHash('sha256').update(`${uid}|${email}|${code}|${process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest('hex');

/* صفحة التاجر الشخصية: التاجر بيقرأ ويعدّل بياناته هو، والأدمن يقدر يعدّل بيانات أي تاجر (uid).
   get  → الاسم، الموبايل، الإيميل، الصورة، بيانات المتجر
   save → owner_name, phone, (photo للأدمن فقط هنا؛ التاجر بيحفظها من اللوحة)، (email للأدمن فقط؛ التاجر بيغيّره عن طريق رابط تأكيد من سوبابيز) */
export async function POST(req) {
  let sb;
  try { sb = adminClient(); } catch { return bad('السيرفر غير مهيأ', 500); }
  const user = await userFromRequest(req, sb);
  if (!user) return bad('غير مصرح', 401);
  if (!rateLimit(`prof:${user.id}`, 30, 60_000)) return bad('محاولات كثيرة، استنى شوية', 429);
  let body;
  try { body = await req.json(); } catch { return bad('بيانات غير صالحة'); }
  if (!body || typeof body !== 'object') return bad('بيانات غير صالحة');

  const admin = isAdminUser(user);
  const target = admin && body.uid ? String(body.uid) : user.id;
  const asAdmin = admin && target !== user.id;

  const { data: sp } = await sb.from('store_profiles').select('user_id, store_name, store_slug, owner_name, phone, plan_type, created_at').eq('user_id', target).maybeSingle();
  if (!sp) return bad('التاجر غير موجود', 404);

  if (body.action === 'get') {
    const { data: au } = await sb.auth.admin.getUserById(target);
    const { data: c } = await sb.from('store_config').select('config').eq('store_id', target).maybeSingle();
    return NextResponse.json({
      ok: true, asAdmin,
      profile: { owner_name: sp.owner_name || '', phone: sp.phone || '', store_name: sp.store_name || '', store_slug: sp.store_slug || '', plan_type: sp.plan_type || 'starter', created_at: sp.created_at || null },
      email: au?.user?.email || '', last_sign_in_at: au?.user?.last_sign_in_at || null,
      photo: String(c?.config?.contact?.owner_photo || ''),
    });
  }

  /* تغيير إيميل تاجر بواسطة الأدمن بكود تأكيد: الكود بيتبعت للإيميل الجديد، والأدمن يكتبه (بياخده من صاحب الإيميل).
     الحالة المعلّقة بتتخزّن في user_metadata.pending_email_change (هاش الكود + انتهاء + عدد المحاولات). */
  if (body.action === 'email_start' || body.action === 'email_confirm') {
    if (!asAdmin) return bad('غير مصرح', 403);
    const { data: au } = await sb.auth.admin.getUserById(target);
    const tu = au?.user;
    if (!tu) return bad('الحساب غير موجود', 404);
    const meta = tu.user_metadata || {};
    if (body.action === 'email_start') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!EMAIL.test(email)) return bad('إيميل غير صالح');
      if (email === String(tu.email || '').toLowerCase()) return bad('ده نفس الإيميل الحالي');
      if (!mailReady()) return bad('إرسال الإيميل غير مفعّل على السيرفر (متغيرات SMTP)', 503);
      const prev = meta.pending_email_change;
      if (prev && Date.now() - Number(prev.sent || 0) < 60_000) return bad('استنى دقيقة قبل إعادة الإرسال', 429);
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      const r = await sendMail({
        to: email, subject: 'كود تأكيد الإيميل الجديد في سبايك',
        html: layout({ rtl: true, title: 'كود تأكيد الإيميل الجديد', lines: ['تم طلب ربط هذا الإيميل بحسابك في سبايك. الكود:', `<span style="font-size:32px;font-weight:bold;letter-spacing:6px;direction:ltr;display:inline-block">${code}</span>`, 'الكود صالح لمدة 15 دقيقة. لو ماتعرفش الطلب ده تجاهل الرسالة.'], foot: 'SPIKE' }),
        text: `كود تأكيد الإيميل الجديد في سبايك: ${code} (صالح 15 دقيقة)`,
      });
      if (!r.ok) return bad('تعذر إرسال الإيميل، راجع إعدادات SMTP', 502);
      await sb.auth.admin.updateUserById(target, { user_metadata: { ...meta, pending_email_change: { email, h: codeHash(target, email, code), exp: Date.now() + 15 * 60_000, tries: 0, sent: Date.now() } } });
      return NextResponse.json({ ok: true, sent: true });
    }
    const pend = meta.pending_email_change;
    const code = String(body.code || '').replace(/\D/g, '');
    if (!pend || !pend.email) return bad('مفيش طلب تغيير إيميل معلّق. ابعت كود جديد.');
    if (Date.now() > Number(pend.exp || 0)) return bad('انتهت صلاحية الكود. ابعت كود جديد.');
    if (Number(pend.tries || 0) >= 5) return bad('محاولات كتيرة غلط. ابعت كود جديد.', 429);
    if (code.length < 6 || codeHash(target, pend.email, code) !== pend.h) {
      await sb.auth.admin.updateUserById(target, { user_metadata: { ...meta, pending_email_change: { ...pend, tries: Number(pend.tries || 0) + 1 } } });
      return bad('الكود غلط');
    }
    const { error: e3 } = await sb.auth.admin.updateUserById(target, { email: pend.email, email_confirm: true, user_metadata: { ...meta, pending_email_change: null } });
    if (e3) return bad(/already|registered|exists/i.test(e3.message) ? 'الإيميل ده مستخدم في حساب تاني' : 'تعذر تغيير الإيميل', 400);
    return NextResponse.json({ ok: true, emailChanged: true, email: pend.email });
  }

  if (body.action !== 'save') return bad('طلب غير معروف');

  const name = String(body.owner_name ?? '').trim().slice(0, 80);
  const storeName = String(body.store_name ?? sp.store_name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
  const phone = digits(body.phone);
  if (storeName.length < 2) return bad('اكتب اسم المتجر (حرفين على الأقل)');
  if (name && name.length < 2) return bad('اكتب اسم صحيح');
  if (!/^01[0125]\d{8}$/.test(phone)) return bad('رقم الموبايل لازم يكون مصري صحيح (01xxxxxxxxx)');

  const { error } = await sb.from('store_profiles').update({ store_name: storeName, owner_name: name || sp.owner_name || '', phone }).eq('user_id', target);
  if (error) { console.error('PROFILE_SAVE', error.message); return bad('تعذر الحفظ', 500); }
  await sb.auth.admin.updateUserById(target, { user_metadata: { ...(user.id === target ? user.user_metadata : {}), full_name: name || sp.owner_name || '', phone } }).catch(() => {});

  /* الصورة: بتتحفظ في إعدادات المتجر (الصفحة الشخصية مستقلة عن اللوحة فمفيش نسخة في الذاكرة بتتخرّب) */
  if (typeof body.photo === 'string') {
    const url = body.photo.trim();
    if (url && !/^https:\/\/\S{3,490}$/.test(url)) return bad('رابط الصورة غير صالح');
    const { data: c } = await sb.from('store_config').select('config').eq('store_id', target).maybeSingle();
    const cfg = c?.config && typeof c.config === 'object' ? c.config : {};
    const next = { ...cfg, contact: { ...(cfg.contact || {}), owner_photo: url } };
    const { error: e2 } = await sb.from('store_config').upsert({ store_id: target, config: next, updated_at: new Date().toISOString() }, { onConflict: 'store_id' });
    if (e2) return bad('تعذر حفظ الصورة', 500);
  }

  /* الإيميل بيتغيّر بكود تأكيد (email_start / email_confirm) مش من هنا. */
  const emailChanged = false;
  return NextResponse.json({ ok: true, emailChanged });
}
