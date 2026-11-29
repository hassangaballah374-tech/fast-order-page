import InfoPage, { LegalBody, kv } from '../../components/InfoPage';
import { getBrand } from '../../lib/brandServer';
import { brandText } from '../../lib/brand';
import { TERMS_DEFAULT, TERMS_DEFAULT_EN, legalFill, parseLegal } from '../../lib/legalText';
import { getT } from '../../lib/i18n/server';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return { title: getT().T('شروط الاستخدام') };
}

export default async function TermsPage() {
  const { T, lang } = getT();
  const o = await kv(['terms_text', 'contact_email', 'contact_whatsapp']);
  const brand = await getBrand();
  const text = brandText(legalFill(o.terms_text || (lang === 'en' ? TERMS_DEFAULT_EN : TERMS_DEFAULT), lang, { email: o.contact_email, whatsapp: o.contact_whatsapp }), brand);
  return (
    <InfoPage title={brandText(T('شروط استخدام منصة سبايك'), brand)} current="/terms">
      <LegalBody sections={parseLegal(text)} />
    </InfoPage>
  );
}
