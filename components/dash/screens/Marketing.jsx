'use client';
import { useT } from '../../I18n';
import React, { useState } from 'react';
import { useDash, PageHead, Modal, Field, Empty, Spin, Badge, Tabs, Tog } from '../ui';
import { useTable, useProducts } from '../hooks';
import { Crud, ConfigForm } from '../forms';
import { useSection, SaveBtn, LinkBox, MultiProductPick, asNumber } from '../bits';
import { useWa, ProductSelect, fdate } from '../shared';
import { money, applyOffer, fillTemplate } from '../../../lib/storeKit';

/* ====================== قائمة قواعد لكل منتج (تُستخدم في Cross / Bump / Offers) ====================== */
function ProductRules({ title, desc, summary, hasRule, initial, build, validate, children, cols = 'القاعدة', emptyIcon = '🏷️' }) {
  const tx = useT();
  const { say, cur } = useDash();
  const p = useProducts();
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');

  const rows = p.rows.filter((x) => (filter === 'all' ? true : filter === 'on' ? hasRule(x) : !hasRule(x)));
  const save = async () => {
    const msg = validate ? validate(edit.v, edit.p, p.rows) : '';
    if (msg) { say(msg); return; }
    setBusy(true);
    const res = await p.update(edit.p.id, build(edit.v, edit.p));
    setBusy(false);
    if (res) { setEdit(null); say(tx('✅ تم الحفظ')); }
  };
  const clear = async (x) => {
    if (!window.confirm(tx('إلغاء هذه القاعدة للمنتج؟'))) return;
    const res = await p.update(x.id, build(null, x));
    if (res) say(tx('تم الإلغاء'));
  };

  return (
    <>
      <PageHead title={title} sub={tx('{1} منتج مفعّل', [p.rows.filter(hasRule).length])}>
        <select className="in" style={{ maxWidth: 160 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">{tx('كل المنتجات')}</option><option value="on">{tx('المفعّلة فقط')}</option><option value="off">{tx('غير المفعّلة')}</option>
        </select>
      </PageHead>
      {desc && <p className="mut dsc">{desc}</p>}
      {p.err && <div className="card errbox">⚠️ {p.err}</div>}
      <div className="card tw">
        {p.loading ? <div className="c"><Spin /></div> : rows.length === 0 ? <Empty icon={emptyIcon} t={tx('لا توجد منتجات')} d={tx('أضف منتجات أولاً من «كل المنتجات»')} /> : (
          <table className="tbl">
            <thead><tr><th>{tx('المنتج')}</th><th>{tx('السعر')}</th><th>{cols}</th><th /></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id}>
                  <td><b>{x.title}</b>{(x.status || 'active') !== 'active' && <small>{tx('مسودة')}</small>}</td>
                  <td className="num">{money(x.price, cur)}</td>
                  <td>{hasRule(x) ? summary(x, p) : <span className="mut">—</span>}</td>
                  <td className="acts">
                    <button type="button" className="btn sm" onClick={() => setEdit({ p: x, v: initial(x) })}>{hasRule(x) ? tx('تعديل') : tx('إعداد')}</button>
                    {hasRule(x) && <button type="button" className="btn sm dng" onClick={() => clear(x)}>{tx('إلغاء')}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {edit && (
        <Modal
          wide t={`${title}: ${edit.p.title}`} x={() => setEdit(null)}
          foot={<><button type="button" className="btn" onClick={() => setEdit(null)}>{tx('إلغاء')}</button><button type="button" className="btn p" disabled={busy} onClick={save}>{busy ? '...' : tx('حفظ')}</button></>}
        >
          {children({ v: edit.v, set: (k, val) => setEdit((e) => ({ ...e, v: { ...e.v, [k]: val } })), setAll: (v) => setEdit((e) => ({ ...e, v })), product: edit.p, products: p.rows, cur })}
        </Modal>
      )}
    </>
  );
}

/* ====================== Cross Selling ====================== */
export function CrossScreen() {
  const tx = useT();
  return (
    <>
      <ConfigForm
        section="cross" title="Cross Selling" desc={tx('اقترح منتجات مكمّلة للعميل في صفحة المنتج والسلة. اختر المنتجات المقترحة لكل منتج بالأسفل.')}
        fields={[
          { k: 'show_on_product', l: tx('صفحة المنتج'), type: 'toggle', text: tx('إظهار «كمّل طلبك» في صفحة المنتج') },
          { k: 'show_in_cart', l: tx('السلة'), type: 'toggle', text: tx('إظهار الاقتراحات في السلة') },
          { k: 'title', l: tx('عنوان القسم') },
          { k: 'max_items', l: tx('أقصى عدد اقتراحات'), type: 'number', min: 1, max: 8 },
        ]}
      />
      <div style={{ height: 18 }} />
      <ProductRules
        title={tx('المنتجات المقترحة لكل منتج')} cols={tx('المقترحات')} emptyIcon="🔗"
        hasRule={(x) => Array.isArray(x.cross_sell) && x.cross_sell.length > 0}
        summary={(x, p) => <span>{x.cross_sell.map((id) => (p.byId[String(id)] || {}).title).filter(Boolean).join(tx('، ')) || tx('{1} منتج', [x.cross_sell.length])}</span>}
        initial={(x) => ({ ids: (x.cross_sell || []).map(String) })}
        build={(v) => ({ cross_sell: v ? v.ids : [] })}
        validate={(v) => (v.ids.length ? '' : tx('اختر منتجاً واحداً على الأقل أو اضغط إلغاء'))}
      >
        {({ v, set, product, products }) => (
          <Field l={tx('المنتجات المقترحة (حتى 12)')}><MultiProductPick products={products} value={v.ids} onChange={(ids) => set('ids', ids)} exclude={[String(product.id)]} /></Field>
        )}
      </ProductRules>
    </>
  );
}

/* ====================== Order Bump ====================== */
export function BumpScreen() {
  const tx = useT();
  return (
    <ProductRules
      title={tx('عرض قبل التأكيد (Order Bump)')} cols={tx('العرض')} emptyIcon="🎁"
      desc={tx('يظهر للعميل قبل زر الطلب: «أضف هذا المنتج بخصم». يظهر فقط لو المنتج المقترح بدون خيارات (مقاس/لون).')}
      hasRule={(x) => !!(x.upsell && x.upsell.product_id)}
      summary={(x, p) => <span>{(p.byId[String(x.upsell.product_id)] || {}).title || tx('منتج محذوف')} <Badge c="var(--b)">{tx('خصم')} {Number(x.upsell.percent) || 0}%</Badge></span>}
      initial={(x) => ({ product_id: '', percent: 10, text: '', ...(x.upsell && typeof x.upsell === 'object' ? x.upsell : {}) })}
      build={(v) => ({ upsell: v && v.product_id ? { product_id: String(v.product_id), percent: Math.min(90, Math.max(0, asNumber(v.percent))), text: String(v.text || '').trim().slice(0, 120) } : {} })}
      validate={(v) => (v.product_id ? '' : tx('اختر المنتج المقترح'))}
    >
      {({ v, set, product, products, cur }) => {
        const pool = products.filter((x) => String(x.id) !== String(product.id) && (x.status || 'active') === 'active' && !(Array.isArray(x.variants) && x.variants.length));
        const t = products.find((x) => String(x.id) === String(v.product_id));
        const price = t ? Math.round((Number(t.price) || 0) * (1 - (asNumber(v.percent) / 100))) : 0;
        return (
          <div className="fgrid">
            <Field l={tx('المنتج المقترح')} full><ProductSelect products={pool} value={v.product_id} onChange={(id) => set('product_id', id)} placeholder={tx('اختر منتجاً بدون خيارات')} /></Field>
            <Field l={tx('نسبة الخصم %')}><input className="in num" type="number" min="0" max="90" value={v.percent} onChange={(e) => set('percent', e.target.value)} /></Field>
            <Field l={tx('نص العرض (اختياري)')}><input className="in" maxLength={120} placeholder={tx('أضف الكابل بخصم خاص!')} value={v.text} onChange={(e) => set('text', e.target.value)} /></Field>
            {t && <div className="pv" style={{ gridColumn: '1/-1' }}><b>{tx('معاينة')}</b><span>{v.text || tx('أضف {1}', [t.title])} — <b>{money(price, cur)}</b> <s className="mut">{money(t.price, cur)}</s></span></div>}
          </div>
        );
      }}
    </ProductRules>
  );
}

/* ====================== عروض الكمية ====================== */
export function OffersScreen() {
  const tx = useT();
  return (
    <ProductRules
      title={tx('عروض الكمية (اشترِ أكثر ووفّر)')} cols={tx('العروض')} emptyIcon="📦"
      desc={tx('مثال: اشترِ 2 بخصم 10%، أو 3 بسعر 500 للقطعة. العميل يرى التوفير في صفحة المنتج، والسيرفر هو من يحسب السعر النهائي.')}
      hasRule={(x) => Array.isArray(x.offers) && x.offers.length > 0}
      summary={(x) => <span>{x.offers.map((o) => `${o.qty}+ ${o.percent ? `${o.percent}%` : tx('{1} للقطعة', [o.total])}`).join(' · ')}</span>}
      initial={(x) => ({ rows: (Array.isArray(x.offers) && x.offers.length ? x.offers : [{ qty: 2, percent: 10 }]).map((o) => ({ qty: o.qty, kind: o.total ? 'total' : 'percent', value: o.total || o.percent || '', label: o.label || '' })) })}
      build={(v) => ({
        offers: v ? v.rows.filter((r) => asNumber(r.qty) >= 2 && asNumber(r.value) > 0).sort((a, b) => a.qty - b.qty)
          .map((r) => ({ qty: Math.floor(asNumber(r.qty)), [r.kind]: asNumber(r.value), label: String(r.label || '').trim().slice(0, 40) })) : [],
      })}
      validate={(v) => {
        const rs = v.rows.filter((r) => r.qty !== '' || r.value !== '');
        if (!rs.length) return tx('أضف عرضاً واحداً على الأقل أو اضغط إلغاء');
        const seen = new Set();
        for (const r of rs) {
          const q = asNumber(r.qty); const val = asNumber(r.value);
          if (q < 2 || !Number.isInteger(q)) return tx('الكمية لازم تكون رقماً صحيحاً 2 أو أكثر');
          if (seen.has(q)) return tx('لا تكرر نفس الكمية');
          seen.add(q);
          if (!(val > 0)) return tx('اكتب قيمة العرض');
          if (r.kind === 'percent' && val > 90) return tx('نسبة الخصم لا تزيد عن 90%');
        }
        return '';
      }}
    >
      {({ v, set, product, cur }) => {
        const rows = v.rows;
        const upd = (i, k, val) => set('rows', rows.map((r, j) => (j === i ? { ...r, [k]: val } : r)));
        const prev = [2, 3, 5].map((q) => {
          const offers = rows.filter((r) => asNumber(r.value) > 0).map((r) => ({ qty: asNumber(r.qty), [r.kind]: asNumber(r.value) }));
          const o = applyOffer(Number(product.price) || 0, q, offers);
          return [q, o];
        });
        return (
          <>
            {rows.map((r, i) => (
              <div className="row" key={i} style={{ alignItems: 'flex-end' }}>
                <Field l={tx('من كمية')}><input className="in num" type="number" min="2" style={{ width: 90 }} value={r.qty} onChange={(e) => upd(i, 'qty', e.target.value)} /></Field>
                <Field l={tx('النوع')}>
                  <select className="in" value={r.kind} onChange={(e) => upd(i, 'kind', e.target.value)}>
                    <option value="percent">{tx('خصم %')}</option><option value="total">{tx('سعر القطعة')}</option>
                  </select>
                </Field>
                <Field l={r.kind === 'percent' ? tx('النسبة %') : tx('سعر القطعة ({1})', [cur])}><input className="in num" type="number" min="0" style={{ width: 110 }} value={r.value} onChange={(e) => upd(i, 'value', e.target.value)} /></Field>
                <Field l={tx('شارة (اختياري)')}><input className="in" maxLength={40} placeholder={tx('الأكثر توفيراً')} value={r.label} onChange={(e) => upd(i, 'label', e.target.value)} /></Field>
                <button type="button" className="btn sm dng" onClick={() => set('rows', rows.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            <button type="button" className="btn sm" onClick={() => set('rows', [...rows, { qty: '', kind: 'percent', value: '', label: '' }])}>{tx('+ عرض')}</button>
            <div className="pv" style={{ marginTop: 12 }}>
              <b>{tx('معاينة (سعر المنتج {1})', [money(product.price, cur)])}</b>
              {prev.map(([q, o]) => <span key={q}>{tx('{1} قطع =', [q])} <b>{money(o.total, cur)}</b>{o.saved > 0 && <Badge c="#16a34a">{tx('وفّر {1}', [money(o.saved, cur)])}</Badge>}</span>)}
            </div>
          </>
        );
      }}
    </ProductRules>
  );
}

/* ====================== الكوبونات ====================== */
const KIND = { percent: 'نسبة %', fixed: 'مبلغ ثابت', free_ship: 'شحن مجاني' };

export function CouponsScreen() {
  const tx = useT();
  const { cur } = useDash();
  const state = (r) => {
    const now = Date.now();
    if (r.enabled === false) return [tx('موقوف'), '#718096'];
    if (r.ends_at && new Date(r.ends_at).getTime() < now) return [tx('منتهي'), '#dc2626'];
    if (r.starts_at && new Date(r.starts_at).getTime() > now) return [tx('لم يبدأ'), '#d97706'];
    if (r.max_uses && r.uses >= r.max_uses) return [tx('استُنفد'), '#dc2626'];
    return [tx('ساري'), '#16a34a'];
  };
  return (
    <Crud
      table="store_coupons" noun={tx('كوبون')} title={tx('الكوبونات')} toggleKey="enabled"
      desc={tx('أكواد خصم يكتبها العميل في صفحة الطلب. الاستخدام يُحسب ويُحدَّث تلقائياً من السيرفر.')}
      search={(r) => r.code}
      defaults={{ kind: 'percent', value: 10, min_order: 0, enabled: true }}
      columns={[
        { l: tx('الكود'), render: (r) => <b className="num" dir="ltr">{r.code}</b> },
        { l: tx('الخصم'), render: (r) => (r.kind === 'free_ship' ? tx('شحن مجاني') : r.kind === 'percent' ? `${r.value}%` : money(r.value, cur)) },
        { l: tx('حد أدنى'), render: (r) => (Number(r.min_order) ? money(r.min_order, cur) : '—') },
        { l: tx('شروط'), render: (r) => (r.first_order_only || (r.governorates || []).length ? <small>{r.first_order_only ? tx('طلب أول ') : ''}{(r.governorates || []).length ? tx('· {1} محافظة', [r.governorates.length]) : ''}</small> : '—') },
        { l: tx('الاستخدام'), render: (r) => <span className="num">{r.uses || 0}{r.max_uses ? ` / ${r.max_uses}` : ''}</span> },
        { l: tx('الحالة'), render: (r) => { const [t, c] = state(r); return <Badge c={c}>{t}</Badge>; } },
      ]}
      fields={[
        { k: 'code', l: tx('كود الخصم'), type: 'ltr', upper: true, ph: 'RAMADAN10', hint: tx('حروف إنجليزية وأرقام فقط') },
        { k: 'kind', l: tx('نوع الخصم'), type: 'select', options: Object.entries(KIND) },
        { k: 'value', l: tx('قيمة الخصم'), type: 'number', min: 0, showIf: (d) => d.kind !== 'free_ship', hint: tx('نسبة % أو مبلغ بالجنيه حسب النوع') },
        { k: 'min_order', l: tx('الحد الأدنى للطلب'), type: 'number', min: 0 },
        { k: 'max_uses', l: tx('أقصى عدد استخدامات (فارغ = بلا حد)'), type: 'number', min: 1 },
        { k: 'first_order_only', l: tx('شرط العميل'), type: 'toggle', text: tx('للطلب الأول فقط (العميل الجديد)'), hint: tx('بيتم التحقق منه برقم الموبايل لحظة تأكيد الطلب') },
        { k: 'governorates', l: tx('المحافظات المسموحة'), type: 'govs' },
        { k: 'starts_at', l: tx('يبدأ في'), type: 'datetime' },
        { k: 'ends_at', l: tx('ينتهي في'), type: 'datetime' },
      ]}
      validate={(e) => {
        if (!/^[A-Z0-9_-]{3,20}$/.test(String(e.code || '').trim().toUpperCase())) return tx('الكود من 3 إلى 20 حرفاً إنجليزياً أو رقماً');
        if (e.kind !== 'free_ship') {
          const v = Number(e.value);
          if (!(v > 0)) return tx('اكتب قيمة الخصم');
          if (e.kind === 'percent' && v > 100) return tx('النسبة لا تزيد عن 100%');
        }
        if (e.starts_at && e.ends_at && new Date(e.ends_at) <= new Date(e.starts_at)) return tx('تاريخ الانتهاء لازم يكون بعد البداية');
        return '';
      }}
      transform={(e) => ({
        ...e, code: String(e.code).trim().toUpperCase(), value: e.kind === 'free_ship' ? 0 : Number(e.value), min_order: Number(e.min_order) || 0,
        max_uses: e.max_uses === '' || e.max_uses == null ? null : Math.floor(Number(e.max_uses)), starts_at: e.starts_at || null, ends_at: e.ends_at || null,
        ...(e.first_order_only || 'first_order_only' in e ? { first_order_only: !!e.first_order_only } : {}),
        ...((Array.isArray(e.governorates) && e.governorates.length) || 'governorates' in e ? { governorates: Array.isArray(e.governorates) && e.governorates.length ? e.governorates : null } : {}),
      })}
    />
  );
}

/* ====================== إعادة الاستهداف ====================== */
export function RetargetScreen() {
  const tx = useT();
  return (
    <ConfigForm
      section="retarget" title={tx('إعادة الاستهداف')} desc={tx('رسائل تعيد العملاء الذين زاروا متجرك أو تركوا طلبهم. رسالة الواتساب تُرسل يدوياً من «الطلبات المفقودة».')}
      fields={[
        { k: 'welcome_back', l: tx('ترحيب بالعائدين'), type: 'toggle', text: tx('إظهار رسالة ترحيب لمن زار المتجر من قبل') },
        { k: 'welcome_text', l: tx('نص الترحيب'), full: true },
        { k: 'cart_reminder', l: tx('تذكير السلة'), type: 'toggle', text: tx('إظهار «لديك طلب غير مكتمل» للعميل العائد') },
        { k: 'coupon_code', l: tx('كود خصم للمتروكين (اختياري)'), type: 'ltr', upper: true, hint: tx('يُضاف لرسالة الواتساب. أنشئه أولاً في «الكوبونات»') },
        { k: 'abandoned_msg', l: tx('رسالة واتساب للطلبات المفقودة'), type: 'textarea', rows: 4, hint: tx('المتغيرات: {name} {store} {coupon_line} {link}') },
      ]}
      preview={(d) => (
        <div className="pv">
          <b>{tx('معاينة رسالة الواتساب')}</b>
          <div className="wabub" style={{ whiteSpace: 'pre-wrap' }}>{fillTemplate(d.abandoned_msg, { name: tx('أحمد'), store: tx('متجري'), link: 'https://…', coupon_line: d.coupon_code ? tx(' واستخدم كود {1} لخصم إضافي', [d.coupon_code]) : '' })}</div>
        </div>
      )}
    />
  );
}

/* ====================== واتساب ====================== */
const TPL = [
  ['confirm', 'تأكيد الطلب', '{name} {order_no} {store} {total}'],
  ['shipped', 'تم الشحن', '{name} {order_no} {store} {tracking}'],
  ['abandoned', 'طلب مفقود', '{name} {store} {coupon_line}'],
  ['promo', 'عرض ترويجي', '{name} {store} {link}'],
  ['review', 'طلب تقييم', '{name} {store} {link}'],
];

function WaLog() {
  const tx = useT();
  const t = useTable('store_wa_log', { order: 'created_at', limit: 200 });
  return (
    <div className="card tw">
      {t.loading ? <div className="c"><Spin /></div> : t.rows.length === 0 ? <Empty icon="💬" t={tx('لا توجد رسائل مسجلة')} d={tx('تظهر هنا الرسائل التي تفتحها من الطلبات والطلبات المفقودة')} /> : (
        <table className="tbl">
          <thead><tr><th>{tx('الرقم')}</th><th>{tx('القالب')}</th><th>{tx('الوقت')}</th></tr></thead>
          <tbody>{t.rows.map((r) => <tr key={r.id}><td className="num" dir="ltr" style={{ textAlign: 'start' }}>{r.phone}</td><td>{tx((TPL.find((x) => x[0] === r.template) || [])[1] || r.template)}</td><td>{fdate(r.created_at)}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

function WaTemplates() {
  const tx = useT();
  const wa = useWa();
  const s = useSection('wa_templates');
  return (
    <>
      <div className="row"><SaveBtn s={s} /></div>
      <div style={{ display: 'grid', gap: 14 }}>
        {TPL.map(([k, name, vars]) => (
          <div className="card" key={k}>
            <b>{tx(name)}</b>
            <small className="mut num" dir="ltr" style={{ display: 'block', margin: '4px 0 8px', textAlign: 'start' }}>{vars}</small>
            <textarea className="in ta" rows={3} value={s.draft[k] ?? ''} onChange={(e) => s.set(k, e.target.value)} />
            <div className="wabub" style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{fillTemplate(s.draft[k], wa.vars({ name: tx('أحمد علي'), order_no: 1024, total: 350, tracking: 'BST123' }))}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function WaScreen() {
  const tx = useT();
  const [tab, setTab] = useState('tpl');
  return (
    <>
      <PageHead title="WhatsApp Marketing" sub={tx('رسائل واتساب حقيقية تُفتح بنقرة')} />
      <p className="mut dsc">{tx('الرسائل تُفتح في واتساب بنص جاهز من القوالب، وتُسجَّل هنا. لا يوجد إرسال تلقائي (لحماية رقمك من الحظر).')}</p>
      <Tabs value={tab} onChange={setTab} tabs={[['tpl', tx('قوالب الرسائل')], ['btn', tx('زر واتساب في المتجر')], ['log', tx('سجل الرسائل')]]} />
      <div style={{ marginTop: 14 }}>
        {tab === 'tpl' && <WaTemplates />}
        {tab === 'log' && <WaLog />}
        {tab === 'btn' && <WaButton />}
      </div>
    </>
  );
}

function WaButton() {
  const tx = useT();
  const { cfg, say } = useDash();
  const s = useSection('whatsapp');
  const validate = () => (s.draft.enabled && !String(cfg.contact?.whatsapp || '').replace(/\D/g, '') ? tx('اكتب رقم واتساب المتجر أولاً من الإعدادات ← بيانات التواصل') : '');
  return (
    <div className="card">
      <div className="row"><SaveBtn s={s} validate={validate} /></div>
      <div className="fgrid">
        <Field l={tx('الزر العائم')} full><div className="tgrow"><Tog on={!!s.draft.enabled} set={(v) => s.set('enabled', v)} /><span>{tx('إظهار زر واتساب العائم في المتجر')}</span></div></Field>
        <Field l={tx('في صفحة المنتج')} full><div className="tgrow"><Tog on={!!s.draft.show_on_product} set={(v) => s.set('show_on_product', v)} /><span>{tx('زر «اسأل عن المنتج» في صفحة المنتج')}</span></div></Field>
        <Field l={tx('رسالة افتتاحية')} full><textarea className="in ta" rows={2} value={s.draft.message || ''} onChange={(e) => s.set('message', e.target.value)} /></Field>
      </div>
      <small className="hint">{tx('رقم واتساب الحالي:')} <b className="num" dir="ltr">{cfg.contact?.whatsapp || tx('غير مضبوط')}</b></small>
    </div>
  );
}

/* ====================== توثيق الطلبات (Verify) + الحماية ====================== */
export function VerifyScreen() {
  const tx = useT();
  const [tab, setTab] = useState('verify');
  return (
    <>
      <PageHead title={tx('توثيق الطلبات (سبايك Verify)')} sub={tx('✦ حماية من الطلبات الوهمية')} />
      <Tabs value={tab} onChange={setTab} tabs={[['verify', tx('تأكيد بالواتساب')], ['protect', tx('قواعد الحماية')]]} />
      <div style={{ marginTop: 14 }}>
        {tab === 'verify' ? <VerifyForm /> : <ProtectForm />}
      </div>
    </>
  );
}

function VerifyForm() {
  const tx = useT();
  const s = useSection('verify');
  return (
    <div className="card">
      <div className="row"><SaveBtn s={s} validate={(d) => (Number(d.threshold) < 1 || Number(d.threshold) > 100 ? tx('حد الخطورة من 1 إلى 100') : '')} /></div>
      <div className="fgrid">
        <Field l={tx('تمييز الطلبات المشبوهة')} full><div className="tgrow"><Tog on={!!s.draft.flag_risk} set={(v) => s.set('flag_risk', v)} /><span>{tx('وسم الطلب بدرجة خطورة وإظهار زر «وثّق بالواتساب»')}</span></div></Field>
        <Field l={tx('حد الخطورة (1-100)')} hint={tx('الطلب الذي تتجاوز درجته هذا الحد يُوسم «يحتاج توثيق»')}><input className="in num" type="number" min="1" max="100" value={s.draft.threshold ?? ''} onChange={(e) => s.set('threshold', Number(e.target.value))} /></Field>
        <Field l={tx('رسالة التوثيق')} full hint={tx('المتغيرات: {name} {order_no} {store}')}><textarea className="in ta" rows={3} value={s.draft.message || ''} onChange={(e) => s.set('message', e.target.value)} /></Field>
      </div>
      <div className="pv"><b>{tx('كيف يعمل؟')}</b><span>{tx('تُحسب درجة خطورة لكل طلب (تكرار رقم، قيمة عالية، رقم غير منطقي...). من «كل الطلبات» تفتح رسالة التوثيق على الواتساب بنقرة وتغيّر الحالة بعد رد العميل.')}</span></div>
    </div>
  );
}

function ProtectForm() {
  const tx = useT();
  const s = useSection('protection');
  const num = (k, l, hint, min = 0, max = 100000) => (
    <Field l={l} hint={hint}><input className="in num" type="number" min={min} max={max} value={s.draft[k] ?? ''} onChange={(e) => s.set(k, e.target.value === '' ? '' : Number(e.target.value))} /></Field>
  );
  return (
    <div className="card">
      <div className="row"><SaveBtn s={s} /></div>
      <div className="fgrid">
        <Field l={tx('رقم الهاتف')} full><div className="tgrow"><Tog on={s.draft.validate_phone !== false} set={(v) => s.set('validate_phone', v)} /><span>{tx('رفض الأرقام غير المصرية الصحيحة')}</span></div></Field>
        {num('block_duplicate_hours', tx('منع تكرار الطلب (ساعات)'), tx('0 = بدون منع. نفس الرقم لا يطلب نفس المنتج خلال هذه المدة'), 0, 168)}
        {num('max_orders_per_phone_day', tx('أقصى طلبات للرقم يومياً'), tx('0 = بدون حد'), 0, 50)}
        {num('min_fill_seconds', tx('أقل وقت لملء النموذج (ثواني)'), tx('يرفض الروبوتات التي تملأ فوراً'), 0, 30)}
        {num('flag_high_value', tx('وسم الطلب مرتفع القيمة عند'), tx('طلب بقيمة أعلى يُوسم للمراجعة. 0 = إيقاف'), 0, 1000000)}
      </div>
    </div>
  );
}

/* ====================== Google Merchant ====================== */
export function MerchantScreen() {
  const tx = useT();
  const { storeUrl, slug } = useDash();
  const prods = useProducts();
  const active = prods.rows.filter((p) => (p.status || 'active') === 'active');
  const ok = (p) => p.title && Number(p.price) > 0 && Array.isArray(p.images) && p.images.length > 0;
  const bad = active.filter((p) => !ok(p));
  const origin = storeUrl ? storeUrl.replace(/\/shop\/.*$/, '') : '';
  const feed = slug && origin ? `${origin}/api/feed/${slug}` : '';
  return (
    <>
      <PageHead title="Google Merchant" sub={tx('ظهور منتجاتك في جوجل شوبنج')} />
      <div className="card">
        <h3>{tx('🔗 رابط الـ Feed')}</h3>
        <LinkBox url={feed} />
        <ol className="steps" style={{ marginTop: 14 }}>
          <li><span>{tx('ادخل على merchants.google.com وأنشئ حساباً وتحقق من دومين متجرك.')}</span></li>
          <li><span>{tx('من Products ← Feeds اختر «Scheduled fetch» والصق الرابط أعلاه بصيغة CSV.')}</span></li>
          <li><span>{tx('اضبط «العلامة التجارية» و«تصنيف جوجل» من شاشة Product Feed.')}</span></li>
        </ol>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{tx('✅ جاهزية المنتجات')}</h3>
        {prods.loading ? <Spin /> : (
          <>
            <p><b>{active.length - bad.length}</b> {tx('من')} <b>{active.length}</b> {tx('منتج مكتمل البيانات (عنوان + سعر + صورة).')}</p>
            {bad.length > 0 && <ul>{bad.slice(0, 20).map((p) => <li key={p.id}>{p.title || tx('بدون عنوان')} — {!p.images?.length ? tx('ينقصه صورة ') : ''}{!(Number(p.price) > 0) ? tx('ينقصه سعر') : ''}</li>)}</ul>}
          </>
        )}
        <small className="hint">{tx('لا نضمن قبول جوجل للمنتجات؛ القبول يخضع لسياساتها ومراجعتها.')}</small>
      </div>
    </>
  );
}

/* ====================== Sales Popup ====================== */
export function PopupScreen() {
  const tx = useT();
  return (
    <ConfigForm
      section="popup" title="Sales Popup" desc={tx('إشعارات صغيرة تُظهر مشتريات حقيقية حديثة من متجرك لزيادة الثقة. تُبنى من طلباتك الفعلية فقط.')}
      fields={[
        { k: 'enabled', l: tx('التفعيل'), type: 'toggle', text: tx('إظهار إشعارات الشراء للزوار') },
        { k: 'position', l: tx('المكان'), type: 'select', options: [['bottom-start', tx('أسفل اليمين')], ['bottom-end', tx('أسفل اليسار')]] },
        { k: 'delay', l: tx('أول ظهور بعد (ثانية)'), type: 'number', min: 1, max: 120 },
        { k: 'interval', l: tx('الفاصل بين الإشعارات (ثانية)'), type: 'number', min: 5, max: 300 },
        { k: 'max_per_visit', l: tx('أقصى عدد في الزيارة'), type: 'number', min: 1, max: 20 },
        { k: 'text', l: tx('نص الإشعار'), full: true, hint: tx('المتغيرات: {name} {gov} {product} {ago}') },
      ]}
      preview={(d) => (
        <div className="pv"><b>{tx('معاينة')}</b><div className="wabub">{fillTemplate(d.text, { name: tx('محمد'), gov: tx('القاهرة'), product: tx('منتج تجريبي'), ago: tx('12 دقيقة') })}</div></div>
      )}
      validate={(d) => (d.enabled && !String(d.text || '').trim() ? tx('اكتب نص الإشعار') : '')}
    />
  );
}

/* ====================== الحد الأدنى للشحن المجاني ====================== */
export function FreeShipScreen() {
  const tx = useT();
  const { cur } = useDash();
  return (
    <ConfigForm
      section="shipping" title={tx('الحد الأدنى للشحن المجاني')} desc={tx('الشحن يصبح مجانياً عندما يتجاوز إجمالي الطلب هذا المبلغ، ويظهر للعميل شريط تقدم يشجعه على زيادة طلبه.')}
      fields={[
        { k: 'free_over', l: tx('شحن مجاني فوق ({1})', [cur]), type: 'number', min: 0, hint: tx('0 = إيقاف الشحن المجاني') },
        { k: 'show_progress', l: tx('شريط التقدم'), type: 'toggle', text: tx('إظهار «باقي X للشحن المجاني» في السلة والطلب') },
      ]}
      preview={(d) => {
        const lim = Number(d.free_over) || 0;
        return (
          <div className="pv">
            <b>{tx('معاينة')}</b>
            {lim > 0 ? (
              <>
                <span>{tx('باقي')} <b>{money(Math.round(lim * 0.4), cur)}</b> {tx('للحصول على شحن مجاني 🚚')}</span>
                <div style={{ height: 8, borderRadius: 8, background: 'var(--ln, #e2e8f0)' }}><div style={{ width: '60%', height: '100%', borderRadius: 8, background: 'var(--b)' }} /></div>
              </>
            ) : <span className="mut">{tx('الشحن المجاني متوقف')}</span>}
          </div>
        );
      }}
    />
  );
}

/* ====================== Downsell ====================== */
export function DownsellScreen() {
  const tx = useT();
  return (
    <ConfigForm
      section="downsell" title="Downsell" desc={tx('عندما يهم العميل بالمغادرة تظهر له نافذة بكود خصم لإنقاذ الطلب. أنشئ الكود أولاً في «الكوبونات».')}
      fields={[
        { k: 'enabled', l: tx('التفعيل'), type: 'toggle', text: tx('إظهار نافذة الخصم قبل المغادرة') },
        { k: 'trigger', l: tx('متى تظهر؟'), type: 'select', options: [['exit', tx('عند محاولة المغادرة / زر الرجوع')], ['time', tx('بعد وقت في صفحة الطلب')]] },
        { k: 'delay_seconds', l: tx('بعد كم ثانية'), type: 'number', min: 5, max: 300, showIf: (d) => d.trigger === 'time' },
        { k: 'coupon_code', l: tx('كود الخصم'), type: 'ltr', upper: true },
        { k: 'title', l: tx('العنوان'), full: true },
        { k: 'body', l: tx('النص'), type: 'textarea', rows: 3 },
      ]}
      validate={(d) => (d.enabled && !String(d.coupon_code || '').trim() ? tx('اكتب كود الخصم أو أوقف الميزة') : '')}
      preview={(d) => (
        <div className="pv" style={{ textAlign: 'center' }}>
          <b>{d.title}</b><p style={{ margin: 0 }}>{d.body}</p>
          {d.coupon_code && <span className="btn p num" dir="ltr">{d.coupon_code}</span>}
        </div>
      )}
    />
  );
}

/* ====================== عدّاد الندرة ====================== */
export function ScarcityScreen() {
  const tx = useT();
  return (
    <ConfigForm
      section="scarcity" title={tx('عدّاد الندرة')} desc={tx('يظهر «باقي X قطع» عندما يقل المخزون الفعلي للمنتج عن الحد. يعمل فقط للمنتجات التي فعّلت لها تتبع المخزون.')}
      fields={[
        { k: 'enabled', l: tx('التفعيل'), type: 'toggle', text: tx('إظهار عدّاد المخزون المتبقي') },
        { k: 'threshold', l: tx('يظهر عندما يتبقى أقل من'), type: 'number', min: 1, max: 100, hint: tx('سيبه فاضي والسطر مش هيظهر خالص — مفيش رقم افتراضي') },
        { k: 'text', l: tx('النص'), full: true, hint: tx('استخدم {n} لعدد القطع المتبقية') },
      ]}
      validate={(d) => (d.enabled && !String(d.text || '').includes('{n}') ? tx('النص لازم يحتوي على {n}') : '')}
      preview={(d) => (
        <div className="pv"><b>{tx('معاينة')}</b>{Number(d.threshold) > 0 ? <Badge c="#dc2626">🔥 {fillTemplate(d.text, { n: Math.max(1, Number(d.threshold) - 1) })}</Badge> : <span className="mut">{tx('مفيش حد — السطر مش بيظهر')}</span>}</div>
      )}
    />
  );
}
