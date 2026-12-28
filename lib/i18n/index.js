/* ترجمة المنصة: المفتاح = النص العربي نفسه، والقيمة = الإنجليزي. أي نص مفيش له ترجمة بيفضل عربي.
   المتغيرات: {1} {2} ... بالترتيب (مصفوفة)، أو {name} (كائن). */
import { EN_SHOP } from './en.shop';
import { EN_MISC } from './en.misc';
import { EN_PAGES } from './en.pages';
import { EN_API } from './en.api';
import { EN_DASH1 } from './en.dash1';
import { EN_DASH2 } from './en.dash2';
import { EN_DASH3 } from './en.dash3';
import { EN_THEMES } from './en.themes';
import { EN_DASH4 } from './en.dash4';
import { EN_ADMIN } from './en.admin';
import { EN_BUNDLES } from './en.bundles';

export const EN = { ...EN_BUNDLES, ...EN_PAGES, ...EN_API, ...EN_DASH1, ...EN_DASH2, ...EN_DASH3, ...EN_THEMES, ...EN_DASH4, ...EN_ADMIN, ...EN_SHOP, ...EN_MISC };

const fill = (s, vars) => {
  if (vars == null) return s;
  return String(s).replace(/\{(\w+)\}/g, (m, k) => {
    const v = Array.isArray(vars) ? vars[Number(k) - 1] : vars[k];
    return v === undefined || v === null ? '' : String(v);
  });
};

export function tr(lang, key, vars) {
  const k = String(key ?? '');
  let out = k;
  if (lang === 'en') {
    if (Object.prototype.hasOwnProperty.call(EN, k)) out = EN[k];
    else {
      const m = k.match(/^(\s*)([\s\S]*?)(\s*)$/); /* نفس النص بمسافات زيادة على الأطراف */
      if (m && m[2] && Object.prototype.hasOwnProperty.call(EN, m[2])) out = m[1] + EN[m[2]] + m[3];
    }
  }
  return fill(out, vars);
}

/* ترجمة فورية خارج React (دوال عادية/كلاس): بتقرا اللغة من الكوكي. على السيرفر بترجع عربي. */
export function trNow(key, vars) {
  let lang = 'ar';
  try { if (typeof document !== 'undefined' && /(?:^|; )spike_lang=en/.test(document.cookie)) lang = 'en'; } catch { /* تجاهل */ }
  return tr(lang, key, vars);
}
