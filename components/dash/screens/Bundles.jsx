'use client';
import { useT } from '../../I18n';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDash, PageHead, Modal, Field, Tog, Empty, Badge } from '../ui';
import { useProducts, uploadAsset } from '../hooks';
import { supabase } from '../../../lib/supabase';
import { money, priceView, optionImage } from '../../../lib/storeKit';
import { cleanBundle, BUNDLE_DEFAULT_MAX_QTY, BUNDLE_MAX_ITEMS, BUNDLE_REASON, bundleParts, bundleView } from '../../../lib/bundles';

/* شاشة باقات المنتجات: التاجر بيجمّع أكتر من منتج في باقة واحدة بسعر واحد، والعميل بيضيفها للسلة مرة واحدة.
   التخزين: store_bundles + store_bundle_items (sql/bundles.sql). */

const blank = () => ({ id: '', title: '', description: '', images: [], price: '', status: 'active', show_home: true, max_qty: BUNDLE_DEFAULT_MAX_QTY, sort_order: 0, items: [] });

const HOME_SECTION = { id: 'bundles', type: 'bundles', enabled: true, title: 'باقات المنتجات', subtitle: 'أكتر من منتج مع بعض بسعر واحد', limit: 8 };

export function BundlesScreen() {
  const tx = useT();
  const { uid, cfg, saveCfg, say, cur, storeUrl } = useDash();
  const prods = useProducts();
  const [rows, setRows] = useState([]);
  const [items, setItems] = useState({});
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState('');
  const [upBusy, setUpBusy] = useState(false);

  const byId = useMemo(() => new Map((prods.rows || []).map((p) => [String(p.id), p])), [prods.rows]);

  const load = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    const { data: bs } = await supabase.from('store_bundles').select('*').eq('store_id', uid).order('sort_order', { ascending: true }).limit(200);
    const list = bs || [];
    setRows(list);
    if (list.length) {
      const { data: its } = await supabase.from('store_bundle_items').select('*').eq('store_id', uid).in('bundle_id', list.map((b) => String(b.id))).limit(1000);
      const grouped = {};
      for (const i of its || []) {
        const k = String(i.bundle_id);
        (grouped[k] = grouped[k] || []).push(i);
      }
      for (const k of Object.keys(grouped)) grouped[k].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
      setItems(grouped);
    } else setItems({});
    setLoading(false);
  }, [uid]);

  useEffect(() => { load(); }, [load]);

  const viewOf = (b) => bundleView(b, bundleParts(items[String(b.id)] || [], byId));
  /* ليه الباقة مش ظاهرة في المتجر: منتج مش منشور أو خيار (مقاس/لون) مش متحدد.
     التاجر لازم يعرف السبب بدل ما يلاقي الباقة اختفت في صمت. */
  const whyHidden = (b) => {
    const out = [];
    for (const it of items[String(b.id)] || []) {
      const p = byId.get(String(it.product_id));
      if (!p) { out.push(tx('فيه منتج اتشال من المتجر')); continue; }
      if ((p.status || 'active') !== 'active') { out.push(tx('«{1}» مش منشور', [p.title])); continue; }
      const gs = Array.isArray(p.variants) ? p.variants : [];
      const missing = gs.filter((g) => !it.options || !Array.isArray(g.values) || !g.values.includes(it.options[g.name]));
      if (missing.length) out.push(tx('«{1}» محتاج تحديد {2}', [p.title, missing.map((g) => g.name).join(' / ')]));
    }
    return out;
  };
  const openNew = () => { setDraft(blank()); setPick(''); };
  const openEdit = (b) => { setDraft({ ...b, price: String(b.price ?? ''), max_qty: Number(b.max_qty) || BUNDLE_DEFAULT_MAX_QTY, images: Array.isArray(b.images) ? b.images : [], items: (items[String(b.id)] || []).map((i) => ({ product_id: String(i.product_id), qty: Number(i.qty) || 1, options: i.options || {} })) }); setPick(''); };
  const set = (p) => setDraft((d) => ({ ...d, ...p }));

  const addItem = (pid) => {
    if (!pid || !draft) return;
    const id = String(pid);
    if (draft.items.some((i) => i.product_id === id)) { say(tx('المنتج ده موجود في الباقة بالفعل')); return; }
    if (draft.items.length >= BUNDLE_MAX_ITEMS) { say(tx('أقصى عدد قطع في الباقة {1}', [BUNDLE_MAX_ITEMS])); return; }
    set({ items: [...draft.items, { product_id: id, qty: 1, options: {} }] });
  };
  const setItem = (pid, patch) => set({ items: draft.items.map((i) => (i.product_id === pid ? { ...i, ...patch } : i)) });
  const delItem = (pid) => set({ items: draft.items.filter((i) => i.product_id !== pid) });

  /* مجموع القطع بسعر كل قطعة (لحساب الوفر) */
  const partsTotal = useMemo(() => {
    if (!draft) return 0;
    let sum = 0;
    let blocked = false;
    for (const it of draft.items) {
      const p = byId.get(it.product_id);
      if (!p) continue;
      const groups = Array.isArray(p.variants) ? p.variants : [];
      const pinned = groups.every((g) => it.options && g.values && g.values.includes(it.options[g.name]));
      /* تركيبة سعرها مش واضح: مجموع القطع مش معروف، فما بنطبعش رقم مخمّن */
      const pv = priceView(p, pinned ? it.options : {});
      if (!pv.ok) { blocked = true; continue; }
      sum += pv.unit * (Number(it.qty) || 1);
    }
    return blocked ? null : Math.round(sum * 100) / 100;
  }, [draft, byId]);
  const priceN = Math.max(0, Number(draft && draft.price) || 0);
  const saved = partsTotal == null ? 0 : Math.max(0, Math.round((partsTotal - priceN) * 100) / 100);

  const upImg = async (files) => {
    const list = Array.from(files || []);
    if (!list.length || !draft) return;
    setUpBusy(true);
    const added = [];
    for (const f of list.slice(0, 6)) {
      if (!/^image\//.test(f.type)) { say(tx('تم تجاهل ملف ليس صورة')); continue; }
      try { const r = await uploadAsset(uid, f, 'bundles'); added.push(r.url); } catch (err) { say(err.message || tx('تعذر الرفع')); }
    }
    setUpBusy(false);
    if (added.length) set({ images: [...(draft.images || []), ...added].slice(0, 6) });
  };

  const save = async () => {
    if (!draft) return;
    const clean = cleanBundle(draft);
    if (!clean.title) { say(tx('اكتب اسم الباقة')); return; }
    if (!clean.items.length) { say(tx('اختر منتج واحد على الأقل')); return; }
    if (!(clean.price > 0)) { say(tx('حدّد سعر الباقة')); return; }
    const missing = clean.items.find((it) => {
      const p = byId.get(it.product_id);
      return p && (p.variants || []).some((g) => !it.options || !g.values || !g.values.includes(it.options[g.name]));
    });
    if (missing) { say(tx('حدّد المقاس/اللون لكل قطعة فيها خيارات')); return; }

    setBusy(true);
    const payload = {
      store_id: uid, title: clean.title, description: clean.description, images: clean.images,
      price: clean.price, compare_price: clean.compare_price, status: clean.status,
      sort_order: clean.sort_order, show_home: clean.show_home, max_qty: clean.max_qty,
      updated_at: new Date().toISOString(),
    };
    let id = draft.id;
    if (id) {
      const { error } = await supabase.from('store_bundles').update(payload).eq('id', id).eq('store_id', uid);
      if (error) { setBusy(false); say(tx('تعذر الحفظ: {1}', [error.message])); return; }
    } else {
      const { data, error } = await supabase.from('store_bundles').insert([payload]).select('id').single();
      if (error || !data) { setBusy(false); say(tx('تعذر الحفظ: {1}', [error ? error.message : ''])); return; }
      id = data.id;
    }
    const del = await supabase.from('store_bundle_items').delete().eq('bundle_id', id).eq('store_id', uid);
    if (del.error) { setBusy(false); say(tx('تعذر حفظ قطع الباقة: {1}', [del.error.message])); return; }
    const ins = await supabase.from('store_bundle_items').insert(clean.items.map((it, i) => ({
      bundle_id: id, store_id: uid, product_id: it.product_id, qty: it.qty, options: it.options, sort_order: i,
    })));
    if (ins.error) { setBusy(false); say(tx('تعذر حفظ قطع الباقة: {1}', [ins.error.message])); return; }

    /* الباقة بتظهر في الرئيسية كقسم: لو التاجر شال القسم من قبل مش بنرجّعه لوحده */
    if (clean.status === 'active' && clean.show_home) {
      const secs = Array.isArray(cfg.home?.sections) ? cfg.home.sections : [];
      if (!secs.some((s) => s && s.type === 'bundles')) await saveCfg('home', { ...cfg.home, sections: [...secs, HOME_SECTION] });
    }
    setBusy(false);
    setDraft(null);
    say(tx('تم حفظ الباقة ✓'));
    load();
  };

  const remove = async (b) => {
    if (!window.confirm(tx('حذف الباقة «{1}»؟ الطلبات القديمة مش هتتأثر.', [b.title]))) return;
    const { error } = await supabase.from('store_bundles').delete().eq('id', b.id).eq('store_id', uid);
    if (error) { say(tx('تعذر الحذف: {1}', [error.message])); return; }
    say(tx('تم حذف الباقة'));
    load();
  };

  const toggleStatus = async (b) => {
    const status = b.status === 'active' ? 'draft' : 'active';
    const { error } = await supabase.from('store_bundles').update({ status, updated_at: new Date().toISOString() }).eq('id', b.id).eq('store_id', uid);
    if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return; }
    setRows((r) => r.map((x) => (String(x.id) === String(b.id) ? { ...x, status } : x)));
  };

  const pickList = (prods.rows || []).filter((p) => (p.status || 'active') === 'active' && !(draft && draft.items.some((i) => i.product_id === String(p.id))));

  return (
    <>
      <PageHead title={tx('باقات المنتجات')} sub={tx('اجمع أكتر من منتج في باقة واحدة بسعر واحد. العميل بيشوفها كعرض واحد ويضيفها للسلة مرة واحدة.')}>
        <button type="button" className="btn p" onClick={openNew}>{tx('+ باقة جديدة')}</button>
      </PageHead>

      {loading ? <div className="card"><p className="mut">{tx('جاري التحميل...')}</p></div> : null}
      {!loading && !rows.length ? (
        <div className="card"><Empty icon="🎁" t={tx('مفيش باقات لسه')} d={tx('اعمل أول باقة: اختار المنتجات، حدّد سعر واحد للكل، والباقة هتظهر في متجرك كعرض واحد.')} /></div>
      ) : null}

      {rows.map((b) => {
        const v = viewOf(b);
        const img = (v.images || [])[0] || (v.items[0] && v.items[0].image) || '';
        return (
          <div className="card" key={b.id} style={{ marginBottom: 10 }}>
            <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
              {img ? <img src={img} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10 }} /> : <div style={{ width: 64, height: 64, borderRadius: 10, background: 'rgba(128,128,128,.15)', display: 'grid', placeItems: 'center' }}>🎁</div>}
              <div style={{ flex: 1, minWidth: 160 }}>
                <b>{b.title}</b>
                <div className="mut" style={{ fontSize: 13 }}>
                  {tx('{1} قطع', [v.pieces])} · {v.items.map((i) => `${i.title} ×${i.qty}`).join(' + ')}
                </div>
                <div className="num" style={{ marginTop: 4 }}>
                  <b>{money(v.price, cur)}</b>
                  {v.parts_total > v.price ? <span className="mut"> {tx('بدل {1}', [money(v.parts_total, cur)])}</span> : null}
                  {v.saved > 0 ? <span className="mut"> · {tx('وفر {1}', [money(v.saved, cur)])}</span> : null}
                </div>
                <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {b.status === 'active' ? <Badge c="#2f855a">{tx('مفعّلة')}</Badge> : <Badge c="#a0aec0">{tx('مسودة')}</Badge>}
                  {b.show_home ? <Badge c="#0E8FC0">{tx('في الرئيسية')}</Badge> : null}
                  {!v.available ? <Badge c="#c05621">{tx(BUNDLE_REASON[v.reason] || 'مش متاحة')}</Badge> : null}
                </div>
                {b.status === 'active' && whyHidden(b).length ? (
                  <div style={{ marginTop: 6, color: '#c05621', fontSize: 12.5, lineHeight: 1.6 }}>
                    ⚠️ {tx('الباقة دي مش ظاهرة في المتجر:')} {whyHidden(b).join(' · ')}
                  </div>
                ) : null}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="btn sm" onClick={() => openEdit(b)}>{tx('تعديل')}</button>
                <button type="button" className="btn sm" onClick={() => toggleStatus(b)}>{b.status === 'active' ? tx('إيقاف') : tx('تفعيل')}</button>
                {storeUrl ? <a className="btn sm" href={`${storeUrl}/b/${b.id}`} target="_blank" rel="noreferrer">{tx('معاينة')}</a> : null}
                <button type="button" className="btn sm" onClick={() => remove(b)}>{tx('حذف')}</button>
              </div>
            </div>
          </div>
        );
      })}

      {draft ? (
        <Modal t={draft.id ? tx('تعديل الباقة') : tx('باقة جديدة')} x={() => setDraft(null)} wide
          foot={<><button type="button" className="btn" onClick={() => setDraft(null)}>{tx('إلغاء')}</button><button type="button" className="btn p" disabled={busy} onClick={save}>{busy ? tx('جاري الحفظ...') : tx('حفظ الباقة')}</button></>}>
          <Field l={tx('اسم الباقة')}><input className="in" value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder={tx('مثال: باقة 3 قطع')} /></Field>
          <Field l={tx('وصف (اختياري)')}><textarea className="in" rows={2} value={draft.description || ''} onChange={(e) => set({ description: e.target.value })} /></Field>

          <div className="fld"><span>{tx('صور الباقة')}</span>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {(draft.images || []).map((u) => (
                <div key={u} style={{ position: 'relative' }}>
                  <img src={u} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
                  <button type="button" className="btn sm" style={{ position: 'absolute', top: -6, insetInlineEnd: -6 }} onClick={() => set({ images: draft.images.filter((x) => x !== u) })}>✕</button>
                </div>
              ))}
              <label className="btn sm" style={{ cursor: 'pointer' }}>
                {upBusy ? '...' : tx('+ صورة')}
                <input type="file" accept="image/*" multiple hidden onChange={(e) => { upImg(e.target.files); e.target.value = ''; }} />
              </label>
            </div>
            <em className="hint">{tx('أول صورة هي صورة الباقة في المتجر. حتى 6 صور.')}</em>
          </div>

          <div className="r2">
            <Field l={tx('سعر الباقة')} hint={tx('سعر واحد للباقة كلها.')}><input className="in num" dir="ltr" inputMode="decimal" value={draft.price} onChange={(e) => set({ price: e.target.value })} /></Field>
            <Field l={tx('أقصى كمية في الطلب')}><input className="in num" dir="ltr" inputMode="numeric" value={draft.max_qty} onChange={(e) => set({ max_qty: e.target.value })} /></Field>
          </div>
          <p className="mut" style={{ fontSize: 13 }}>
            {partsTotal == null ? tx('مش قادر أحسب السعر لهذه التركيبة') : tx('مجموع القطع لوحدها: {1}', [money(partsTotal, cur)])}
            {partsTotal != null && saved > 0 ? <> · {tx('العميل بيوفر {1}', [money(saved, cur)])}</> : null}
            {partsTotal != null && saved === 0 && priceN > 0 ? <> · {tx('سعر الباقة مش أقل من مجموع القطع')}</> : null}
          </p>

          <div className="fld">
            <span>{tx('قطع الباقة')}</span>
            <select className="in" value={pick} onChange={(e) => { addItem(e.target.value); setPick(''); }}>
              <option value="">{tx('+ إضافة منتج للباقة')}</option>
              {pickList.map((p) => { const pv = priceView(p, {}); return <option key={p.id} value={String(p.id)}>{p.title} — {pv.ok ? money(pv.unit, cur) : tx('مش قادر أحسب السعر')}</option>; })}
            </select>
            <em className="hint">{tx('لو المنتج فيه مقاس/لون، حدّد الخيار اللي داخل في الباقة.')}</em>
          </div>

          {draft.items.map((it) => {
            const p = byId.get(it.product_id);
            const groups = (p && Array.isArray(p.variants)) ? p.variants : [];
            const pinned = groups.every((g) => it.options && g.values && g.values.includes(it.options[g.name]));
            return (
              <div key={it.product_id} className="card" style={{ padding: 10, marginBottom: 8 }}>
                <div className="row" style={{ alignItems: 'center', gap: 10 }}>
                  {p && (optionImage(p, it.options) || (p.images || [])[0]) ? <img src={optionImage(p, it.options) || p.images[0]} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} /> : null}
                  <b style={{ flex: 1 }}>{p ? p.title : tx('منتج محذوف')}</b>
                  <span className="num mut">{(() => { if (!p) return tx('مش قادر أحسب السعر'); const pv = priceView(p, pinned ? it.options : {}); return pv.ok ? money(pv.unit, cur) : tx('مش قادر أحسب السعر'); })()}</span>
                  <input className="in num" dir="ltr" inputMode="numeric" style={{ width: 70 }} value={it.qty} onChange={(e) => setItem(it.product_id, { qty: e.target.value })} />
                  <button type="button" className="btn sm" onClick={() => delItem(it.product_id)}>{tx('شيل')}</button>
                </div>
                {groups.map((g) => (
                  <div className="row" key={g.name} style={{ marginTop: 6 }}>
                    <span className="mut" style={{ minWidth: 70 }}>{g.name}</span>
                    <select className="in" value={(it.options || {})[g.name] || ''} onChange={(e) => setItem(it.product_id, { options: { ...(it.options || {}), [g.name]: e.target.value } })}>
                      <option value="">{tx('اختر {1}', [g.name])}</option>
                      {(g.values || []).map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            );
          })}

          <div className="row" style={{ marginTop: 6 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tog on={draft.show_home} set={(v) => set({ show_home: v })} /> {tx('تظهر في الصفحة الرئيسية')}
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tog on={draft.status === 'active'} set={(v) => set({ status: v ? 'active' : 'draft' })} /> {tx('مفعّلة في المتجر')}
            </label>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export default BundlesScreen;
