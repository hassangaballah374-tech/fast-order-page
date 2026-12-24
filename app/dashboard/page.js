'use client';
import { useT } from '../../components/I18n';
import LangToggle from '../../components/shop/LangToggle';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { DashCtx, Spin, Field } from '../../components/dash/ui';
import { MENU, flatMenu, groupOf } from '../../components/dash/menu';
import { SCREENS } from '../../components/dash/registry';
import { useBrand } from '../../components/BrandContext';
import SpikeLogo from '../../components/SpikeLogo';
import Locked from '../../components/dash/Locked';
import { LOCKS_KEY, EMPTY_LOCKS, parseLocks, isLocked } from '../../lib/featureLocks';
import { DASH_CSS } from '../../components/dash/style';
import { DARK_CSS } from '../../components/dash/dark';
import { mergeConfig } from '../../lib/storeKit';
import { spikeLogout } from '../../components/SpikeSessionBar';
import { MerchantBell, UsageBanner, UsageCard } from '../../components/dash/MerchantBell';
import PaymentDue from '../../components/dash/PaymentDue';
import NewOrderAlert from '../../components/dash/NewOrderAlert';
import DashTabs from '../../components/dash/DashTabs';
import { usePending } from '../../components/dash/usePending';
import { api } from '../../components/dash/hooks';
import { trNow } from '../../lib/i18n';

const ADMIN_EMAIL = 'hassanhosny2007@gmail.com';
const FLAT = flatMenu();
const VALID = new Set(FLAT.map((x) => x.id));
const asciiSlug = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const isChunkError = (e) => /ChunkLoadError|Loading chunk [\w-]+ failed|Failed to fetch dynamically imported|Importing a module script failed/i.test(String((e && (e.name + ' ' + e.message)) || e || ''));

class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { e: null }; }
  static getDerivedStateFromError(e) { return { e }; }
  componentDidCatch(e) {
    console.error('screen error', e);
    /* بعد كل نشر جديد المتصفح ممكن يفضل ماسك ملفات قديمة (Loading chunk failed): نحمّل الصفحة مرة واحدة تلقائياً */
    if (isChunkError(e)) {
      try {
        const last = Number(sessionStorage.getItem('spk_chunk_reload') || 0);
        if (Date.now() - last > 30000) { sessionStorage.setItem('spk_chunk_reload', String(Date.now())); window.location.reload(); }
      } catch { /* تجاهل */ }
    }
  }
  render() {
    if (this.state.e) {
      const chunk = isChunkError(this.state.e);
      return (
        <div className="card errbox">
          <b>{trNow('⚠️ حدث خطأ في عرض هذه الشاشة')}</b>
          <p className="mut" style={{ margin: '6px 0 12px' }}>{String(this.state.e?.message || this.state.e)}</p>
          {chunk ? <p className="mut" style={{ margin: '0 0 12px' }}>{trNow('اتحدّث الموقع بنسخة جديدة. حمّل الصفحة من جديد.')}</p> : null}
          <button type="button" className="btn p" onClick={() => (chunk ? window.location.reload() : this.setState({ e: null }))}>{chunk ? trNow('تحميل الصفحة من جديد') : trNow('إعادة المحاولة')}</button>
        </div>
      );
    }
    return this.props.children;
  }
}

async function callStoreApi(body) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token || '';
  try {
    const res = await fetch('/api/dashboard/store', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok && !json.error) json.error = trNow('خطأ {1}', [res.status]);
    return json;
  } catch { return { ok: false, error: trNow('تعذر الاتصال بالسيرفر') }; }
}

