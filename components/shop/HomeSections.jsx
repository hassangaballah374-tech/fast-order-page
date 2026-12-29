import React from 'react';
import Link from 'next/link';
import { ProductCard, Blocks, NewsletterForm, Stars, HeroType } from './ui';
import Icon, { Glyph } from './Icons';
import { safeUrl, HOME_SECTION_TYPES } from '../../lib/storeKit';
import { orderByIds } from '../../lib/storeData';
import BrowseView from './BrowseView';
import { designFor } from '../../lib/themes100';
import { liveLooks } from '../../lib/looks';
import LooksView from './LooksView';
import FittingRoom from './FittingRoom';
import { liveShowcases } from '../../lib/showcases';
import BundleCard from './BundleCard';
import { fittingReady } from '../../lib/fitting';
import { getT } from '../../lib/i18n/server';

const DEFAULT_TRUST = ['🚚|شحن سريع|لكل محافظات مصر', '💵|الدفع عند الاستلام|ادفع بعد ما تعاين طلبك', '📞|دعم عبر واتساب|نرد عليك بسرعة'];
const lines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);

function Head({ s }) {
  const { T, lang } = getT();
  if (!s.title && !s.subtitle) return null;
  return <div className="sh">{s.title ? <h2>{T(s.title)}</h2> : null}{s.subtitle ? <p>{T(s.subtitle)}</p> : null}</div>;
}

