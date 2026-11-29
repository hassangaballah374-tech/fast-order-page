'use client';
import { useT } from '../../I18n';
import React, { useMemo, useState } from 'react';
import { useDash, PageHead, Empty, Spin, Field, Tog, Stat, CopyBtn } from '../ui';
import { useTable } from '../hooks';
import { useRange, RangeBar } from '../shared';
import { slugify, money, dayKey } from '../../../lib/storeKit';
import { VARIANT_IDS, cleanVariants, verdict } from '../../../lib/abKit';
import { supabase } from '../../../lib/supabase';

const sum = (a) => a.reduce((x, y) => x + y, 0);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
const uid6 = () => Math.random().toString(36).slice(2, 6);
const L = (i) => VARIANT_IDS[i].toUpperCase();

function Results({ test, pages, cur }) {
  const tx = useT();
  const { uid, say } = useDash();
  const r = useRange('30');
  const st = useTable('store_ab_stats', { order: 'day', asc: true, limit: 5000, filter: { test_id: test.id } });
  const vs = Array.isArray(test.variants) ? test.variants : [];
  const rows = useMemo(() => {
    const fromKey = r.from ? dayKey(r.from) : '';
    const toKey = r.to ? dayKey(r.to) : '';
    const by = {};
    st.rows.forEach((x) => {
      const d = String(x.day).slice(0, 10);
      if ((fromKey && d < fromKey) || (toKey && d > toKey)) return;
      const o = by[x.variant] || (by[x.variant] = { views: 0, orders: 0, revenue: 0 });
      o.views += Number(x.views) || 0; o.orders += Number(x.orders) || 0; o.revenue += Number(x.revenue) || 0;
    });
    return vs.map((v, i) => ({ v, i, ...(by[v.id] || { views: 0, orders: 0, revenue: 0 }) }));
  }, [st.rows, r.key, r.from, r.to, test.variants]);
  const vd = verdict(rows.map((x) => ({ id: x.v.id, views: x.views, orders: x.orders })));
  const pageName = (slug) => pages.find((p) => p.slug === slug)?.name || slug;

  const reset = async () => {
    if (!window.confirm(tx('مسح كل إحصائيات الاختبار ده والبدء من جديد؟'))) return;
    const { error } = await supabase.from('store_ab_stats').delete().eq('store_id', uid).eq('test_id', test.id);
    if (error) { say(error.message); return; }
    say(tx('تم مسح الإحصائيات')); st.reload();
  };

  if (st.loading) return <Spin />;
  return (
    <div className="card">
      <RangeBar r={r} custom />
      <div className="grid3 kpis" style={{ marginTop: 10 }}>
        <Stat label={tx('إجمالي الزيارات')} value={sum(rows.map((x) => x.views))} />
        <Stat label={tx('إجمالي الطلبات')} value={sum(rows.map((x) => x.orders))} />
        <Stat label={tx('إجمالي الإيراد')} value={money(sum(rows.map((x) => x.revenue)), cur)} />
      </div>
      <div className="tw" style={{ marginTop: 10 }}>
        <table className="tbl">
          <thead><tr><th>{tx('النسخة')}</th><th>{tx('الصفحة')}</th><th>{tx('زيارات')}</th><th>{tx('طلبات')}</th><th>{tx('التحويل')}</th><th>{tx('الإيراد')}</th><th>{tx('إيراد/زيارة')}</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.v.id}>
                <td><b>{L(x.i)}</b>{vd.leader === x.v.id && x.views > 0 ? <span title={vd.note}> {vd.sure ? '🏆' : '⬆️'}</span> : null}</td>
                <td>{pageName(x.v.page)}</td>
                <td className="num">{x.views}</td>
                <td className="num">{x.orders}</td>
                <td className="num"><b>{pct(x.orders, x.views)}%</b></td>
                <td className="num">{money(x.revenue, cur)}</td>
                <td className="num">{x.views ? money(x.revenue / x.views, cur) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pv" style={{ marginTop: 10 }}>
        <b>{vd.sure ? tx('🏆 الفائز: النسخة {1}', [vd.leader.toUpperCase()]) : vd.leader ? tx('⬆️ الأعلى حالياً: النسخة {1}', [vd.leader.toUpperCase()]) : tx('لسه بدري')}</b>
        <span>{tx('{1}. التحويل = الطلبات ÷ الزيارات، والزيارة بتتحسب مع كل فتح للرابط (مش زائر فريد).', [vd.note])}</span>
      </div>
      <div className="row" style={{ marginTop: 10 }}><button type="button" className="btn sm dng" onClick={reset}>{tx('مسح الإحصائيات')}</button></div>
    </div>
  );
}

