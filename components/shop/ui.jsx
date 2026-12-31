'use client';
import { useT, useLang } from '../I18n';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useShop } from './StoreContext';
import { track } from './tracker';
import { useFavs } from './favs';
import { toggleTry, useTryIds } from './tryonBus';
import { money, effectivePrice, priceRange, saleActive, safeUrl, youtubeId, swatchGroup, isHttpUrl, priceView, valueSoldOut, optionImage } from '../../lib/storeKit';
import { sizeGroupOf } from '../../lib/sizeFinder';
import Icon, { Glyph } from './Icons';

const HEX = /^#[0-9a-fA-F]{3,8}$/;
const lines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);

export function Stars({ value = 5 }) {
  const tx = useT();
  const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return (
    <span className="stars" aria-label={tx('{1} من 5', [n])}>
      {[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={13} className={i < n ? 'st-on' : 'st-off'} />)}
    </span>
  );
}

export const soldOut = (p) => p.track_stock && p.stock_quantity <= 0;

export function ProductCard({ p }) {
  const tx = useT();
  const { lang } = useLang();
  const en = lang === 'en';
  const { base, cur, slug, cfg, add } = useShop();
  const fav = useFavs(slug);
  const [added, setAdded] = useState(false);
  const isNew = !!(p.created_at && (Date.now() - new Date(p.created_at).getTime()) < 30 * 864e5);
  const tryOn = !!(cfg?.fitting?.enabled && cfg?.fitting?.ai?.enabled && (cfg?.fitting?.models || []).length);
  const tryIds = useTryIds(slug);
  const worn = tryIds.includes(String(p.id));
  const [flipped, setFlipped] = useState(false);
  const canFlip = cfg?.browse?.flip !== false && (p.images || []).length >= 2;
  const sg = swatchGroup(p);
  const [color, setColor] = useState('');
  const front = (sg && color && isHttpUrl(sg.images[color])) ? sg.images[color] : p.images[0];
  const rg = priceRange(p);
  const price = effectivePrice(p);
  const onSale = !rg.varies && saleActive(p) && p.compare_price > price;
  const off = onSale ? Math.round((1 - price / p.compare_price) * 100) : 0;
  const out = soldOut(p);
  /* شبكة المقاسات: بتظهر بس لو المنتج له مجموعة مقاسات حقيقية، وكل الخيارات التانية متحددة،
     وفيه مقاس واحد على الأقل متاح. مفيش لستة S-XXL جاهزة ومفيش اختراع. */
  const groups = Array.isArray(p.variants) ? p.variants : [];
  const sizeG = sizeGroupOf(p);
  const sizeVals = sizeG && Array.isArray(sizeG.values) ? sizeG.values : [];
  /* canComplete: كل مجموعة خيارات على المنتج إما هي المقاسات (والجريد بيتولاها)
     أو مجموعة ألوان الكارت قادر يختارها من السواتش. لو فيه مجموعة ناقصة، الكارت
     مش قادر يكوّن سطر طلب سليم، فالدائرة بتودّي لصفحة المنتج بدل ما تضيف ناقص. */
  const canComplete = groups.every((g) => g === sizeG || (sg && g.name === sg.name && !!color));
  const blocked = !out && !canComplete;
  const showSize = !out && !!sizeG && sizeVals.length > 0 && canComplete;
  const sizeDead = showSize && !sizeVals.some((v) => !valueSoldOut(sizeG, v));
  const goProduct = blocked || sizeDead;
  const [sheet, setSheet] = useState(false);
  const [picked, setPicked] = useState('');
  const [okSize, setOkSize] = useState('');
  const [escOff, setEscOff] = useState(false);
  const [hot, setHot] = useState(false);
  useEffect(() => {
    if (!okSize) return undefined;
    const t = setTimeout(() => { setOkSize(''); setSheet(false); }, 2200);
    return () => clearTimeout(t);
  }, [okSize]);
  useEffect(() => {
    if (!sheet) return undefined;
    const onDoc = (e) => { if (!(e.target && e.target.closest && e.target.closest('.pc-size'))) setSheet(false); };
    document.addEventListener('pointerdown', onDoc, true);
    return () => document.removeEventListener('pointerdown', onDoc, true);
  }, [sheet]);
  const pickSize = (v) => {
    if (!sizeG || valueSoldOut(sizeG, v)) return;
    const opts = { ...(sg && color ? { [sg.name]: color } : {}), [sizeG.name]: v };
    const pv = priceView(p, opts);
    if (!pv.ok) return;
    const unit = pv.unit;
    const im = optionImage(p, opts) || front || '';
    add({ product_id: p.id, title: p.title, image: im, price: unit, qty: 1, options: opts });
    track('AddToCart', { value: unit, items: [{ id: p.id, title: p.title, price: unit, qty: 1 }] });
    setPicked(v);
    setOkSize(v);
  };
  const quickAdd = () => {
    if (out) return;
    if (showSize) { setSheet(true); setEscOff(false); return; }
    const opts = { ...(sg && color ? { [sg.name]: color } : {}) };
    const pv = priceView(p, opts);
    if (!pv.ok) return;
    const unit = pv.unit;
    const im = optionImage(p, opts) || front || '';
    add({ product_id: p.id, title: p.title, image: im, price: unit, qty: 1, options: opts });
    track('AddToCart', { value: unit, items: [{ id: p.id, title: p.title, price: unit, qty: 1 }] });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };
  return (
    <div className={'pc' + (showSize ? ' has-size' : '') + (hot ? ' hot' : '') + (escOff ? ' esc-hide' : '')}
      onKeyDown={(e) => { if (e.key === 'Escape') { setSheet(false); setEscOff(true); } }}
      onMouseEnter={() => { if (showSize) setHot(true); }}
      onMouseLeave={() => { setHot(false); setEscOff(false); }}
      onFocus={() => { if (showSize) setHot(true); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHot(false); }}>
      <div className="pc-media">
      {canFlip ? (
        <div className={'pc-img pc-flip' + (flipped ? ' on' : '')} role="button" tabIndex={0} aria-pressed={flipped}
          aria-label={flipped ? tx('{1} - اضغط لعرض الوجه', [p.title]) : tx('{1} - اضغط لعرض الظهر', [p.title])}
          onClick={() => setFlipped((v) => !v)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped((v) => !v); } }}>
          <span className="pc-face"><img src={front} alt={p.title} loading="lazy" /></span>
          <span className="pc-face pc-back"><img src={p.images[1]} alt={tx('{1} - الظهر', [p.title])} loading="lazy" /></span>
        </div>
      ) : (
        <Link href={`${base}/p/${p.id}`} className="pc-img" aria-label={p.title}>
          {front ? <img src={front} alt={p.title} loading="lazy" /> : null}
        </Link>
      )}
      {isNew ? <span className="pc-bdg">{tx('جديد')}</span> : null}
      {out ? null : goProduct ? (
        <Link href={`${base}/p/${p.id}`} className="pc-add" aria-label={sizeDead ? tx('اختر المقاس') : tx('اختر الخيارات')} title={sizeDead ? tx('اختر المقاس') : tx('اختر الخيارات')}><svg className="pc-go-arw" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></svg></Link>
      ) : (
        <button type="button" className={'pc-add' + (added ? ' ok' : '') + (sheet ? ' on' : '')} aria-label={showSize ? tx('اختر المقاس') : tx('أضف للسلة')} title={showSize ? tx('اختر المقاس') : tx('أضف للسلة')} aria-expanded={showSize ? sheet : undefined} onClick={quickAdd}><Icon name={added ? 'check' : 'cart'} size={17} /></button>
      )}
      {showSize ? (
        <div className={'pc-size' + (sheet ? ' on' : '')} role="group" aria-label={sizeG.name}>
          {okSize ? <div className="pc-ok" role="status"><Icon name="check" size={14} />{tx('أُضيف للسلة')} · {sizeG.name} {okSize}</div> : null}
          <div className="pc-szs">{sizeVals.map((v) => {
            const so = valueSoldOut(sizeG, v);
            return (
              <button type="button" key={v} className={'pc-sz' + (picked === v ? ' on' : '') + (so ? ' so' : '')} disabled={so} aria-pressed={picked === v}
                aria-label={so ? `${sizeG.name} ${v} - ${tx('نفد')}` : `${sizeG.name} ${v}`} title={so ? tx('نفد') : undefined} onClick={() => pickSize(v)}>{v}</button>
            );
          })}</div>
        </div>
      ) : null}
      </div>
      {sg ? (
        <div className="pc-sws" role="group" aria-label={sg.name}>
          {sg.values.filter((v) => isHttpUrl(sg.images[v])).slice(0, 6).map((v) => (
            <button key={v} type="button" className={'pc-sw' + (color === v ? ' on' : '')} title={v} aria-label={`${sg.name}: ${v}`} aria-pressed={color === v}
              onClick={() => { setColor(color === v ? '' : v); setFlipped(false); }}><img src={sg.images[v]} alt="" loading="lazy" /></button>
          ))}
        </div>
      ) : null}
      <button type="button" className={'pc-fav' + (fav.has(p.id) ? ' on' : '')} aria-label={tx('المفضلة')} onClick={() => fav.toggle(p.id)}><Icon name={fav.has(p.id) ? 'heartFilled' : 'heart'} size={17} /></button>
      {tryOn && (p.images || [])[0] ? (
        <button type="button" className={'pc-hg' + (worn ? ' on' : '')} aria-pressed={worn} aria-label={worn ? tx('شيل من غرفة القياس') : tx('جرّبه على الموديل')} title={worn ? tx('شيل من الموديل') : tx('جرّبه على الموديل')}
          onClick={(e) => { const card = e.currentTarget.closest('.pc'); const im = card && card.querySelector('.pc-img img'); toggleTry({ id: p.id, title: p.title, img: p.images[0], rect: im ? im.getBoundingClientRect().toJSON() : null }); }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8a2.5 2.5 0 1 0-2.5-2.5" /><path d="M12 8v2l9 6.2a1.3 1.3 0 0 1-.7 2.3H3.7a1.3 1.3 0 0 1-.7-2.3L12 10" /></svg>
        </button>
      ) : null}
      {out ? <span className="bdg so">{tx('نفدت الكمية')}</span> : null}
      <div className="pc-b">
        <Link href={`${base}/p/${p.id}`} className="pc-t">{p.title}</Link>
        {p.rating_count > 0 ? <div className="pc-r"><Stars value={p.rating_avg} /> <span className="mut num">{p.rating_avg} ({p.rating_count})</span></div> : null}
        <div className="pc-p">
          <b className="num">{rg.ok ? <>{rg.varies ? <small style={{ fontWeight: 600, marginInlineEnd: 4 }}>{tx('من')}</small> : null}{money(rg.min, cur)}</> : <span style={{ fontSize: 13 }}>{tx('السعر غير متاح')}</span>}</b>
          {onSale && <span className="old num">{money(p.compare_price, cur)}</span>}
          {onSale && off > 0 ? <span className="pc-save num">{en ? `(${off}% off)` : tx('خصم {1}%', [off])}</span> : null}
        </div>
        <Link href={`${base}/p/${p.id}`} className="b p sm blk">{out ? tx('التفاصيل') : tx('عرض التفاصيل')}<Icon name="chevronEnd" size={15} className="ic-rtl" /></Link>
      </div>
    </div>
  );
}

