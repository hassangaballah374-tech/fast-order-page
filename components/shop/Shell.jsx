'use client';
import { useT, useLang } from '../I18n';
import LangToggle from './LangToggle';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useShop, captureUtm, hit } from './StoreContext';
import { setTrackCurrency } from './tracker';
import { track } from './tracker';
import SearchBox from './SearchBox';
import MegaMenu from './MegaMenu';
import BottomNav from './BottomNav';
import TryOnDock from './TryOnDock';
import MiniCart from './MiniCart';
import WaIcon from './WaIcon';
import SpikeLogo from '../SpikeLogo';
import { useBrand } from '../BrandContext';
import MobileMenu, { useNightMode } from './MobileMenu';
import Icon from './Icons';
import { fillTemplate, ago, safeUrl, waLink, normalizePhone, isValidEgPhone } from '../../lib/storeKit';
import { numVal, numText, numCond, currencyCode } from '../../lib/siteNumbers';

const sget = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const sset = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* تجاهل */ } };

/* التقاط UTM/الإحالة + عدّ الزيارة مرة لكل جلسة */
function HitAndUtm() {
  const { slug } = useShop();
  const path = usePathname();
  useEffect(() => {
    captureUtm(slug);
    const ref = (() => { try { return new URLSearchParams(window.location.search).get('ref') || ''; } catch { return ''; } })();
    if (!sget(`spike_hit_${slug}`)) {
      sset(`spike_hit_${slug}`, '1');
      hit(slug, 'visit', ref ? { ref } : {});
    }
    const m = String(path || '').match(/\/f\/([a-z0-9؀-ۿ-]+)/i);
    if (m && /^[a-z0-9-]+$/.test(m[1]) && !sget(`spike_fhit_${slug}_${m[1]}`)) {
      sset(`spike_fhit_${slug}_${m[1]}`, '1');
      hit(slug, 'visit', { funnel: m[1] });
    }
  }, [slug, path]);
  return null;
}

function SalesPopup() {
  const tx = useT();
  const { slug, cfg } = useShop();
  const path = usePathname();
  const pc = cfg.popup || {};
  const [item, setItem] = useState(null);
  const stop = useRef(false);
  const skip = /\/(cart|thank-you)/.test(path || '');
  /* التوقيت من شاشة الأرقام: خانة فاضية أو مفتاح مقفول = مفيش نافذة خالص. */
  const delay = numVal(cfg, 'popup_delay');
  const gap = numVal(cfg, 'popup_interval');
  const maxPer = numVal(cfg, 'popup_max');
  useEffect(() => {
    if (!pc.enabled || skip || !delay) return undefined;
    stop.current = false;
    const timers = [];
    (async () => {
      try {
        const r = await fetch(`/api/store/popup?slug=${encodeURIComponent(slug)}`);
        const j = await r.json();
        const items = j.items || [];
        if (!items.length || stop.current) return;
        let shown = 0;
        const next = () => {
          if (stop.current || shown >= (maxPer || 1)) return;
          setItem(items[shown % items.length]);
          shown += 1;
          timers.push(setTimeout(() => setItem(null), 6000));
          if (gap) timers.push(setTimeout(next, gap * 1000));
        };
        timers.push(setTimeout(next, delay * 1000));
      } catch { /* تجاهل */ }
    })();
    return () => { stop.current = true; timers.forEach(clearTimeout); };
  }, [slug, pc.enabled, skip, delay, gap, maxPer]);
  if (!item) return null;
  return (
    <div className={`pop ${pc.position === 'bottom-end' ? 'bottom-end' : 'bottom-start'}`} role="status">
      <button type="button" aria-label={tx('إغلاق')} onClick={() => setItem(null)}><Icon name="close" size={16} /></button>
      <Icon name="bag" size={15} /> {fillTemplate(tx(pc.text), { name: item.name, gov: item.gov, product: item.product, ago: ago(item.at, tx) })}
    </div>
  );
}

