'use client';
import React from 'react';
import Link from 'next/link';
import { useT } from '../I18n';
import { useShop } from './StoreContext';
import { money, effectivePrice, valueSoldOut } from '../../lib/storeKit';

/* «كمّل اللوك»: منتج واحد مرتبط بسعره وزرار الإضافة. لو مفيش منتج مرتبط ما بيظهرش حاجة. */
export default function LookBlock({ product: p }) {
  const tx = useT();
  const { base, cur, add } = useShop();
  if (!p) return null;
  const price = effectivePrice(p);
  const hasOptions = Array.isArray(p.variants) && p.variants.some((g) => (g.values || []).length);
  const sold = p.track_stock !== false && Number(p.stock_quantity) <= 0;
  const img = (p.images || [])[0] || '';
  const href = `${base}/p/${p.id}`;
  return (
    <div className="look">
      <b className="look-t">{tx('كمّل اللوك')}</b>
      <div className="look-r">
        <Link href={href} className="look-im">{img ? <img src={img} alt={p.title} loading="lazy" /> : null}</Link>
        <div className="look-b">
          <Link href={href} className="look-n">{p.title}</Link>
          <span className="look-p num">{money(price, cur)}</span>
        </div>
        {sold ? <span className="look-so">{tx('نفد')}</span> : hasOptions ? (
          <Link href={href} className="b sm look-a">{tx('اختار')}</Link>
        ) : (
          <button type="button" className="b sm look-a" onClick={() => add({ product_id: p.id, title: p.title, price, image: img, qty: 1, options: {} })}>{tx('أضف للسلة')}</button>
        )}
      </div>
    </div>
  );
}
