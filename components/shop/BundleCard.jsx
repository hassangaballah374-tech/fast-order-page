'use client';
import { useT } from '../I18n';
import React from 'react';
import Link from 'next/link';
import { useShop } from './StoreContext';
import { useAddBundle } from './bundleKit';
import { money } from '../../lib/storeKit';
import { BUNDLE_REASON } from '../../lib/bundles';

/* كارت الباقة في المتجر: صورة + «N قطع بسعر واحد» + السعر مقابل مجموع القطع */
export default function BundleCard({ b, compact = false }) {
  const tx = useT();
  const { base, cur } = useShop();
  const addBundle = useAddBundle();
  if (!b) return null;
  const img = (b.images || [])[0] || (b.items[0] && b.items[0].image) || '';
  const off = b.saved_pct > 0 ? b.saved_pct : 0;

  return (
    <div className="pc">
      <Link href={`${base}/b/${b.id}`} className="pc-img" aria-label={b.title}>
        {img ? <img src={img} alt={b.title} loading="lazy" /> : <span style={{ fontSize: 40 }}>🎁</span>}
      </Link>
      <span className="bdg">{off > 0 ? tx('وفّر {1}%', [off]) : tx('باقة')}</span>
      <div className="pc-b">
        <Link href={`${base}/b/${b.id}`} className="pc-t">{b.title}</Link>
        <div className="mut num" style={{ fontSize: 13, marginBottom: 4 }}>{tx('{1} قطع بسعر واحد', [b.pieces])}</div>
        {!compact && b.items.length ? (
          <small className="mut" style={{ display: 'block', marginBottom: 8 }}>{b.items.map((i) => `${i.title} ×${i.qty}`).join(tx(' + '))}</small>
        ) : null}
        <div className="pc-p">
          <b className="num">{money(b.price, cur)}</b>
          {b.parts_total > b.price ? <span className="old num">{money(b.parts_total, cur)}</span> : null}
        </div>
        {b.available ? (
          <button type="button" className="b p sm blk" onClick={() => addBundle(b, 1)}>{tx('أضف الباقة')}</button>
        ) : (
          <button type="button" className="b sm blk" disabled title={tx(BUNDLE_REASON[b.reason] || '')}>{tx(BUNDLE_REASON[b.reason] || 'غير متاحة')}</button>
        )}
      </div>
    </div>
  );
}
