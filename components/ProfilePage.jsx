'use client';
import { useT, useLang } from './I18n';
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import { api, uploadAsset } from './dash/hooks';
import { spikeLogout } from './SpikeSessionBar';

const CSS = `
.pfp{min-height:100vh;background:#ECF3FD;color:#0f172a;font-family:inherit}
.pfp.dk{background:#061C2A;color:#e2e8f0}
.pfp-top{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 18px;background:#fff;border-bottom:1px solid rgba(148,163,184,.3)}
.pfp.dk .pfp-top{background:#0A2A3E}
.pfp-top b{font-size:16px}
.pfp-wrap{max-width:880px;margin:0 auto;padding:22px 16px 60px;display:grid;gap:16px}
.pfp-hero{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:22px;border-radius:22px;background:linear-gradient(135deg,#014D6F,#0E8FC0);color:#fff}
.pfp-pic{width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.18);border:3px solid rgba(255,255,255,.7);display:grid;place-items:center;font-size:44px;font-weight:800;overflow:hidden;flex:none}
.pfp-pic img{width:100%;height:100%;object-fit:cover}
.pfp-hero h1{margin:0;font-size:22px}
.pfp-hero small{opacity:.85;display:block;margin-top:4px}
.pfp-card{background:#fff;border-radius:20px;padding:20px;display:grid;gap:14px;box-shadow:0 6px 24px rgba(15,23,42,.06)}
.pfp.dk .pfp-card{background:#0A2A3E}
.pfp-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:640px){.pfp-grid{grid-template-columns:1fr}}
.pfp-l{display:grid;gap:6px;font-size:12.5px;font-weight:700}
.pfp-in{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid rgba(148,163,184,.55);background:transparent;color:inherit;font:inherit;font-size:14px;outline:none}
.pfp-in:focus{border-color:#0E8FC0}
.pfp-btn{border:1px solid rgba(148,163,184,.55);background:transparent;color:inherit;border-radius:12px;padding:10px 16px;cursor:pointer;font:inherit;font-size:13px;font-weight:700}
.pfp-hero .pfp-btn{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.55);color:#fff}
.pfp-ec{display:grid;gap:10px;padding:12px;border-radius:14px;border:1px dashed rgba(148,163,184,.6)}
.pfp-btn.p{background:#014D6F;border-color:#014D6F;color:#fff}
.pfp-btn[disabled]{opacity:.55;cursor:default}
.pfp-m{font-size:13px;line-height:1.7;padding:11px 13px;border-radius:12px}
.pfp-m.ok{background:rgba(22,163,74,.12);color:#16a34a}.pfp-m.err{background:rgba(239,68,68,.12);color:#ef4444}
.pfp-meta{font-size:12px;opacity:.75;line-height:1.9}
.pfp-bar{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
`;

/* صفحة التاجر الشخصية (صفحة كاملة): الصورة والاسم والموبايل والإيميل، وكلها قابلة للتعديل.
   self: التاجر نفسه (الإيميل بيتغيّر برابط تأكيد)
   admin: الأدمن بيعدّل أي تاجر (uid) والإيميل بيتغيّر مباشرة */
