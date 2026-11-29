'use client';
import { useT } from '../../I18n';
import React, { useEffect, useState } from 'react';
import { useDash, PageHead, Modal, Field, Empty, Spin, Badge, Stat, Tabs, Tog, CopyBtn } from '../ui';
import { useTable, api } from '../hooks';
import { Crud, ConfigForm } from '../forms';
import { useSection, SaveBtn, LinkBox } from '../bits';
import { fdate } from '../shared';
import { GOVERNORATES, money, isValidEgPhone, normalizePhone, safeUrl } from '../../../lib/storeKit';
import { supabase } from '../../../lib/supabase';

const usd = (n) => `$${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const TX_STATUS = { pending: ['قيد المراجعة', '#d97706'], done: ['تم', '#16a34a'], rejected: ['مرفوض', '#dc2626'] };

/* ====================== رصيدك ====================== */
export function BalanceScreen() {
  const tx = useT();
  const { store, say, go } = useDash();
  const t = useTable('store_wallet_tx', { order: 'created_at', limit: 50 });
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = t.rows.filter((x) => x.status === 'pending');

  const request = async () => {
    const a = Number(amount);
    if (!(a >= 1 && a <= 10000)) { say(tx('المبلغ بالدولار من 1 إلى 10000')); return; }
    if (String(note).trim().length < 3) { say(tx('اكتب بيانات التحويل (رقم العملية أو طريقة الدفع)')); return; }
    setBusy(true);
    const res = await t.insert({ kind: 'topup', amount_usd: a, status: 'pending', note: String(note).trim().slice(0, 300) });
    setBusy(false);
    if (res) { setAmount(''); setNote(''); say(tx('✅ تم إرسال طلب الشحن وسيُراجع من الإدارة')); }
  };

  return (
    <>
      <PageHead title={tx('رصيدك')} sub={tx('محفظة سبايك')} />
      <div className="grid4" style={{ marginBottom: 16 }}>
        <Stat label={tx('الرصيد الحالي')} value={usd(store?.wallet_balance_usd)} color="var(--b)" />
        <Stat label={tx('طلبات شحن قيد المراجعة')} value={pending.length} hint={pending.length ? usd(pending.reduce((a, x) => a + Number(x.amount_usd || 0), 0)) : ''} />
      </div>
      <div className="card">
        <h3>{tx('طلب شحن رصيد')}</h3>
        <p className="mut dsc">{tx('حوّل المبلغ بالطريقة المتفق عليها مع إدارة سبايك، ثم اكتب بيانات التحويل هنا. يُضاف الرصيد بعد تأكيد الإدارة استلام المبلغ.')}</p>
        <div className="fgrid">
          <Field l={tx('المبلغ (دولار)')}><input className="in num" type="number" min="1" max="10000" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field l={tx('بيانات التحويل')} hint={tx('مثال: فودافون كاش من 010xxxxxxxx، رقم العملية 12345')}><input className="in" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
        <div className="row" style={{ marginBottom: 0 }}>
          <button type="button" className="btn p" disabled={busy} onClick={request}>{busy ? '...' : tx('إرسال الطلب')}</button>
          <button type="button" className="btn" onClick={() => go('tx')}>{tx('سجل المعاملات')}</button>
        </div>
      </div>
    </>
  );
}

/* ====================== المعاملات ====================== */
export function TxScreen() {
  const tx = useT();
  const { isAdmin, say, reloadStore } = useDash();
  const t = useTable('store_wallet_tx', { order: 'created_at', limit: 300 });
  const [queue, setQueue] = useState(null);
  const [busy, setBusy] = useState(0);

  const loadQueue = async () => {
    if (!isAdmin) return;
    const { data, error } = await supabase.from('store_wallet_tx').select('*').eq('status', 'pending').order('created_at', { ascending: true }).limit(200);
    if (error) { say(error.message); setQueue([]); return; }
    const ids = [...new Set((data || []).map((x) => x.store_id))];
    let names = {};
    if (ids.length) {
      const { data: st } = await supabase.from('store_profiles').select('user_id, store_name, owner_name').in('user_id', ids);
      (st || []).forEach((s) => { names[String(s.user_id)] = s.store_name || s.owner_name; });
    }
    setQueue((data || []).map((x) => ({ ...x, store_name: names[x.store_id] || x.store_id })));
  };
  useEffect(() => { loadQueue(); }, [isAdmin]);

  const decide = async (x, ok) => {
    if (!window.confirm(ok ? tx('تأكيد إضافة {1} لرصيد «{2}»؟', [usd(x.amount_usd), x.store_name]) : tx('رفض هذا الطلب؟'))) return;
    setBusy(x.id);
    const { data, error } = await supabase.rpc('approve_wallet_tx', { p_id: x.id, p_ok: ok });
    setBusy(0);
    if (error || data === false) { say(error?.message || tx('تعذر التنفيذ (ربما تمت معالجته)')); } else { say(ok ? tx('✅ تمت إضافة الرصيد') : tx('تم الرفض')); }
    loadQueue(); t.refresh(); reloadStore();
  };

  return (
    <>
      <PageHead title={tx('المعاملات')} sub={tx('{1} معاملة', [t.rows.length])} />
      {isAdmin && (
        <div className="card tw" style={{ marginBottom: 16 }}>
          <h3 style={{ padding: '12px 14px 0' }}>{tx('👑 طلبات الشحن المعلّقة (الأدمن)')}</h3>
          {queue === null ? <div className="c"><Spin /></div> : queue.length === 0 ? <Empty icon="✅" t={tx('لا توجد طلبات معلّقة')} /> : (
            <table className="tbl">
              <thead><tr><th>{tx('المتجر')}</th><th>{tx('المبلغ')}</th><th>{tx('بيانات التحويل')}</th><th>{tx('التاريخ')}</th><th /></tr></thead>
              <tbody>
                {queue.map((x) => (
                  <tr key={x.id}>
                    <td><b>{x.store_name}</b></td><td className="num"><b>{usd(x.amount_usd)}</b></td><td>{x.note}</td><td>{fdate(x.created_at)}</td>
                    <td className="acts">
                      <button type="button" className="btn p sm" disabled={busy === x.id} onClick={() => decide(x, true)}>{tx('قبول')}</button>
                      <button type="button" className="btn sm dng" disabled={busy === x.id} onClick={() => decide(x, false)}>{tx('رفض')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      <div className="card tw">
        {t.loading ? <div className="c"><Spin /></div> : t.rows.length === 0 ? <Empty icon="🧾" t={tx('لا توجد معاملات بعد')} d={tx('طلبات شحن الرصيد تظهر هنا')} /> : (
          <table className="tbl">
            <thead><tr><th>{tx('النوع')}</th><th>{tx('المبلغ')}</th><th>{tx('الحالة')}</th><th>{tx('ملاحظة')}</th><th>{tx('التاريخ')}</th></tr></thead>
            <tbody>
              {t.rows.map((x) => {
                const [lbl, c] = TX_STATUS[x.status] || [x.status, '#718096'];
                return <tr key={x.id}><td>{tx('شحن رصيد')}</td><td className="num">{usd(x.amount_usd)}</td><td><Badge c={c}>{lbl}</Badge></td><td>{x.note}</td><td>{fdate(x.created_at)}</td></tr>;
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

/* ====================== الشحن والتوصيل ====================== */
function ShippingRates() {
  const tx = useT();
  const s = useSection('shipping');
  const p = useSection('payment');
  const { cur, say } = useDash();
  const saveBoth = async () => {
    if (!(Number(s.draft.default_price) >= 0)) { say(tx('سعر الشحن الافتراضي غير صحيح')); return; }
    if (!(Number(s.draft.courier_cost) >= 0)) { say(tx('تكلفة شركة الشحن غير صحيحة')); return; }
    if (!(Number(p.draft.cod_fee) >= 0)) { say(tx('رسوم الدفع عند الاستلام غير صحيحة')); return; }
    if (s.dirty) await s.save();
    if (p.dirty) await p.save();
  };
  const dirty = s.dirty || p.dirty;
  const n = (sec, k, l, hint) => (
    <Field l={l} hint={hint}><input className="in num" type="number" min="0" value={sec.draft[k] ?? ''} onChange={(e) => sec.set(k, e.target.value === '' ? '' : Number(e.target.value))} /></Field>
  );
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="row"><button type="button" className="btn p" disabled={!dirty || s.busy || p.busy} onClick={saveBoth}>{dirty ? tx('حفظ التغييرات') : tx('محفوظ ✓')}</button></div>
      <div className="fgrid">
        {n(s, 'default_price', tx('سعر الشحن الافتراضي ({1})', [cur]), tx('يُستخدم للمحافظة التي ليس لها سعر خاص'))}
        {n(s, 'courier_cost', tx('تكلفة شركة الشحن عليك ({1})', [cur]), tx('لحساب الربح الصافي فقط، لا تظهر للعميل'))}
        {n(p, 'cod_fee', tx('رسوم الدفع عند الاستلام ({1})', [cur]), tx('0 = بدون رسوم'))}
      </div>
    </div>
  );
}

export function ShippingScreen() {
  const tx = useT();
  const { cur, say } = useDash();
  return (
    <>
      <ShippingRates />
      <Crud
        table="store_shipping_zones" noun={tx('محافظة')} title={tx('أسعار الشحن لكل محافظة')} order="governorate" asc toggleKey="enabled"
        desc={tx('حدّد سعر وموعد التوصيل لكل محافظة. المحافظة المعطّلة لا يمكن الطلب إليها.')}
        defaults={{ enabled: true, price: 60 }}
        search={(r) => r.governorate}
        toolbar={(t) => (
          <button type="button" className="btn" onClick={async () => {
            const have = new Set(t.rows.map((r) => r.governorate));
            const miss = GOVERNORATES.filter(([g]) => !have.has(g));
            if (!miss.length) { say(tx('كل المحافظات مضافة بالفعل')); return; }
            if (!window.confirm(tx('إضافة {1} محافظة بأسعار مقترحة؟ يمكنك تعديلها بعد ذلك.', [miss.length]))) return;
            for (const [g, price] of miss) await t.insert({ governorate: g, price, eta: tx('2-4 أيام'), enabled: true });
            say(tx('✅ تمت إضافة {1} محافظة', [miss.length]));
            t.reload();
          }}
          >{tx('➕ إضافة كل المحافظات')}</button>
        )}
        columns={[
          { l: tx('المحافظة'), render: (r) => <b>{r.governorate}</b> },
          { l: tx('السعر'), render: (r) => <b className="num">{money(r.price, cur)}</b> },
          { l: tx('مدة التوصيل'), render: (r) => r.eta || '—' },
        ]}
        fields={[
          { k: 'governorate', l: tx('المحافظة'), type: 'select', options: GOVERNORATES.map(([g]) => g) },
          { k: 'price', l: tx('سعر الشحن ({1})', [cur]), type: 'number', min: 0 },
          { k: 'eta', l: tx('مدة التوصيل'), ph: tx('2-4 أيام') },
        ]}
        validate={(e) => (!e.governorate ? tx('اختر المحافظة') : !(Number(e.price) >= 0) || e.price === '' ? tx('اكتب سعر الشحن') : '')}
        transform={(e) => ({ ...e, price: Number(e.price), eta: String(e.eta || '').trim() || null })}
      />
    </>
  );
}

/* ====================== التطبيقات ====================== */
export function BostaCard() {
  const tx = useT();
  const { uid, say } = useDash();
  const [row, setRow] = useState(undefined);
  const [key, setKey] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [autoShip, setAutoShip] = useState('off');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const { data } = await supabase.from('store_integrations').select('*').eq('store_id', uid).eq('provider', 'bosta').maybeSingle();
    setRow(data || null);
    setEnabled(!!data?.enabled);
    setAutoShip(['immediate', 'after_confirm'].includes(data?.config?.auto_ship) ? data.config.auto_ship : 'off');
  };
  useEffect(() => { if (uid) load(); }, [uid]);
  const has = !!row?.config?.api_key;
  const save = async () => {
    if (enabled && !key.trim() && !has) { say(tx('أدخل مفتاح الـ API من حساب بوسطة')); return; }
    setBusy(true);
    const config = { ...(row?.config || {}), auto_ship: enabled ? autoShip : 'off' };
    if (key.trim()) config.api_key = key.trim();
    if (!config.webhook_secret) config.webhook_secret = (globalThis.crypto?.randomUUID?.() || `${Date.now()}${Math.random()}`).replace(/-/g, '');
    const { error } = await supabase.from('store_integrations').upsert({ store_id: uid, provider: 'bosta', enabled, config, updated_at: new Date().toISOString() }, { onConflict: 'store_id,provider' });
    setBusy(false);
    if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return; }
    setKey(''); say(tx('✅ تم الحفظ')); load();
  };
  return (
    <div className="card">
      <div className="appc">
        <div className="top2">
          <span className="ai">🚚</span>
          <div style={{ flex: 1 }}><b>{tx('بوسطة (Bosta)')}</b><p>{tx('إرسال الطلبات لبوسطة من «كل الطلبات» برقم تتبع تلقائي.')}</p></div>
          <Tog on={enabled} set={setEnabled} />
        </div>
        {row === undefined ? <Spin /> : (
          <Field l={tx('مفتاح API')} hint={has ? tx('محفوظ ✓ اتركه فارغاً للإبقاء عليه') : tx('من لوحة بوسطة ← Settings ← API Integration')}>
            <input className="in num" dir="ltr" type="password" autoComplete="off" placeholder={has ? '••••••••••••' : ''} value={key} onChange={(e) => setKey(e.target.value)} />
          </Field>
        )}
        {row !== undefined && (
          <Field l={tx('طريقة الشحن')} hint={autoShip === 'immediate' ? tx('الطلبات النظيفة (من غير أي علامة مخاطر ولا تكرار) بتتبعت لبوسطة أول ما تتسجّل. الطلبات المشبوهة بتفضل عندك للمراجعة.') : autoShip === 'after_confirm' ? tx('الطلب بيتبعت لبوسطة أول ما العميل يضغط «تأكيد» على رسالة الواتساب. محتاج واتساب كلاود مفعّل.') : tx('انت اللي بتبعت الطلبات لبوسطة بنفسك من «كل الطلبات».')}>
            <select className="in" value={autoShip} onChange={(e) => setAutoShip(e.target.value)}>
              <option value="off">{tx('يدوي: أنا أرسل من «كل الطلبات»')}</option>
              <option value="immediate">{tx('تلقائي: أول ما الطلب يتسجّل (الطلبات النظيفة فقط)')}</option>
              <option value="after_confirm">{tx('تلقائي: بعد ما العميل يؤكد على واتساب')}</option>
            </select>
          </Field>
        )}
        {row?.config?.last_auto_error && (
          <div className="card errbox">{tx('⚠️ آخر فشل في الشحن التلقائي')}{row.config.last_auto_error.order_no ? tx(' (طلب {1})', [row.config.last_auto_error.order_no]) : ''}{tx(': {1}. الطلب فضل عندك وتقدر تبعته يدوي.', [row.config.last_auto_error.msg])}</div>
        )}
        <div><button type="button" className="btn p" disabled={busy || row === undefined} onClick={save}>{busy ? '...' : tx('حفظ')}</button></div>
        {row?.config?.webhook_secret && typeof window !== 'undefined' && (() => {
          const wh = `${window.location.origin}/api/webhooks/bosta?s=${uid}&k=${row.config.webhook_secret}`;
          return (
            <Field l={tx('رابط تحديث الحالة التلقائي (Webhook)')} hint={tx('الصقه في بوسطة ← Settings ← API Integration ← Webhook URL. بعدها حالة «تم التسليم» و«مرتجع» بتتحدّث لوحدها في طلباتك.')}>
              <div className="row" style={{ gap: 8 }}>
                <input className="in num" dir="ltr" readOnly value={wh} onFocus={(e) => e.target.select()} />
                <CopyBtn text={wh} />
              </div>
            </Field>
          );
        })()}
        <small className="hint">{tx('يُنصح بإرسال طلب تجريبي واحد والتأكد من ظهوره في لوحة بوسطة قبل الاعتماد عليه.')}</small>
      </div>
    </div>
  );
}

export function AppsScreen() {
  const tx = useT();
  const { go } = useDash();
  const links = [
    ['🎯', tx('بكسل فيسبوك / تيك توك / سناب / GA4'), tx('إدارة البكسلات والأحداث'), 'pixels'],
    ['📡', 'Conversion API', tx('إرسال المبيعات من السيرفر'), 'capi'],
    ['🏷️', 'Google Tag Manager', tx('ربط حاوية GTM'), 'gtm'],
    ['🛍️', 'Google Merchant', tx('رابط Product Feed'), 'merchant'],
    ['💬', tx('واتساب'), tx('القوالب والزر العائم'), 'wa'],
  ];
  return (
    <>
      <PageHead title={tx('التطبيقات')} sub={tx('الربط مع الخدمات الخارجية')} />
      <div style={{ display: 'grid', gap: 16 }}>
        <BostaCard />
        <div className="card">
          <h3>{tx('خدمات أخرى')}</h3>
          {links.map(([i, t, d, id]) => (
            <div className="pls" key={id}>
              <span style={{ fontSize: 22 }}>{i}</span>
              <p><b>{t}</b><small>{d}</small></p>
              <button type="button" className="btn sm" onClick={() => go(id)}>{tx('فتح')}</button>
            </div>
          ))}
          <small className="hint">{tx('شركات شحن أخرى غير متاحة حالياً.')}</small>
        </div>
      </div>
    </>
  );
}

/* ====================== معرض الخدمات / خدمات التسويق ====================== */
const SERVICES = [
  ['logo', '🎨', 'تصميم شعار وهوية', 'شعار ولوحة ألوان لمتجرك'],
  ['product_photo', '📸', 'تصوير وتحسين صور المنتجات', 'صور احترافية تزيد المبيعات'],
  ['copy', '✍️', 'كتابة وصف المنتجات', 'نصوص بيعية بالعامية المصرية'],
  ['store_setup', '🛠️', 'إعداد المتجر بالكامل', 'نرفع منتجاتك ونضبط الشحن والتتبع'],
  ['landing', '📄', 'تصميم صفحة هبوط', 'صفحة بيع مخصصة لمنتجك'],
];
const MSERVICES = [
  ['fb_ads', '📘', 'إدارة إعلانات فيسبوك/إنستجرام', 'إنشاء الحملات وتحسينها'],
  ['tt_ads', '🎵', 'إدارة إعلانات تيك توك', 'حملات فيديو وقياس النتائج'],
  ['ugc', '🎬', 'محتوى فيديو (UGC)', 'فيديوهات قصيرة للإعلانات'],
  ['pixel_setup', '📡', 'ضبط البكسل وConversion API', 'تتبع صحيح للمبيعات'],
  ['influencer', '🤝', 'تسويق مع المؤثرين', 'ترشيح والتنسيق مع مؤثرين'],
];

function ServicesView({ title, sub, catalog }) {
  const tx = useT();
  const { say, store, uid } = useDash();
  const reqs = useTable('store_service_requests', { order: 'created_at', limit: 100 });
  const [pick, setPick] = useState(null);
  const [f, setF] = useState({ details: '', contact: '' });
  const [busy, setBusy] = useState(false);

  const send = async () => {
    const c = normalizePhone(f.contact);
    if (!isValidEgPhone(c)) { say(tx('اكتب رقم موبايل مصري صحيح للتواصل')); return; }
    if (f.details.trim().length < 10) { say(tx('اشرح طلبك بالتفصيل (10 أحرف على الأقل)')); return; }
    setBusy(true);
    const res = await reqs.insert({ service_key: pick[0], title: pick[2], details: f.details.trim().slice(0, 1000), contact: c, status: 'new' });
    setBusy(false);
    if (res) {
      try { await supabase.from('platform_notifications').insert([{ audience: 'admin', kind: 'service', title: tx('طلب خدمة جديد'), body: `${store?.store_name || uid} · ${pick[2]}` }]); } catch { /* الإشعار اختياري */ }
      setPick(null); setF({ details: '', contact: '' }); say(tx('✅ تم إرسال طلبك وسنتواصل معك'));
    }
  };
  const mine = reqs.rows.filter((r) => catalog.some((c) => c[0] === r.service_key));
  const ST = { new: [tx('جديد'), '#d97706'], contacted: [tx('تم التواصل'), 'var(--b)'], done: [tx('مكتمل'), '#16a34a'], cancelled: [tx('ملغي'), '#718096'] };

  return (
    <>
      <PageHead title={title} sub={sub} />
      <p className="mut dsc">{tx('اطلب الخدمة وسيتواصل معك فريق سبايك لتحديد التفاصيل والسعر. لا يوجد دفع داخل المنصة.')}</p>
      <div className="grid4">
        {catalog.map((c) => (
          <div className="card" key={c[0]} style={{ padding: 16 }}>
            <div style={{ fontSize: 30 }}>{c[1]}</div>
            <b style={{ display: 'block', margin: '6px 0 2px' }}>{tx(c[2])}</b>
            <small className="mut">{tx(c[3])}</small>
            <div style={{ marginTop: 10 }}><button type="button" className="btn p sm" onClick={() => setPick(c)}>{tx('اطلب الخدمة')}</button></div>
          </div>
        ))}
      </div>
      {mine.length > 0 && (
        <div className="card tw" style={{ marginTop: 16 }}>
          <h3 style={{ padding: '12px 14px 0' }}>{tx('طلباتي')}</h3>
          <table className="tbl">
            <thead><tr><th>{tx('الخدمة')}</th><th>{tx('الحالة')}</th><th>{tx('ملاحظة من الفريق')}</th><th>{tx('التاريخ')}</th></tr></thead>
            <tbody>{mine.map((r) => { const [l, c] = ST[r.status] || [r.status, '#718096']; return <tr key={r.id}><td><b>{tx(r.title)}</b></td><td><Badge c={c}>{l}</Badge></td><td>{r.admin_note || '—'}</td><td>{fdate(r.created_at)}</td></tr>; })}</tbody>
          </table>
        </div>
      )}
      {pick && (
        <Modal
          t={tx('طلب: {1}', [tx(pick[2])])} x={() => setPick(null)}
          foot={<><button type="button" className="btn" onClick={() => setPick(null)}>{tx('إلغاء')}</button><button type="button" className="btn p" disabled={busy} onClick={send}>{busy ? '...' : tx('إرسال الطلب')}</button></>}
        >
          <div className="fgrid">
            <Field l={tx('رقم التواصل (واتساب)')} full><input className="in num" dir="ltr" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>
            <Field l={tx('تفاصيل طلبك')} full><textarea className="in ta" rows={5} maxLength={1000} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}

export function ServicesScreen() { const tx = useT(); return <ServicesView title={tx('معرض الخدمات')} sub={tx('خدمات تصميم وإعداد')} catalog={SERVICES} />; }
export function MServicesScreen() { const tx = useT(); return <ServicesView title={tx('خدمات التسويق')} sub={tx('إعلانات ومحتوى')} catalog={MSERVICES} />; }

/* ====================== التسويق بالعمولة ====================== */
export function AffiliateScreen() {
  const tx = useT();
  const { go, storeUrl } = useDash();
  const refs = useTable('store_referrals', { order: 'created_at', limit: 500 });
  const clicks = refs.rows.reduce((a, r) => a + (Number(r.clicks) || 0), 0);
  return (
    <>
      <PageHead title={tx('نظام التسويق بالعمولة')} sub={tx('مسوّقون يبيعون لك مقابل عمولة')} />
      <div className="grid4" style={{ marginBottom: 16 }}>
        <Stat label={tx('روابط الإحالة')} value={refs.rows.length} />
        <Stat label={tx('إجمالي الزيارات')} value={clicks} />
      </div>
      <div className="card">
        <ol className="steps">
          <li><span>{tx('أنشئ رابط إحالة لكل مسوّق من «إنشاء روابط الإحالة» وحدد نسبة عمولته.')}</span></li>
          <li><span>{tx('المسوّق ينشر رابطه، وكل طلب يأتي منه يُسجَّل باسمه تلقائياً.')}</span></li>
          <li><span>{tx('تُحسب العمولة المستحقة عند تسليم الطلب، وتسجّل ما دفعته له لتعرف المتبقي.')}</span></li>
        </ol>
        <div className="row" style={{ marginBottom: 0 }}><button type="button" className="btn p" onClick={() => go('referrals')}>{tx('إدارة روابط الإحالة')}</button></div>
        {storeUrl && <div style={{ marginTop: 12 }}><small className="mut">{tx('مثال على رابط:')}</small><LinkBox url={tx('{1}?ref=اسم-المسوق', [storeUrl])} /></div>}
      </div>
    </>
  );
}

/* ====================== الإعدادات ====================== */
function StoreInfo() {
  const tx = useT();
  const { uid, store, say, reloadStore, origin } = useDash();
  const [name, setName] = useState(store?.store_name || '');
  const [slug, setSlug] = useState(store?.store_slug || '');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const sl = slug.toLowerCase().trim();
    if (name.trim().length < 2) { say(tx('اكتب اسم المتجر')); return; }
    if (!/^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/.test(sl)) { say(tx('الرابط من 3 إلى 40 حرفاً إنجليزياً أو أرقاماً أو شرطة')); return; }
    if (sl !== store?.store_slug && !window.confirm(tx('تغيير رابط المتجر سيُبطل الروابط القديمة (الإعلانات والمشاركات). متأكد؟'))) return;
    setBusy(true);
    const r = await api('/api/dashboard/store', { action: 'save', store_id: uid, name: name.trim(), slug: sl });
    setBusy(false);
    if (!r.ok) { say(r.error || tx('تعذر الحفظ')); return; }
    say(tx('✅ تم الحفظ')); reloadStore();
  };
  return (
    <div className="card">
      <div className="fgrid">
        <Field l={tx('اسم المتجر')}><input className="in" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field l={tx('رابط المتجر')} hint={`${origin || ''}/shop/${slug || '...'}`}><input className="in num" dir="ltr" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} /></Field>
      </div>
      <button type="button" className="btn p" disabled={busy} onClick={save}>{busy ? '...' : tx('حفظ')}</button>
    </div>
  );
}

function ContactForm() {
  const tx = useT();
  const s = useSection('contact');
  const o = useSection('social');
  const validate = () => {
    const w = String(s.draft.whatsapp || '').trim();
    if (w && !isValidEgPhone(normalizePhone(w))) return tx('رقم الواتساب لازم يكون رقم مصري صحيح (مثل 01012345678)');
    if (s.draft.email && !/^\S+@\S+\.\S+$/.test(s.draft.email)) return tx('البريد الإلكتروني غير صحيح');
    for (const k of ['instagram', 'facebook', 'tiktok', 'youtube']) if (o.draft[k] && !safeUrl(o.draft[k])) return tx('رابط {1} لازم يبدأ بـ https://', [k]);
    return '';
  };
  const { say } = useDash();
  const dirty = s.dirty || o.dirty;
  const save = async () => {
    const m = validate();
    if (m) { say(m); return; }
    if (s.dirty) await s.save();
    if (o.dirty) await o.save();
  };
  const t = (sec, k, l, ph, ltr) => (
    <Field l={l}><input className={'in' + (ltr ? ' num' : '')} dir={ltr ? 'ltr' : undefined} placeholder={ph} value={sec.draft[k] || ''} onChange={(e) => sec.set(k, e.target.value)} /></Field>
  );
  return (
    <div className="card">
      <div className="row"><button type="button" className="btn p" disabled={!dirty} onClick={save}>{dirty ? tx('حفظ التغييرات') : tx('محفوظ ✓')}</button></div>
      <div className="fgrid">
        {t(s, 'whatsapp', tx('رقم واتساب المتجر'), '01012345678', true)}
        {t(s, 'phone', tx('هاتف للتواصل'), '', true)}
        {t(s, 'email', tx('البريد الإلكتروني'), '', true)}
        {t(s, 'address', tx('العنوان'))}
        {t(o, 'instagram', tx('إنستجرام'), 'https://instagram.com/...', true)}
        {t(o, 'facebook', tx('فيسبوك'), 'https://facebook.com/...', true)}
        {t(o, 'tiktok', tx('تيك توك'), 'https://tiktok.com/@...', true)}
        {t(o, 'youtube', tx('يوتيوب'), 'https://youtube.com/...', true)}
      </div>
    </div>
  );
}

/* ربط الدومين الخاص مباشرة من لوحة التاجر */
function DomainPanel() {
  const tx = useT();
  const { uid, say, reloadStore } = useDash();
  const [st, setSt] = useState(null);
  const [val, setVal] = useState('');
  const [busy, setBusy] = useState(false);
  const call = async (action, extra) => api('/api/dashboard/domain', { action, uid, ...(extra || {}) });
  const load = async () => { const r = await call('get'); setSt(r); };
  useEffect(() => { if (uid) load(); }, [uid]);
  const run = async (action, extra, okMsg) => {
    setBusy(true);
    const r = await call(action, extra);
    setBusy(false);
    if (!r.ok) { say(r.error || tx('حصل خطأ'), 'err'); return; }
    if (okMsg) say(okMsg);
    setSt(r.domain === undefined ? { ok: true, live: st?.live, domain: '' } : r);
    if (action === 'remove') { setVal(''); await load(); }
    try { reloadStore && reloadStore(); } catch { /* اختياري */ }
  };
  if (!st) return <div className="card"><Spin /></div>;
  const has = !!st.domain;
  const stateBadge = !has ? null : st.connected ? <Badge c="#16a34a">{tx('شغّال')}</Badge> : st.status === 'manual' ? <Badge c="#d97706">{tx('بانتظار الإضافة اليدوية')}</Badge> : <Badge c="#d97706">{tx('بانتظار ضبط الـ DNS')}</Badge>;
  return (
    <div className="card">
      <h3 style={{ margin: '0 0 6px' }}>{tx('الدومين الخاص')}</h3>
      <p className="muted" style={{ margin: '0 0 14px' }}>{tx('اربط دومينك بمتجرك مباشرة، ويفتح المتجر عليه بدل رابط سبايك.')}</p>
      {!has ? (
        <>
          <Field l={tx('الدومين')} hint={tx('بدون https:// مثل shop.example.com')}>
            <input className="in" dir="ltr" placeholder="shop.example.com" value={val} onChange={(e) => setVal(e.target.value)} />
          </Field>
          <button className="btn pri" disabled={busy || !val.trim()} onClick={() => run('connect', { domain: val }, tx('تم تسجيل الدومين'))}>{busy ? tx('جارٍ الربط…') : tx('ربط الدومين')}</button>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <b dir="ltr">{st.domain}</b>{stateBadge}
          </div>
          {!st.connected && (
            <>
              <p style={{ margin: '0 0 8px' }}>{st.live ? tx('ادخل على لوحة مزوّد الدومين (مكان ما اشتريته) وأضف السجل ده في إعدادات DNS:') : tx('الربط التلقائي غير مفعّل حالياً. سجّل الدومين عندنا، وإدارة سبايك هتكمل الربط. ولو عايز تضبط الـ DNS بنفسك أضف السجل ده:')}</p>
              {(st.records || []).map((r, i) => (
                <div key={i} className="pv" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                  <b>{r.type}</b>
                  <span dir="ltr" style={{ wordBreak: 'break-all' }}>{tx('الاسم: {1} ← القيمة: {2}', [r.name, r.value])}</span>
                  <CopyBtn text={r.value} />
                </div>
              ))}
              {(st.verification || []).map((v, i) => (
                <div key={`v${i}`} className="pv" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                  <b>{String(v.type || 'TXT').toUpperCase()}</b>
                  <span dir="ltr" style={{ wordBreak: 'break-all' }}>{tx('الاسم: {1} ← القيمة: {2}', [v.domain, v.value])}</span>
                  <CopyBtn text={v.value} />
                </div>
              ))}
              <p className="muted" style={{ margin: '8px 0 14px' }}>{tx('التفعيل بياخد من دقائق لحد ساعات حسب مزوّد الدومين. بعد ما تضيف السجل اضغط «تحقق».')}</p>
            </>
          )}
          {st.connected && <p style={{ margin: '0 0 14px' }}>{tx('متجرك شغّال على')} <b dir="ltr">https://{st.domain}</b></p>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!st.connected && <button className="btn pri" disabled={busy} onClick={() => run('verify', null, null)}>{busy ? tx('جارٍ التحقق…') : tx('تحقق')}</button>}
            <button className="btn" disabled={busy} onClick={() => { if (window.confirm(tx('فصل الدومين عن المتجر؟'))) run('remove'); }}>{tx('فصل الدومين')}</button>
          </div>
        </>
      )}
    </div>
  );
}

/* الأمان: تغيير كلمة المرور (بعد التحقق من الحالية) وتسجيل الخروج من كل الأجهزة */
function SecurityPanel() {
  const tx = useT();
  const { uid, authId, email, say } = useDash();
  const [cur, setCur] = useState('');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const own = !authId || !uid || authId === uid;
  const sc = (() => {
    const v = p1; let n = 0;
    if (v.length >= 8) n++; if (v.length >= 12) n++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) n++;
    if (/\d/.test(v) && /[a-zA-Z]/.test(v)) n++;
    if (/[^a-zA-Z0-9]/.test(v)) n++;
    if (/^(.)\1+$/.test(v)) n = Math.min(n, 1);
    return Math.min(4, n);
  })();
  const meta = [[tx('ضعيفة جداً'), '#ef4444'], [tx('ضعيفة'), '#f97316'], [tx('مقبولة'), '#eab308'], [tx('جيدة'), '#22c55e'], [tx('قوية'), '#16a34a']][sc];
  const change = async () => {
    if (!cur) { say(tx('اكتب كلمة المرور الحالية')); return; }
    if (p1.length < 8 || sc < 2) { say(tx('كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل وتجمع حروف وأرقام')); return; }
    if (p1 !== p2) { say(tx('كلمتا المرور غير متطابقتين')); return; }
    if (p1 === cur) { say(tx('الجديدة لازم تختلف عن الحالية')); return; }
    setBusy(true);
    const { error: e1 } = await supabase.auth.signInWithPassword({ email, password: cur });
    if (e1) { setBusy(false); say(tx('كلمة المرور الحالية غير صحيحة')); return; }
    const { error } = await supabase.auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) { say(tx('تعذر التغيير: ') + error.message); return; }
    setCur(''); setP1(''); setP2('');
    say(tx('تم تغيير كلمة المرور'));
  };
  const signOutAll = async () => {
    if (!window.confirm(tx('هتخرج من كل الأجهزة بما فيهم ده. متأكد؟'))) return;
    await supabase.auth.signOut({ scope: 'global' });
    try { localStorage.removeItem('merchant_user_id'); } catch { /* اختياري */ }
    window.location.href = '/register';
  };
  if (!own) return <div className="card"><div className="pv"><b>{tx('تنبيه')}</b><span>{tx('أنت داخل على حساب تاجر آخر. تغيير كلمة المرور متاح من حساب التاجر نفسه فقط.')}</span></div></div>;
  return (
    <>
      <div className="card">
        <h3 style={{ margin: '0 0 6px' }}>{tx('تغيير كلمة المرور')}</h3>
        <p className="muted" style={{ margin: '0 0 14px' }}>{tx('حسابك:')} <b dir="ltr">{email}</b></p>
        <Field l={tx('كلمة المرور الحالية')}><input className="in" dir="ltr" type={show ? 'text' : 'password'} autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <Field l={tx('كلمة المرور الجديدة')}><input className="in" dir="ltr" type={show ? 'text' : 'password'} autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} /></Field>
        {p1 && (
          <div style={{ margin: '-4px 0 12px' }}>
            <div style={{ display: 'flex', gap: 4 }}>{[0, 1, 2, 3].map((k) => <span key={k} style={{ flex: 1, height: 5, borderRadius: 4, background: k < sc ? meta[1] : '#e2e8f0' }} />)}</div>
            <div style={{ marginTop: 5, fontSize: 12, color: meta[1] }}>{tx('قوة كلمة المرور: {1}', [meta[0]])}</div>
          </div>
        )}
        <Field l={tx('إعادة كتابة الجديدة')}><input className="in" dir="ltr" type={show ? 'text' : 'password'} autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} /></Field>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '0 0 14px', cursor: 'pointer' }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> {tx('إظهار كلمات المرور')}</label>
        <button className="btn pri" disabled={busy} onClick={change}>{busy ? tx('جارٍ الحفظ…') : tx('تغيير كلمة المرور')}</button>
      </div>
      <div className="card">
        <h3 style={{ margin: '0 0 6px' }}>{tx('الجلسات')}</h3>
        <p className="muted" style={{ margin: '0 0 14px' }}>{tx('لو شاكك إن حد دخل على حسابك، اخرج من كل الأجهزة وغيّر كلمة المرور.')}</p>
        <button className="btn" onClick={signOutAll}>{tx('تسجيل الخروج من كل الأجهزة')}</button>
      </div>
    </>
  );
}

export function SettingsScreen() {
  const tx = useT();
  const [tab, setTab] = useState('store');
  const { cfg, saveCfg, say } = useDash();
  const [cur, setCur] = useState(cfg.currency || tx('ج.م'));
  return (
    <>
      <PageHead title={tx('الإعدادات')} sub={tx('إعدادات المتجر العامة')} />
      <Tabs value={tab} onChange={setTab} tabs={[['store', tx('المتجر')], ['contact', tx('التواصل والسوشيال')], ['seo', 'SEO'], ['policies', tx('السياسات')], ['domain', tx('الدومين')], ['security', tx('الأمان')], ['currency', tx('العملة')]]} />
      <div style={{ marginTop: 14 }}>
        {tab === 'store' && <StoreInfo />}
        {tab === 'contact' && <ContactForm />}
        {tab === 'seo' && (
          <ConfigForm
            section="seo" title={tx('تحسين محركات البحث')} desc={tx('العنوان والوصف الذي يظهر في جوجل وعند مشاركة رابط المتجر.')}
            fields={[
              { k: 'title', l: tx('عنوان المتجر في جوجل'), full: true, hint: tx('حتى 60 حرفاً') },
              { k: 'description', l: tx('وصف المتجر'), type: 'textarea', rows: 3, hint: tx('حتى 160 حرفاً') },
              { k: 'og_image', l: tx('صورة المشاركة (OG)'), type: 'image', folder: 'seo' },
              { k: 'robots_index', l: tx('الفهرسة'), type: 'toggle', text: tx('السماح لجوجل بفهرسة المتجر') },
            ]}
            validate={(d) => ((d.title || '').length > 70 ? tx('العنوان طويل (الأفضل حتى 60 حرفاً)') : (d.description || '').length > 200 ? tx('الوصف طويل (الأفضل حتى 160 حرفاً)') : '')}
          />
        )}
        {tab === 'policies' && (
          <ConfigForm
            section="policies" title={tx('السياسات')} desc={tx('تظهر في أسفل المتجر. للمزيد من الصفحات استخدم «الصفحات».')}
            fields={[
              { k: 'returns', l: tx('سياسة الاسترجاع والاستبدال'), type: 'textarea', rows: 6 },
              { k: 'about', l: tx('من نحن'), type: 'textarea', rows: 6 },
            ]}
          />
        )}
        {tab === 'domain' && <DomainPanel />}
        {tab === 'security' && <SecurityPanel />}
        {tab === 'currency' && (
          <div className="card">
            <Field l={tx('رمز العملة الظاهر في المتجر')} hint={tx('مثل: ج.م أو EGP')}>
              <input className="in" style={{ maxWidth: 200 }} maxLength={8} value={cur} onChange={(e) => setCur(e.target.value)} />
            </Field>
            <button type="button" className="btn p" onClick={async () => { const v = cur.trim(); if (!v) { say(tx('اكتب رمز العملة')); return; } if (await saveCfg('currency', v)) say(tx('✅ تم الحفظ')); }}>{tx('حفظ')}</button>
          </div>
        )}
      </div>
    </>
  );
}