function Editor({ test, pages, onSave, onBack }) {
  const tx = useT();
  const [name, setName] = useState(test.name || '');
  const [slug, setSlug] = useState(test.slug || '');
  const [enabled, setEnabled] = useState(test.enabled !== false);
  const [vs, setVs] = useState(() => (Array.isArray(test.variants) && test.variants.length ? test.variants : [{ page: '', weight: 50 }, { page: '', weight: 50 }]).map((v) => ({ page: v.page || '', weight: v.weight || 50 })));
  const [busy, setBusy] = useState(false);
  const { say, storeUrl } = useDash();
  const set = (i, k, v) => setVs(vs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const total = sum(vs.map((v) => Number(v.weight) || 0));
  const link = `${storeUrl}/ab/${slug || '...'}`;

  const save = async () => {
    const clean = cleanVariants(vs);
    if (!name.trim()) { say(tx('اكتب اسم الاختبار')); return; }
    if (clean.length < 2 || clean.some((v) => !v.page)) { say(tx('اختار صفحة هبوط لكل نسخة (نسختين على الأقل)')); return; }
    if (new Set(clean.map((v) => v.page)).size !== clean.length) { say(tx('كل نسخة لازم تكون صفحة مختلفة')); return; }
    if (slug.length < 2) { say(tx('اكتب رابط إنجليزي للاختبار')); return; }
    setBusy(true);
    await onSave({ name: name.trim(), slug, enabled, variants: clean });
    setBusy(false);
  };

  return (
    <>
      <PageHead title={test.id ? tx('تعديل: {1}', [test.name]) : tx('اختبار جديد')} sub={tx('وزّع الزوار على صفحات هبوط مختلفة وشوف أيهم بيبيع أكتر')}>
        <button type="button" className="btn" onClick={onBack}>{tx('← رجوع')}</button>
        <button type="button" className="btn p" disabled={busy} onClick={save}>{busy ? '...' : tx('حفظ الاختبار')}</button>
      </PageHead>
      <div className="card">
        <div className="fgrid">
          <Field l={tx('اسم الاختبار')}><input className="in" value={name} onChange={(e) => setName(e.target.value)} placeholder={tx('مثال: عنوان الخصم vs عنوان الجودة')} /></Field>
          <Field l={tx('رابط الاختبار (إنجليزي)')}><input className="in num" dir="ltr" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} /></Field>
          <Field l={tx('التفعيل')} full><div className="tgrow"><Tog on={enabled} set={setEnabled} /><span>{tx('الاختبار شغّال')}</span></div></Field>
        </div>
        <div className="row" style={{ gap: 8 }}><input className="in num" dir="ltr" readOnly value={link} onFocus={(e) => e.target.select()} /><CopyBtn text={link} label={tx('نسخ الرابط')} /></div>
        <small className="hint">{tx('ده الرابط اللي تحطه في إعلانك. لو غيّرت الصفحات بعد ما الاختبار بدأ، امسح الإحصائيات عشان النتايج متتلخبطش.')}</small>
      </div>
      <div className="card">
        <h3>{tx('النسخ')}</h3>
        {vs.map((v, i) => (
          <div className="pls" key={i} style={{ gap: 8, flexWrap: 'wrap' }}>
            <b style={{ minWidth: 22 }}>{L(i)}</b>
            <select className="in" style={{ flex: 1, minWidth: 180 }} value={v.page} onChange={(e) => set(i, 'page', e.target.value)}>
              <option value="">{tx('— اختار صفحة هبوط —')}</option>
              {pages.map((p) => <option key={p.id} value={p.slug}>{p.name || p.slug}{p.enabled === false ? tx(' (متوقفة)') : ''}</option>)}
            </select>
            <label className="mut" style={{ whiteSpace: 'nowrap' }}>{tx('النسبة')} <input className="in num" type="number" min="1" max="100" style={{ width: 70 }} value={v.weight} onChange={(e) => set(i, 'weight', e.target.value)} /></label>
            <span className="mut num">{total ? Math.round(((Number(v.weight) || 0) / total) * 100) : 0}%</span>
            {vs.length > 2 && <button type="button" className="btn sm dng" onClick={() => setVs(vs.filter((_, j) => j !== i))}>{tx('حذف')}</button>}
          </div>
        ))}
        {vs.length < 4 && <button type="button" className="btn sm" onClick={() => setVs([...vs, { page: '', weight: 50 }])}>{tx('+ نسخة جديدة')}</button>}
        {pages.length < 2 && <div className="errbox" style={{ marginTop: 10 }}>{tx('محتاج صفحتين هبوط على الأقل. اعملهم من «صفحات الهبوط».')}</div>}
      </div>
    </>
  );
}

