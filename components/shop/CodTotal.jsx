'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useT } from '../I18n';
import { useShop } from './StoreContext';
import { GOVERNORATES, money } from '../../lib/storeKit';
import { numVal } from '../../lib/siteNumbers';
import { readGov, writeGov, onGov } from './govPick';

/* «هتدفع كام عند الباب»: سعر التركيبة × الكمية + شحن المحافظة + رسوم الدفع عند الاستلام،
   الرقم اللي المندوب بيقبضه فعلاً. الكوبون مش داخل (بيتحسب في السلة)، فالبلوك تقديري للسطر.
   مصدر الشحن: مناطق المتجر، وبعدها سعر الشحن الافتراضي من شاشة الأرقام.
   لو مفيش سعر شحن معروف خالص، البلوك ما بيظهرش. */
export default function CodTotal({ price, qty = 1 }) {
  const tx = useT();
  const { slug, cfg, cur, zones } = useShop();
  const list = useMemo(() => (zones || []).filter((z) => z && z.enabled !== false), [zones]);
  const govs = useMemo(() => (list.length ? list.map((z) => z.governorate) : GOVERNORATES.map((g) => g[0])), [list]);
  const [gov, setGov] = useState('');
  /* المحافظة مشتركة مع نموذج الطلب (نفس المفتاح) عشان الإجمالي هنا وتحت يبقى نفس الرقم */
  useEffect(() => { const v = readGov(slug); if (v && govs.includes(v)) setGov(v); }, [slug, govs]);
  useEffect(() => onGov(slug, (v) => setGov(v && govs.includes(v) ? v : '')), [slug, govs]);
  const pick = (e) => { const v = e.target.value; setGov(v); writeGov(slug, v); };

  const freeAt = numVal(cfg, 'free_ship');
  const fallback = numVal(cfg, 'ship_default');
  /* مفيش أي سعر شحن معروف ⇒ البلوك ما بيظهرش أصلاً */
  if (!list.length && fallback == null) return null;
  /* السعر مش رقم (تركيبة مقفولة من priceFor) ⇒ البلوك ما بيطبعش رقم خالص */
  if (!(Number(price) > 0)) return null;

  /* قبل ما العميل يختار محافظة، مفيش رقم واحد بيتقال: مفيش سعر ولا شحن ولا إجمالي،
     عشان ما نطبعش رقم يتغير بعد كده في السلة. */
  const zone = list.find((x) => x.governorate === gov) || null;
  /* إجمالي السطر = سعر التركيبة المختارة × الكمية، عشان الرقم ده يطابق إجمالي الطلب */
  const q = Math.max(1, Number(qty) || 1);
  const lineTotal = Math.round((Number(price) || 0) * q * 100) / 100;
  /* رسوم الدفع عند الاستلام: المندوب بيقبضها، فلازم تبان في الرقم ده */
  const codFee = Math.max(0, Number(cfg.payment?.cod_fee) || 0);
  const isFree = !!(freeAt && lineTotal >= freeAt);
  const ship = !gov ? null : isFree ? 0 : (zone && Number(zone.price) >= 0 ? Number(zone.price) : fallback);
  /* محافظة من غير سعر خاص بها = رقم تقديري، وبنقولها صريحة */
  const estimated = !!gov && !isFree && !zone && fallback != null;
  /* لو المحافظة المختارة مالهاش سعر ومفيش سعر افتراضي، البلوك كله بيتشال بدل ما يطبع صفر */
  if (gov && ship == null) return null;
  const total = ship == null ? null : Math.round((lineTotal + ship + codFee) * 100) / 100;
  return (
    <div className="cod">
      <b className="cod-t">{tx('هتدفع كام عند الباب')}</b>
      <div className="cod-r">
        <label className="cod-g">
          <span>{tx('المحافظة')}</span>
          <select className="in" value={gov} onChange={pick} aria-label={tx('المحافظة')}>
            <option value="">{tx('اختر محافظتك')}</option>
            {govs.map((g) => <option key={g} value={g}>{tx(g)}</option>)}
          </select>
        </label>
        {total == null ? (
          <p className="cod-hint">{tx('اختار محافظتك عشان تشوف الإجمالي عند الباب')}</p>
        ) : (
          <div className="cod-s">
            <small>{tx('سعر المنتج')}{q > 1 ? <span className="num" style={{ marginInlineStart: 4 }}>×{q}</span> : null} <b className="num">{money(lineTotal, cur)}</b></small>
            <small>
              {tx('الشحن')} <b className="num">{ship === 0 ? tx('مجاني') : money(ship, cur)}</b>
              {estimated ? <span className="cod-est"> · {tx('شحن تقديري')}</span> : null}
            </small>
            {codFee > 0 ? <small>{tx('رسوم الدفع عند الاستلام')} <b className="num">{money(codFee, cur)}</b></small> : null}
            <span className="cod-tot">{tx('الإجمالي عند الباب')} <b className="num">{money(total, cur)}</b></span>
          </div>
        )}
      </div>
    </div>
  );
}