export default function MerchantDashboard() {
  const tx = useT();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [uid, setUid] = useState('');
  const [authId, setAuthId] = useState('');
  const [store, setStore] = useState(null);
  const [act, setAct] = useState(null); /* ملخص المنحة المجانية وحالة التفعيل */
  const [rawCfg, setRawCfg] = useState({});
  const [locks, setLocks] = useState(EMPTY_LOCKS);
  const [staff, setStaff] = useState(null); /* { perms: [...] } لو داخل كموظف */
  const [mine, setMine] = useState([]); /* متاجر أنا موظف فيها */
  const [tab, setTab] = useState('stats');
  const [open, setOpen] = useState({});
  const [toast, setToast] = useState('');
  const [side, setSide] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => { try { setDark(localStorage.getItem('spike_dash_dark') === '1'); } catch { /* تجاهل */ } }, []);
  const openProfile = () => router.push(uid && authId && uid !== authId ? `/admin/merchant/${uid}?from=dashboard` : '/dashboard/profile');
  const toggleDark = () => setDark((d) => { const v = !d; try { localStorage.setItem('spike_dash_dark', v ? '1' : '0'); } catch { /* تجاهل */ } return v; });
  const [cmd, setCmd] = useState(false);
  const [bypass, setBypass] = useState(''); /* شاشة مقفولة الأدمن اختار يتخطاها */
  const [cq, setCq] = useState('');
  const [origin, setOrigin] = useState('');
  const [setup, setSetup] = useState({ name: '', slug: '', busy: false });
  const rawRef = useRef({});
  const { brand } = useBrand();
  const brandRef = useRef(brand);
  brandRef.current = brand;
  const toastT = useRef(null);
  const isAdmin = !staff && email.toLowerCase() === ADMIN_EMAIL;

  const say = useCallback((m) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(''), 2600);
  }, []);

  /* ---------- الجلسة والمتجر ---------- */
  const loadStore = useCallback(async (id) => {
    const { data } = await supabase.from('store_profiles').select('*').eq('user_id', id).maybeSingle();
    setStore(data || null);
    return data || null;
  }, []);

  /* الجلسة واحدة لكل المتصفح: لو دخلت بحساب تاني من تبويب تاني، التبويب ده لازم يتحدّث (مش يفضل يعرض متجر تاجر قديم) */
  const authIdRef = useRef('');
  useEffect(() => { authIdRef.current = authId; }, [authId]);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { router.replace('/register'); return; }
      const id = session?.user?.id || '';
      if (event === 'SIGNED_IN' && id && authIdRef.current && id !== authIdRef.current) window.location.reload();
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    let off = false;
    document.title = tx('لوحة التاجر | {1}', [brandRef.current.name]);
    setOrigin(window.location.origin);
    (async () => {
      const { data } = await supabase.auth.getSession();
      const user = data?.session?.user;
      if (!user) { router.replace('/register'); return; }
      if (off) return;
      const em = user.email || '';
      setEmail(em);
      setAuthId(user.id);
      let key = user.id;
      /* دخول كموظف: ?staff=<رقم المتجر> (بيتحفظ في الجلسة). لازم يكون فيه دعوة مفعّلة بإيميلي. */
      let staffMode = null;
      try {
        const qs = new URLSearchParams(window.location.search).get('staff');
        if (qs) sessionStorage.setItem('spike_staff_of', qs);
        if (qs === 'off') sessionStorage.removeItem('spike_staff_of');
        const want = sessionStorage.getItem('spike_staff_of');
        const { data: inv } = await supabase.from('store_staff').select('owner_id, perms, active').eq('active', true);
        if (!off) setMine((inv || []).map((x) => x.owner_id));
        const row = want && want !== 'off' ? (inv || []).find((x) => x.owner_id === want) : null;
        if (row && row.owner_id !== user.id) { staffMode = { owner: row.owner_id, perms: row.perms || [] }; key = row.owner_id; }
        else if (want) sessionStorage.removeItem('spike_staff_of');
      } catch { /* تجاهل */ }
      if (staffMode) setStaff(staffMode);
      else if (em.toLowerCase() === ADMIN_EMAIL) {
        try {
          const saved = localStorage.getItem('merchant_user_id');
          if (saved && saved !== 'main_flagship_owner') key = saved;
        } catch { /* تجاهل */ }
      }
      setUid(key);
      await loadStore(key);
      /* ملخص التفعيل: كام طلب من المنحة المجانية، وهل اللوحة مقفولة لحين الدفع */
      try {
        const a = await api('/api/dashboard/activation', { store_id: key });
        if (!off && a?.ok) { setAct(a); if (a.provisioned) await loadStore(key); }
      } catch { /* بدون ملخص */ }
      const { data: c } = await supabase.from('store_config').select('config').eq('store_id', key).maybeSingle();
      rawRef.current = c?.config && typeof c.config === 'object' ? c.config : {};
      try { const r = await api('/api/platform/locks', { action: 'get', uid: key }); if (!off && r?.ok) setLocks(parseLocks(r.locks)); } catch { /* بدون أقفال */ }
      if (!off) { setRawCfg(rawRef.current); setReady(true); }
    })();
    return () => { off = true; };
  }, []);

  const cfg = useMemo(() => mergeConfig(rawCfg), [rawCfg]);

  const saveCfg = useCallback(async (section, value) => {
    const next = { ...rawRef.current, [section]: value };
    const { error } = await supabase.from('store_config').upsert({ store_id: uid, config: next, updated_at: new Date().toISOString() }, { onConflict: 'store_id' });
    if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return false; }
    rawRef.current = next;
    setRawCfg(next);
    return true;
  }, [uid, say]);

  /* ---------- التنقل بين الشاشات (hash) ---------- */
  useEffect(() => {
    const read = () => {
      const h = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
      setTab(VALID.has(h) ? h : 'stats');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('spike_nav_open') || '{}');
      setOpen(saved && typeof saved === 'object' ? saved : {});
    } catch { /* تجاهل */ }
  }, []);

  const go = useCallback((id) => {
    if (!VALID.has(id)) return;
    window.location.hash = id;
    setTab(id);
    setSide(false);
    window.scrollTo({ top: 0 });
  }, []);

  const toggleGroup = (g) => {
    setOpen((o) => {
      const n = { ...o, [g]: !(o[g] ?? groupOf(tab) === g) };
      try { localStorage.setItem('spike_nav_open', JSON.stringify(n)); } catch { /* تجاهل */ }
      return n;
    });
  };

  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(true); }
      if (e.key === 'Escape') { setCmd(false); setSide(false); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const slug = store?.store_slug || '';
  const storeUrl = slug && origin ? `${origin}/shop/${slug}` : '';

  const ctx = useMemo(() => ({
    uid, authId, email, isAdmin, store, slug, storeUrl, origin, cfg, saveCfg, say, go, tab, act,
    reloadStore: () => loadStore(uid),
    cur: tx(cfg.currency || 'ج.م'),
  }), [uid, authId, email, isAdmin, store, slug, storeUrl, origin, cfg, saveCfg, say, go, tab, act, loadStore]);

  const createStore = async () => {
    const name = setup.name.trim();
    const sl = asciiSlug(setup.slug || setup.name);
    if (name.length < 2) { say(tx('اكتب اسم المتجر')); return; }
    if (sl.length < 3) { say(tx('رابط المتجر لازم يكون 3 أحرف إنجليزية على الأقل')); return; }
    setSetup((s) => ({ ...s, busy: true }));
    const r = await callStoreApi({ action: 'save', store_id: uid, name, slug: sl });
    setSetup((s) => ({ ...s, busy: false }));
    if (!r.ok) { say(r.error || tx('تعذر الإنشاء')); return; }
    await loadStore(uid);
    say(tx('✅ تم إنشاء متجرك'));
  };

  /* الأدمن في متجره هو: مفيش أقفال. لما يفتح متجر تاجر (من لوحة الأدمن) بيشوف الأقفال زي التاجر. الشاشة المقفولة بتختفي من كل القوائم. */
  const STAFF_SCREENS = { orders: ['orders', 'confirm'], products: ['products', 'inventory'] };
  const staffAllowed = staff ? new Set((staff.perms || []).flatMap((p) => STAFF_SCREENS[p] || [])) : null;
  const lockedId = (id) => (staffAllowed ? !staffAllowed.has(id) : false) || (!(isAdmin && uid === authId) && !staff && bypass !== id && isLocked(locks, id, uid, store?.plan_type || 'starter'));
  const cmdList = useMemo(() => {
    const q = cq.trim();
    return FLAT.filter((x) => !lockedId(x.id)).filter((x) => !q || x.t.includes(q) || tx(x.t).toLowerCase().includes(q.toLowerCase()) || x.group.includes(q) || tx(x.group).toLowerCase().includes(q.toLowerCase()) || x.id.includes(q.toLowerCase())).slice(0, 12);
  }, [cq, locks, uid, authId, isAdmin, store?.plan_type, bypass]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || !staffAllowed) return;
    if (staffAllowed.has(tab)) return;
    const first = [...staffAllowed][0];
    if (first) go(first);
  }, [ready, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const pend = usePending(uid); /* قبل أي return مبكر (قواعد الـ hooks) */

  if (!ready) {
    return (
      <div className="app" dir="rtl" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <style dangerouslySetInnerHTML={{ __html: DASH_CSS }} />
        <div className="c"><Spin /><p className="mut">{tx('جاري تحميل لوحتك...')}</p></div>
      </div>
    );
  }

  /* الأدمن بيشوف كل الشاشات مفتوحة (الأقفال للتجار بس) */
  /* الأدمن في متجره هو: مفيش أقفال. لكن لما يفتح متجر تاجر (من لوحة الأدمن) بيشوف الأقفال زي ما التاجر بيشوفها، وممكن يتخطاها لشاشة واحدة */
  const Screen = lockedId(tab) ? () => <Locked title={tx((FLAT.find((x) => x.id === tab) || {}).t)} onBypass={isAdmin ? () => setBypass(tab) : undefined} /> : (SCREENS[tab] || SCREENS.stats);
  const curGroup = groupOf(tab);
  const isOpen = (g) => (open[g] ?? curGroup === g);
  const initial = (store?.store_name || 'S').trim().charAt(0).toUpperCase();

  const NavItem = ({ it, sub }) => (lockedId(it.id) ? null : (
    <button type="button" className={'nv' + (tab === it.id ? ' act' : '') + (lockedId(it.id) ? ' lk' : '')} onClick={() => go(it.id)}>
      {it.i && !sub && <span className="ic">{it.i}</span>}
      <span className="tx">{tx(it.t)}</span>
      {it.spike && <span className="spk" title={tx('إضافة حصرية من سبايك')}>✦</span>}
      {pend[it.id] > 0 ? <b className="rb">{pend[it.id] > 99 ? '99+' : pend[it.id]}</b> : (it.badge && <em className={'bn' + (it.badge === 'سبايك' ? ' sp' : '')}>{tx(it.badge)}</em>)}
    </button>
  ));

  return (
    <DashCtx.Provider value={ctx}>
     <div className={'app' + (dark ? ' dk' : '')} dir="rtl">
      <style dangerouslySetInnerHTML={{ __html: DASH_CSS + DARK_CSS }} />
        <div className={'scrim' + (side ? ' on' : '')} onClick={() => setSide(false)} />

        <aside className={'side' + (side ? ' open' : '')} aria-label={tx('القائمة الرئيسية')}>
          <a href="/" className="spkbrand" title={brand.name}><SpikeLogo /></a>
          <div className="sidehd">
            <button type="button" className="lg" style={{ border: 0, cursor: 'pointer', padding: 0 }} title={tx('صفحتي الشخصية')} aria-label={tx('صفحتي الشخصية')} onClick={() => openProfile()}>{cfg.contact?.owner_photo || cfg.brand.logo ? <img src={cfg.contact?.owner_photo || cfg.brand.logo} alt="" /> : initial}</button>
            <div style={{ minWidth: 0 }}>
              <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{store?.store_name || tx('متجري')}</b>
              <small>{tx('لوحة تحكم {1}', [brand.name])}</small>
            </div>
          </div>
          <nav className="nvs">
            {MENU.map((m, i) => {
              if (m.id) return <NavItem key={m.id} it={m} />;
              if (m.g) {
                const vis = m.items.filter((it) => !lockedId(it.id));
                if (!vis.length) return null;
                const o = isOpen(m.g);
                return (
                  <div key={m.g}>
                    <button type="button" className={'nv' + (o ? ' open' : '') + (curGroup === m.g && !o ? ' act' : '')} aria-expanded={o} onClick={() => toggleGroup(m.g)}>
                      <span className="ic">{m.i}</span><span className="tx">{tx(m.t)}</span>{!o && m.items.reduce((a, it) => a + (pend[it.id] || 0), 0) > 0 ? <b className="rb">{m.items.reduce((a, it) => a + (pend[it.id] || 0), 0)}</b> : null}<span className="chev">▾</span>
                    </button>
                    {o && <div className="nvsub">{vis.map((it) => <NavItem key={it.id} it={it} sub />)}</div>}
                  </div>
                );
              }
              const visH = m.items.filter((it) => !lockedId(it.id));
              if (!visH.length) return null;
              return (
                <div key={`h${i}`}>
                  <div className="nvh">{tx(m.h)}</div>
                  {visH.map((it) => <NavItem key={it.id} it={it} />)}
                </div>
              );
            })}
          </nav>
          <div className="sidefoot">
            {storeUrl
              ? <a className="btn p" href={storeUrl} target="_blank" rel="noreferrer">{tx('🛍️ فتح متجري')}</a>
              : <span className="mut" style={{ fontSize: 12 }}>{tx('أنشئ متجرك لتظهر روابطه هنا')}</span>}
            <small className="mut" style={{ textAlign: 'center' }}>{tx('✦ = إضافة حصرية من {1}', [brand.name])}</small>
          </div>
        </aside>

        <main className="main">
          <div className="top">
            <button type="button" className="btn menubtn" aria-label={tx('القائمة')} onClick={() => setSide(true)}>☰</button>
            <button type="button" className="srch" onClick={() => setCmd(true)}><span className="srt">{tx('🔎 ابحث عن أي شاشة أو إعداد…')}</span><kbd>Ctrl K</kbd></button>
            <span style={{ flex: 1 }} />
            <NewOrderAlert />
            <MerchantBell />
            <LangToggle className="btn" />
            <button type="button" className="btn" onClick={toggleDark} title={dark ? tx('الوضع النهاري') : tx('الوضع الداكن')}>{dark ? '☀️' : '🌙'}</button>
            {storeUrl && <a className="btn hide-m" href={storeUrl} target="_blank" rel="noreferrer">{tx('معاينة المتجر ↗')}</a>}
            <button type="button" className="btn p hide-m" onClick={() => go('products')}>{tx('+ منتج')}</button>
            {isAdmin && <button type="button" className="btn hide-m" onClick={() => router.push('/admin')}>{tx('🛡️ الإدارة')}</button>}
            <button type="button" className="btn dng hide-m" onClick={() => spikeLogout(router)}>{tx('🚪 خروج')}</button>
          </div>

          <section className="pg">
            {staff ? (
              <div className="card" role="status" style={{ marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <span>{tx('👥 أنت داخل كموظف في متجر')} <b>{store?.store_name || ''}</b> {tx('بصلاحيات محدودة.')}</span>
                <a className="btn sm" href="/dashboard?staff=off">{tx('الخروج من وضع الموظف')}</a>
              </div>
            ) : mine.length > 0 ? (
              <div className="card" role="status" style={{ marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <span>{tx('👥 معاك صلاحية موظف في')} {mine.length > 1 ? tx('{1} متاجر', [mine.length]) : tx('متجر')}.</span>
                {mine.map((m) => <a key={m} className="btn sm p" href={`/dashboard?staff=${m}`}>{tx('الدخول كموظف')}</a>)}
              </div>
            ) : null}
          <UsageBanner />
            {act && act.allowance > 0 ? <UsageCard /> : null}
            {isAdmin && uid !== authId && (
              <div className="card" style={{ marginBottom: 14, background: '#fff8e8', borderColor: '#f0d9a8', color: '#5b3e00', fontWeight: 700 }}>
                {tx('أنت تدير متجراً آخر بصلاحية الأدمن:')} <b>{store?.store_name || uid}</b>
              </div>
            )}
            {!store ? (
              <div className="card" style={{ maxWidth: 520, margin: '30px auto' }}>
                <h3>{tx('🏪 أنشئ متجرك أولاً')}</h3>
                <p className="mut">{tx('متجرك لسه غير مكتمل. اكتب اسمه ورابطه وابدأ فوراً.')}</p>
                <Field l={tx('اسم المتجر')}><input className="in" value={setup.name} onChange={(e) => setSetup({ ...setup, name: e.target.value, slug: setup.slug || '' })} /></Field>
                <Field l={tx('رابط المتجر (إنجليزي)')} hint={tx('سيكون: {1}/shop/{2}', [origin, asciiSlug(setup.slug || setup.name) || 'your-store'])}>
                  <input className="in num" dir="ltr" value={setup.slug} placeholder={asciiSlug(setup.name) || 'my-store'} onChange={(e) => setSetup({ ...setup, slug: asciiSlug(e.target.value) })} />
                </Field>
                <button type="button" className="btn p" style={{ width: '100%' }} disabled={setup.busy} onClick={createStore}>{setup.busy ? '...' : tx('إنشاء المتجر')}</button>
              </div>
            ) : act && act.state === 'due' && !isAdmin && tab !== 'plans' ? (
              <PaymentDue />
            ) : (
              <Boundary key={tab}><Screen /></Boundary>
            )}
          </section>
        </main>

        <DashTabs pend={pend} onProfile={() => openProfile()} tab={tab} go={go} uid={uid} lockedId={lockedId} storeName={store?.store_name} logo={cfg.contact?.owner_photo || cfg.brand.logo} storeUrl={storeUrl} dark={dark} toggleDark={toggleDark} onSearch={() => setCmd(true)} onLogout={() => spikeLogout(router)} isAdmin={isAdmin} onAdmin={() => router.push('/admin')} />

        {cmd && (
          <div className="ov topv" onClick={() => { setCmd(false); setCq(''); }}>
            <div className="mod" onClick={(e) => e.stopPropagation()}>
              <div className="mb">
                <input
                  className="in" autoFocus placeholder={tx('اكتب اسم الشاشة… (الطلبات، الكوبونات، البكسل)')} value={cq}
                  onChange={(e) => setCq(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && cmdList[0]) { go(cmdList[0].id); setCmd(false); setCq(''); } }}
                />
                <div style={{ marginTop: 10, display: 'grid', gap: 2 }}>
                  {cmdList.map((x) => (
                    <button key={x.id} type="button" className="nv" onClick={() => { go(x.id); setCmd(false); setCq(''); }}>
                      <span className="tx">{lockedId(x.id) ? '🔒 ' : ''}{tx(x.t)}</span><small className="mut">{tx(x.group)}</small>
                    </button>
                  ))}
                  {cmdList.length === 0 && <div className="c mut">{tx('لا توجد نتائج')}</div>}
                </div>
              </div>
            </div>
          </div>
        )}

        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </DashCtx.Provider>
  );
}
