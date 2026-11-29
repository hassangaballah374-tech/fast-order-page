import Link from 'next/link';
import SpikeLogo from '../components/SpikeLogo';
import { getT } from '../lib/i18n/server';

export function generateMetadata() {
  return { title: getT().T('الصفحة غير موجودة') };
}

export default function NotFound() {
  const { T, dir } = getT();
  return (
    <main dir={dir} style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#ECF3FD', color: '#0f172a', fontFamily: 'Cairo, system-ui, sans-serif', textAlign: 'center' }}>
      <div style={{ maxWidth: 420 }}>
        <SpikeLogo dark={false} style={{ height: 44, margin: '0 auto 18px' }} />
        <div style={{ fontSize: 64, fontWeight: 900, color: '#014D6F', lineHeight: 1 }}>404</div>
        <h1 style={{ fontSize: 22, margin: '10px 0 6px' }}>{T('الصفحة دي مش موجودة')}</h1>
        <p style={{ opacity: .7, margin: '0 0 20px', lineHeight: 1.8 }}>{T('ممكن الرابط اتغيّر أو اتحذف. ارجع للرئيسية وكمّل من هناك.')}</p>
        <Link href="/" style={{ display: 'inline-block', background: '#014D6F', color: '#fff', padding: '12px 24px', borderRadius: 12, fontWeight: 800, textDecoration: 'none' }}>{T('الرئيسية')}</Link>
      </div>
    </main>
  );
}
