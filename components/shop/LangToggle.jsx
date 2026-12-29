'use client';
import { useEffect } from 'react';
import { useLang } from '../I18n';

/* تبديل اللغة (عربي / English): بيتحفظ، وبيقلب اتجاه الصفحة كلها */
export default function LangToggle({ className = 'mode', wide = false }) {
  const { lang, toggleLanguage } = useLang();
  useEffect(() => {
    const r = document.querySelector('.spk');
    if (r) { r.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl'); r.setAttribute('lang', lang); }
  }, [lang]);
  /* في الهيدر بنكتب الكلمة كاملة كنص عادي (مش بيض أو زرار)، وفي قائمة الموبايل بيفضل حرف واحد جوه المربع */
  const word = lang === 'en' ? 'العربية' : 'English';
  const glyph = lang === 'en' ? 'ع' : 'EN';
  return <button type="button" className={className} onClick={toggleLanguage} aria-label={word} title={word}>{wide ? word : glyph}</button>;
}