/* الهيرو: صورة منتج واحدة وتكوين واحد بدل الكولاج، مع السعر والوسم والزرين */
/* هيرو تايبوجرافي: عنوان واحد كبير في النص، مفيش صورة ولا زخرفة وراه */
export function HeroType({ title, sub, cta, href, txt }) {
  if (!title) return null;
  /* txt: تحكم التاجر في الهيرو من شاشة التصميم (حجم/لون/خط) — ستايل مباشر عشان يغلب أي ثيم */
  const s = txt || {};
  return (
    <section className="hero3">
      <h1 style={s}>{title}</h1>
      {sub ? <p style={s}>{sub}</p> : null}
      {cta && href ? <a className="lnk" href={href}>{cta}</a> : null}
    </section>
  );
}

export function HeroBuy({ p, title, sub, img }) {
  const tx = useT();
  const { base, cur, add } = useShop();
  const [done, setDone] = useState(false);
  const pv = priceView(p, {});
  const price = pv.unit;
  const cmp = p.compare_price && Number(p.compare_price) > price ? Number(p.compare_price) : 0;
  const out = !!(p.track_stock && Number(p.stock_quantity) <= 0);
  const buy = () => {
    if (out) return;
    add({ product_id: p.id, title: p.title, image: (p.images || [])[0] || '', price, qty: 1, options: {} });
    track('AddToCart', { value: price, items: [{ id: p.id, title: p.title, price, qty: 1 }] });
    setDone(true);
    setTimeout(() => setDone(false), 4000);
  };
  return (
    <section className="hero2">
      <div className="hero2-copy">
        <span className="hero2-eyebrow">{title}</span>
        <h1>{p.title}</h1>
        {sub ? <p className="hero2-sub">{sub}</p> : null}
        <div className="hero2-price"><b className="num">{pv.ok ? money(price, cur) : tx('السعر غير متاح')}</b>{cmp ? <span className="old num">{money(cmp, cur)}</span> : null}</div>
        <div className="hero2-acts">
          <Link href={`${base}/p/${p.id}`} className="b p">{tx('عرض التفاصيل')}</Link>
          {out || !pv.ok ? null : <button type="button" className="b" onClick={buy}>{done ? tx('تمت الإضافة للسلة') : tx('أضف للسلة')}</button>}
        </div>
      </div>
      <div className="hero2-media">{img ? <img src={img} alt={title} /> : null}</div>
    </section>
  );
}

