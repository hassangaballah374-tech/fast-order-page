'use client';
import { useT, useLang } from '../I18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toggleTry } from './tryonBus';
import { useRouter } from 'next/navigation';
import { useShop, hit } from './StoreContext';
import { fireInitiateCheckout } from './icGuard';
import { track } from './tracker';
import { flyToCart } from './fly';
import SizeHelp from './SizeFinder';
import SizeFigure from './SizeFigure';
import { chartFor, isSizeGroup } from '../../lib/sizeFinder';
import { numVal, numCond, numText } from '../../lib/siteNumbers';
import { useFavs, pushViewed, readViewed } from './favs'; 
import Checkout from './Checkout';
import Icon from './Icons';
import { Stars, ProductCard, Blocks, soldOut } from './ui';
import FlipPic from './FlipPic';
import SpinViewer from './SpinViewer';
import StockAlert from './StockAlert';
import CodTotal from './CodTotal';
import LookBlock from './LookBlock';
import { money, effectivePrice, priceView, priceRange, valueSoldOut, optionAvail, optionStock, saleActive, applyOffer, optionImage, isHttpUrl, splitImages, waLink, normalizePhone, isValidEgPhone } from '../../lib/storeKit';

/* كلمات القصّة: المفتاح بيتخزن في المنتج، والعرض بيتترجم */
const FIT_WORD = { regular: 'قصّة عادية', slim: 'قصّة ضيقة', oversized: 'قصّة أوفرسايز', relaxed: 'قصّة واسعة' };
const fmtRange = (r) => (Array.isArray(r) && r.length ? `${r[0]}–${r[1]}` : '—');
/* القياسات متخزنة سم مرة واحدة. التحويل للبوصة للعرض بس، وبيتقفل من شاشة الأرقام. */
const toIn = (x) => Math.round((Number(x) / 2.54) * 10) / 10;
const convRange = (r, unit) => {
  if (!Array.isArray(r) || !r.length) return r;
  return unit === 'in' ? r.map(toIn) : r;
};

function ReviewForm({ productId }) {
  const tx = useT();
  const { slug } = useShop();
  const [f, setF] = useState({ name: '', rating: 5, comment: '' });
  const [hp, setHp] = useState('');
  const [st, setSt] = useState({ busy: false, msg: '', ok: false });
  const send = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) { setSt({ busy: false, msg: tx('اكتب اسمك'), ok: false }); return; }
    setSt({ busy: true, msg: '', ok: false });
    try {
      const r = await fetch('/api/store/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, product_id: productId, ...f, hp }) });
      const j = await r.json();
      if (j.ok) { setSt({ busy: false, msg: tx('شكراً! سيظهر تقييمك بعد المراجعة 💚'), ok: true }); setF({ name: '', rating: 5, comment: '' }); } else setSt({ busy: false, msg: j.error || tx('تعذر إرسال التقييم'), ok: false });
    } catch { setSt({ busy: false, msg: tx('تعذر الاتصال'), ok: false }); }
  };
  return (
    <form className="frm" onSubmit={send} style={{ marginTop: 14 }}>
      <h3>{tx('أضف تقييمك')}</h3>
      <div className="r2">
        <div className="fld"><label>{tx('الاسم')}</label><input className="in" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="fld"><label>{tx('التقييم')}</label>
          <select className="in" value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
          </select>
        </div>
      </div>
      <div className="fld"><label>{tx('رأيك')}</label><input className="in" value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} /></div>
      <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
      {st.msg ? <div className={st.ok ? 'okm' : 'err'}>{st.msg}</div> : null}
      <button className="b p" type="submit" disabled={st.busy}>{st.busy ? '...' : tx('إرسال التقييم')}</button>
    </form>
  );
}

