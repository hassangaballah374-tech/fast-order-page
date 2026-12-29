'use client';
import { useT } from '../I18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useShop, getUtm, hit } from './StoreContext';
import { track } from './tracker';
import WaContact from './WaContact';
import { fireInitiateCheckout } from './icGuard';
import { loadEgAreas, OTHER_VILLAGE } from '../../lib/egAreas';
import { GOVERNORATES, money, normalizePhone, isValidEgPhone } from '../../lib/storeKit';
import Icon from './Icons';
import { readGov, writeGov, onGov } from './govPick';

const ss = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* تجاهل */ } };

/* نموذج الطلب المشترك (صفحة المنتج، السلة، الفانيل).
   items: [{product_id,title,image,price,qty,options}]، bump: {product_id}|null */
/* وسم اختبار A/B (لو الزائر جاي من رابط اختبار) */
function abTag() {
  try { const v = new URLSearchParams(window.location.search).get('ab'); return /^[0-9a-f-]{36}\.[a-d]$/.test(v || '') ? v : ''; } catch { return ''; }
}

export default function Checkout({ items, bump, buttonText, onSuccess, funnel, title = 'بيانات الشحن', next, flow, emptyMsg, wide = false }) {
  const tx = useT();
  const { slug, cfg, cur, zones, base, live } = useShop();
  const router = useRouter();
  const co = cfg.checkout || {};
  const [f, setF] = useState({ name: '', phone: '', phone2: '', email: '', governorate: '', center: '', village: '', villageOther: '', address: '', address2: '', notes: '' });
  const [coupon, setCoupon] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [q, setQ] = useState(null);
  const [qMsg, setQMsg] = useState('');
  const [err, setErr] = useState('');
  const [fe, setFe] = useState({});
  const gateways = Array.isArray(cfg.payments) ? cfg.payments : [];
  const [method, setMethod] = useState('cod');
  const [busy, setBusy] = useState(false);
  const [hp, setHp] = useState('');
  /* Cloudflare Turnstile (اختياري): لو المتجر مش مسجّل مفتاح، مفيش ويدجت والطلب بيمشي عادي */
  const tsKey = (cfg.turnstile && cfg.turnstile.site_key) || '';
  const [tsToken, setTsToken] = useState('');
  const tsBox = useRef(null);
  const tsWidget = useRef(null);
  useEffect(() => {
    if (!tsKey) return undefined;
    let dead = false;
    const render = () => {
      if (dead || !window.turnstile || !tsBox.current || tsWidget.current) return;
      try {
        tsWidget.current = window.turnstile.render(tsBox.current, {
          sitekey: tsKey,
          theme: 'auto',
          callback: (t) => setTsToken(t || ''),
          'expired-callback': () => setTsToken(''),
          'error-callback': () => setTsToken(''),
        });
      } catch { /* لو الويدجت فشل، الطلب بيكمّل عادي */ }
    };
    const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    let script = document.querySelector('script[data-spike-turnstile]');
    if (!script) {
      script = document.createElement('script');
      script.src = SRC;
      script.async = true;
      script.defer = true;
      script.setAttribute('data-spike-turnstile', '1');
      document.head.appendChild(script);
    }
    if (window.turnstile) render(); else script.addEventListener('load', render);
    return () => { dead = true; script.removeEventListener('load', render); };
  }, [tsKey]);
  const t0 = useRef(Date.now());
  const started = useRef(false);
  const lastCart = useRef('');
  const govs = useMemo(() => (zones && zones.length ? zones.map((z) => z.governorate) : GOVERNORATES.map((g) => g[0])), [zones]);
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setFe((s) => (s[k] ? {} : s)); };
  const FE = ({ k }) => (fe[k] ? <div className="err" role="alert" style={{ marginTop: 4, fontSize: 12 }}>{fe[k]}</div> : null);
  const bad = (k, m, id) => { setFe({ [k]: m }); try { const el = document.getElementById(id); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); } } catch { /* تجاهل */ } };
  const useAreas = co.areas !== false;
  const [areas, setAreas] = useState(null);
  useEffect(() => { if (useAreas && f.governorate && !areas) { let ok = true; loadEgAreas().then((a) => { if (ok) setAreas(a); }); return () => { ok = false; }; } return undefined; }, [useAreas, f.governorate, areas]);
  const centers = useMemo(() => (areas && areas[f.governorate]) || [], [areas, f.governorate]);
  const villages = useMemo(() => { const c = centers.find((x) => x[0] === f.center); return c ? c[1] : []; }, [centers, f.center]);
  /* المحافظة اللي العميل اختارها فوق (بلوك «هتدفع كام عند الباب») بتوصل هنا،
     فالإجمالي تحت بيظهر بالشحن على طول من غير ما يختارها تاني. والعكس: أي اختيار هنا يروح لفوق. */
  useEffect(() => {
    const v = readGov(slug);
    if (v && govs.includes(v)) setF((s) => (s.governorate ? s : { ...s, governorate: v }));
  }, [slug, govs]);
  useEffect(() => onGov(slug, (v) => {
    if (!v || !govs.includes(v)) return;
    setF((s) => (s.governorate === v ? s : { ...s, governorate: v, center: '', village: '', villageOther: '' }));
  }), [slug, govs]);
  const setGov = (e) => { const v = e.target.value; setF((s) => ({ ...s, governorate: v, center: '', village: '', villageOther: '' })); writeGov(slug, v); };
  const setCenter = (e) => setF((s) => ({ ...s, center: e.target.value, village: '', villageOther: '' }));

  useEffect(() => {
    const load = () => { try { const c = localStorage.getItem(`spike_coupon_${slug}`); if (c) { setCoupon(c); setAppliedCode(c); } } catch { /* تجاهل */ } };
    load();
    window.addEventListener('spike-coupon', load);
    return () => window.removeEventListener('spike-coupon', load);
  }, [slug]);

  const itemsKey = JSON.stringify(items.map((i) => [i.product_id || i.bundle_id, i.qty, i.options])) + (bump?.product_id || '');
  /* الباقة بتتبعت بمعرّفها (bundle_id) والسيرفر بيرجع سعرها ومحتواها */
  const linePayload = (i) => (i.bundle_id ? { bundle_id: i.bundle_id, qty: i.qty } : { product_id: i.product_id, qty: i.qty, options: i.options });
  useEffect(() => {
    if (!items.length) { setQ(null); return undefined; }
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/store/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, items: items.map(linePayload), bump: bump || undefined, governorate: f.governorate, coupon: appliedCode }) });
        const j = await r.json();
        if (j.ok) { setQ(j); setQMsg(appliedCode ? j.couponMsg : ''); setErr(''); } else { setQ(null); setErr(j.error || ''); }
      } catch { /* تجاهل */ }
    }, 350);
    return () => clearTimeout(t);
  }, [itemsKey, f.governorate, appliedCode, slug]);

  const onFocus = () => {
    if (started.current || !items.length) return;
    started.current = true;
    fireInitiateCheckout(slug, q?.total || 0, items.map((i) => ({ id: i.product_id, title: i.title, price: i.price, qty: i.qty })));
  };

  const saveAbandoned = () => {
    const phone = normalizePhone(f.phone);
    if (!isValidEgPhone(phone) || !items.length) return;
    const sig = phone + itemsKey;
    if (lastCart.current === sig) return;
    lastCart.current = sig;
    try {
      fetch('/api/store/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ slug, phone, name: f.name, items: items.map((i) => ({ product_id: i.product_id, bundle_id: i.bundle_id || undefined, title: i.title, qty: i.qty, price: i.price })), total: q?.total || 0, utm: getUtm(slug) }) });
    } catch { /* تجاهل */ }
  };

  const applyCoupon = () => { const c = coupon.trim(); setAppliedCode(c); try { if (c) localStorage.setItem(`spike_coupon_${slug}`, c); else localStorage.removeItem(`spike_coupon_${slug}`); } catch { /* تجاهل */ } if (c) track('ApplyCoupon', {}); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setErr('');
    setFe({});
    if (!live) { setErr(tx('الطلبات متوقفة مؤقتاً في هذا المتجر. تواصل مع صاحب المتجر.')); return; }
    if (!items.length) { setErr(emptyMsg || tx('السلة فارغة')); return; }
    if (f.name.trim().length < 2) { bad('name', tx('اكتب اسمك بالكامل'), 'co-name'); return; }
    if (!isValidEgPhone(normalizePhone(f.phone))) { bad('phone', tx('رقم الموبايل غير صحيح (اكتب 11 رقم يبدأوا بـ 01)'), 'co-phone'); return; }
    if (f.phone2.trim() && !isValidEgPhone(normalizePhone(f.phone2))) { bad('phone2', tx('رقم الموبايل الإضافي غير صحيح (اكتب 11 رقم يبدأوا بـ 01)'), 'co-phone2'); return; }
    if (!f.governorate) { bad('governorate', tx('اختر المحافظة'), 'co-gov'); return; }
    if (useAreas && centers.length) {
      /* القرية اختيارية: لو اختار «أخرى» لازم يكتب اسمها */
      if (villages.length && f.village === OTHER_VILLAGE && f.villageOther.trim().length < 2) { bad('village', tx('اكتب اسم قريتك / عزبتك'), 'co-village'); return; }
    }
    if (f.address.trim().length < 6) { bad('address', tx('اكتب العنوان بالتفصيل'), 'co-address'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/store/order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug, customer: f, items: items.map(linePayload),
          bump: bump || undefined, coupon: appliedCode || undefined, payment: method !== 'cod' && gateways.includes(method) ? method : undefined, ts: tsToken || undefined, utm: { ...getUtm(slug), ...(funnel ? { funnel } : {}), ...(flow ? { flow: flow.slug } : {}), ...(abTag() ? { ab: abTag() } : {}) }, flow: flow || undefined, hp, t: Math.round((Date.now() - t0.current) / 1000),
        }),
      });
      const j = await r.json();
      if (!j.ok) { setErr(j.error || tx('تعذر إرسال الطلب، حاول مرة أخرى')); setBusy(false); try { if (window.turnstile && tsWidget.current) { window.turnstile.reset(tsWidget.current); setTsToken(''); } } catch { /* تجاهل */ } return; }
      ss(`spike_last_${slug}`, { held: !!j.held, hold_until: j.hold_until || null, order_no: j.order_no, token: j.token, total: j.total, event_id: j.event_id, pay: j.pay || null, name: f.name, phone: f.phone, items: items.map((i) => ({ id: i.product_id, title: i.title, price: i.price, qty: i.qty })) });
      if (onSuccess) onSuccess(j);
      if (j.pay && j.pay.type === 'redirect' && /^https:\/\//.test(j.pay.url || '')) { window.location.href = j.pay.url; return; }
      router.push(next || `${base}/thank-you`);
    } catch { setErr(tx('تعذر الاتصال، حاول مرة أخرى')); setBusy(false); }
  };

  const remain = q && q.free_over > 0 && q.remaining_free != null ? q.remaining_free : null;
  const pct = q && q.free_over > 0 ? Math.min(100, Math.round(((q.subtotal - q.discount) / q.free_over) * 100)) : 0;

  return (
    <form className={'frm co' + (wide ? ' wide' : '')} onSubmit={submit} onFocus={onFocus} id="checkout">
      <div className="co-main">
        {co.show_images !== false && items.length > 0 && (
          <details className="co-items co-fold">
            <summary className="co-fold-h">{tx('عرض القطع')} <span className="num">({items.length})</span></summary>
            {items.map((i) => (
              <div className="ci" key={i.key || i.product_id}>
                {i.image ? <img src={i.image} alt="" /> : <div className="ci-ph" />}
                <div className="ci-b">
                  <b>{i.title}</b>
                  <span className="mut">{i.bundle_id ? tx('باقة {1} قطع', [(i.bundle || []).reduce((a, x) => a + (Number(x.qty) || 1), 0)]) : Object.values(i.options || {}).join(' / ')}{i.bundle_id || Object.keys(i.options || {}).length ? ' · ' : ''}{tx('الكمية')} <span className="num">{i.qty}</span></span>
                </div>
                <b className="num">{money(i.price * i.qty, cur)}</b>
              </div>
            ))}
          </details>
        )}

        <section className="co-sec">
          <h3 className="co-h">{tx(title)}</h3>
          <div className="fld"><label htmlFor="co-name">{tx('الاسم بالكامل')}</label><input id="co-name" name="name" className="in" autoComplete="name" aria-required="true" aria-invalid={!!fe.name} value={f.name} onChange={set('name')} /><FE k="name" /></div>
          <div className="r2">
            <div className="fld"><label htmlFor="co-phone">{tx('رقم الموبايل')}</label><input id="co-phone" name="phone" type="tel" aria-required="true" aria-invalid={!!fe.phone} className="in num" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={f.phone} onChange={set('phone')} onBlur={saveAbandoned} /><FE k="phone" /></div>
            {co.phone2 !== false ? <div className="fld"><label htmlFor="co-phone2">{tx('موبايل آخر (اختياري)')}</label><input id="co-phone2" className="in num" dir="ltr" inputMode="tel" autoComplete="tel-national" placeholder="01XXXXXXXXX" aria-invalid={!!fe.phone2} value={f.phone2} onChange={set('phone2')} /><FE k="phone2" /></div> : null}
          </div>
          {co.email ? <div className="fld"><label>{tx('البريد الإلكتروني (اختياري)')}</label><input className="in" dir="ltr" type="email" value={f.email} onChange={set('email')} /></div> : null}
        </section>

        <section className="co-sec">
          <h3 className="co-h">{tx('عنوان التوصيل')}</h3>
          <div className="fld"><label htmlFor="co-gov">{tx('المحافظة')}</label>
            <select id="co-gov" name="governorate" autoComplete="address-level1" aria-invalid={!!fe.governorate} className="in" value={f.governorate} onChange={(e) => { setGov(e); setFe({}); }}>
              <option value="">{tx('اختر المحافظة')}</option>
            {govs.map((g) => <option key={g} value={g}>{tx(g)}</option>)}
            </select>
            <FE k="governorate" />
            {(() => {
              const z = (zones || []).find((x) => x.governorate === f.governorate);
              const ship = f.governorate && q ? (q.shipping > 0 ? money(q.shipping, cur) : tx('مجاني')) : '';
              if (!(z && z.eta) && !ship) return null;
              return (
                <p className="mut" style={{ fontSize: 12.5, marginTop: 8 }}>
                  {ship ? <><Icon name="truck" size={14} /> {tx('تكلفة الشحن:')} <b className="num">{ship}</b></> : null}
                  {ship && z && z.eta ? ' · ' : null}
                  {z && z.eta ? <>{tx('مدة التوصيل المتوقعة:')} <b>{z.eta}</b></> : null}
                </p>
              );
            })()}
          </div>
          {useAreas && f.governorate && centers.length ? (
            <>
              <div className="fld"><label htmlFor="co-center">{tx('المركز / القسم')} <span className="mut">{tx('(اختياري)')}</span></label>
                <select id="co-center" name="center" aria-invalid={!!fe.center} className="in" value={f.center} onChange={(e) => { setCenter(e); setFe({}); }}>
                  <option value="">{tx('اختر المركز / القسم')}</option>
                  {centers.map((c) => <option key={c[0]} value={c[0]}>{c[0]}</option>)}
                </select>
                <FE k="center" />
              </div>
              {f.center && villages.length ? (
                <div className="fld"><label htmlFor="co-village">{tx('القرية / العزبة / الحي')} <span className="mut">{tx('(اختياري)')}</span></label>
                  <select id="co-village" name="village" aria-invalid={!!fe.village} className="in" value={f.village} onChange={(e) => { setF((s) => ({ ...s, village: e.target.value, villageOther: '' })); setFe({}); }}>
                    <option value="">{tx('— بدون تحديد —')}</option>
                    {villages.map((v, i) => <option key={v + i} value={v}>{v}</option>)}
                    <option value={OTHER_VILLAGE}>{tx('أخرى (مش لاقي قريتي / عزبتي)')}</option>
                  </select>
                  {f.village === OTHER_VILLAGE ? <input className="in" style={{ marginTop: 8 }} placeholder={tx('اكتب اسم القرية / العزبة')} value={f.villageOther} onChange={set('villageOther')} /> : null}
                  <FE k="village" />
                </div>
              ) : null}
            </>
          ) : null}
          <div className="fld"><label htmlFor="co-address">{tx('العنوان بالتفصيل')}</label><input id="co-address" name="address" aria-required="true" aria-invalid={!!fe.address} className="in" autoComplete="street-address" placeholder={useAreas && f.governorate ? tx('الشارع، رقم المبنى/المنزل، أقرب علامة مميزة') : ''} value={f.address} onChange={set('address')} /><FE k="address" /></div>
          {co.address2 ? <div className="fld"><label>{tx('علامة مميزة / عنوان إضافي')}</label><input className="in" value={f.address2} onChange={set('address2')} /></div> : null}
          {co.note !== false ? <div className="fld"><label>{tx('ملاحظات (اختياري)')}</label><input className="in" value={f.notes} onChange={set('notes')} /></div> : null}
        </section>

        <section className="co-sec">
          <h3 className="co-h">{tx('كود الخصم')}</h3>
          <div className="fld">
            <div className="cpn">
              <input className="in" dir="ltr" aria-label={tx('كود الخصم')} value={coupon} onChange={(e) => setCoupon(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }} />
              <button type="button" className="b" onClick={applyCoupon}>{tx('تطبيق')}</button>
            </div>
            {qMsg ? <div className={q?.coupon ? 'okm' : 'err'} style={{ marginTop: 8 }}>{qMsg}</div> : null}
          </div>
        </section>
      </div>

      <aside className="co-side">
        <section className="co-sec">
          <h3 className="co-h">{tx('ملخص الطلب')}</h3>
          {cfg.shipping?.show_progress !== false && q && q.free_over > 0 ? (
            <div style={{ marginBottom: 14 }}>
              <div className="prog"><i style={{ width: `${pct}%` }} /></div>
              <p className="mut" style={{ fontSize: 12.5, marginTop: 6 }}>{remain > 0 ? <><Icon name="truck" size={14} /> {tx('أضف {1} للحصول على شحن مجاني', [money(remain, cur)])}</> : <><Icon name="sparkle" size={14} /> {tx('مبروك! الشحن مجاني')}</>}</p>
            </div>
          ) : null}
          {q ? (
            <div className="sum">
              <div><span>{tx('المنتجات')}</span><b className="num">{money(q.subtotal, cur)}</b></div>
              {q.discount > 0 ? <div><span>{tx('الخصم')}</span><b className="num">- {money(q.discount, cur)}</b></div> : null}
              <div><span>{tx('الشحن')}</span><b className="num">{q.shipping_pending ? tx('يتأكد على واتساب') : q.shipping > 0 ? money(q.shipping, cur) : (f.governorate ? tx('مجاني') : tx('يظهر بعد اختيار المحافظة'))}</b></div>
              {q.cod_fee > 0 && method === 'cod' ? <div><span>{tx('رسوم الدفع عند الاستلام')}</span><b className="num">{money(q.cod_fee, cur)}</b></div> : null}
              <div className="tot"><span>{q.shipping_pending ? tx('الإجمالي قبل الشحن') : tx('الإجمالي')}</span><b className="num">{money(method === 'cod' ? q.total : Math.max(0, q.total - (q.cod_fee || 0)), cur)}</b></div>
            </div>
          ) : <div className="sum"><div><span>{tx('الإجمالي')}</span><b>—</b></div></div>}
        </section>

        {gateways.length ? (
          <section className="co-sec">
            <h3 className="co-h">{tx('طريقة الدفع')}</h3>
            <div className="paym" role="radiogroup" aria-label={tx('طريقة الدفع')}>
              {[['cod', tx('الدفع عند الاستلام')], ...gateways.map((g) => [g, g === 'paymob' ? tx('كارت أو محفظة إلكترونية') : g === 'instapay' ? tx('تحويل عبر انستا باي') : tx('🏪 كود دفع فوري')])].map(([k, label]) => (
                <label key={k} className={method === k ? 'on' : ''}>
                  <input type="radio" name="pay-method" value={k} checked={method === k} onChange={() => setMethod(k)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </section>
        ) : null}

        <section className="co-sec">
          {err ? <div className="err">{err}</div> : null}
          {err ? <WaContact label={tx('تواصل معنا على واتساب')} text={tx('مرحباً، حصلت لي مشكلة وأنا بعمل طلب: {1}', [err])} style={{ marginBottom: 10 }} /> : null}
          {tsKey ? <div ref={tsBox} style={{ marginBottom: 10 }} /> : null}
          <button className="b p blk" type="submit" disabled={busy || !live}>{busy ? tx('جاري إرسال الطلب...') : method === 'paymob' ? tx('ادفع الآن') : tx(buttonText || co.button_text || 'اطلب الآن')}</button>
          {co.trust_text ? <p className="co-fine"><Icon name="lock" size={12} /> {tx(co.trust_text)}</p> : null}
          {co.terms_text ? <p className="co-fine">{co.terms_text}</p> : null}
          <WaContact label={tx('عندك سؤال؟ كلّم صاحب المتجر على واتساب')} text={tx('مرحباً، عندي سؤال قبل ما أكمل طلبي{1}', [items.length ? ` (${items.slice(0, 3).map((i) => i.title).join(tx('، '))})` : ''])} style={{ marginTop: 10 }} />
        </section>
      </aside>
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
    </form>
  );
}