export function Countdown({ to, onEnd }) {
  const tx = useT();
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const end = new Date(to).getTime();
    if (!end) return undefined;
    const tick = () => {
      const d = Math.max(0, end - Date.now());
      setLeft(d);
      if (d === 0 && onEnd) onEnd();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [to]);
  if (left === null) return null;
  const s = Math.floor(left / 1000);
  const parts = [[Math.floor(s / 86400), tx('يوم')], [Math.floor((s % 86400) / 3600), tx('ساعة')], [Math.floor((s % 3600) / 60), tx('دقيقة')], [s % 60, tx('ثانية')]];
  return (
    <div className="cd num" dir="ltr">
      {parts.map(([v, l]) => <div key={l}>{String(v).padStart(2, '0')}<small>{l}</small></div>)}
    </div>
  );
}

/* عناصر UI Blocks التي يضيفها التاجر */
export function Blocks({ list }) {
  const items = Array.isArray(list) ? list : [];
  if (!items.length) return null;
  return (
    <>
      {items.map((b) => {
        const c = b.content || {};
        const link = safeUrl(c.link);
        if (b.kind === 'announcement') {
          const bg = HEX.test(c.bg) ? c.bg : '#0a7f86';
          const fg = HEX.test(c.fg) ? c.fg : '#ffffff';
          const inner = <div className="bl-ann" style={{ background: bg, color: fg }}>{c.text}</div>;
          return <div className="wrap" key={b.id}>{link ? <a href={link}>{inner}</a> : inner}</div>;
        }
        if (b.kind === 'countdown') {
          if (!c.ends_at || new Date(c.ends_at).getTime() <= Date.now()) return null;
          return (
            <div className="wrap" key={b.id}>
              <div className="bl-cd">
                <h3>{c.title}</h3>
                <Countdown to={c.ends_at} />
                {link && c.button_text ? <a className="b p" href={link}>{c.button_text}</a> : null}
              </div>
            </div>
          );
        }
        if (b.kind === 'trust') {
          return (
            <div className="wrap bl" key={b.id}>
              <div className="trust">
                {lines(c.items).map((l, i) => {
                  const [ic, t, d] = l.split('|');
                  return <div className="ti" key={i}><span className="ti-ic"><Glyph glyph={ic} size={20} /></span><span><b>{t}</b><small>{d}</small></span></div>;
                })}
              </div>
            </div>
          );
        }
        if (b.kind === 'faq') {
          return (
            <div className="wrap bl bl-faq" key={b.id}>
              {lines(c.items).map((l, i) => {
                const [q, a] = l.split('|');
                return <details key={i}><summary>{q}</summary><p>{a}</p></details>;
              })}
            </div>
          );
        }
        if (b.kind === 'image') {
          if (!c.image) return null;
          const img = <img src={c.image} alt={c.alt || ''} loading="lazy" style={{ borderRadius: 'var(--r)', width: '100%' }} />;
          return <div className="wrap bl" key={b.id}>{link ? <a href={link}>{img}</a> : img}</div>;
        }
        if (b.kind === 'video') {
          const id = youtubeId(c.url);
          if (!id) return null;
          return (
            <div className="wrap bl" key={b.id}>
              {c.title ? <h3>{c.title}</h3> : null}
              <div className="vid"><iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title={c.title || 'video'} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div>
            </div>
          );
        }
        if (b.kind === 'text') {
          return (
            <div className="wrap bl" key={b.id}>
              {c.title ? <h3>{c.title}</h3> : null}
              <p className="desc">{c.body}</p>
            </div>
          );
        }
        return null;
      })}
    </>
  );
}