function Downsell() {
  const tx = useT();
  const { slug, cfg } = useShop();
  const path = usePathname();
  const d = cfg.downsell || {};
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const relevant = /\/(p\/|cart|f\/)/.test(path || '');
  const dsDelay = numVal(cfg, 'downsell_delay');
  useEffect(() => {
    if (!d.enabled || !d.coupon_code || !relevant || sget(`spike_ds_${slug}`)) return undefined;
    const fire = () => { if (!sget(`spike_ds_${slug}`)) { sset(`spike_ds_${slug}`, '1'); setOpen(true); } };
    const touch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (d.trigger === 'exit' && !touch) {
      const onOut = (e) => { if (!e.relatedTarget && e.clientY <= 8) fire(); };
      document.addEventListener('mouseout', onOut);
      return () => document.removeEventListener('mouseout', onOut);
    }
    if (!dsDelay) return undefined; /* مفيش رقم ⇒ مفيش ظهور تلقائي */
    const t = setTimeout(fire, dsDelay * 1000);
    return () => clearTimeout(t);
  }, [slug, d.enabled, d.coupon_code, d.trigger, dsDelay, relevant]);
  if (!open) return null;
  const use = () => {
    try { localStorage.setItem(`spike_coupon_${slug}`, d.coupon_code); } catch { /* تجاهل */ }
    try { navigator.clipboard?.writeText(d.coupon_code); setCopied(true); } catch { /* تجاهل */ }
    setOpen(false);
    window.dispatchEvent(new Event('spike-coupon'));
  };
  return (
    <div className="mdl" onClick={() => setOpen(false)}>
      <div className="mdl-b" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h3>{tx(d.title)}</h3>
        <p className="mut">{tx(d.body)}</p>
        <div className="code num" dir="ltr">{d.coupon_code}</div>
        <button type="button" className="b p blk" onClick={use}>{copied ? <><Icon name="check" size={14} /> {tx('تم النسخ')}</> : tx('استخدم الكود وكمّل طلبك')}</button>
        <button type="button" className="b blk" onClick={() => setOpen(false)}>{tx('لا، شكراً')}</button>
      </div>
    </div>
  );
}

function WelcomeBack() {
  const tx = useT();
  const { slug, cfg, count, ready, base } = useShop();
  const r = cfg.retarget || {};
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    if (!ready || !r.welcome_back || sget(`spike_wb_${slug}`)) return;
    let seen = false;
    try { seen = !!localStorage.getItem(`spike_seen_${slug}`); localStorage.setItem(`spike_seen_${slug}`, '1'); } catch { /* تجاهل */ }
    sset(`spike_wb_${slug}`, '1');
    if (!seen) return;
    const hasCart = r.cart_reminder && count > 0;
    if (hasCart && r.coupon_code) { try { localStorage.setItem(`spike_coupon_${slug}`, r.coupon_code); } catch { /* تجاهل */ } }
    setMsg({ text: r.welcome_text, hasCart, code: hasCart ? r.coupon_code : '' });
    const t = setTimeout(() => setMsg(null), 9000);
    return () => clearTimeout(t);
  }, [ready]);
  if (!msg) return null;
  return (
    <div className="welc" role="status">
      <button type="button" aria-label={tx('إغلاق')} onClick={() => setMsg(null)}><Icon name="close" size={16} /></button>
      {tx(msg.text)}
      {msg.hasCart ? <> {tx('لديك طلب لم يكتمل،')} <Link href={`${base}/cart`}>{tx('أكمله الآن')}</Link>{msg.code ? <> {tx('واستخدم كود')} <b dir="ltr">{msg.code}</b></> : null}</> : null}
    </div>
  );
}

/* زر نهاري/ليلي: بيبدّل ألوان المتجر كله ويفتكر اختيار العميل */
function ModeToggle() {
  const tx = useT();
  const { slug } = useShop();
  const { show, night, flip } = useNightMode(slug);
  if (!show) return null;
  return <button type="button" className="mode icb" onClick={flip} aria-label={night ? tx('الوضع النهاري') : tx('الوضع الليلي')} title={night ? tx('الوضع النهاري') : tx('الوضع الليلي')}><Icon name={night ? 'sun' : 'moon'} size={18} /></button>;
}