export function AbScreen() {
  const tx = useT();
  const { storeUrl, say, cur } = useDash();
  const t = useTable('store_ab_tests', { order: 'created_at' });
  const pagesT = useTable('store_funnels', { order: 'created_at' });
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState('');

  const save = async (id, patch) => {
    if (t.rows.some((r) => r.slug === patch.slug && r.id !== id)) { say(tx('الرابط ده مستخدم في اختبار تاني')); return; }
    const r = id ? await t.update(id, patch) : await t.insert(patch);
    if (r) { say(tx('✅ تم حفظ الاختبار')); setEdit(null); }
  };

  if (t.loading || pagesT.loading) return <Spin />;
  if (edit) {
    const cur2 = edit.id ? (t.rows.find((x) => x.id === edit.id) || edit) : edit;
    return <Editor key={cur2.id || 'new'} test={cur2} pages={pagesT.rows} onSave={(p) => save(cur2.id, p)} onBack={() => setEdit(null)} />;
  }
  return (
    <>
      <PageHead title={tx('اختبارات A/B')} sub={tx('جرّب أكتر من صفحة هبوط على نفس الإعلان وخلّي الأرقام تقرر')}>
        <button type="button" className="btn p" onClick={() => setEdit({ slug: `test-${uid6()}`, enabled: true })}>{tx('+ اختبار جديد')}</button>
      </PageHead>
      {t.err && <div className="card errbox">⚠️ {t.err}<br /><small>{tx('شغّل ملف sql/ab.sql في Supabase ثم أعد تحميل الصفحة.')}</small></div>}
      {t.rows.length === 0 ? <Empty icon="🧪" t={tx('لسه معندكش اختبارات')} d={tx('اعمل أول اختبار بين صفحتين هبوط.')} /> : (
        <div style={{ display: 'grid', gap: 10 }}>
          {t.rows.map((x) => {
            const link = `${storeUrl}/ab/${x.slug}`;
            const n = Array.isArray(x.variants) ? x.variants.length : 0;
            return (
              <div key={x.id} style={{ display: 'grid', gap: 8 }}>
                <div className="card" style={{ margin: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 160 }}><b>{x.name}</b><small className="mut" style={{ display: 'block' }}>{tx('{1} نسخ ·', [n])} {x.enabled ? tx('شغّال') : tx('متوقف')}</small></div>
                    <Tog on={x.enabled !== false} set={(v) => t.update(x.id, { enabled: v })} />
                    <CopyBtn text={link} label={tx('نسخ الرابط')} />
                    <button type="button" className="btn sm" onClick={() => setOpen(open === x.id ? '' : x.id)}>{tx('📊 النتائج')}</button>
                    <button type="button" className="btn sm p" onClick={() => setEdit(x)}>{tx('تعديل')}</button>
                    <button type="button" className="btn sm dng" onClick={async () => { if (window.confirm(tx('حذف اختبار «{1}»؟', [x.name]))) await t.remove(x.id); }}>{tx('حذف')}</button>
                  </div>
                </div>
                {open === x.id && <Results test={x} pages={pagesT.rows} cur={cur} />}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
