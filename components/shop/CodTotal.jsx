'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useT } from '../I18n';
import { useShop } from './StoreContext';
import { GOVERNORATES, money } from '../../lib/storeKit';
import { numVal } from '../../lib/siteNumbers';
import { readGov, writeGov, onGov } from './govPick';

/* «هتدفع كام عند الباب»: سعر المنتج + شحن المحافظة، مجموع واحد قبل السلة.
   مصدر الشحن: مناطق المتجر، وبعدها سعر الشحن الافتراضي من شاشة الأرقام.
   لو مفيش سعر شحن معروف خالص، البلوك ما بيظهرش. */
export default function CodTotal({ price }) {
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

  /* قبل ما العميل يختار محافظة، مفيش رقم واحد بيتقال: مفيش سعر ولا شحن ولا إجمالي،
     عشان ما نطبعش رقم يتغير بعد كده في السلة. */
  const zone = list.find((x) => x.governorate === gov) || null;
  const isFree = !!(freeAt && price >= freeAt);
  const ship = !gov ? null : isFree ? 0 : (zone && Number(zone.price) >= 0 ? Number(zone.price) : fallback);
  /* محافظة من غير سعر خاص بها = رقم تقديري، وبنقولها صريحة */
  const estimated = !!gov && !isFree && !zone && fallback != null;
  /* لو المحافظة المختارة مالهاش سعر ومفيش سعر افتراضي، البلوك كله بيتشال بدل ما يطبع صفر */
  if (gov && ship == null) return null;
  const total = ship == null ? null : (Number(price) || 0) + ship;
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
            <small>{tx('سعر المنتج')} <b className="num">{money(price, cur)}</b></small>
            <small>
              {tx('الشحن')} <b className="num">{ship === 0 ? tx('مجاني') : money(ship, cur)}</b>
              {estimated ? <span className="cod-est"> · {tx('شحن تقديري')}</span> : null}
            </small>
            <span className="cod-tot">{tx('الإجمالي عند الباب')} <b className="num">{money(total, cur)}</b></span>
          </div>
        )}
      </div>
    </div>
  );
}