export default function Shell({ children, footerExtra }) {
  const tx = useT();
  const { lang } = useLang();
  /* وجه العرض: Fraunces للإنجليزي، Cairo 900 للعربي. اللينك بيتحط من السيرفر في app/shop/[slug]/layout.js
     فبيوصل مع أول بايت (مفيش فلاش لخط بديل). الـeffect ده بس بيمشي الخط مع زرار اللغة،
     لأن التبديل بيحصل في المتصفح من غير reload؛ أول تحميل بيلاقي اللينك الصح موجود فمش بيعمل حاجة. */
  useEffect(() => {
    const put = (id, href, on) => {
      const have = document.getElementById(id);
      if (on) {
        if (!have) {
          const l = document.createElement('link');
          l.id = id; l.rel = 'stylesheet'; l.href = href;
          document.head.appendChild(l);
        }
      } else if (have) { have.parentNode.removeChild(have); }
    };
    put('spk-fraunces', 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..700&display=swap', lang === 'en');
    put('spk-cairo900', 'https://fonts.googleapis.com/css2?family=Cairo:wght@900&display=swap', lang !== 'en');
  }, [lang]);

  const { name, cfg, base, count, pages, live, reason } = useShop();
  /* العملة في البكسلات بتيجي من إعدادات المتجر مش من ثابت في الكود */
  useEffect(() => { setTrackCurrency(currencyCode(cfg)); }, [cfg]);
  const { brand } = useBrand();
  const path = usePathname();
  const b = cfg.brand || {};
  const c = cfg.contact || {};
  const social = cfg.social || {};
  const wa = normalizePhone(c.whatsapp);
  const waOk = cfg.whatsapp?.enabled && isValidEgPhone(wa);
  const annLink = safeUrl(b.announcement_link);

  /* زر واتساب عائم: عمره ما يقعد على سعر أو زر شراء. بنشوف اللي تحته؛ لو سعر أو زرار بنرفعه لفوق. */
  useEffect(() => {
    if (!waOk) return undefined;
    const el = document.querySelector('.spk .waf');
    if (!el) return undefined;
    const BLOCK = '.sg-p,.ob-price,.pc-p,.price,.ob-add,.pc-add,.b,.sg-n,.pc-t,.rl2-info h3,.mc-nm,input,textarea,select,.fld,.co-sum,.sum';
    let raf = 0;
    const clear = () => el.style.removeProperty('--waf-lift');
    const blockedNow = () => {
      const r = el.getBoundingClientRect();
      if (!r.height) return false;
      return [...document.querySelectorAll(BLOCK)].some((n) => {
        if (n.closest('.waf')) return false;
        const q = n.getBoundingClientRect();
        if (!q.width || !q.height) return false;
        if (q.bottom < 0 || q.top > window.innerHeight) return false;
        return q.bottom > r.top && q.top < r.bottom && q.right > r.left && q.left < r.right;
      });
    };
    /* خطوتين: سعر أو زرار شراء الأول، وبعدها اسم المنتج كمان */
    const check = () => {
      raf = 0;
      clear();
      for (let step = 0; step <= 2; step += 1) {
        if (step) el.style.setProperty('--waf-lift', step * 62 + 'px');
        if (!blockedNow()) return;
      }
    };
    const onMove = () => { if (!raf) raf = requestAnimationFrame(check); };
    const t = setTimeout(check, 300);
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    return () => { clearTimeout(t); if (raf) cancelAnimationFrame(raf); window.removeEventListener('scroll', onMove); window.removeEventListener('resize', onMove); };
  }, [waOk]);

  return (
    <>
      <HitAndUtm />
      {!live ? <div className="ann" style={{ background: '#b45309', color: '#fff' }}>{tx('المتجر متوقف مؤقتاً عن استقبال الطلبات حالياً. تقدر تتصفح المنتجات وتتواصل مع صاحب المتجر.')}</div> : null}
      {(() => {
        /* شريط الإعلان: نص التاجر، ولو حطّ نص إنجليزي بيظهر في النسخة الإنجليزية بس */
        const en = numText(cfg, 'announcement_en');
        const txt = lang === 'en' && en ? en : b.announcement;
        if (!txt) return null;
        return <div className="ann">{annLink ? <a href={annLink}>{txt}</a> : txt}</div>;
      })()}
      {(() => {
        /* كود أول طلب: شريط رفيع تحت الإعلان. مفيش كود ⇒ مفيش شريط ولا أي ذكر */
        const code = numText(cfg, 'first_code');
        if (!code) return null;
        const line = numCond(cfg, 'first_code');
        return <div className="ann promo">{line ? <span>{line} </span> : null}<b className="num" dir="ltr">{code}</b></div>;
      })()}
      <header className="hd">
        <div className="wrap hd-in">
          <MobileMenu nightToggle={b.night_toggle !== false} />
          <Link href={base} className="logo">{(b.logo || c.owner_photo) ? <img src={b.logo || c.owner_photo} alt={name} decoding="async" /> : null}<span>{name}</span></Link>
          <nav className="nav" aria-label={tx('القائمة')}>
            <Link href={base}>{tx('الرئيسية')}</Link>
            <Link href={`${base}/products`}>{tx('كل المنتجات')}</Link>
            <MegaMenu />
            {(cfg.looks?.enabled !== false && (cfg.looks?.items || []).length) ? <Link href={`${base}/looks`}>{tx('الإطلالات')}</Link> : null}
            {(cfg.fitting?.enabled && ((cfg.fitting?.models || []).length || cfg.fitting?.builtin !== false) && Object.keys(cfg.fitting?.items || {}).length) ? <Link href={`${base}/fitting`}>{tx('غرفة القياس')}<i className="nav-bdg">{tx('مقاسك')}</i></Link> : null}
            <Link href={`${base}/favorites`}><Icon name="heart" size={15} /> {tx('المفضلة')}</Link>
            <Link href={`${base}/track`}>{tx('تتبع طلبك')}</Link>
          </nav>
          <span className="hd-sp" />
          <SearchBox />
          <span className="hd-acts">
            {b.night_toggle !== false ? <ModeToggle /> : null}
            <LangToggle className="lang-t" wide />
            <Link href={`${base}/cart`} className="cartb" aria-label={tx('السلة')} onClick={(e) => { if (cfg.cart?.drawer === false || /\/(cart|checkout)/.test(path || '')) return; e.preventDefault(); window.dispatchEvent(new Event('spike:cart-open')); }}><Icon name="cart" size={17} /><span className="cb-t">{tx('السلة')}</span>{count > 0 ? <span className="cnt num">{count}</span> : null}</Link>
          </span>
        </div>
      </header>

      <MiniCart />
      <main className={waOk ? 'has-wa' : ''}>{children}</main>

      {footerExtra}
      <footer className="ft">
        <div className="wrap ft-in">
          <div className="ft-brand">
            <Link href={base} className="logo">{(b.logo || c.owner_photo) ? <img src={b.logo || c.owner_photo} alt={name} decoding="async" /> : null}<span>{name}</span></Link>
            {b.tagline ? <p>{b.tagline}</p> : null}
            {c.address ? <p className="ft-c"><Icon name="pin" size={15} /><span>{c.address}</span></p> : null}
            {c.phone ? <p className="ft-c"><Icon name="phone" size={15} /><a className="num" dir="ltr" href={`tel:${String(c.phone).replace(/[^0-9+]/g, '')}`}>{c.phone}</a></p> : null}
            {c.email ? <p className="ft-c"><Icon name="mail" size={15} /><a className="num" dir="ltr" href={`mailto:${c.email}`}>{c.email}</a></p> : null}
          </div>
          <div>
            <h4>{tx('تسوّق')}</h4>
            <Link href={base}>{tx('الرئيسية')}</Link>
            <Link href={`${base}/products`}>{tx('كل المنتجات')}</Link>
            <Link href={`${base}/catalog`}>{tx('الكتالوج')}</Link>
            {(cfg.looks?.enabled !== false && (cfg.looks?.items || []).length) ? <Link href={`${base}/looks`}>{tx('الإطلالات')}</Link> : null}
            <Link href={`${base}/favorites`}>{tx('المفضلة')}</Link>
          </div>
          <div>
            <h4>{tx('المساعدة')}</h4>
            <Link href={`${base}/track`}>{tx('تتبع طلبك')}</Link>
            <Link href={`${base}/cart`}>{tx('سلة المشتريات')}</Link>
            {(pages || []).map((p) => <Link key={p.slug} href={`${base}/page/${p.slug}`}>{p.title}</Link>)}
            {waOk ? <a href={waLink(wa, cfg.whatsapp.message)} target="_blank" rel="noopener noreferrer">{tx('تواصل على واتساب')}</a> : null}
          </div>
          {(['instagram', 'facebook', 'tiktok', 'youtube'].some((k) => safeUrl(social[k])) || waOk) ? <div>
            <h4>{tx('تابعنا')}</h4>
            <div className="soc">
              {[['instagram', tx('إنستجرام')], ['facebook', tx('فيسبوك')], ['tiktok', tx('تيك توك')], ['youtube', tx('يوتيوب')]].map(([k, l]) => (safeUrl(social[k]) ? <a key={k} href={safeUrl(social[k])} target="_blank" rel="noopener noreferrer" aria-label={l} title={l}><Icon name={k} size={17} /></a> : null))}
            </div>
            {waOk ? <p style={{ marginTop: 'var(--s3)' }}><a className="b wa sm" href={waLink(wa, cfg.whatsapp.message)} target="_blank" rel="noopener noreferrer"><WaIcon size={16} /> {tx('تواصل على واتساب')}</a></p> : null}
          </div> : null}
        </div>
        <div className="wrap ft-bot">
          <p>© {new Date().getFullYear()} {name} · {tx('جميع الحقوق محفوظة')}</p>
          <div className="ft-links">
            <span className="ft-c"><Icon name="cash" size={14} />{tx('الدفع عند الاستلام')}</span>
            <span className="ft-c"><Icon name="truck" size={14} />{tx('شحن لكل المحافظات')}</span>
          </div>
          <a className="pwl" href="/" target="_blank" rel="noopener noreferrer" title={brand.name}><SpikeLogo loading="lazy" /></a>
        </div>
        <p className="pw">{tx('متجر مبني على منصة {1}', [brand.name])}</p>
      </footer>

      <BottomNav />
      {cfg.fitting?.enabled && cfg.fitting?.ai?.enabled && (cfg.fitting?.models || []).length ? <TryOnDock /> : null}
      {waOk ? <a className="waf" href={waLink(wa, cfg.whatsapp.message)} target="_blank" rel="noopener noreferrer" aria-label={tx('واتساب')} onClick={() => track('Contact', {})}><WaIcon size={32} /></a> : null}
      <SalesPopup />
      <Downsell />
      <WelcomeBack />
    </>
  );
}