function Grid({ list, cols }) {
  return <div className="grid" style={cols ? { '--cols': cols } : undefined}>{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}

/* يعرض أقسام الصفحة الرئيسية بالترتيب الذي حدده التاجر */
export default function HomeSections({ cfg, base, products, categories, reviews, blocks, bestIds, bundles = [], storeName = '' }) {
  const { T, lang } = getT();
  const sections = (cfg.home.sections || []).filter((s) => s && s.enabled !== false && HOME_SECTION_TYPES[s.type]);
  /* شكل عرض المنتجات في الهوم: اختيار التاجر بيفضل زي ما هو (حتى لو شماعة أو مدار)،
     والافتراضي كروت إلا لو الثيم عنده شبكة بطاقات خاصة بيه. الشكل المسرحي بيتعرض في صفحة المنتجات. */
  const D = designFor(cfg.brand.theme);
  const chosenBrowse = (cfg.browse && cfg.browse.style) || '';
  const homeBrowse = chosenBrowse || (['store', 'grid'].includes(D.browse) ? D.browse : 'grid');
  /* الهيرو من شاشة التصميم: حجم (٪)، إخفاء خالص، لون الخط، ونوع الخط. أي واحدة فاضية = زي الثيم */
  const HB = cfg.brand || {};
  const heroPct = Math.max(50, Math.min(200, Number(HB.hero_scale) || 100));
  const heroInk = /^#[0-9a-fA-F]{6}$/.test(HB.hero_ink || '') ? HB.hero_ink : '';
  const heroFont = HB.hero_font ? `'${HB.hero_font}', var(--font-body)` : '';
  const heroTxt = {
    ...(heroPct !== 100 ? { zoom: heroPct / 100 } : {}),
    ...(heroInk ? { color: heroInk } : {}),
    ...(heroFont ? { fontFamily: heroFont } : {}),
  };
  const heroOff = HB.hero_hide === 'hide';
  const handled = new Set(sections.filter((s) => s.type === 'blocks').map((s) => s.placement || 'home_top'));
  const topBlocks = blocks.filter((b) => b.placement === 'home_top');
  const bottomBlocks = blocks.filter((b) => b.placement === 'home_bottom');
  let anchored = false;

  if (!products.length && !sections.some((s) => s.type === 'hero')) {
    return <div className="wrap empty"><Icon name="bag" size={44} /><h2>{T('المنتجات قادمة قريباً')}</h2></div>;
  }

  const byNew = [...products].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

  /* لو مفيش هيرو بيعرض h1، بنحط عنوان الصفحة مخفي للسيو والوصولية */
  const heroHasH1 = !heroOff && sections.some((s) => s.type === 'hero' && (String(s.subtitle || '').trim() || String(s.title || '').trim()));
  return (
    <>
      {!heroHasH1 && storeName ? <h1 className="sr-h1">{storeName}</h1> : null}
      {!handled.has('home_top') ? <Blocks list={topBlocks} /> : null}
      {sections.map((s) => {
        const lim = Math.max(2, Math.min(24, Number(s.limit) || 8));
        const key = s.id || s.type;
        if (s.type === 'hero') {
          if (heroOff) return null;
          const link = safeUrl(s.button_link) || '#products';
          const img = s.image || cfg.brand.banner;
          /* التركيبة المرجعية: عنوان واحد كبير في النص، من غير صورة وراه ولا كروت.
             بنستخدم سطر العنوان الفرعي (الجملة التسويقية) كعنوان، واسم المتجر لو مفيش سطر. */
          /* النسخة الإنجليزية: للتاجر عنوان وسطر بالإنجليزي في محرر القسم، ولو سايبهم فاضيين بيظهر العربي */
          const headEn = lang === 'en' ? String(s.title_en || '').trim() : '';
          const subEn = lang === 'en' ? String(s.subtitle_en || '').trim() : '';
          const head = headEn || (s.subtitle ? T(s.subtitle) : '') || T(s.title) || '';
          const sub = subEn;
          if (head) {
            return (
              <div className="wrap" key={key}>
                <HeroType title={head} sub={sub} cta={s.button_text ? T(s.button_text) : ''} href={link} txt={heroTxt} />
              </div>
            );
          }
          return (
            <div className="wrap" key={key}>
              <div className={'hero' + (img ? ' img' : '')} style={img ? { backgroundImage: `url(${img})` } : undefined}>
                <div className="hero-in">
                  <h1 style={heroTxt}>{T(s.title)}</h1>
                  {s.subtitle ? <p style={heroTxt}>{T(s.subtitle)}</p> : null}
                  {s.button_text ? <a className="b" href={link}>{T(s.button_text)}</a> : null}
                </div>
              </div>
            </div>
          );
        }
        if (s.type === 'showcases') {
          const scs = liveShowcases(cfg, products).filter((x) => x.home);
          if (!scs.length) return null;
          return (
            <React.Fragment key={key}>
              {scs.map((x) => (
                <section className="sec" key={x.id}>
                  <div className="wrap"><div className="sh"><h2>{x.name}</h2>{x.subtitle ? <p className="mut">{T(x.subtitle)}</p> : null}<a className="ob-lnk" href={`${base}/s/${x.id}`}>{T('عرض الكل ←')}</a></div></div>
                  <BrowseView style={x.style} list={x.list} />
                </section>
              ))}
            </React.Fragment>
          );
        }
        if (s.type === 'fitting') {
          const fd = fittingReady(cfg, products);
          if (!fd) return null;
          return <section className="wrap sec" key={key}><FittingRoom data={{ ...fd, title: s.title || fd.title }} section /></section>;
        }
        if (s.type === 'looks') {
          const lk = liveLooks(cfg, products);
          if (!lk.length) return null;
          return <section className="wrap sec" key={key}><LooksView looks={lk} title={s.title || cfg.looks?.title || ''} section /></section>;
        }
        if (s.type === 'bundles') {
          const list = (bundles || []).filter((b) => b.show_home).slice(0, lim);
          if (!list.length) return null;
          return (
            <section className="wrap sec" key={key}>
              <Head s={s} />
              <div className="grid">{list.map((b) => <BundleCard key={b.id} b={b} />)}</div>
              <div className="center" style={{ marginTop: 12 }}><a className="b" href={`${base}/bundles`}>{T('كل الباقات ←')}</a></div>
            </section>
          );
        }
        if (s.type === 'trust') {
          const items = lines(s.items);
          return (
            <section className="wrap sec" key={key}>
              <Head s={s} />
              <div className="trust">
                {(items.length ? items : DEFAULT_TRUST).map((l, i) => { const [ic, t0, d0] = l.split('|'); const t = T(t0); const d = T(d0); return <div className="ti" key={i}><span className="ti-ic"><Glyph glyph={ic} size={20} /></span><span><b>{t}</b><small>{d}</small></span></div>; })}
              </div>
            </section>
          );
        }
        if (s.type === 'categories') {
          if (!categories.length) return null;
          /* الأقسام اللي ليها صورة أو منتجات بس — والباقي مايحجزش مكان فاضي في الشبكة */
          const shown = categories.filter((c) => c.image || products.some((x) => String(x.category_id || '') === String(c.id)));
          if (!shown.length) return null;
          return (
            <section className="wrap sec" key={key}>
              <Head s={s} />
              <div className="cats" style={{ '--cn': Math.min(4, shown.length) }}>
                {shown.map((c) => {
                  const inCat = products.filter((x) => String(x.category_id || '') === String(c.id));
                  const shot = c.image || (inCat.find((x) => (x.images || [])[0]) || { images: [] }).images[0] || '';
                  return (
                    <Link key={c.id} href={`${base}/products?cat=${c.id}`} className={'cat' + (shot ? '' : ' noimg')}>
                      {shot ? (
                        <>
                          <span className="cat-im"><img src={shot} alt={c.name} loading="lazy" /></span>
                          <span className="cat-nm"><b>{c.name}</b>{inCat.length ? <small className="num">{inCat.length} {T(inCat.length === 1 ? 'منتج' : 'منتجات')}</small> : null}</span>
                        </>
                      ) : (
                        <b>{c.name}</b>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        }
        if (s.type === 'featured' || s.type === 'bestsellers' || s.type === 'newest') {
          let list = [];
          if (s.type === 'featured') { list = products.filter((p) => p.featured); if (!list.length) list = products; }
          else if (s.type === 'bestsellers') list = orderByIds(products, bestIds);
          else list = byNew;
          list = list.slice(0, lim);
          if (!list.length) return null;
          const id = !anchored ? 'products' : undefined;
          anchored = true;
          return (
            <section className="sec" key={key} id={id}>
              <div className="wrap"><Head s={s} /></div>
              {id ? <BrowseView style={homeBrowse} list={list} /> : <div className="wrap"><Grid list={list} cols={Math.max(2, Math.min(list.length, 4))} /></div>}
              <div className="wrap center" style={{ marginTop: 18 }}><Link href={`${base}/products`} className="more">{T('عرض كل المنتجات ←')}</Link></div>
            </section>
          );
        }
        if (s.type === 'banner') {
          const link = safeUrl(s.button_link);
          return (
            <section className="wrap sec" key={key}>
              <div className="banner">
                {s.image ? <img src={s.image} alt={s.title || ''} loading="lazy" /> : null}
                {(s.title || s.subtitle || s.button_text) ? (
                  <div className="bt">
                    {s.title ? <h3>{T(s.title)}</h3> : null}
                    {s.subtitle ? <p className="mut">{T(s.subtitle)}</p> : null}
                    {link && s.button_text ? <a className="b p" style={{ marginTop: 10 }} href={link}>{T(s.button_text)}</a> : null}
                  </div>
                ) : null}
              </div>
            </section>
          );
        }
        if (s.type === 'testimonials') {
          const list = reviews.filter((r) => r.comment).slice(0, Math.max(2, Math.min(12, Number(s.limit) || 6)));
          if (!list.length) return null;
          return (
            <section className="wrap sec" key={key}>
              <Head s={s} />
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
                {list.map((r) => (
                  <div className="card" key={r.id}>
                    <Stars value={r.rating} />
                    <p style={{ margin: '8px 0' }}>{r.comment}</p>
                    <b className="mut" style={{ fontSize: 13 }}>— {r.customer_name || T('عميل')}</b>
                  </div>
                ))}
              </div>
            </section>
          );
        }
        if (s.type === 'blocks') {
          const pl = s.placement === 'home_bottom' ? 'home_bottom' : 'home_top';
          const list = blocks.filter((b) => b.placement === pl);
          if (!list.length) return null;
          return <section key={key}>{s.title ? <div className="wrap sh"><h2>{T(s.title)}</h2></div> : null}<Blocks list={list} /></section>;
        }
        if (s.type === 'newsletter') {
          return <section className="wrap sec" key={key}><NewsletterForm title={T(s.title)} subtitle={T(s.subtitle)} /></section>;
        }
        return null;
      })}
      {!handled.has('home_bottom') ? <Blocks list={bottomBlocks} /> : null}
    </>
  );
}
