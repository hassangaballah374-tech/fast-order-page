'use client';
import { useEffect } from 'react';
import { trNow } from '../lib/i18n';

export default function GlobalError({ error, reset }) {
  useEffect(() => { try { console.error('APP_ERROR', error?.message); } catch { /* تجاهل */ } }, [error]);
  const en = trNow('الرئيسية') !== 'الرئيسية';
  return (
    <main dir={en ? 'ltr' : 'rtl'} style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#ECF3FD', color: '#0f172a', fontFamily: 'Cairo, system-ui, sans-serif', textAlign: 'center' }}>
      <div style={{ maxWidth: 420 }}>
        <div style={{ fontSize: 48 }}>⚠️</div>
        <h1 style={{ fontSize: 22, margin: '10px 0 6px' }}>{trNow('حصلت مشكلة غير متوقعة')}</h1>
        <p style={{ opacity: .7, margin: '0 0 20px', lineHeight: 1.8 }}>{trNow('جرّب تاني، ولو المشكلة فضلت ارجع للرئيسية.')}</p>
        {error?.message ? <p dir="ltr" style={{ fontSize: 11, opacity: .55, margin: '0 0 16px', wordBreak: 'break-word', fontFamily: 'monospace' }}>{String(error.message).slice(0, 200)}</p> : null}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button type="button" onClick={() => reset()} style={{ background: '#014D6F', color: '#fff', border: 0, padding: '12px 24px', borderRadius: 12, fontWeight: 800, cursor: 'pointer', font: 'inherit' }}>{trNow('حاول تاني')}</button>
          <a href="/" style={{ border: '1px solid #94a3b8', color: 'inherit', padding: '12px 24px', borderRadius: 12, fontWeight: 800, textDecoration: 'none' }}>{trNow('الرئيسية')}</a>
        </div>
      </div>
    </main>
  );
}
