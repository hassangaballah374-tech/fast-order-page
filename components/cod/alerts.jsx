'use client';

import React from 'react';
import Icon from './icons';
import { SEV_LABEL } from '../../lib/cod/angles';

/* تنبيهات المشروع: كل تنبيه بيقول المشكلة والحل، وفيه زر «تمام، لليوم»
   بيخفيه لحد بكرة بس (الإخفاء محفوظ في قاعدة البيانات). */
export default function Alerts({ alerts = [], onDismiss }) {
  if (!alerts.length) return null;
  return (
    <div className="alerts" role="region" aria-label="تنبيهات المشروع">
      {alerts.map((a, i) => (
        <div key={a.key} className={`alert ${a.sev}`} style={{ animationDelay: `${i * 60}ms` }}>
          <span className="al-ic"><Icon name={a.sev === 'good' ? 'spark' : 'bell'} size={14} /></span>
          <div className="al-body">
            <p className="al-sev">{SEV_LABEL[a.sev] || 'تنبيه'}</p>
            <strong>{a.title}</strong>
            <p>{a.text}</p>
            <p className="al-act">{a.action}</p>
          </div>
          {onDismiss ? (
            <button type="button" className="btn ghost sm" onClick={() => onDismiss(a.key)}>تمام، لليوم</button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
