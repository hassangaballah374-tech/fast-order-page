'use client';
import { useT } from '../I18n';
import React from 'react';
import BundleCard from './BundleCard';

/* صفحة الباقات: كل باقات المتجر في شبكة واحدة */
export default function BundlesView({ bundles = [], title = '' }) {
  const tx = useT();
  const list = Array.isArray(bundles) ? bundles : [];
  return (
    <div className="wrap sec">
      <div className="sh"><h1>{tx(title || 'الباقات')}</h1><p>{tx('أكتر من منتج مع بعض بسعر واحد، بدل ما تشتريهم لوحدهم.')}</p></div>
      {!list.length ? (
        <div className="empty"><div style={{ fontSize: 48 }}>🎁</div><h2>{tx('مفيش باقات حالياً')}</h2></div>
      ) : (
        <div className="grid">{list.map((b) => <BundleCard key={b.id} b={b} />)}</div>
      )}
    </div>
  );
}