export default function ProductView({ product: p, catalog = [], reviews = [], stats = { count: 0, avg: 0 }, blocks = [] }) {
  const tx = useT();
  const { lang } = useLang();
  const en = lang === 'en';
  const { slug, cfg, cur, base, add, setBump: saveBump, pages, name } = useShop();
  const router = useRouter();
  const [img, setImg] = useState(0);
  const [spinOn, setSpinOn] = useState(false);
  const swipe = useRef(null);
  const [pinned, setPinned] = useState(true);
  const [qty, setQty] = useState(1);
  const [bumpOn, setBumpOn] = useState(false);
  /* الشريط السفلي الثابت يظهر بس بعد ما زر الطلب الأساسي يطلع من الشاشة،
     زي صفحة المنتج المرجعية: مفيش شريط بيغطي المقاسات وإحنا فوق. */
  const ctaRef = useRef(null);
  const [stkOn, setStkOn] = useState(false);
  const [msg, setMsg] = useState('');
  const sold = soldOut(p);
  const [opts, setOpts] = useState({});
  /* تنبيه مقاس نافد: بنسجل المقاس اللي العميل طلبه، ودليل المقاسات بيفتح جدول المتجر نفسه */
  const [notify, setNotify] = useState(null);
  const [guide, setGuide] = useState(false);
  const [unit, setUnit] = useState('cm');
  /* ثيم «أدوات مطبخ» (shop.com): ترتيب صفحة المنتج مختلف، وكل التغييرات مشروطة بيه */
  const kitchen = cfg.themeLayout === 'shopcom';
  /* توفر الخيار المختار — لازم يتعرّف قبل leftStock لأن البادج بيعتمد عليه */
  const oav = optionAvail(p, opts);
  /* المخزون الباقي للعرض: مخزون الخيار المختار لو اتحدد، وإلا مخزون المنتج */
  const shareIt = async () => {
    try {
      const url = typeof window !== 'undefined' ? window.location.href : '';
      if (typeof navigator !== 'undefined' && navigator.share) await navigator.share({ title: p.title, url });
      else { await navigator.clipboard.writeText(url); setMsg(tx('اتنسخ لينك المنتج')); }
    } catch (e) { /* العميل قفل المشاركة */ }
  };
  /* السعر كله بييجي من priceView: رقم لو التركيبة مسعّرة، وحالة «غير متاح» لو مقفولة.
     مفيش قراءة للسعر من غير ok — لا في الصفحة ولا في الشريط السفلي ولا في سطر السلة. */
  const pv = priceView(p, opts, qty);
  const ovr = pv.source === 'combo' || pv.source === 'option';
  /* تركيبة من غير سعر واضح: الصفحة بتقول كده وتقفل الشراء بدل ما تتسعّر بالسعر الأساسي */
  const priceBlocked = !pv.ok;
  const rg = priceRange(p);
  const onSale = pv.ok && !ovr && !rg.varies && saleActive(p) && Number(p.compare_price) > pv.unit;
  /* مخزون الاختيار الحالي نفسه: لو القيمة أو التركيبة اللي اختارها العميل خلصت، الصفحة تقول كده
     وتقفل الشراء، بدل ما تعرض رقم خيار تاني */
  const selGone = oav !== null && oav <= 0;
  const leftStock = p.track_stock ? (oav !== null ? oav : Number(p.stock_quantity)) : null;
  const maxQty = Math.max(1, Math.min(50, p.track_stock ? p.stock_quantity : 50, oav === null ? 50 : oav));
  const groups = p.variants || [];
  const sizeChart = chartFor(cfg.sizing, p);
  const optsOk = groups.every((g) => opts[g.name]);
  /* قبل ما العميل يختار: لو الأسعار بتختلف بنعرض أقل سعر («من») مش السعر الأساسي */
  const shown = !pv.ok ? null : (!optsOk && rg.varies ? rg.min : pv.unit);
  const colorImg = optionImage(p, opts);
  const spinIt = cfg?.spin?.enabled !== false ? cfg?.spin?.items?.[p.id] : null;
  const spinVideo = spinIt && isHttpUrl(spinIt.video) ? spinIt.video : '';
  const spinTop = spinVideo && isHttpUrl(spinIt.top) ? spinIt.top : '';
  const spinBot = spinVideo && isHttpUrl(spinIt.bottom) ? spinIt.bottom : '';
  const gi = splitImages(p, cfg?.browse?.flip !== false);
  const mainImg = (pinned && colorImg) || gi.list[img] || '';
  const onFront = (pinned && colorImg) || img === 0;
  const bumpProd = p.upsell ? catalog.find((x) => x.id === String(p.upsell.product_id) && !soldOut(x)) : null;
  const bumpPct = p.upsell ? Math.min(90, Math.max(0, Number(p.upsell.percent) || 0)) : 0;
  const bumpPrice = bumpProd ? Math.round(effectivePrice(bumpProd) * (1 - bumpPct / 100)) : 0;
  const cross = (cfg.cross?.show_on_product !== false ? (p.cross_sell || []).map((id) => catalog.find((x) => x.id === String(id))).filter(Boolean) : []).slice(0, Number(cfg.cross?.max_items) || 4);
  const wa = normalizePhone(cfg.contact?.whatsapp);
  const waOk = cfg.whatsapp?.enabled && cfg.whatsapp?.show_on_product !== false && isValidEgPhone(wa);
  const tryAI = !!(cfg.fitting?.enabled && cfg.fitting?.ai?.enabled && (cfg.fitting?.models || []).length && (p.images || [])[0]);
  const tryModel = !!(cfg.fitting?.enabled && ((cfg.fitting?.models || []).length || cfg.fitting?.builtin !== false) && cfg.fitting?.items?.[String(p.id)]?.image);
  /* الشرط من خانة التاجر: مفيش رقم ⇒ مفيش سطر «آخر كمية» */
  const scarTh = numVal(cfg, 'scarcity_threshold') || 0;
  const scarce = !!cfg.scarcity?.enabled && scarTh > 0 && p.track_stock && p.stock_quantity > 0 && p.stock_quantity <= scarTh;
  const item = useMemo(() => ({ key: p.id, product_id: p.id, title: p.title, image: colorImg || p.images[0] || '', price: pv.unit, qty, options: opts }), [p.id, qty, opts, pv.unit, colorImg]);
  const sent = useRef({ scroll: false });
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return undefined;
    let raf = 0;
    const calc = () => {
      raf = 0;
      /* لو نموذج الطلب مفتوح وزر «اطلب الآن» بتاعه على الشاشة، الشريط بيبقى زرين
         فوق بعض. بنخفيه وقتها وبنرجّعه أول ما النموذج يطلع من الشاشة. */
      const own = document.querySelector('.co-sec .b.p');
      const ownVis = own ? own.getBoundingClientRect().top < window.innerHeight - 8 : false;
      /* الشريط يظهر أول ما زرار الشراء الأساسي يخرج من الشاشة — فوق أو تحت.
         قبل كده كان بيظهر بس بعد ما الزرار يعدّي فوق، فأول شاشة في الموبايل كانت
         تعدي من غير أي زرار شراء (الزرار تحت الشاشة والشريط لسه مخفي). */
      const r = el.getBoundingClientRect();
      const ctaFull = r.top >= 0 && r.bottom <= window.innerHeight;
      setStkOn(!ctaFull && !ownVis);
    };
    const onScroll = () => { if (!raf) raf = window.requestAnimationFrame(calc); };
    calc();
    /* الصورة والخطوط بتحرّك مكان الزرار بعد التحميل، فبنعيد الحساب بعد ما الصفحة تستقر */
    const t = setTimeout(calc, 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
    return () => {
      clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('load', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);
  const fav = useFavs(slug);
  const [viewed, setViewed] = useState([]);
  useEffect(() => { setViewed(readViewed(slug).filter((x) => x !== p.id)); pushViewed(slug, p.id); }, [slug, p.id]);
  const viewedList = viewed.map((id) => catalog.find((x) => x.id === id)).filter(Boolean).slice(0, 8);

  useEffect(() => {
    track('ViewContent', { value: pv.total || 0, items: [{ id: p.id, title: p.title, price: pv.unit || 0, qty: 1 }] });
    hit(slug, 'pview', { product: String(p.id) });
    const t = setTimeout(() => track('Time30', {}), 30000);
    const onScroll = () => {
      const h = document.documentElement;
      if (!sent.current.scroll && (window.scrollY + window.innerHeight) / h.scrollHeight >= 0.75) { sent.current.scroll = true; track('Scroll75', {}); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener('scroll', onScroll); };
  }, [p.id]);

  const toCheckout = () => {
    const form = document.getElementById('checkout');
    if (!form) return;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    /* أول خانة = الاسم: نركّز عليها بعد ما السكرول يخلص */
    setTimeout(() => { try { form.querySelector('input[autocomplete="name"]')?.focus({ preventScroll: true }); } catch (e) {} }, 450);
  };

  const addToCart = () => {
    setMsg('');
    if (sold || selGone) return;
    if (!optsOk) { setMsg(tx('اختر {1} أولاً', [groups.filter((g) => !opts[g.name]).map((g) => g.name).join(tx(' و '))])); return; }
    if (priceBlocked) { setMsg(tx('التركيبة دي من غير سعر واضح. اختار مقاس أو لون تاني.')); return; }
    const flyMs = flyToCart(document.querySelector('.spk .gal-main img'), mainImg || p.images[0]);
    add({ product_id: p.id, title: p.title, image: colorImg || p.images[0] || '', price: pv.unit, qty, options: opts });
    saveBump(bumpOn && bumpProd ? { product_id: bumpProd.id } : null);
    track('AddToCart', { value: pv.total, items: [{ id: p.id, title: p.title, price: pv.unit, qty }] });
    hit(slug, 'cart', { product: String(p.id) });
    /* السلة الجانبية تتفتح بعد ما الصورة المصغّرة توصل أيقونة السلة */
    setTimeout(() => {
      if (cfg.cart?.drawer === false) router.push(`${base}/cart`);
      else window.dispatchEvent(new Event('spike:cart-open'));
    }, flyMs ? flyMs + 60 : 0);
  };

  const onePage = cfg.checkout?.one_page !== false;
  const retPage = (pages || []).find((x) => /returns|refund|استرجاع|استبدال|ارجاع/i.test(`${x.slug} ${x.title}`)) || null;

  /* اطلب الآن: يسجّل «بدء إتمام الشراء» ثم يودّي العميل لنموذج الطلب */
  const buyNow = () => {
    setMsg('');
    if (sold || selGone) return;
    if (!optsOk) { setMsg(tx('اختر {1} أولاً', [groups.filter((g) => !opts[g.name]).map((g) => g.name).join(tx(' و '))])); return; }
    if (priceBlocked) { setMsg(tx('التركيبة دي من غير سعر واضح. اختار مقاس أو لون تاني.')); return; }
    fireInitiateCheckout(slug, pv.total, [{ id: p.id, title: p.title, price: pv.unit, qty }]);
    if (onePage) { toCheckout(); return; }
    add({ product_id: p.id, title: p.title, image: colorImg || p.images[0] || '', price: pv.unit, qty, options: opts });
    saveBump(bumpOn && bumpProd ? { product_id: bumpProd.id } : null);
    router.push(`${base}/cart`);
  };

  /* أكورديون «الوصف» و«الدفع والشحن»: في ثيم أدوات المطبخ بينزل تحت صورة المنتج في العمود الشمال.
     باقي الثيمات والموبايل: زي ما هو جوه عمود البيانات. */
  const belowBlock = (
    <>
      <div className="acc">
        {p.description ? <details open><summary>{tx('الوصف')}</summary><p className="desc">{p.description}</p></details> : null}
        <details><summary>{tx('الدفع والشحن')}</summary>
          <ul>
            <li>{tx('الدفع نقداً عند الاستلام')}{Number(cfg.payment?.cod_fee) > 0 ? tx(' (رسوم {1})', [money(Number(cfg.payment.cod_fee), cur)]) : ''}{tx('، وتقدر تعاين الطلب قبل ما تدفع.')}</li>
            {numVal(cfg, 'free_ship') ? <li>{tx('شحن مجاني للطلبات فوق {1}.', [money(numVal(cfg, 'free_ship'), cur)])}</li> : null}
            {numVal(cfg, 'delivery_days') ? <li>{tx('التوصيل خلال {1} أيام عمل', [numVal(cfg, 'delivery_days')])}{numCond(cfg, 'delivery_days') ? ` · ${numCond(cfg, 'delivery_days')}` : ''}.</li> : null}
            {numVal(cfg, 'returns_days') ? <li>{tx('استرجاع أو استبدال خلال {1} يوم', [numVal(cfg, 'returns_days')])}{numCond(cfg, 'returns_days') ? ` · ${numCond(cfg, 'returns_days')}` : ''}.</li> : null}
            {numText(cfg, 'size_exchange') ? <li>{tx('استبدال المقاس')}: {numText(cfg, 'size_exchange')}{Number(numCond(cfg, 'size_exchange')) > 0 ? ` (${tx('خلال {1} يوم', [Number(numCond(cfg, 'size_exchange'))])})` : ''}.</li> : null}
            <li>{tx('مصاريف الشحن بتظهر لك قبل التأكيد حسب المحافظة.')}</li>
            <li>{tx('بتقدر تتابع حالة طلبك من صفحة «تتبع الطلب».')}</li>
          </ul>
        </details>
        {retPage ? <details><summary>{tx('الاستبدال والاسترجاع')}</summary><p className="desc">{tx('اقرأ سياسة المتجر كاملة:')} <Link href={`${base}/page/${retPage.slug}`} style={{ textDecoration: 'underline', fontWeight: 700 }}>{retPage.title}</Link></p></details> : null}
        {sizeChart && groups.some((g) => isSizeGroup(g.name)) ? <details><summary>{tx('دليل المقاسات')}</summary><p className="desc">{tx('اختر المقاس من الأعلى وهتلاقي زرار «مقاسي إيه؟» يساعدك تحدد المقاس المناسب من طولك ووزنك.')}</p></details> : null}
      </div>
    </>
  );

  return (
    <div className="wrap">
      <Blocks list={blocks.filter((b) => b.placement === 'product_top')} />
      <div className="pv">
        <div className="gal">
        {spinVideo ? (
          <div className="sp-tg" role="tablist">
            <button type="button" role="tab" aria-selected={!spinOn} className={!spinOn ? 'on' : ''} onClick={() => setSpinOn(false)}>{tx('صور')}</button>
            <button type="button" role="tab" aria-selected={spinOn} className={spinOn ? 'on' : ''} onClick={() => setSpinOn(true)}>360°</button>
          </div>
        ) : null}
        {spinVideo && spinOn ? <SpinViewer key={`${spinVideo}|${spinTop}|${spinBot}`} src={spinVideo} top={spinTop} bottom={spinBot} title={p.title} /> : <>
        <div className="gal-mw"
          onTouchStart={(e) => { swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => { const s0 = swipe.current; swipe.current = null; if (!s0 || gi.list.length < 2) return; const dx = e.changedTouches[0].clientX - s0.x; const dy = e.changedTouches[0].clientY - s0.y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { setPinned(false); setImg((img + (dx < 0 ? 1 : -1) + gi.list.length) % gi.list.length); } }}>
          <FlipPic key={mainImg} className="gal-main gal-sw" front={mainImg} back={onFront ? gi.back : ''} alt={p.title} fetchPriority="high" />
        </div>
          {gi.list.length > 1 && (
            <div className="gal-nav">
              <button type="button" onClick={() => { setPinned(false); setImg((img - 1 + gi.list.length) % gi.list.length); }} aria-label={tx('السابق')}>→</button>
              <span className="num" dir="ltr">{String(img + 1).padStart(2, '0')} / {String(gi.list.length).padStart(2, '0')}</span>
              <button type="button" className="dk" onClick={() => { setPinned(false); setImg((img + 1) % gi.list.length); }} aria-label={tx('التالي')}>←</button>
            </div>
          )}
        </>}
          {!(spinVideo && spinOn) && gi.list.length > 0 ? (
            <div className="gal-stack">{gi.list.map((src, i) => i === 0 && gi.back ? <FlipPic key={i} className="gs-i" front={src} back={gi.back} alt={p.title} fetchPriority="high" /> : <div key={i} className="gs-i"><img src={src} alt={i === 0 ? p.title : ''} loading={i < 2 ? 'eager' : 'lazy'} /></div>)}</div>
          ) : null}
          {gi.list.length > 1 && !(spinVideo && spinOn) && (
            <div className="gal-th">{gi.list.map((s, i) => <button key={i} type="button" className={i === img && !(pinned && colorImg) ? 'act' : ''} onClick={() => { setPinned(false); setImg(i); }} aria-label={tx('صورة {1}', [i + 1])}><img src={s} alt="" loading="lazy" /></button>)}</div>
          )}
        </div>

        {/* عمود الخيارات (ديسكتوب): مربعات الألوان/المقاسات تحت بعض، بين بيانات المنتج وصورة المنتج */}
        {groups.length ? (
          <div className="optrail" role="group" aria-label={tx('خيارات المنتج')}>
            {groups.map((g) => (
              <div className="ot-g" key={g.name}>
                <span className="ot-n" title={g.name}>{tx(g.name)}</span>
                <div className="ot-list">
                  {g.values.map((v) => {
                    const so = valueSoldOut(g, v);
                    const im = g.images && isHttpUrl(g.images[v]) ? g.images[v] : '';
                    return (
                      <button key={v} type="button" className={'ot-sq' + (opts[g.name] === v ? ' on' : '') + (so ? ' so' : '')}
                        disabled={so} aria-pressed={opts[g.name] === v} title={so ? tx('نفد') : v}
                        aria-label={so ? `${v} - ${tx('نفد')}` : v}
                        onClick={() => { setOpts({ ...opts, [g.name]: v }); if (im) setPinned(true); }}>
                        {im ? <img src={im} alt="" loading="lazy" /> : <span>{v}</span>}
                      </button>
                    );
                  })}
                </div>
                {sizeChart && isSizeGroup(g.name) ? <button type="button" className="ot-guide" onClick={() => setGuide(true)}>{tx('دليل')}</button> : null}
              </div>
            ))}
          </div>
        ) : null}

        <div className="info">
          {kitchen ? (
            <div className="kp-store">
              {cfg.brand && cfg.brand.logo ? <img src={cfg.brand.logo} alt="" /> : <span className="kp-logo">{String(name || '').trim().slice(0, 1)}</span>}
              <b>{name}</b>
              {stats.count > 0 ? <span className="kp-rate"><Stars value={stats.avg} /> <span className="num" dir="ltr">{Number(stats.avg).toFixed(1)}</span> <small className="num" dir="ltr">({stats.count})</small></span> : null}
            </div>
          ) : null}
          <h1>{p.title} <button type="button" className={'pc-fav big' + (fav.has(p.id) ? ' on' : '')} aria-label={tx('المفضلة')} onClick={() => fav.toggle(p.id)}>{fav.has(p.id) ? '♥' : '♡'}</button></h1>
          {kitchen && leftStock !== null && leftStock > 0 && leftStock <= 5 ? <div className="kp-badge">{tx('باقي {1} بس', [leftStock])}</div> : null}
          {stats.count > 0 && <div><Stars value={stats.avg} /> <span className="mut" style={{ fontSize: 13 }}>{tx('({1} تقييم)', [stats.count])}</span></div>}
          <div className="price">
            {/* قبل ما يختار الخيارات: لو الأسعار بتختلف بين المقاسات/الألوان بنقول «من» */}
            {rg.varies && !optsOk && !priceBlocked ? <small style={{ fontWeight: 600, marginInlineEnd: 4 }}>{tx('من')}</small> : null}
            {priceBlocked
              ? <b style={{ fontSize: 16 }}>{tx('السعر غير متاح لهذه التركيبة')}</b>
              : <b className="num">{money(shown, cur)}</b>}
            {onSale && <><span className="old num">{money(p.compare_price, cur)}</span><span className="save">{en ? `(${Math.round((1 - pv.unit / p.compare_price) * 100)}% off)` : tx('وفّر {1}%', [Math.round((1 - pv.unit / p.compare_price) * 100)])}</span></>}
          </div>
          {priceBlocked ? <div className="err">{tx('التركيبة اللي اخترتها من غير سعر واضح. اختار مقاس أو لون تاني، أو كلّمنا على واتساب.')}</div> : null}
          {sold ? <><div className="err">{tx('نفدت الكمية حالياً')}</div><StockAlert slug={slug} pid={p.id} /></> : scarce ? <div className="scar">{String(cfg.scarcity.text || tx('باقي {n} قطع فقط!')).replace('{n}', p.stock_quantity)}</div> : null}
          {!sold && pv.ok ? <CodTotal price={pv.unit} qty={qty} /> : null}

          <div className="opts-inline">
          {groups.map((g) => {
            const isSize = isSizeGroup(g.name);
            const cur = opts[g.name] || '';
            const withImg = g.images && g.values.some((v) => isHttpUrl(g.images[v]));
            /* المقاس والقصّة: من حقول المنتج بس. أي حقل فاضي ما بيعرضش أي حاجة، فالصفحة زي ما هي */
            const meas = isSize && p.measurements && typeof p.measurements === 'object' ? p.measurements : null;
            const hasMeas = !!meas && g.values.some((v) => meas[v] && (Number(meas[v].chest) > 0 || Number(meas[v].length) > 0));
            const fitType = p.fit_type || '';
            /* آخر كمية: من مخزون القيمة المختارة نفسها، والحد من شاشة الأرقام.
               مفيش سطر بياخد مخزون قيمة تانية، والكلام ده لكل أنواع الخيارات (مقاس، لون، حجم، موديل، شكل). */
            const lowMax = numVal(cfg, 'low_stock');
            const stockOf = (v) => optionStock(g, v);
            const picked = opts[g.name] || '';
            const pickedStock = picked ? stockOf(picked) : null;
            let lowLine = null;
            if (picked && pickedStock !== null) {
              if (pickedStock <= 0) lowLine = tx('«{1}» خلص', [picked]);
              else if (lowMax && pickedStock <= lowMax) lowLine = tx('آخر {1} متبقي', [pickedStock]);
            }
            const fitNote = p.fit_note || '';
            const mh = Number(p.model_height) > 0 ? Number(p.model_height) : 0;
            const ms = p.model_size || '';
            const gsm = Number(p.fabric_gsm) > 0 ? Number(p.fabric_gsm) : 0;
            return (
              <div className={"opt" + (isSize ? ' opt-size' : ' opt-pick') + (sizeChart && isSize ? ' has-fig' : '')} key={g.name}>
                {isSize ? (
                  <div className="sz-head">
                    <b>{g.name}</b>
                    {sizeChart ? <button type="button" className="sz-guide" onClick={() => setGuide(true)}>{tx('دليل المقاسات')}</button> : null}
                  </div>
                ) : (
                  <div className="opt-lbl"><span>{tx(g.name)}:</span> <b>{cur || tx('اختر')}</b></div>
                )}
                {isSize ? (
                  <>
                    {hasMeas ? <div className="sz-legend">{tx('صدر · طول (سم)')}</div> : null}
                    <div className="sz-grid" role="group" aria-label={g.name}>
                      {g.values.map((v) => {
                        const so = valueSoldOut(g, v);
                        const m = meas && meas[v] ? meas[v] : null;
                        const c = m && Number(m.chest) > 0 ? Number(m.chest) : null;
                        const l = m && Number(m.length) > 0 ? Number(m.length) : null;
                        const box = (
                          <button type="button" className={'sz-box' + (cur === v ? ' on' : '') + (so ? ' so' : '') + (c || l ? ' has-m' : '')} disabled={so}
                            aria-pressed={cur === v} aria-label={so ? `${v} - ${tx('نفد')}` : v} title={so ? tx('نفد') : undefined}
                            onClick={() => setOpts({ ...opts, [g.name]: v })}>
                            <span>{v}</span>
                            {c || l ? <small className="sz-m num">{c || '—'} · {l || '—'}</small> : null}
                          </button>
                        );
                        /* المقاس النافد بيفضل ظاهر ومقفول، وجنبه «بلّغني» للمقاس ده بس */
                        if (!so) return <React.Fragment key={v}>{box}</React.Fragment>;
                        return (
                          <div className="sz-cell" key={v}>
                            {box}
                            <button type="button" className="sz-notify" onClick={() => setNotify({ g: g.name, v })}>{tx('بلّغني')}</button>
                          </div>
                        );
                      })}
                    </div>
                    {lowLine ? <div className="sz-low">{lowLine}</div> : null}
                    {notify && notify.g === g.name ? <StockAlert slug={slug} pid={p.id} size={notify.v} onClose={() => setNotify(null)} /> : null}
                    {guide && sizeChart ? (
                      <div className="szg-ov" role="dialog" aria-modal="true" aria-label={sizeChart.name || tx('دليل المقاسات')} onClick={() => setGuide(false)}>
                        <div className="szg-mod" onClick={(e) => e.stopPropagation()}>
                          <div className="szg-h">
                            <b>{sizeChart.name || tx('دليل المقاسات')}</b>
                            <button type="button" className="szg-x" onClick={() => setGuide(false)} aria-label={tx('إغلاق')}>✕</button>
                          </div>
                          {numVal(cfg, 'size_unit') ? (
                            <div className="szg-u" role="group" aria-label={tx('الوحدة')}>
                              <button type="button" className={unit === 'cm' ? 'on' : ''} onClick={() => setUnit('cm')}>{tx('سم')}</button>
                              <button type="button" className={unit === 'in' ? 'on' : ''} onClick={() => setUnit('in')}>{tx('بوصة')}</button>
                            </div>
                          ) : null}
                          <table className="szg-t">
                            <thead>
                              <tr>
                                <th>{tx('المقاس')}</th>
                                {sizeChart.kind === 'shoes'
                                  ? <th>{unit === 'in' ? tx('طول القدم (بوصة)') : tx('طول القدم (سم)')}</th>
                                  : <><th>{unit === 'in' ? tx('الطول (بوصة)') : tx('الطول (سم)')}</th><th>{tx('الوزن (كجم)')}</th></>}
                              </tr>
                            </thead>
                            <tbody>
                              {(sizeChart.rows || []).map((r) => (
                                <tr key={r.size}>
                                  <td>{r.size}</td>
                                  {sizeChart.kind === 'shoes'
                                    ? <td><span className="num szg-v" dir="ltr">{fmtRange(convRange(r.foot, unit))}</span></td>
                                    : <><td><span className="num szg-v" dir="ltr">{fmtRange(convRange(r.h, unit))}</span></td><td><span className="num szg-v" dir="ltr">{fmtRange(r.w)}</span></td></>}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : withImg ? (
                  <div className="sw-row" role="group" aria-label={g.name}>
                    {g.values.map((v) => (
                      <button type="button" key={v} className={'sw-dot' + (cur === v ? ' on' : '') + (valueSoldOut(g, v) ? ' so' : '')}
                        disabled={valueSoldOut(g, v)} aria-pressed={cur === v} aria-label={valueSoldOut(g, v) ? `${v} - ${tx('نفد')}` : v} title={v}
                        onClick={() => { setOpts({ ...opts, [g.name]: v }); setPinned(true); }}>
                        <img src={g.images[v]} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="chips">{g.values.map((v) => (
                    <button type="button" key={v} className={'chip' + (cur === v ? ' act' : '') + (valueSoldOut(g, v) ? ' off' : '')} aria-pressed={cur === v} disabled={valueSoldOut(g, v)} title={valueSoldOut(g, v) ? tx('نفد') : undefined}
                      onClick={() => setOpts({ ...opts, [g.name]: v })}>
                      <span>{v}</span>{valueSoldOut(g, v) ? <small style={{ marginInlineStart: 6, opacity: .8 }}>{tx('نفد')}</small> : null}
                    </button>
                  ))}</div>
                )}
                {!isSize && lowLine ? <div className="sz-low">{lowLine}</div> : null}
                {isSize && (fitType || fitNote || mh || ms || gsm) ? (
                  <div className="fit-line">
                    {fitType || fitNote ? <p>{fitType ? <b>{tx(FIT_WORD[fitType] || fitType)}</b> : null}{fitType && fitNote ? ' · ' : ''}{fitNote ? <span>{fitNote}</span> : null}</p> : null}
                    {mh || ms ? <p className="mut">{[mh ? tx('طول الموديل {1} سم', [mh]) : '', ms ? tx('لابس مقاس {1}', [ms]) : ''].filter(Boolean).join(' · ')}</p> : null}
                    {gsm ? <p className="mut">{tx('وزن القماش {1} جرام', [gsm])}</p> : null}
                  </div>
                ) : null}
                {sizeChart && isSize ? <SizeFigure chart={sizeChart} values={g.values} size={opts[g.name]} garment={p.fit || (cfg.fitting && cfg.fitting.items && cfg.fitting.items[String(p.id)]) || null} pid={p.id} /> : null}
                {sizeChart && isSize ? <SizeHelp chart={sizeChart} values={g.values} onPick={(v) => setOpts((o) => ({ ...o, [g.name]: v }))} /> : null}
              </div>
            );
          })}
          </div>

          {/* سطر القصّة/الوزن: تحت البيانات على الديسكتوب، لأن بلوك المقاس نفسه بقى في عمود الخيارات */}
          {groups.some((g) => isSizeGroup(g.name)) && (p.fit_type || p.fit_note || Number(p.model_height) > 0 || p.model_size || Number(p.fabric_gsm) > 0) ? (
            <div className="fit-line fit-desk">
              {p.fit_type || p.fit_note ? <p>{p.fit_type ? <b>{tx(FIT_WORD[p.fit_type] || p.fit_type)}</b> : null}{p.fit_type && p.fit_note ? ' · ' : ''}{p.fit_note ? <span>{p.fit_note}</span> : null}</p> : null}
              {Number(p.model_height) > 0 || p.model_size ? <p className="mut">{[Number(p.model_height) > 0 ? tx('طول الموديل {1} سم', [Number(p.model_height)]) : '', p.model_size ? tx('لابس مقاس {1}', [p.model_size]) : ''].filter(Boolean).join(' · ')}</p> : null}
              {Number(p.fabric_gsm) > 0 ? <p className="mut">{tx('وزن القماش {1} جرام', [Number(p.fabric_gsm)])}</p> : null}
            </div>
          ) : null}

          {pv.ok && (p.offers || []).length > 0 && (
            <div className="offers">
              {p.offers.map((o, i) => {
                const r = applyOffer(pv.unit, Number(o.qty), [o]);
                return (
                  <button type="button" key={i} className={'offer' + (qty === Number(o.qty) ? ' act' : '')} onClick={() => setQty(Math.min(maxQty, Number(o.qty)))} disabled={Number(o.qty) > maxQty}>
                    <span><b>{o.label}</b><small>{tx('{1} قطع', [o.qty])}</small></span>
                    <b className="num">{money(r.total, cur)}</b>
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '12px 0', flexWrap: 'wrap' }}>
            <div className="qty">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label={tx('إنقاص')}>−</button>
              <span className="num">{qty}</span>
              <button type="button" onClick={() => setQty(Math.min(maxQty, qty + 1))} aria-label={tx('زيادة')}>+</button>
            </div>
            <span className="mut">{tx('إجمالي المنتجات:')} {pv.ok
              ? <><b className="num" style={{ color: 'var(--ink)' }}>{money(pv.total, cur)}</b>{pv.saved > 0 ? <span className="okm"> {tx('(وفّرت {1})', [money(pv.saved, cur)])}</span> : null}</>
              : <b style={{ color: '#991b1b' }}>{tx('السعر غير متاح لهذه التركيبة')}</b>}</span>
          </div>

          {bumpProd && !sold && (
            <label className="bump">
              <input type="checkbox" checked={bumpOn} onChange={(e) => setBumpOn(e.target.checked)} />
              {bumpProd.images[0] ? <img src={bumpProd.images[0]} alt="" /> : null}
              <span><b>{p.upsell.text || (bumpPct > 0 ? tx('أضف {1} بخصم {2}%', [bumpProd.title, bumpPct]) : tx('أضف {1}', [bumpProd.title]))}</b><small>{bumpProd.title} · <span className="num">{money(bumpPrice, cur)}</span></small></span>
            </label>
          )}

          {msg ? <div className="err" style={{ marginBottom: 10 }}>{msg}</div> : null}
          {selGone && optsOk ? <div className="err" style={{ marginBottom: 10 }}>{tx('الاختيار ده خلص — اختار قيمة تانية')}</div> : null}
          <div className="pdp-cta" ref={ctaRef}>
            <button type="button" className="b p blk" onClick={buyNow} disabled={sold || selGone || priceBlocked}><Icon name="bolt" size={17} /> {tx('اطلب الآن')}</button>
            <button type="button" className="b blk" onClick={addToCart} disabled={sold || selGone || priceBlocked}><Icon name="cart" size={17} /> {tx('أضف للسلة')}</button>
          </div>
          {kitchen ? (
            <div className="kp-pills">
              <button type="button" className={'kp-pill' + (fav.has(p.id) ? ' on' : '')} onClick={() => fav.toggle(p.id)}>{fav.has(p.id) ? '♥' : '♡'} {tx('حفظ')}</button>
              <button type="button" className="kp-pill" onClick={shareIt}>{tx('مشاركة')}</button>
            </div>
          ) : null}
          {kitchen ? (
            <Link href={base} className="kp-shopcard">
              {cfg.brand && cfg.brand.logo ? <img src={cfg.brand.logo} alt="" /> : <span className="kp-logo">{String(name || '').trim().slice(0, 1)}</span>}
              <span className="kp-shopname"><b>{name}</b><small>{tx('زيارة المتجر')}</small></span>
              <i aria-hidden="true">‹</i>
            </Link>
          ) : null}
          <LookBlock product={cross[0]} />
          {(tryAI || tryModel || waOk) ? (
            <div className="pdp-tools">
              {tryAI ? <button type="button" className="pdp-tool" onClick={() => toggleTry({ id: p.id, title: p.title, img: p.images[0], rect: null })}><Icon name="shirt" size={16} /> {tx('جرّبه بالذكاء الاصطناعي')}</button> : null}
              {tryModel ? <Link href={`${base}/fitting?p=${encodeURIComponent(String(p.id))}`} className="pdp-tool"><Icon name="mirror" size={16} /> {tx('جرّبه على الموديل')}</Link> : null}
              {waOk ? <a className="pdp-tool" target="_blank" rel="noopener noreferrer" href={waLink(wa, tx('استفسار عن: {1}', [p.title]))} onClick={() => track('Contact', {})}>{tx('💬 اسأل على واتساب')}</a> : null}
            </div>
          ) : null}

          <div className="assure">
            <div><Icon name="cash" size={16} />{tx('الدفع عند الاستلام')}</div>
            <div><Icon name="truck" size={16} />{tx('توصيل لباب البيت')}</div>
            {waOk ? <div><i>💬</i>{tx('دعم على واتساب')}</div> : null}
          </div>
          {kitchen ? null : belowBlock}
        </div>
        {kitchen ? <div className="pdp-below">{belowBlock}</div> : null}
      </div>

      {onePage && !sold && (
        <div className="co-wrap" style={{ maxWidth: 1040, margin: '0 auto 24px' }}>
          <Checkout wide items={optsOk && pv.ok ? [item] : []} emptyMsg={!optsOk ? tx('اختر {1} أولاً', [groups.filter((g) => !opts[g.name]).map((g) => g.name).join(tx(' و '))]) : (pv.ok ? undefined : tx('السعر غير متاح لهذه التركيبة'))} bump={bumpOn && bumpProd ? { product_id: bumpProd.id } : null} title={tx('اطلب الآن · الدفع عند الاستلام')} />
        </div>
      )}
    
      {kitchen && catalog.length ? (
        <section className="sec">
          <div className="sh"><h2>{tx('منتجات مقترحة')}</h2></div>
          <div className="grid">{catalog.map((x) => <ProductCard key={x.id} p={x} />)}</div>
        </section>
      ) : null}

      {viewedList.length > 0 && (
        <section className="sec">
          <div className="sh"><h2>{tx('شاهدت مؤخراً')}</h2></div>
          <div className="grid">{viewedList.map((x) => <ProductCard key={x.id} p={x} />)}</div>
        </section>
      )}
      {cross.length > 0 && (
        <section className="sec">
          <div className="sh"><h2>{cfg.cross?.title || tx('كمّل طلبك بـ')}</h2></div>
          <div className="grid">{cross.map((x) => <div key={x.id} onClick={() => hit(slug, 'cross')}><ProductCard p={x} /></div>)}</div>
        </section>
      )}

      <section className="sec">
        <div className="sh"><h2>{tx('تقييمات العملاء')}</h2></div>
        {reviews.length ? reviews.map((r) => (
          <div className="rev" key={r.id}><Stars value={r.rating} /> <b>{r.customer_name || tx('عميل')}</b>{r.comment ? <p style={{ marginTop: 4 }}>{r.comment}</p> : null}</div>
        )) : <p className="mut">{tx('لا توجد تقييمات بعد، كن أول من يقيّم.')}</p>}
        <ReviewForm productId={p.id} />
      </section>

      <Blocks list={blocks.filter((b) => b.placement === 'product_bottom')} />

      {!sold && (kitchen ? (
        <div className={stkOn ? 'stk kp-stk on' : 'stk kp-stk'}>
          {pv.ok ? <b className="num">{money(pv.total, cur)}</b> : <b style={{ fontSize: 13, lineHeight: 1.35, color: '#991b1b' }}>{tx('السعر غير متاح لهذه التركيبة')}</b>}
          {waOk ? <a className="kp-ask" target="_blank" rel="noopener noreferrer" href={waLink(wa, tx('استفسار عن: {1}', [p.title]))} onClick={() => track('Contact', {})}>{tx('اسأل')}</a> : null}
          <button type="button" className="b p" onClick={buyNow} disabled={selGone || priceBlocked}>{tx('أضف للسلة')}</button>
        </div>
      ) : (
        <div className={stkOn ? 'stk on' : 'stk'}>
          {pv.ok ? <b className="num">{money(pv.total, cur)}</b> : <b style={{ fontSize: 13, lineHeight: 1.35, color: '#991b1b' }}>{tx('السعر غير متاح لهذه التركيبة')}</b>}
          <button type="button" className="b p" onClick={buyNow} disabled={selGone || priceBlocked}>{tx('اطلب الآن')}</button>
        </div>
      ))}
      <div style={{ height: 104 }} className="stk-sp" />
    </div>
  );
}
