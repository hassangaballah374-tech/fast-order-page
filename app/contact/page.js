import InfoPage, { Sec, kv } from '../../components/InfoPage';
import { getT } from '../../lib/i18n/server';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return { title: getT().T('تواصل معنا') };
}

const SUPPORT_EMAIL = 'spike.eg.stor@gmail.com';
const SUPPORT_WA = '201030384353';

const mail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
const wa = (v) => String(v || '').replace(/\D/g, '');

export default async function ContactPage() {
  const { T } = getT();
  const o = await kv(['contact_email', 'contact_whatsapp', 'contact_text', 'contact_phone', 'contact_address', 'platform_social']);
  const email = mail(o.contact_email) ? o.contact_email.trim() : SUPPORT_EMAIL;
  const num = wa(o.contact_whatsapp);
  const waNum = num.length >= 10 ? (num.startsWith('0') ? '2' + num : num) : SUPPORT_WA;
  const phone = wa(o.contact_phone);
  let soc = {}; try { soc = JSON.parse(o.platform_social || '{}') || {}; } catch { soc = {}; }
  const SL = { facebook: 'فيسبوك', instagram: 'إنستجرام', tiktok: 'تيك توك', youtube: 'يوتيوب', x: 'X' };
  const socs = Object.entries(SL).filter(([k]) => /^https?:\/\//i.test(soc[k] || ''));
  return (
    <InfoPage title="تواصل معنا" current="/contact">
      <Sec h="">{o.contact_text || 'لأي سؤال أو مشكلة في حسابك أو متجرك، أو لطلب حذف بياناتك، تواصل معنا بإحدى الطرق دي وهنرد عليك في أقرب وقت.'}</Sec>
      {email || waNum ? (
        <div className="flex flex-wrap gap-3 mt-2">
          {waNum ? <a href={`https://wa.me/${waNum}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-xl bg-[#25D366] text-white font-black text-sm">{T('واتساب')}</a> : null}
          {email ? <a href={`mailto:${email}`} className="px-4 py-2 rounded-xl bg-[#014D6F] text-white font-black text-sm" dir="ltr">{email}</a> : null}
        </div>
      ) : <p className="text-slate-500">{T('بيانات التواصل هتظهر هنا قريباً.')}</p>}
      <p className="mt-4 text-sm">{T('لطلب حذف بياناتك: ابعت من إيميل حسابك على')} <a href={`mailto:${email}?subject=${encodeURIComponent('حذف بياناتي')}`} dir="ltr" className="font-black text-[#014D6F]">{email}</a> {T('بعنوان «حذف بياناتي» وهننفذ الحذف ونرد عليك.')}</p>
      {phone ? <p className="mt-4">{T('الهاتف:')} <a href={`tel:${phone}`} dir="ltr" className="font-black text-[#014D6F]">{phone}</a></p> : null}
      {o.contact_address ? <p className="mt-1">{T('العنوان:')} {o.contact_address}</p> : null}
      {socs.length ? <div className="flex flex-wrap gap-2 mt-4">{socs.map(([k, l]) => <a key={k} href={soc[k]} target="_blank" rel="noopener noreferrer nofollow" className="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-bold text-[#014D6F]">{T(l)}</a>)}</div> : null}
    </InfoPage>
  );
}
