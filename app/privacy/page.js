import InfoPage, { LegalBody, kv } from '../../components/InfoPage';
import { getBrand } from '../../lib/brandServer';
import { brandText } from '../../lib/brand';
import { PRIVACY_DEFAULT, PRIVACY_DEFAULT_EN, legalFill, parseLegal } from '../../lib/legalText';
import { getT } from '../../lib/i18n/server';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return { title: getT().T('سياسة الخصوصية') };
}

export default async function PrivacyPage() {
  const { T, lang } = getT();
  const o = await kv(['privacy_text', 'contact_email', 'contact_whatsapp']);
  const brand = await getBrand();
  const text = brandText(legalFill(o.privacy_text || (lang === 'en' ? PRIVACY_DEFAULT_EN : PRIVACY_DEFAULT), lang, { email: o.contact_email, whatsapp: o.contact_whatsapp }), brand);
  return (
    <InfoPage title="سياسة الخصوصية" current="/privacy">
      <LegalBody sections={parseLegal(text)} />
    </InfoPage>
  );
}
