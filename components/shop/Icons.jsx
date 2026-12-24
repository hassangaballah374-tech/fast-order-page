/* ===== أيقونات SVG حقيقية بدل الإيموجي =====
   كلها 24×24، خط واحد (stroke=currentColor) بيتوارث لون النص، فبتشتغل في كل الثيمات وفي الوضع الليلي
   من غير أي لون ثابت. الاستخدام: <Icon name="truck" /> أو <Icon name="cart" size={18} />.
   iconFor(glyph) بتحوّل الإيموجي القديم اللي التاجر كتبه (في شارات الثقة مثلًا) لأيقونة من غير ما نغيّر الداتا. */

const P = {
  truck: <><path d="M2.75 6.5h10.5v9.5H2.75z" /><path d="M13.25 9.75h3.4l3.6 3v3.25h-7z" /><circle cx="6.6" cy="18.4" r="1.65" /><circle cx="16.4" cy="18.4" r="1.65" /></>,
  cash: <><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5v5M18 9.5v5" /></>,
  card: <><rect x="2.5" y="5.5" width="19" height="13" rx="2.5" /><path d="M2.5 10h19M6 14.5h3" /></>,
  chat: <><path d="M20.5 11.6c0 4.1-3.8 7.4-8.5 7.4-1 0-2-.15-2.9-.43L4 20.5l1.5-3.7A7 7 0 0 1 3.5 11.6C3.5 7.5 7.3 4.2 12 4.2s8.5 3.3 8.5 7.4Z" /></>,
  shield: <><path d="M12 3.2 5 6v5.4c0 4.2 2.9 7.6 7 9.4 4.1-1.8 7-5.2 7-9.4V6l-7-2.8Z" /><path d="m9 11.8 2.1 2.1L15.2 10" /></>,
  alert: <><path d="M12 4.4 2.9 20.2h18.2L12 4.4Z" /><path d="M12 10.2v4.2" /><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none" /></>,
  undo: <><path d="M8.6 8.2H4.2V3.8" /><path d="M4.6 8.2a8 8 0 1 1-1.1 5.4" /></>,
  redo: <><path d="M15.4 8.2h4.4V3.8" /><path d="M19.4 8.2a8 8 0 1 0 1.1 5.4" /></>,
  dice: <><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4" /><circle cx="8.6" cy="8.6" r="1.35" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" /><circle cx="15.4" cy="15.4" r="1.35" fill="currentColor" stroke="none" /></>,
  refresh: <><path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20.5 4v4.6h-4.6" /></>,
  star: <><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.7l5.8-.8z" /></>,
  heart: <><path d="M12 20.2s-7.6-4.4-7.6-9.4a4.2 4.2 0 0 1 7.6-2.4 4.2 4.2 0 0 1 7.6 2.4c0 5-7.6 9.4-7.6 9.4Z" /></>,
  heartFilled: <><path d="M12 20.2s-7.6-4.4-7.6-9.4a4.2 4.2 0 0 1 7.6-2.4 4.2 4.2 0 0 1 7.6 2.4c0 5-7.6 9.4-7.6 9.4Z" fill="currentColor" stroke="none" /></>,
  cart: <><path d="M3 4.5h2.3l2.3 10.4h9.6" /><path d="M6.4 8.2h13.2l-1.5 6.7H7.7" /><circle cx="9.2" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></>,
  bag: <><path d="M5.4 8h13.2l1 11.4H4.4z" /><path d="M8.7 8V6.4a3.3 3.3 0 0 1 6.6 0V8" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.6v2.2M12 19.2v2.2M4.4 12H2.2M21.8 12h-2.2M6.3 6.3 4.8 4.8M19.2 19.2l-1.5-1.5M17.7 6.3l1.5-1.5M4.8 19.2l1.5-1.5" /></>,
  moon: <><path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.6 8.6 0 1 0 10.4 10.4Z" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.4" /><path d="m15.6 15.6 4 4" /></>,
  close: <><path d="m6.4 6.4 11.2 11.2M17.6 6.4 6.4 17.6" /></>,
  pin: <><path d="M12 21s6.2-5.6 6.2-10.4a6.2 6.2 0 1 0-12.4 0C5.8 15.4 12 21 12 21Z" /><circle cx="12" cy="10.4" r="2.3" /></>,
  phone: <><path d="M7.2 3.8h2.6l1.4 3.5-2 1.3a10.4 10.4 0 0 0 4.9 4.9l1.3-2 3.5 1.4v2.6a2 2 0 0 1-2.2 2A15.6 15.6 0 0 1 5.2 6a2 2 0 0 1 2-2.2Z" /></>,
  mail: <><rect x="2.8" y="5.4" width="18.4" height="13.2" rx="2.4" /><path d="m3.4 7 8.6 6 8.6-6" /></>,
  whatsapp: <><path d="M12 3.6a8.4 8.4 0 0 0-7.2 12.7L3.6 20.4l4.2-1.1A8.4 8.4 0 1 0 12 3.6Z" /><path d="M9 8.6c0 3 2.4 5.4 5.4 5.4l.9-1.4-1.9-1-1 .7a4.6 4.6 0 0 1-1.7-1.7l.7-1-1-1.9Z" /></>,
  instagram: <><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5" /><circle cx="12" cy="12" r="3.9" /><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none" /></>,
  facebook: <><path d="M14.8 8.4h2.4V5.2h-2.6c-2.3 0-3.8 1.5-3.8 3.9v1.7H8.2v3.2h2.6v6.4h3.4v-6.4h2.5l.5-3.2h-3V9.4c0-.7.3-1 1.1-1Z" /></>,
  tiktok: <><path d="M14.2 3.4v9.9a2.9 2.9 0 1 1-2.4-2.9" /><path d="M14.2 3.4c.3 2.4 1.9 4 4.3 4.3" /></>,
  youtube: <><rect x="2.6" y="5.6" width="18.8" height="12.8" rx="4" /><path d="m10.4 9.6 4.8 2.4-4.8 2.4z" fill="currentColor" stroke="none" /></>,
  tag: <><path d="M4 4h6.6L20 13.4 13.4 20 4 10.6z" /><circle cx="8.2" cy="8.2" r="1.2" fill="currentColor" stroke="none" /></>,
  check: <><path d="m5 12.8 4.4 4.4L19 6.8" /></>,
  bolt: <><path d="M13.2 2.8 5.6 13.6h5.2l-1 7.6 8.4-11.2h-5.4z" /></>,
  box: <><path d="M3.6 8 12 3.6 20.4 8v8L12 20.4 3.6 16z" /><path d="M3.6 8 12 12.4 20.4 8M12 12.4v8" /></>,
  ruler: <><rect x="2.4" y="8.4" width="19.2" height="7.2" rx="1.6" /><path d="M7 8.4v2.6M11 8.4v3.8M15 8.4v2.6M19 8.4v3.8" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  chevronStart: <><path d="m14.5 6.5-5.5 5.5 5.5 5.5" /></>,
  chevronEnd: <><path d="m9.5 6.5 5.5 5.5-5.5 5.5" /></>,
  lock: <><rect x="4.6" y="10.4" width="14.8" height="9.8" rx="2.4" /><path d="M8.2 10.4V7.8a3.8 3.8 0 0 1 7.6 0v2.6" /></>,
  gift: <><rect x="3.6" y="8.6" width="16.8" height="4.4" rx="1.2" /><path d="M5.2 13v7.4h13.6V13M12 8.6v11.8" /><path d="M12 8.6C10.4 8.6 8 8.2 8 6.2a2.2 2.2 0 0 1 4 0c0 2-2.4 2.4-4 2.4Zm0 0c1.6 0 4-.4 4-2.4a2.2 2.2 0 0 0-4 0c0 2 2.4 2.4 4 2.4Z" /></>,
  sparkle: <><path d="M12 3.4l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" /><path d="M18.6 15.4l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></>,
  home: <><path d="M4 10.6 12 4l8 6.6V20H4z" /><path d="M9.6 20v-5.6h4.8V20" /></>,
  grid: <><rect x="3.6" y="3.6" width="7" height="7" rx="1.6" /><rect x="13.4" y="3.6" width="7" height="7" rx="1.6" /><rect x="3.6" y="13.4" width="7" height="7" rx="1.6" /><rect x="13.4" y="13.4" width="7" height="7" rx="1.6" /></>,
  shirt: <><path d="M8.6 4 12 5.6 15.4 4 20 6.4l-1.8 4-2.4-.8V20H8.2V9.6l-2.4.8L4 6.4z" /></>,
  mirror: <><rect x="6.4" y="3.4" width="11.2" height="14.2" rx="5.6" /><path d="M9.6 8.2a2.8 2.8 0 0 1 4.8 0M12 17.6V21M9.4 21h5.2" /></>,
  fire: <><path d="M12 3.2c3.4 3.4 5.4 6 5.4 9a5.4 5.4 0 1 1-10.8 0c0-1.6.8-3 2-4.4.4 1.4 1 2.2 1.8 2.6.4-2.8.8-4.6 1.6-7.2Z" /></>,
  eye: <><path d="M2.8 12S6 6.6 12 6.6 21.2 12 21.2 12 18 17.4 12 17.4 2.8 12 2.8 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  filter: <><path d="M3.6 6.4h16.8M6.4 12h11.2M9.6 17.6h4.8" /></>,
  minus: <><path d="M5.5 12h13" /></>,
  plus: <><path d="M12 5.5v13M5.5 12h13" /></>,
  store: <><path d="M4 9.6h16V20H4z" /><path d="M3.4 9.6 5.6 4.4h12.8l2.2 5.2a2.9 2.9 0 0 1-5.4 1.4 2.9 2.9 0 0 1-5.4 0 2.9 2.9 0 0 1-5.4-1.4Z" /></>,
};