export function NewsletterForm({ title, subtitle }) {
  const tx = useT();
  const { slug } = useShop();
  const [v, setV] = useState('');
  const [hp, setHp] = useState('');
  const [st, setSt] = useState({ busy: false, msg: '', ok: false });
  const send = async (e) => {
    e.preventDefault();
    setSt({ busy: true, msg: '', ok: false });
    try {
      const r = await fetch('/api/store/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, contact: v, hp }) });
      const j = await r.json();
      if (j.ok) { setSt({ busy: false, msg: tx('تم الاشتراك بنجاح، شكراً لك 💚'), ok: true }); setV(''); track('Lead', {}); } else setSt({ busy: false, msg: j.error || tx('تعذر الاشتراك'), ok: false });
    } catch { setSt({ busy: false, msg: tx('تعذر الاتصال، حاول مرة أخرى'), ok: false }); }
  };
  return (
    <div className="card center">
      <h3>{title}</h3>
      {subtitle ? <p className="mut" style={{ marginBottom: 12 }}>{subtitle}</p> : null}
      <form onSubmit={send} className="cpn" style={{ maxWidth: 440, margin: '12px auto 0' }}>
        <input className="in" placeholder={tx('بريدك الإلكتروني أو رقم موبايلك')} value={v} onChange={(e) => setV(e.target.value)} />
        <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
        <button type="submit" className="b p" disabled={st.busy || !v.trim()}>{st.busy ? '...' : tx('اشترك')}</button>
      </form>
      {st.msg ? <p className={st.ok ? 'okm' : 'err'} style={{ marginTop: 10 }}>{st.msg}</p> : null}
    </div>
  );
}
