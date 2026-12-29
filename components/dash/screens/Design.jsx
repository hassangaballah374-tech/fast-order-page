'use client';
import { useT } from '../../I18n';
import React, { useRef, useState } from 'react';
import { useDash, PageHead, Modal, Field, Empty, Spin, Badge, Tog, CopyBtn } from '../ui';
import { useTable, uploadAsset, removeAsset } from '../hooks';
import { Crud, ConfigForm, FieldsGrid } from '../forms';
import { useSection, SaveBtn, LinkBox } from '../bits';
import { fday } from '../shared';
import {
  THEMES, themeById, FONTS, HOME_SECTION_TYPES, DEFAULT_HOME_SECTIONS, BLOCK_KINDS, BLOCK_PLACEMENTS, slugify, safeUrl, youtubeId,
} from '../../../lib/storeKit';
import { BTN_SHAPES, BTN_SIZES, themeTokens, designFor } from '../../../lib/themes100';
import { PDP_BLOCKS, cleanPdpOrder, cleanPdpHide } from '../../../lib/pdpLayout';

const sizeText = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);

/* ====================== الثيمات والهوية ====================== */
function ThemePreview({ d }) {
  const tx = useT();
  const { store, cfg } = useDash();
  const th0 = themeById(d.theme);
  const okc = (h) => /^#[0-9a-fA-F]{6}$/.test(h || '');
  const th = { ...th0, bg: okc(d.bg) ? d.bg : th0.bg, ink: okc(d.ink) ? d.ink : th0.ink };
  const color = d.color || th.color;
  const r = Number(d.radius) || th.radius;
  return (
    <div style={{ maxWidth: '100%', overflow: 'hidden', background: th.bg, color: th.ink, borderRadius: 18, padding: 12, fontFamily: `'${d.font || 'Cairo'}', sans-serif`, border: `1px solid ${th.ln}` }}>
      {d.announcement && <div style={{ background: color, color: '#fff', textAlign: 'center', fontSize: 12, padding: '6px 8px', borderRadius: 8, marginBottom: 8 }}>{d.announcement}</div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        {d.logo ? <img src={d.logo} alt="" style={{ width: 30, height: 30, borderRadius: 8, objectFit: 'cover' }} /> : <span style={{ width: 30, height: 30, borderRadius: 8, background: color, display: 'inline-block' }} />}
        <b>{store?.store_name || tx('متجري')}</b>
      </div>
      {d.tagline && <p style={{ margin: '0 0 10px', fontSize: 12, color: th.mut }}>{d.tagline}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(3, Number(d.columns) || 2)}, 1fr)`, gap: 8 }}>
        {[1, 2, 3].slice(0, Math.min(3, Number(d.columns) || 2)).map((i) => (
          <div key={i} style={{ background: th.card, border: d.card_style === 'outline' ? `2px solid ${th.ln}` : `1px solid ${th.ln}`, borderRadius: r, padding: 8, boxShadow: d.card_style === 'soft' ? '0 6px 16px -10px rgba(0,0,0,.3)' : 'none' }}>
            <div style={{ height: 54, borderRadius: Math.max(4, r - 6), background: th.ln, marginBottom: 6 }} />
            <div style={{ fontSize: 11, fontWeight: 700 }}>{tx('منتج {1}', [i])}</div>
            <div style={{ fontSize: 11, color: th.mut }}>199 {cfg.currency}</div>
            <div style={{ marginTop: 6, background: color, color: '#fff', borderRadius: Math.max(4, r - 6), textAlign: 'center', fontSize: 11, padding: '4px 0' }}>{tx('اطلب الآن')}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* قيم الثيم المختار زي ما المتجر بيستخدمها بالحرف: نفس الدالة اللي المتجر بيقرأ منها */
function ThemeValues({ draft, set }) {
  const tx = useT();
  const th = themeById(draft.theme);
  const v = themeTokens(th, draft);
  const names = draft.theme_names || {};
  const custom = names[th.id] || '';
  const setName = (val) => {
    const next = { ...names };
    if (val.trim()) next[th.id] = val.slice(0, 40); else delete next[th.id];
    set('theme_names', next);
  };
  const row = (label, value, hint) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--ln, rgba(0,0,0,.08))' }}>
      <small className="mut" style={{ minWidth: 96 }}>{label}</small>
      <b style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }}>{value}</b>
      {hint ? <small className="mut" style={{ marginInlineStart: 'auto' }}>{hint}</small> : null}
    </div>
  );
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 style={{ marginTop: 0 }}>{tx('🎛️ قيم الثيم المختار')} <small className="mut">{tx(th.name)}</small></h3>
      <p className="mut" style={{ fontSize: 12.5, marginTop: 0 }}>{tx('دي القيم اللي المتجر بيستخدمها فعلاً دلوقتي. أي تغيير تحت بيظهر في المعاينة وفي المتجر بعد الحفظ.')}</p>
      {row(tx('اللون الأساسي'), v.color)}
      {row(tx('الخلفية'), v.bg)}
      {row(tx('لون النص'), v.ink)}
      {row(tx('استدارة الزوايا'), v.radius + 'px')}
      {row(tx('شكل الزرار'), tx(BTN_SHAPES[v.btnShape]), BTN_SIZES[v.btnSize] ? tx(BTN_SIZES[v.btnSize]) : '')}
      {row(tx('الخط'), v.font)}
      <Field l={tx('اسم الثيم عندك (اختياري)')} hint={tx('الاسم الأصلي: {1}', [tx(th.name)])}>
        <input className="in" value={custom} onChange={(e) => setName(e.target.value)} placeholder={tx(th.name)} maxLength={40} />
      </Field>
      <p className="mut" style={{ fontSize: 12 }}>{tx('الاسم ده بيتحفظ لمتجرك لوحده، والاسم الأصلي بيفضل زي ما هو.')}</p>
    </div>
  );
}

/* شبكة الثيمات: بتعرض أول 12 بس والباقي بزرار، عشان الصفحة ماتبقاش بطول آلاف البكسلات */
function ThemeGrid({ draft, set }) {
  const tx = useT();
  const [all, setAll] = useState(false);
  const names = draft.theme_names || {};
  const label = (t) => names[t.id] || tx(t.name);
  const pinned = THEMES.filter((t) => t.pin);
  const ind = [...pinned, ...THEMES.filter((t) => t.industry && !t.pin)];
  const rest = THEMES.filter((t) => !t.industry && !t.pin);
  const shown = all ? rest : rest.slice(0, 12).concat(rest.slice(12).filter((t) => t.id === draft.theme));
  const pickTheme = (t) => { set('theme', t.id); set('color', t.color); set('bg', ''); set('ink', ''); set('radius', t.radius); };
  return (
    <div style={{ marginTop: 16 }}>
      <h3>{tx('🏷️ الثيمات المقترحة')} <small>({ind.length})</small></h3>
      <p className="mut" style={{ fontSize: 12.5, margin: '0 0 10px' }}>{tx('كل ثيم مبني على ألوان وهوية مجاله، وله نسخة ليلية يبدّل لها العميل بزر 🌙 في المتجر.')}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12, marginBottom: 22 }}>
        {ind.map((t) => (
          <button key={t.id} type="button" className={'thm' + (draft.theme === t.id ? ' act' : '')} onClick={() => pickTheme(t)} aria-label={tx(t.name)}>
            <div style={{ background: t.bg, border: `1px solid ${t.ln}`, borderRadius: 10, padding: 8, display: 'grid', gap: 6 }}>
              <div style={{ background: t.tint || t.card || t.bg, borderRadius: 8, padding: '10px 8px', display: 'grid', gap: 5 }}>
                <i style={{ display: 'block', height: 7, width: '62%', borderRadius: 4, background: t.ink }} />
                <i style={{ display: 'block', height: 5, width: '40%', borderRadius: 4, background: t.mut }} />
                <i style={{ display: 'block', height: 12, width: 44, borderRadius: Math.min(10, t.radius), background: t.color }} />
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                {[1, 2, 3].map((k) => <i key={k} style={{ flex: 1, height: 26, borderRadius: Math.min(8, t.radius), background: t.card, border: `1px solid ${t.ln}` }} />)}
              </div>
              <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                <i style={{ flex: 1, height: 12, borderRadius: 4, background: t.deep || t.color }} />
                <i title={tx('النسخة الليلية')} style={{ width: 52, height: 22, borderRadius: 5, background: (t.n && t.n.bg) || t.deep || t.bg, border: `1px solid ${(t.n && t.n.ln) || t.ln}`, display: 'flex', alignItems: 'center', gap: 3, padding: '0 4px' }}>
                  <i style={{ width: 16, height: 6, borderRadius: 2, background: (t.n && t.n.card) || t.card }} />
                  <i style={{ width: 8, height: 8, borderRadius: 99, background: (t.n && t.n.c) || t.color }} />
                </i>
              </div>
            </div>
            <b style={{ display: 'block', marginTop: 8 }}>{t.icon || '🏷️'} {label(t)}</b>
            <small className="mut" style={{ display: 'block' }}>{tx(t.desc)}</small>
          </button>
        ))}
      </div>
      <h3>{tx('🎨 كل الثيمات')} <small>{tx('({1} من {2})', [shown.length, rest.length])}</small></h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
        {shown.map((t) => (
          <button
            key={t.id} type="button" className={'thm' + (draft.theme === t.id ? ' act' : '')}
            onClick={() => pickTheme(t)}
          >
            <div className="pvw" style={{ background: t.bg, border: `1px solid ${t.ln}` }}>
              <i style={{ background: t.color, width: '45%' }} />
              <i style={{ background: t.card, width: '80%', border: `1px solid ${t.ln}` }} />
              <i style={{ background: t.ln, width: '60%' }} />
            </div>
            <b>{label(t)}</b>
            <small className="mut" style={{ display: 'block' }}>{tx(t.desc)}</small>
          </button>
        ))}
      </div>
      {rest.length > 12 && (
        <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => setAll(!all)}>{all ? tx('عرض أقل') : tx('عرض كل الثيمات ({1})', [rest.length])}</button>
      )}
    </div>
  );
}

export function ThemesScreen() {
  const tx = useT();
  return (
    <ConfigForm
      section="brand" title={tx('الثيمات والهوية')} desc={tx('اختر شكل متجرك. التغيير يظهر للعملاء فور الحفظ.')}
      preview={(d) => <ThemePreview d={d} />}
      fields={[
        { k: 'color', l: tx('اللون الأساسي (الأزرار والتمييز)'), type: 'color' },
        { k: 'bg', l: tx('لون الخلفية (اتركه فارغاً للون الثيم)'), type: 'color' },
        { k: 'ink', l: tx('لون النص (اتركه فارغاً للون الثيم)'), type: 'color' },
        { k: 'font', l: tx('الخط'), type: 'select', options: FONTS },
        { k: 'radius', l: tx('استدارة الزوايا (px)'), type: 'number', min: 0, max: 30 },
        { k: 'btn_shape', l: tx('شكل الزرار'), type: 'select', options: [['', tx('زي الثيم')], ...Object.entries(BTN_SHAPES).map(([k, v]) => [k, tx(v)])] },
        { k: 'btn_size', l: tx('حجم الزرار'), type: 'select', options: [['', tx('زي الثيم')], ...Object.entries(BTN_SIZES).map(([k, v]) => [k, tx(v)])] },
        { k: 'columns', l: tx('عدد أعمدة المنتجات (موبايل: عمودان دائماً)'), type: 'select', options: [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7'], ['8', '8']] },
        { k: 'card_style', l: tx('شكل كارت المنتج'), type: 'select', options: [['soft', tx('ظل ناعم')], ['flat', tx('مسطح')], ['outline', tx('إطار')]] },
        { k: 'tagline', l: tx('شعار نصي قصير'), ph: tx('أفضل المنتجات بأفضل سعر') },
        { k: 'logo', l: tx('الشعار (Logo)'), type: 'image', folder: 'brand' },
        { k: 'favicon', l: tx('أيقونة المتصفح (Favicon)'), type: 'image', folder: 'brand' },
        { k: 'banner', l: tx('صورة غلاف افتراضية'), type: 'image', folder: 'brand' },
        { k: 'announcement', l: tx('شريط إعلان أعلى المتجر'), ph: tx('شحن مجاني فوق 500 جنيه 🚚'), full: true },
        { k: 'announcement_link', l: tx('رابط الإعلان (اختياري)'), type: 'ltr' },
        { k: 'ann_color', l: tx('لون شريط الإعلان (اتركه فارغاً للون الثيم)'), type: 'color' },
        { k: 'hero_scale', l: tx('حجم عنوان الهيرو (٪ — 100 زي ما هو)'), type: 'number', min: 50, max: 200, ph: '100' },
        { k: 'hero_hide', l: tx('الهيرو'), type: 'select', options: [['', tx('ظاهر')], ['hide', tx('مخفي خالص')]] },
        { k: 'hero_ink', l: tx('لون خط الهيرو (اتركه فارغاً للون الثيم)'), type: 'color' },
        { k: 'hero_font', l: tx('خط الهيرو'), type: 'select', options: [['', tx('زي الثيم')], ...FONTS] },
      ]}
      validate={(d) => (d.announcement_link && !safeUrl(d.announcement_link) ? tx('رابط الإعلان لازم يبدأ بـ https:// أو /') : '')}
    >
      {({ draft, set }) => <><ThemeValues draft={draft} set={set} /><ThemeGrid draft={draft} set={set} /><PdpLayout draft={draft} set={set} /></>}
    </ConfigForm>
  );
}


/* ترتيب وإخفاء عناصر صفحة المنتج (ديسكتوب): ↑↓ للترتيب، ومفتاح لكل عنصر يخفي/يظهر */
function PdpLayout({ draft, set }) {
  const tx = useT();
  const order = cleanPdpOrder(draft.pdp_order);
  const hide = cleanPdpHide(draft.pdp_hide);
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const b = [...order];
    [b[i], b[j]] = [b[j], b[i]];
    set('pdp_order', b);
  };
  const toggle = (k) => set('pdp_hide', hide.includes(k) ? hide.filter((x) => x !== k) : [...hide, k]);
  const reset = () => { set('pdp_order', []); set('pdp_hide', []); };
  return (
    <div style={{ marginTop: 14 }}>
      <h4 style={{ margin: '0 0 6px' }}>{tx('ترتيب وإخفاء عناصر صفحة المنتج (ديسكتوب)')}</h4>
      <p className="mut" style={{ margin: '0 0 10px', fontSize: 12.5 }}>{tx('الأول فوق هو اللي يظهر الأول. العنصر المخفي بيتشال من صفحة المنتج خالص (ديسكتوب وموبايل). الترتيب الجديد بيتطبق على الديسكتوب، والموبايل بيفضل بترتيبه الأصلي.')}</p>
      {order.map((k, i) => {
        const row = PDP_BLOCKS.find((x) => x[0] === k);
        if (!row) return null;
        const off = hide.includes(k);
        return (
          <div key={k} className="row" style={{ padding: '4px 0', opacity: off ? 0.55 : 1 }}>
            <button type="button" className="btn sm" onClick={() => toggle(k)} title={off ? tx('إظهار') : tx('إخفاء')}>{off ? '🙈' : '👁'}</button>
            <span style={{ flex: 1, fontSize: 13 }}>{tx(row[1])}</span>
            <button type="button" className="btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={tx('لأعلى')}>↑</button>
            <button type="button" className="btn sm" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={tx('لأسفل')}>↓</button>
          </div>
        );
      })}
      <button type="button" className="btn sm" style={{ marginTop: 6 }} onClick={reset}>{tx('رجّع الترتيب الأصلي')}</button>
    </div>
  );
}

/* ====================== تعديل الصفحة الرئيسية ====================== */
const UNIQUE_TYPES = ['hero', 'trust', 'categories', 'testimonials', 'newsletter'];
const SECTION_FIELDS = {
  hero: [{ k: 'title', l: 'العنوان الرئيسي' }, { k: 'subtitle', l: 'عنوان فرعي' }, { k: 'title_en', l: 'العنوان الرئيسي (بالإنجليزي)' }, { k: 'subtitle_en', l: 'عنوان فرعي (بالإنجليزي)' }, { k: 'image', l: 'صورة الغلاف', type: 'image', folder: 'home' }, { k: 'button_text', l: 'نص الزر' }, { k: 'button_link', l: 'رابط الزر', type: 'ltr', ph: '#products' }],
  banner: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }, { k: 'image', l: 'صورة البانر', type: 'image', folder: 'home' }, { k: 'button_text', l: 'نص الزر' }, { k: 'button_link', l: 'رابط الزر', type: 'ltr' }],
  trust: [{ k: 'title', l: 'العنوان (اختياري)' }, { k: 'items', l: 'المميزات: سطر لكل ميزة بصيغة رمز|عنوان|وصف (اتركه فارغاً للاستخدام الافتراضي)', type: 'lines', rows: 5, ph: '🚚|شحن سريع|لكل المحافظات' }],
  categories: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }],
  featured: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }, { k: 'limit', l: 'عدد المنتجات', type: 'number', min: 2, max: 24 }],
  bestsellers: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }, { k: 'limit', l: 'عدد المنتجات', type: 'number', min: 2, max: 24 }],
  newest: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }, { k: 'limit', l: 'عدد المنتجات', type: 'number', min: 2, max: 24 }],
  bundles: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }, { k: 'limit', l: 'عدد الباقات', type: 'number', min: 2, max: 24 }],
  testimonials: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }, { k: 'limit', l: 'عدد التقييمات', type: 'number', min: 2, max: 12 }],
  blocks: [{ k: 'title', l: 'عنوان (اختياري)' }, { k: 'placement', l: 'عرض عناصر الـ UI Blocks التي موضعها', type: 'select', options: [['home_top', 'أعلى الرئيسية'], ['home_bottom', 'أسفل الرئيسية']] }],
  newsletter: [{ k: 'title', l: 'العنوان' }, { k: 'subtitle', l: 'نص فرعي' }],
};

export function HomeScreen() {
  const tx = useT();
  const { say } = useDash();
  const s = useSection('home');
  const sections = Array.isArray(s.draft.sections) ? s.draft.sections : [];
  const [edit, setEdit] = useState(null);
  const [adding, setAdding] = useState(false);
  const setSections = (arr) => s.set('sections', arr);

  const move = (i, d) => {
    const a = [...sections];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setSections(a);
  };
  const toggle = (i, v) => setSections(sections.map((x, k) => (k === i ? { ...x, enabled: v } : x)));
  const remove = (i) => { if (window.confirm(tx('حذف هذا القسم من الصفحة الرئيسية؟'))) setSections(sections.filter((_, k) => k !== i)); };
  const add = (type) => {
    const id = UNIQUE_TYPES.includes(type) ? type : `${type}-${Date.now().toString(36)}`;
    if (UNIQUE_TYPES.includes(type) && sections.some((x) => x.type === type)) { say(tx('هذا القسم موجود بالفعل')); return; }
    const base = DEFAULT_HOME_SECTIONS.find((x) => x.type === type) || { title: HOME_SECTION_TYPES[type].ar, subtitle: '', limit: 8 };
    setSections([...sections, { ...base, id, type, enabled: true }]);
    setAdding(false);
  };
  const saveEdit = () => {
    setSections(sections.map((x, k) => (k === edit.i ? { ...edit.v } : x)));
    setEdit(null);
  };
  const reset = () => { if (window.confirm(tx('إرجاع الصفحة الرئيسية للترتيب الافتراضي؟'))) setSections(DEFAULT_HOME_SECTIONS); };

  return (
    <>
      <PageHead title={tx('تعديل الصفحة الرئيسية')} sub={tx('{1} قسم ظاهر', [sections.filter((x) => x.enabled).length])}>
        <button type="button" className="btn" onClick={reset}>{tx('إعادة الافتراضي')}</button>
        <button type="button" className="btn" onClick={() => setAdding(true)}>{tx('+ إضافة قسم')}</button>
        <SaveBtn s={s} />
      </PageHead>
      <p className="mut dsc">{tx('رتّب أقسام صفحتك الرئيسية، أخفِ أو أظهر أي قسم، وعدّل نصوصه وصوره.')}</p>
      <div className="card">
        {sections.length === 0 && <Empty icon="🧱" t={tx('لا توجد أقسام')} d={tx('اضغط «إضافة قسم»')} />}
        {sections.map((x, i) => {
          const meta = HOME_SECTION_TYPES[x.type] || { ar: x.type, icon: '🧩' };
          return (
            <div key={x.id || i} className={'sec' + (x.enabled ? ' act' : '')}>
              <span style={{ fontSize: 20 }}>{meta.icon}</span>
              <b>{meta.ar}<small className="mut" style={{ display: 'block', fontWeight: 600 }}>{x.title || '—'}</small></b>
              <button type="button" className="btn sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label={tx('أعلى')}>↑</button>
              <button type="button" className="btn sm" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label={tx('أسفل')}>↓</button>
              <Tog on={!!x.enabled} set={(v) => toggle(i, v)} />
              <button type="button" className="btn sm" onClick={() => setEdit({ i, v: { ...x } })}>{tx('تعديل')}</button>
              <button type="button" className="btn sm dng" onClick={() => remove(i)}>✕</button>
            </div>
          );
        })}
      </div>

      {adding && (
        <Modal t={tx('إضافة قسم')} x={() => setAdding(false)}>
          <div style={{ display: 'grid', gap: 8 }}>
            {Object.entries(HOME_SECTION_TYPES).map(([k, v]) => {
              const used = UNIQUE_TYPES.includes(k) && sections.some((x) => x.type === k);
              return <button key={k} type="button" className="btn" disabled={used} style={{ justifyContent: 'flex-start' }} onClick={() => add(k)}>{v.icon} {v.ar}{used ? tx(' (موجود)') : ''}</button>;
            })}
          </div>
        </Modal>
      )}
      {edit && (
        <Modal
          t={tx('تعديل: {1}', [(HOME_SECTION_TYPES[edit.v.type] || {}).ar || ''])} x={() => setEdit(null)}
          foot={<><button type="button" className="btn" onClick={() => setEdit(null)}>{tx('إلغاء')}</button><button type="button" className="btn p" onClick={saveEdit}>{tx('تم')}</button></>}
        >
          <FieldsGrid fields={SECTION_FIELDS[edit.v.type] || []} draft={edit.v} set={(k, v) => setEdit((e) => ({ ...e, v: { ...e.v, [k]: v } }))} />
          <small className="hint">{tx('اضغط «حفظ التغييرات» أعلى الصفحة بعد الانتهاء.')}</small>
        </Modal>
      )}
    </>
  );
}

/* ====================== الصفحات ====================== */
const PAGE_TEMPLATES = [
  { title: 'سياسة الاسترجاع والاستبدال', slug: 'returns', content: 'الدفع عند الاستلام: يحق لك معاينة الطلب أمام المندوب قبل الدفع.\n\nالاستبدال والاسترجاع: يمكنك استبدال أو استرجاع المنتج خلال 14 يوماً من تاريخ الاستلام، بشرط أن يكون بحالته الأصلية وغير مستخدم ومعه العبوة.\n\nمنتجات لا تُسترجع: المنتجات الشخصية أو التي تم تفصيلها خصيصاً لك، إلا إذا وصلت بعيب.\n\nالمنتج به عيب أو مختلف عن طلبك: تواصل معنا خلال 48 ساعة من الاستلام وسنستبدله على حسابنا.\n\nطريقة الطلب: راسلنا على واتساب برقم الطلب وصورة المنتج، وسنرتب مع شركة الشحن.' },
  { title: 'من نحن', slug: 'about', content: 'نحن متجر مصري نقدم منتجات مختارة بعناية بأفضل سعر، مع الدفع عند الاستلام والشحن لكل المحافظات.\n\nهدفنا إن تستلم طلبك زي ما شفته، وتدفع بعد ما تعاينه.\n\nلأي استفسار أو مشكلة، فريقنا موجود على واتساب.' },
  { title: 'سياسة الشحن والتوصيل', slug: 'shipping', content: 'نشحن لجميع محافظات مصر.\n\nمدة التوصيل: من 2 إلى 5 أيام عمل حسب المحافظة (قد تطول في المناطق البعيدة).\n\nمصاريف الشحن: تظهر لك قبل تأكيد الطلب حسب المحافظة.\n\nالدفع: نقداً عند الاستلام.\n\nتأكيد الطلب: قد نتصل بك أو نراسلك على واتساب لتأكيد العنوان قبل الشحن. تأكد من صحة رقم موبايلك.\n\nتتبع الطلب: تقدر تتابع حالة طلبك من صفحة «تتبع الطلب» برقم موبايلك.' },
  { title: 'سياسة الخصوصية', slug: 'privacy', content: 'نجمع بياناتك (الاسم، رقم الموبايل، العنوان، ملاحظات الطلب) لتجهيز طلبك وتوصيله والتواصل معك بخصوصه فقط.\n\nنشارك البيانات اللازمة فقط مع شركة الشحن لتوصيل الطلب، ولا نبيع بياناتك لأي جهة.\n\nقد نستخدم أدوات قياس وإعلانات (مثل بكسل فيسبوك وجوجل) لتحسين خدماتنا وقياس الإعلانات.\n\nيمكنك طلب تصحيح بياناتك أو حذفها بالتواصل معنا على واتساب.' },
  { title: 'الشروط والأحكام', slug: 'terms', content: 'باستخدامك هذا المتجر وإتمام طلب، فأنت توافق على الشروط التالية:\n\n1) الأسعار والتوفر قابلة للتغيير، ويُحاسب الطلب بالسعر المعروض وقت تأكيده.\n\n2) الدفع نقداً عند الاستلام، وبتأكيدك للطلب تلتزم باستلامه.\n\n3) قد نلغي أي طلب فيه بيانات غير صحيحة أو مشتبه فيه.\n\n4) تخضع عمليات الاسترجاع والاستبدال لسياسة الاسترجاع المنشورة في المتجر.\n\n5) قد نحدّث هذه الشروط من وقت لآخر.' },
];

export function PagesScreen() {
  const tx = useT();
  const { storeUrl, say } = useDash();
  const base = storeUrl ? `${storeUrl}/page/` : '';
  return (
    <Crud
      table="store_pages" noun={tx('صفحة')} title={tx('الصفحات')} order="sort_order" asc
      desc={tx('صفحات ثابتة مثل سياسة الاسترجاع و«من نحن». تظهر روابطها في أسفل المتجر.')}
      search={(r) => `${r.title} ${r.slug}`}
      defaults={{ enabled: true, in_footer: true, sort_order: 0 }}
      toggleKey="enabled"
      toolbar={(t) => (
        <button type="button" className="btn" onClick={async () => {
          let n = 0;
          for (const p of PAGE_TEMPLATES) {
            if (t.rows.some((r) => r.slug === p.slug)) continue;
            if (await t.insert({ ...p, enabled: true, in_footer: true, sort_order: n })) n += 1;
          }
          say(n ? tx('✅ تمت إضافة {1} صفحة جاهزة', [n]) : tx('الصفحات الجاهزة موجودة بالفعل'));
        }}
        >{tx('📄 إضافة صفحات جاهزة')}</button>
      )}
      columns={[
        { l: tx('الصفحة'), render: (r) => <b>{r.title}</b> },
        { l: tx('الرابط'), render: (r) => <a className="num" dir="ltr" href={`${base}${r.slug}`} target="_blank" rel="noreferrer">/page/{r.slug}</a> },
        { l: tx('في الفوتر'), render: (r) => (r.in_footer ? '✓' : '—') },
      ]}
      fields={[
        { k: 'title', l: tx('عنوان الصفحة'), full: true },
        { k: 'slug', l: tx('الرابط المختصر'), type: 'ltr', ph: 'returns', hint: tx('حروف إنجليزية أو عربية وشرطة. اتركه فارغاً ليُنشأ من العنوان') },
        { k: 'sort_order', l: tx('الترتيب'), type: 'number' },
        { k: 'content', l: tx('المحتوى'), type: 'textarea', rows: 10, hint: tx('كل سطر فارغ يبدأ فقرة جديدة') },
        { k: 'in_footer', l: tx('الفوتر'), type: 'toggle', text: tx('إظهار رابط الصفحة في أسفل المتجر') },
      ]}
      validate={(e) => (String(e.title || '').trim().length < 2 ? tx('اكتب عنوان الصفحة') : !slugify(e.slug || e.title) ? tx('اكتب رابطاً صالحاً') : '')}
      transform={(e) => ({ ...e, title: String(e.title).trim(), slug: slugify(e.slug || e.title), sort_order: Number(e.sort_order) || 0 })}
    />
  );
}

/* ====================== نموذج الشراء ====================== */
export function CheckoutScreen() {
  const tx = useT();
  const { cfg } = useDash();
  return (
    <ConfigForm
      section="checkout" title={tx('نموذج الشراء')} desc={tx('اختر الحقول التي تظهر للعميل في صفحة الطلب. كلما قلّت الحقول زادت نسبة التحويل.')}
      fields={[
        { k: 'areas', l: tx('المركز والقرية'), type: 'toggle', text: tx('بعد المحافظة: اختيار المركز ثم القرية/العزبة (مع خيار «أخرى»)') },
        { k: 'phone2', l: tx('رقم هاتف إضافي'), type: 'toggle', text: tx('إظهار حقل رقم بديل') },
        { k: 'email', l: tx('البريد الإلكتروني'), type: 'toggle', text: tx('إظهار حقل البريد') },
        { k: 'address2', l: tx('عنوان إضافي'), type: 'toggle', text: tx('إظهار حقل علامة مميزة/عنوان ثانٍ') },
        { k: 'note', l: tx('ملاحظات'), type: 'toggle', text: tx('إظهار حقل ملاحظات الطلب') },
        { k: 'show_images', l: tx('صور المنتجات'), type: 'toggle', text: tx('إظهار صور المنتجات في ملخص الطلب') },
        { k: 'one_page', l: tx('نموذج مبسط'), type: 'toggle', text: tx('نموذج الطلب السريع داخل صفحة المنتج') },
        { k: 'button_text', l: tx('نص زر الطلب'), full: true },
        { k: 'trust_text', l: tx('نص الثقة تحت الزر'), full: true },
        { k: 'terms_text', l: tx('نص الشروط (اختياري)'), type: 'textarea', rows: 3 },
      ]}
      preview={(d) => (
        <div className="pv">
          <b>{tx('معاينة النموذج')}</b>
          <input className="in" disabled placeholder={tx('الاسم بالكامل')} />
          <input className="in" disabled placeholder={tx('رقم الموبايل')} />
          {d.phone2 && <input className="in" disabled placeholder={tx('رقم إضافي')} />}
          {d.email && <input className="in" disabled placeholder={tx('البريد الإلكتروني')} />}
          <input className="in" disabled placeholder={tx('المحافظة')} />
          {d.areas !== false && <input className="in" disabled placeholder={tx('المركز / القسم')} />}
          {d.areas !== false && <input className="in" disabled placeholder={tx('القرية / العزبة')} />}
          <input className="in" disabled placeholder={tx('العنوان بالتفصيل')} />
          {d.address2 && <input className="in" disabled placeholder={tx('علامة مميزة')} />}
          {d.note && <input className="in" disabled placeholder={tx('ملاحظات (اختياري)')} />}
          <button type="button" className="btn p" disabled style={{ opacity: 1 }}>{d.button_text || tx('اطلب الآن')}</button>
          <small className="mut" style={{ textAlign: 'center' }}>{d.trust_text}</small>
          <small className="mut">{tx('العملة: {1}', [cfg.currency])}</small>
        </div>
      )}
    />
  );
}

/* ====================== صفحة الشكر ====================== */
export function ThankYouScreen() {
  const tx = useT();
  return (
    <ConfigForm
      section="thankyou" title={tx('تعديل صفحة الشكر')} desc={tx('الصفحة التي يراها العميل بعد تأكيد الطلب. حدث الشراء للبكسل يُرسل من هنا.')}
      fields={[
        { k: 'title', l: tx('العنوان'), full: true },
        { k: 'message', l: tx('رسالة الشكر'), type: 'textarea', rows: 4 },
        { k: 'show_wa_confirm', l: tx('تأكيد واتساب'), type: 'toggle', text: tx('زر «أكّد طلبك على واتساب»') },
        { k: 'show_track', l: tx('تتبع الطلب'), type: 'toggle', text: tx('إظهار رابط تتبع الطلب') },
        { k: 'show_share', l: tx('المشاركة'), type: 'toggle', text: tx('زر مشاركة المتجر') },
        { k: 'redirect_url', l: tx('تحويل بعد الطلب (اختياري)'), type: 'ltr', ph: 'https://...', hint: tx('لو كتبت رابطاً يتحول إليه العميل بعد 4 ثوانٍ من ظهور الشكر') },
      ]}
      validate={(d) => (d.redirect_url && !/^https?:\/\//i.test(d.redirect_url) ? tx('رابط التحويل لازم يبدأ بـ https://') : '')}
      preview={(d) => (
        <div className="pv" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 40 }}>✅</div>
          <b style={{ fontSize: 18 }}>{d.title}</b>
          <p style={{ margin: 0 }}>{d.message}</p>
          <small className="mut">{tx('طلب رقم #1024 · الإجمالي 350 ج.م')}</small>
          {d.show_wa_confirm && <span className="btn wa">{tx('تأكيد على واتساب')}</span>}
          {d.show_track && <span className="btn">{tx('تتبع طلبك')}</span>}
          {d.show_share && <span className="btn">{tx('شارك المتجر')}</span>}
        </div>
      )}
    />
  );
}

/* ====================== UI Blocks ====================== */
const KIND_FIELDS = {
  announcement: [{ k: 'text', l: 'نص الإعلان', full: true }, { k: 'link', l: 'رابط (اختياري)', type: 'ltr' }, { k: 'bg', l: 'لون الخلفية', type: 'color' }, { k: 'fg', l: 'لون النص', type: 'color' }],
  countdown: [{ k: 'title', l: 'عنوان العرض', full: true }, { k: 'ends_at', l: 'ينتهي في', type: 'datetime' }, { k: 'button_text', l: 'نص الزر' }, { k: 'link', l: 'رابط الزر', type: 'ltr' }],
  trust: [{ k: 'items', l: 'المميزات: سطر لكل ميزة بصيغة رمز|عنوان|وصف', type: 'lines', rows: 5, ph: '🚚|شحن سريع|لكل المحافظات' }],
  faq: [{ k: 'items', l: 'سطر لكل سؤال بصيغة السؤال|الجواب', type: 'lines', rows: 6, ph: 'هل الدفع عند الاستلام؟|نعم، تدفع للمندوب' }],
  image: [{ k: 'image', l: 'الصورة', type: 'image', folder: 'blocks' }, { k: 'link', l: 'رابط (اختياري)', type: 'ltr' }, { k: 'alt', l: 'وصف الصورة' }],
  video: [{ k: 'url', l: 'رابط فيديو يوتيوب', type: 'ltr', full: true }, { k: 'title', l: 'عنوان (اختياري)' }],
  text: [{ k: 'title', l: 'العنوان' }, { k: 'body', l: 'النص', type: 'textarea', rows: 6 }],
};

export function BlocksScreen() {
  const tx = useT();
  const { say } = useDash();
  const t = useTable('store_blocks', { order: 'sort_order', asc: true, limit: 300 });
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);

  const open = (b) => setEdit(b ? { ...b, content: { ...(b.content || {}) } } : { _new: true, name: '', kind: 'announcement', placement: 'home_top', enabled: true, sort_order: 0, content: { bg: '#6B8E23', fg: '#ffffff' } });

  const save = async () => {
    const c = { ...edit.content };
    const name = String(edit.name || '').trim();
    if (name.length < 2) { say(tx('اكتب اسماً للعنصر (للتمييز فقط)')); return; }
    const k = edit.kind;
    if (k === 'announcement' && !String(c.text || '').trim()) { say(tx('اكتب نص الإعلان')); return; }
    if (k === 'countdown' && !(c.ends_at && new Date(c.ends_at).getTime() > Date.now())) { say(tx('اختر وقت انتهاء في المستقبل')); return; }
    if (k === 'image' && !c.image) { say(tx('اختر صورة')); return; }
    if (k === 'video' && !youtubeId(c.url)) { say(tx('رابط يوتيوب غير صحيح')); return; }
    if (k === 'text' && !String(c.body || '').trim()) { say(tx('اكتب النص')); return; }
    if (c.link && !safeUrl(c.link)) { say(tx('الرابط لازم يبدأ بـ https:// أو /')); return; }
    if (k === 'trust' || k === 'faq') {
      c.items = (Array.isArray(c.items) ? c.items : String(c.items || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);
      if (!c.items.length) { say(tx('أضف سطراً واحداً على الأقل')); return; }
    }
    setBusy(true);
    const row = { name, kind: k, placement: edit.placement, enabled: edit.enabled !== false, sort_order: Number(edit.sort_order) || 0, content: c };
    const res = edit._new ? await t.insert(row) : await t.update(edit.id, row);
    setBusy(false);
    if (res) { setEdit(null); say(tx('✅ تم الحفظ')); }
  };
  const del = async (b) => { if (window.confirm(tx('حذف هذا العنصر؟')) && await t.remove(b.id)) say(tx('تم الحذف')); };

  return (
    <>
      <PageHead title="UI Blocks" sub={tx('{1} عنصر', [t.rows.length])}>
        <button type="button" className="btn p" onClick={() => open(null)}>{tx('+ عنصر جديد')}</button>
      </PageHead>
      <p className="mut dsc">{tx('عناصر جاهزة (إعلان، عدّاد، أسئلة شائعة...) تضعها في أي مكان بالمتجر بدون برمجة.')}</p>
      {t.err && <div className="card errbox">⚠️ {t.err}</div>}
      <div className="card tw">
        {t.loading ? <div className="c"><Spin /></div> : t.rows.length === 0 ? <Empty icon="🧱" t={tx('لا توجد عناصر بعد')} d={tx('أضف شريط إعلان أو عدّاداً تنازلياً للعروض')} /> : (
          <table className="tbl">
            <thead><tr><th>{tx('العنصر')}</th><th>{tx('النوع')}</th><th>{tx('المكان')}</th><th>{tx('مفعّل')}</th><th /></tr></thead>
            <tbody>
              {t.rows.map((b) => (
                <tr key={b.id}>
                  <td><b>{b.name}</b></td>
                  <td>{(BLOCK_KINDS[b.kind] || {}).icon} {(BLOCK_KINDS[b.kind] || {}).ar || b.kind}</td>
                  <td>{BLOCK_PLACEMENTS[b.placement] || b.placement}</td>
                  <td><Tog on={b.enabled !== false} set={(v) => t.update(b.id, { enabled: v })} /></td>
                  <td className="acts">
                    <button type="button" className="btn sm" onClick={() => open(b)}>{tx('تعديل')}</button>
                    <button type="button" className="btn sm dng" onClick={() => del(b)}>{tx('حذف')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {edit && (
        <Modal
          wide t={edit._new ? tx('عنصر جديد') : tx('تعديل العنصر')} x={() => setEdit(null)}
          foot={<><button type="button" className="btn" onClick={() => setEdit(null)}>{tx('إلغاء')}</button><button type="button" className="btn p" disabled={busy} onClick={save}>{busy ? '...' : tx('حفظ')}</button></>}
        >
          <div className="fgrid">
            <Field l={tx('اسم داخلي')}><input className="in" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field l={tx('النوع')}>
              <select className="in" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value, content: e.target.value === 'announcement' ? { bg: '#6B8E23', fg: '#ffffff' } : {} })}>
                {Object.entries(BLOCK_KINDS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.ar}</option>)}
              </select>
            </Field>
            <Field l={tx('مكان الظهور')}>
              <select className="in" value={edit.placement} onChange={(e) => setEdit({ ...edit, placement: e.target.value })}>
                {Object.entries(BLOCK_PLACEMENTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field l={tx('الترتيب')}><input className="in num" type="number" value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: e.target.value })} /></Field>
          </div>
          <FieldsGrid fields={KIND_FIELDS[edit.kind] || []} draft={edit.content} set={(k, v) => setEdit((e) => ({ ...e, content: { ...e.content, [k]: v } }))} />
        </Modal>
      )}
    </>
  );
}

/* ====================== رفع ملفات التصاميم ====================== */
export function AssetsScreen() {
  const tx = useT();
  const { uid, say } = useDash();
  const t = useTable('store_assets', { order: 'created_at', limit: 500 });
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    let ok = 0;
    for (const f of files.slice(0, 10)) {
      try {
        const r = await uploadAsset(uid, f, 'designs');
        if (await t.insert({ name: f.name, url: r.url, path: r.path, kind: f.type || 'file', size: f.size })) ok += 1;
      } catch (err) { say(`${f.name}: ${err.message || tx('تعذر الرفع')}`); }
    }
    setBusy(false);
    if (ok) say(tx('✅ تم رفع {1} ملف', [ok]));
  };
  const del = async (a) => {
    if (!window.confirm(tx('حذف «{1}»؟ لو كان مستخدماً في المتجر سيتوقف ظهوره.', [a.name]))) return;
    await removeAsset(a.path);
    if (await t.remove(a.id)) say(tx('تم الحذف'));
  };

  return (
    <>
      <PageHead title={tx('رفع ملفات التصاميم')} sub={tx('{1} ملف', [t.rows.length])}>
        <button type="button" className="btn p" disabled={busy} onClick={() => ref.current?.click()}>{busy ? tx('جاري الرفع...') : tx('⬆️ رفع ملفات')}</button>
        <input ref={ref} type="file" multiple hidden onChange={pick} />
      </PageHead>
      <p className="mut dsc">{tx('ارفع صورك وتصاميمك (حتى 8MB للملف) وانسخ الرابط لاستخدامه في أي مكان بالمتجر.')}</p>
      {t.err && <div className="card errbox">⚠️ {t.err}</div>}
      {t.loading ? <div className="c"><Spin /></div> : t.rows.length === 0 ? <div className="card"><Empty icon="🗃️" t={tx('لا توجد ملفات بعد')} /></div> : (
        <div className="grid4">
          {t.rows.map((a) => (
            <div className="card" key={a.id} style={{ padding: 12 }}>
              {/^image\//.test(a.kind || '') || /\.(png|jpe?g|webp|gif|svg)$/i.test(a.name) ? (
                <img src={a.url} alt={a.name} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 12, marginBottom: 8 }} />
              ) : <div className="thumb ph" style={{ width: '100%', height: 120, marginBottom: 8, fontSize: 34 }}>📄</div>}
              <b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.name}</b>
              <small className="mut num">{sizeText(a.size)} · {fday(a.created_at)}</small>
              <div className="row" style={{ marginTop: 8, marginBottom: 0 }}>
                <CopyBtn text={a.url} label={tx('نسخ الرابط')} />
                <button type="button" className="btn sm dng" onClick={() => del(a)}>{tx('حذف')}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