export const ICON_NAMES = Object.keys(P);

/* الإيموجي اللي التاجر/الواجهة بيستخدموه → اسم أيقونة */
const GLYPH = {
  '🚚': 'truck', '🛻': 'truck', '💵': 'cash', '💶': 'cash', '💰': 'cash', '💳': 'card',
  '📞': 'phone', '☎️': 'phone', '✉️': 'mail', '✉': 'mail', '📧': 'mail', '📍': 'pin',
  '🛒': 'cart', '🛍️': 'bag', '🛍': 'bag', '👜': 'bag', '♥': 'heartFilled', '❤️': 'heartFilled', '♡': 'heart', '🤍': 'heart',
  '🔍': 'search', '☀️': 'sun', '☀': 'sun', '🌙': 'moon', '✕': 'close', '✖': 'close', '✖️': 'close', '×': 'close',
  '🏠': 'home', '📦': 'box', '🎁': 'gift', '✨': 'sparkle', '⭐': 'star', '★': 'star', '🔥': 'fire',
  '📏': 'ruler', '🔒': 'lock', '🏷️': 'tag', '🏷': 'tag', '⚡': 'bolt', '✓': 'check', '✔': 'check', '✔️': 'check',
  '👗': 'shirt', '👕': 'shirt', '🧥': 'shirt', '🪞': 'mirror', '🏪': 'store', '🛡️': 'shield', '🛡': 'shield',
  '💬': 'chat', '↩️': 'refresh', '↻': 'refresh', '↺': 'refresh', '🎉': 'sparkle', '🎲': 'sparkle', '🔀': 'refresh',
  '👤': 'shirt', '⏳': 'box', '❓': 'chat', '🎬': 'eye', '🖼️': 'eye', '🖼': 'eye', '📝': 'tag', '🧱': 'box',
  '💚': 'check', '✅': 'check', '⚠️': 'shield', '→': 'chevronStart', '←': 'chevronEnd', '☰': 'menu',
};

export const iconFor = (glyph) => GLYPH[String(glyph || '').trim()] || null;

export default function Icon({ name, size = 20, className = '', strokeWidth = 1.7, style, title }) {
  const body = P[name];
  if (!body) return null;
  return (
    <svg className={'ic ' + className} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={title ? undefined : 'true'} role={title ? 'img' : undefined} focusable="false" style={style}>
      {title ? <title>{title}</title> : null}
      {body}
    </svg>
  );
}

/* أيقونة من إيموجي (وإلا الإيموجي زي ما هو) — بيخلي داتا التجار القديمة تفضل شغالة */
export function Glyph({ glyph, size = 20, className = '', strokeWidth = 1.7 }) {
  const name = iconFor(glyph);
  if (name) return <Icon name={name} size={size} className={className} strokeWidth={strokeWidth} />;
  return <span className={'em ' + className} aria-hidden="true">{glyph}</span>;
}
