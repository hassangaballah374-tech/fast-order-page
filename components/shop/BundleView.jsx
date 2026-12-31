'use client';
import { useT } from '../I18n';
import React, { useState } from 'react';
import Link from 'next/link';
import { useShop } from './StoreContext';
import { useAddBundle } from './bundleKit';
import { money } from '../../lib/storeKit';
import { BUNDLE_REASON } from '../../lib/bundles';

/* صفحة الباقة: صورتها، اللي جواها بأسعاره، سعر الباقة والوفر، وإضافة للسلة مرة واحدة */
export default function BundleView({ b }) {
  const tx = useT();
  const { base, cur } = useShop();
  const addBundle = useAddBundle();
  const [qty, setQty] = useState(1);
  const [shot, setShot] = useState(0);
  if (!b) return null;
  const images = (b.images || []).length ? b.images : (b.items || []).map((i) => i.image).filter(Boolean).slice(0, 6);
  const main = images[Math.min(shot, Math.max(0, images.length - 1))] || '';
  const max = Math.max(1, Number(b.max_qty) || 1);
  const off = b.saved_pct > 0 ? b.saved_pct : 0;
  const note = b.reason ? (BUNDLE_REASON[b.reason] || '') : '';

  return (
    <div className="wrap">
      <div className="bnd-pv">
        <div>
            {main ? <div className="bnd-main"><img src={main} alt={b.title} /></div> : <div className="bnd-main" style={{ display: 'grid', placeItems: 'center', fontSize: 56 }}>🎁</div>}
          {images.length > 1 ? (
            <div className="bnd-th">
              {images.map((u, i) => (
                <button key={u + i} type="button" className={i === shot ? 'act' : ''} onClick={() => setShot(i)} aria-label={tx('صورة {1}', [i + 1])}>
                  <img src={u} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <h1>{b.title}</h1>
          <div className="mut num">{tx('{1} قطع بسعر واحد', [b.pieces])}</div>
          <div className="price">
            <b className="num">{money(b.price, cur)}</b>
            {b.parts_total > b.price ? <span className="old num">{money(b.parts_total, cur)}</span> : null}
            {off > 0 ? <span className="save">{tx('وفّر {1}%', [off])}</span> : null}
          </div>
          {b.saved > 0 ? <p className="mut" style={{ fontSize: 14 }}>{tx('بدل ما تشتريهم لوحدهم: {1}. بتوفّر {2}.', [money(b.parts_total, cur), money(b.saved, cur)])}</p> : null}

          <div style={{ margin: '14px 0' }}>
            <b>{tx('الباقة فيها')}</b>
            {(b.items || []).map((i) => (
              <div key={i.product_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', border: '1px solid var(--ln)', borderRadius: 12, marginTop: 8 }}>
                {i.image ? <img src={i.image} alt="" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', flex: 'none' }} /> : <div style={{ width: 48, height: 48, borderRadius: 10, background: 'var(--ln)', flex: 'none' }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link href={`${base}/p/${i.product_id}`}><b>{i.title}</b></Link>
                  <div className="mut" style={{ fontSize: 13 }}>
                    {i.qty > 1 ? `×${i.qty} ` : ''}{Object.entries(i.options || {}).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                  </div>
                </div>
                <span className="num mut">{i.price_blocked ? tx('السعر غير متاح') : money(i.unit_price * i.qty, cur)}</span>
              </div>
            ))}
          </div>

          {b.description ? <p className="mut" style={{ whiteSpace: 'pre-line' }}>{b.description}</p> : null}

          {b.available ? (
            <>
              <div className="row" style={{ marginTop: 10, alignItems: 'center' }}>
                <div className="qty">
                  <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label={tx('إنقاص')}>−</button>
                  <span className="num">{qty}</span>
                  <button type="button" onClick={() => setQty(Math.min(max, qty + 1))} disabled={qty >= max} aria-label={tx('زيادة')}>+</button>
                </div>
                <button type="button" className="b p" onClick={() => addBundle(b, qty)}>{tx('أضف الباقة للسلة · {1}', [money(b.price * qty, cur)])}</button>
              </div>
              <p className="mut" style={{ fontSize: 13 }}>{tx('الدفع عند الاستلام · معاينة قبل الدفع')}</p>
            </>
          ) : (
            <div className="err" style={{ marginTop: 10 }}>{tx(note || 'الباقة مش متاحة حالياً')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
