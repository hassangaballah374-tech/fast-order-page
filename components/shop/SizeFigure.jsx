'use client';
import React from 'react';
import Link from 'next/link';
import { useT } from '../I18n';
import { useShop } from './StoreContext';
import Mannequin from './Mannequin';
import { SIZES, parseSize } from '../../lib/mannequin';

/* مانيكان صغير جنب المقاسات: جسمه بيتغيّر مع المقاس اللي العميل بيختاره، وبيفتح غرفة القياس كاملة.
   بيظهر بنفس شرط «مش عارف مقاسك»: المقاسات متشغّلة وفي جدول مقاسات للمنتج. */
export default function SizeFigure({ chart, values = [], size, garment = null, pid }) {
  const tx = useT();
  const { base } = useShop();
  if (!chart) return null;
  const raw = parseSize(size);
  const at = values.indexOf(size);
  const idx = raw >= 0 ? raw : (values.length > 1 && at >= 0 ? Math.round((at / (values.length - 1)) * 7) : 2);
  const label = size || SIZES[idx];
  const worn = garment && garment.image ? [{ id: String(pid), slot: garment.slot || 'top', image: garment.image }] : [];
  return (
    <div className="opt-fig">
      <div className="opt-fig-b" role="img" aria-label={tx('الموديل بالمقاس') + ' ' + label}>
        <Mannequin size={idx} garmentSize={idx} worn={worn} />
      </div>
      <div className="opt-fig-c"><b className="num">{label}</b><span>{tx('على الموديل')}</span></div>
      <Link href={`${base}/fitting?p=${encodeURIComponent(String(pid))}`} className="opt-fig-l">{tx('غرفة القياس')}</Link>
    </div>
  );
}