export default function ProfilePage({ uid, mode = 'self' }) {
  const tx = useT();
  const isEn = useLang().isEn;
  const router = useRouter();
  const [fromDash, setFromDash] = useState(false);
  useEffect(() => { try { setFromDash(new URLSearchParams(window.location.search).get('from') === 'dashboard'); } catch { /* تجاهل */ } }, []);
  const back = () => router.push(mode === 'admin' && !fromDash ? '/admin' : '/dashboard');
  const [dark, setDark] = useState(false);
  useEffect(() => { try { setDark(localStorage.getItem('spike_dash_dark') === '1'); } catch { /* تجاهل */ } }, []);
  const [f, setF] = useState(null);
  const [orig, setOrig] = useState('');
  const [meta, setMeta] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);
  /* تغيير الإيميل بكود تأكيد: new → (كود الإيميل الجديد) → code → (لو Supabase طلب تأكيد القديم كمان) → old */
  const [ec, setEc] = useState({ step: '', val: '', code: '', msg: null, busy: false });
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const ecSet = (p) => setEc((x) => ({ ...x, ...p }));
  const ecSend = async () => {
    const em = ec.val.trim().toLowerCase();
    if (!EMAIL_RE.test(em)) { ecSet({ msg: { k: 'err', t: tx('اكتب إيميل صحيح') } }); return; }
    if (em === orig.toLowerCase()) { ecSet({ msg: { k: 'err', t: tx('ده نفس إيميلك الحالي') } }); return; }
    ecSet({ busy: true, msg: null });
    if (mode === 'admin') {
      const r = await api('/api/dashboard/profile', { action: 'email_start', uid, email: em });
      if (!r.ok) { ecSet({ busy: false, msg: { k: 'err', t: r.error || tx('تعذر إرسال الكود') } }); return; }
      ecSet({ busy: false, step: 'code', code: '', msg: { k: 'ok', t: tx('بعتنا كود التأكيد على {1}. اطلبه من صاحب الإيميل واكتبه هنا.', [em]) } });
      return;
    }
    const { error } = await supabase.auth.updateUser({ email: em });
    if (error) { ecSet({ busy: false, msg: { k: 'err', t: /registered|exists|already/i.test(error.message) ? tx('الإيميل ده مستخدم في حساب تاني') : /rate|seconds|too many/i.test(error.message) ? tx('استنى شوية وجرّب تاني (محاولات كتير)') : tx('تعذر إرسال الكود: {1}', [error.message]) } }); return; }
    ecSet({ busy: false, step: 'code', code: '', msg: { k: 'ok', t: tx('بعتنا كود التأكيد على {1}', [em]) } });
  };
  const ecVerify = async () => {
    const em = ec.val.trim().toLowerCase();
    const token = ec.code.replace(/\D/g, '');
    if (token.length < 6) { ecSet({ msg: { k: 'err', t: tx('اكتب الكود كامل') } }); return; }
    ecSet({ busy: true, msg: null });
    if (mode === 'admin') {
      const r = await api('/api/dashboard/profile', { action: 'email_confirm', uid, code: token });
      if (!r.ok) { ecSet({ busy: false, msg: { k: 'err', t: r.error || tx('الكود غلط أو انتهت صلاحيته') } }); return; }
      setOrig(em); setF((p) => ({ ...p, email: em }));
      setEc({ step: '', val: '', code: '', busy: false, msg: { k: 'ok', t: tx('✅ تم تغيير الإيميل') } });
      return;
    }
    const target = ec.step === 'old' ? orig.toLowerCase() : em;
    const { error } = await supabase.auth.verifyOtp({ email: target, token, type: 'email_change' });
    if (error) { ecSet({ busy: false, msg: { k: 'err', t: tx('الكود غلط أو انتهت صلاحيته') } }); return; }
    try { await supabase.auth.refreshSession(); } catch { /* تجاهل */ }
    const { data: u } = await supabase.auth.getUser();
    const now = (u?.user?.email || '').toLowerCase();
    if (now === em) {
      setOrig(em); setF((p) => ({ ...p, email: em }));
      setEc({ step: '', val: '', code: '', busy: false, msg: { k: 'ok', t: tx('✅ تم تغيير الإيميل. سجّل دخولك بالإيميل الجديد من الآن.') } });
    } else {
      ecSet({ busy: false, step: 'old', code: '', msg: { k: 'ok', t: tx('محتاج تأكيد أخير: اكتب الكود اللي وصل على إيميلك الحالي {1}', [orig]) } });
    }
  };

  useEffect(() => {
    let off = false;
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess?.session) { router.replace('/register'); return; }
      const r = await api('/api/dashboard/profile', { action: 'get', uid });
      if (off) return;
      if (!r.ok) { setMsg({ k: 'err', t: r.error || tx('تعذر تحميل البيانات') }); setF({ store: '', name: '', phone: '', email: '', photo: '' }); return; }
      setF({ store: r.profile.store_name, name: r.profile.owner_name, phone: r.profile.phone, email: r.email, photo: r.photo });
      setOrig(r.email);
      setMeta({ store: r.profile.store_name, slug: r.profile.store_slug, plan: r.profile.plan_type, since: r.profile.created_at, last: r.last_sign_in_at });
    })();
    return () => { off = true; };
  }, [uid]);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { setMsg({ k: 'err', t: tx('اختار ملف صورة') }); return; }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      const up = await uploadAsset(data?.user?.id || uid, file, 'profile');
      setF((p) => ({ ...p, photo: up.url }));
      setMsg(null);
    } catch (ex) { setMsg({ k: 'err', t: ex.message || tx('تعذر رفع الصورة') }); }
    setBusy(false);
  };

  const save = async () => {
    setMsg(null);
    setBusy(true);
    const payload = { action: 'save', uid, store_name: f.store, owner_name: f.name, phone: f.phone };
    payload.photo = f.photo;
    const r = await api('/api/dashboard/profile', payload);
    if (!r.ok) { setBusy(false); setMsg({ k: 'err', t: r.error || tx('تعذر الحفظ') }); return; }
    let note = tx('تم حفظ البيانات');
    if (mode === 'self') {
    } else if (r.emailChanged) { setOrig(f.email.trim().toLowerCase()); note = tx('تم حفظ البيانات وتغيير الإيميل'); }
    setBusy(false);
    setMsg({ k: 'ok', t: note });
  };

  const initial = (f?.store || f?.name || 'S').trim().charAt(0).toUpperCase();
  const pic = f?.photo || '';
  return (
    <div className={'pfp' + (dark ? ' dk' : '')} dir={isEn ? 'ltr' : 'rtl'}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="pfp-top">
        <button type="button" className="pfp-btn" onClick={back}>{mode === 'admin' && !fromDash ? tx('← رجوع للأدمن') : tx('← رجوع للوحة التحكم')}</button>
        <b>{mode === 'admin' ? tx('بيانات التاجر') : tx('صفحتي الشخصية')}</b>
        {mode === 'self' ? <button type="button" className="pfp-btn" onClick={() => spikeLogout(router)}>{tx('خروج')}</button> : <span />}
      </div>
      {!f ? <div className="pfp-wrap">{tx('جاري التحميل...')}</div> : (
        <div className="pfp-wrap">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={upload} />
          <div className="pfp-hero">
            <div className="pfp-pic">{pic ? <img src={pic} alt="" /> : initial}</div>
            <div style={{ flex: 1, minWidth: 180 }}>
              <h1>{f.store || tx('التاجر')}</h1>
              <small>{meta.slug ? tx('رابط المتجر: {1}', [meta.slug]) : ''}</small>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <button type="button" className="pfp-btn" disabled={busy} onClick={() => fileRef.current?.click()}>{f.photo ? tx('تغيير الصورة') : tx('رفع صورة')}</button>
                {f.photo && <button type="button" className="pfp-btn" disabled={busy} onClick={() => setF({ ...f, photo: '' })}>{tx('حذف الصورة')}</button>}
              </div>
            </div>
          </div>
          <div className="pfp-card">
            <label className="pfp-l">{tx('اسم المتجر')}<input className="pfp-in" value={f.store} maxLength={60} onChange={(e) => setF({ ...f, store: e.target.value })} /></label>
            <div className="pfp-grid">
              <label className="pfp-l">{tx('اسم صاحب الحساب')}<input className="pfp-in" value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
              <label className="pfp-l">{tx('رقم الموبايل')}<input className="pfp-in" dir="ltr" inputMode="tel" value={f.phone} placeholder="01xxxxxxxxx" onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            </div>
            {(
              <div className="pfp-l">
                {tx('الإيميل')}
                <input className="pfp-in" dir="ltr" type="email" value={f.email} readOnly />
                {ec.step === '' ? (
                  <button type="button" className="pfp-btn" style={{ justifySelf: 'start' }} onClick={() => setEc({ step: 'new', val: '', code: '', msg: null, busy: false })}>{tx('تغيير الإيميل')}</button>
                ) : (
                  <div className="pfp-ec">
                    {ec.step === 'new' ? (
                      <>
                        <input className="pfp-in" dir="ltr" type="email" autoComplete="email" placeholder={tx('الإيميل الجديد')} value={ec.val} onChange={(e) => ecSet({ val: e.target.value, msg: null })} />
                        <div className="pfp-meta">{tx('هنبعت كود تأكيد على الإيميل الجديد، وبيفضل القديم شغّال لحد ما تكتب الكود.')}</div>
                      </>
                    ) : (
                      <input className="pfp-in" dir="ltr" inputMode="numeric" autoComplete="one-time-code" placeholder={tx('كود التأكيد')} value={ec.code} onChange={(e) => ecSet({ code: e.target.value.replace(/\D/g, '').slice(0, 8), msg: null })} style={{ letterSpacing: 4, textAlign: 'center' }} />
                    )}
                    <div className="pfp-bar" style={{ justifyContent: 'flex-start' }}>
                      <button type="button" className="pfp-btn p" disabled={ec.busy} onClick={ec.step === 'new' ? ecSend : ecVerify}>{ec.busy ? tx('جاري...') : ec.step === 'new' ? tx('أرسل كود التأكيد') : tx('تأكيد')}</button>
                      {ec.step !== 'new' && ec.step !== 'old' ? <button type="button" className="pfp-btn" disabled={ec.busy} onClick={ecSend}>{tx('إعادة إرسال الكود')}</button> : null}
                      <button type="button" className="pfp-btn" disabled={ec.busy} onClick={() => setEc({ step: '', val: '', code: '', msg: null, busy: false })}>{tx('إلغاء')}</button>
                    </div>
                  </div>
                )}
                {ec.msg ? <div className={'pfp-m ' + ec.msg.k} role="alert">{ec.msg.t}</div> : null}
              </div>
            )}
            <div className="pfp-meta">
              {tx('الباقة:')} {meta.plan || '—'}
              {meta.since ? <> {tx('· تاريخ الانضمام: {1}', [new Date(meta.since).toLocaleDateString('ar-EG')])}</> : null}
              {mode === 'admin' && meta.last ? <> {tx('· آخر دخول: {1}', [new Date(meta.last).toLocaleString('ar-EG')])}</> : null}
            </div>
            {msg && <div className={'pfp-m ' + msg.k} role="alert">{msg.t}</div>}
            <div className="pfp-bar">
              <button type="button" className="pfp-btn" onClick={back}>{tx('إلغاء')}</button>
              <button type="button" className="pfp-btn p" disabled={busy} onClick={save}>{busy ? tx('جاري الحفظ...') : tx('حفظ')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
