'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useT } from '../../I18n';
import { useDash, PageHead, Tog } from '../ui';
import { NUM_DEFS } from '../../../lib/siteNumbers';

/* شاشة واحدة لكل رقم أو شرط في المتجر: القيمة، شرط اختياري يظهر معاها، ومفتاح إظهار.
   القيمة الفاضية = المتجر مايعرضش حاجة خالص. */

const GROUPS = [
  ['shipping', 'الشحن والتوصيل'],
  ['policies', 'الاسترجاع والاستبدال'],
  ['offer', 'عرض أول طلب'],
  ['product', 'المنتج والمقاس'],
  ['cart', 'السلة'],
  ['protection', 'حماية الطلبات'],
  ['timing', 'توقيت النوافذ المنبثقة'],
  ['money', 'العملة'],
  ['text', 'نصوص بالإنجليزي'],
];

const LABEL = {
  free_ship: 'الشحن المجاني يبدأ من',
  ship_default: 'سعر الشحن الافتراضي',
  delivery_days: 'مدة التوصيل (أيام)',
  returns_days: 'مدة الاسترجاع (أيام)',
  size_exchange: 'استبدال المقاس',
  first_code: 'كود أول طلب',
  low_stock: 'آخر كام قطعة تتحسب «آخر كمية»',
  scarcity_threshold: 'عدّاد «باقي N قطع»: يظهر لما المخزون يقل عن',
  size_unit: 'تحويل سم/بوصة في دليل المقاسات',
  protect_dup_hours: 'منع تكرار الطلب لنفس الرقم (ساعات)',
  protect_max_orders: 'أقصى عدد طلبات من نفس الرقم في اليوم',
  protect_min_fill: 'أقل مدة لملء الطلب (ثواني)',
  protect_high_value: 'حد الطلب المرتفع (يتراجع يدوياً)',
  popup_delay: 'ظهور أول نافذة (ثواني)',
  popup_interval: 'الفاصل بين النوافذ (ثواني)',
  downsell_delay: 'ظهور عرض الاسترجاع (ثواني)',
  popup_max: 'أقصى عدد نوافذ في الزيارة',
  qty_max: 'أقصى كمية للسطر الواحد في السلة',
  currency_code: 'كود العملة (ISO)',
  announcement_en: 'شريط الإعلان بالإنجليزي',
};

const COND_LABEL = {
  delivery_days: 'شرط يظهر مع المدة (مثال: القاهرة والجيزة)',
  returns_days: 'شرط يظهر مع المدة (اختياري)',
  size_exchange: 'عدد الأيام (اختياري)',
  first_code: 'الجملة اللي تظهر مع الكود',
};

const HINT = {
  currency_code: 'بيستخدم في البكسلات وبيانات جوجل. الافتراضي EGP.',
  announcement_en: 'اتركه فاضي والمتجر هيعرض نص الإعلان العربي زي ما هو.',
  low_stock: 'المخزون بيتقرأ لكل مقاس من المنتج نفسه. قفله أو سيبه فاضي ومفيش أي سطر بيظهر.',
  size_unit: 'بيضيف زرار سم/بوصة في دليل المقاسات. القياسات بتتخزن سم مرة واحدة.',
  qty_max: 'حد أمان للسلة. أقصى قيمة 99، ولو الخانة فاضية بيفضل 50.',
  scarcity_threshold: 'سيبها فاضية أو اقفلها والسطر مش بيظهر خالص. لو التاجر حاطط رقم في شاشة «عدّاد الندرة» القديمة، الرقم ده هو اللي بيحكم.',
  returns_days: 'مدة الاسترجاع وعد للعميل. لو مش محددة، مفيش سطر استرجاع بيظهر في صفحة المنتج.',
  ship_default: 'ده السعر اللي بيتحسب لحد ما تحدد سعر شحن لكل محافظة. لو خليته فاضي، الشحن بيتأكد على واتساب.',
};

export function NumbersScreen() {
  const tx = useT();
  const { cfg, saveCfg, say, cur } = useDash();
  const [draft, setDraft] = useState(() => ({ ...(cfg.nums || {}) }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDraft({ ...(cfg.nums || {}) }); setDirty(false); }, [cfg.nums]);

  const box = (k) => draft[k] || {};
  const set = (k, patch) => { setDraft((d) => ({ ...d, [k]: { ...(d[k] || {}), ...patch } })); setDirty(true); };

  const groups = useMemo(() => GROUPS.map(([g, title]) => [g, title, NUM_DEFS.filter((x) => x.g === g)]).filter((x) => x[2].length), []);

  const save = async () => {
    setBusy(true);
    const ok = await saveCfg('nums', draft);
    setBusy(false);
    if (ok) { setDirty(false); say(tx('✅ تم الحفظ وسيظهر في المتجر فوراً')); }
  };

  return (
    <>
      <PageHead title={tx('الأرقام والشروط')} sub={tx('كل رقم في المتجر بيتحدد من هنا')}>
        <button type="button" className="btn p" disabled={!dirty || busy} onClick={save}>{busy ? tx('جاري الحفظ...') : dirty ? tx('حفظ التغييرات') : tx('محفوظ ✓')}</button>
      </PageHead>
      <p className="mut dsc">{tx('أي خانة تسيبها فاضية أو مفتاح تقفله، الرقم مايتعرضش في المتجر خالص — مش صفر ومش شرطة.')}</p>
      {groups.map(([g, title, defs]) => (
        <div className="card" key={g} style={{ marginBottom: 14 }}>
          <h3 style={{ marginTop: 0 }}>{tx(title)}</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            {defs.map((d) => {
              const b = box(d.k);
              const on = b.on !== undefined ? !!b.on : d.on !== false;
              const text = !!d.text;
              return (
                <div key={d.k} style={{ display: 'grid', gridTemplateColumns: '44px 1fr 150px', gap: 10, alignItems: 'center', opacity: on ? 1 : 0.55 }}>
                  <Tog on={on} set={(v) => set(d.k, { on: v })} />
                  <div style={{ minWidth: 0 }}>
                    <div>{tx(LABEL[d.k] || d.k)}{d.k === 'free_ship' || d.k === 'ship_default' || d.k === 'protect_high_value' ? ` (${cur})` : ''}</div>
                    {HINT[d.k] ? <small className="hint">{tx(HINT[d.k])}</small> : null}
                  </div>
                  <div style={{ display: 'grid', gap: 6 }}>
                    {d.flag ? null : <input className={'in' + (text ? '' : ' num')} type={text ? 'text' : 'number'} min={text ? undefined : 0}
                      value={b.v !== undefined ? b.v : (d.v === '' ? '' : d.v)}
                      placeholder={d.v === '' ? '—' : String(d.v)}
                      onChange={(e) => set(d.k, { v: e.target.value })} />}
                    {d.cond || d.days ? (
                      <input className={'in' + (d.days ? ' num' : '')} type={d.days ? 'number' : 'text'} min={d.days ? 0 : undefined}
                        value={b.c || ''} placeholder={tx(COND_LABEL[d.k] || 'شرط (اختياري)')}
                        onChange={(e) => set(d.k, { c: e.target.value })} />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
