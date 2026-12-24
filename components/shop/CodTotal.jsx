'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useT } from '../I18n';
import { useShop } from './StoreContext';
import { GOVERNORATES, money } from '../../lib/storeKit';
import { numVal } from '../../lib/siteNumbers';

/* «هتدفع كام عند الباب»: سعر المنتج + شحن المحافظة، مجموع واحد قبل السلة.
   مصدر الشحن: مناطق المتجر، وبعدها سعر الشحن الافتراضي من شاشة الأرقام.
   لو مفيش سعر شحن معروف خالص، البلوك ما بيظهرش. */
export default function CodTotal({ price }) {
  const tx = useT();
  const { slug, cfg, cur, zones } = useShop();
  const list = useMemo(() => (zones || []).filter((z) => z && z.enabled !== false), [zones]);
  const govs = useMemo(() => (list.length ? list.map((z) => z.governorate) : GOVERNORATES.map((g) => g[0])), [list]);
  const storeKey = `spike_gov_${slug}`;
  const [gov, setGov] = useState('');
  useEffect(() => { try { const v = localStorage.getItem(storeKey); if (v && govs.includes(v)) setGov(v); } catch { /* تجاهل */ } }, [storeKey, govs]);
  const pick = (e) => { const v = e.target.value; setGov(v); try { localStorage.setItem(storeKey, v); } catch { /* تجاهل */ } };

  const freeAt = numVal(cfg, 'free_ship');
  const fallback = numVal(cfg, 'ship_default');
  const ship = useMemo(() => {
    if (freeAt && price >= freeAt) return 0;
    const z = list.find((x) => x.governorate === gov);
    if (z && Number(z.price) >= 0) return Number(z.price);
    if (fallback != null) return fallback;
    return null;
  }, [freeAt, fallback, gov, list, price]);

  if (ship === null) return null;
  const total = (Number(price) || 0) + ship;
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
        <div className="cod-s">
          <small>{tx('سعر المنتج')} <b className="num">{money(price, cur)}</b></small>
          <small>{tx('الشحن')} <b className="num">{ship === 0 ? tx('مجاني') : money(ship, cur)}</b></small>
          <span className="cod-tot">{tx('الإجمالي عند الباب')} <b className="num">{money(total, cur)}</b></span>
        </div>
      </div>
    </div>
  );
}
