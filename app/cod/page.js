'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Shell from '../../components/cod/Shell';
import Icon from '../../components/cod/icons';
import { Btn, Card, Kpi, Seg, Badge, Empty, Loading, Field, Modal, Confirm, ToastHost, useToast } from '../../components/cod/ui';
import { Spark } from '../../components/cod/charts';
import { api, useProjects, useSession } from '../../components/cod/data';
import { CATS, CAT_KEYS, STATUS, VLABEL, VCLS } from '../../lib/cod/angles';
import { fmt, money, xr } from '../../lib/cod/metrics';

const FILTERS = [
  { value: 'all', label: 'الكل' },
  { value: 'active', label: 'شغّال' },
  { value: 'paused', label: 'متوقف' },
  { value: 'ended', label: 'خلص' },
  { value: 'archived', label: 'الأرشيف' },
];

function NewProject({ open, onClose, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', product: '', category: 'beauty', price: '', cost: '', ship: '', cpaTarget: '', ret: 30 });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const submit = async () => {
    if (!String(f.name).trim()) { toast('اكتب اسم المشروع'); return; }
    setBusy(true);
    try {
      const d = await api('/api/cod/projects', {
        method: 'POST',
        body: {
          project: {
            name: f.name, product: f.product, category: f.category,
            price: Number(f.price) || 0, cost: Number(f.cost) || 0, ship: Number(f.ship) || 0,
            cpaTarget: Number(f.cpaTarget) || 0, ret: Number(f.ret) || 0,
          },
        },
      });
      onDone(d.project);
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open} title="مشروع جديد" text="مشروع لكل منتج: حط السعر والتكلفة، وبعدها سجّل الصرف والطلبات كل يوم."
      onClose={onClose}
      footer={<><Btn tone="ghost" onClick={onClose}>إلغاء</Btn><Btn tone="primary" onClick={submit} disabled={busy}>{busy ? 'بنعمل…' : 'أنشئ المشروع'}</Btn></>}
    >
      <div className="fields">
        <Field label="اسم المشروع"><input className="inp" value={f.name} onChange={(e) => set('name')(e.target.value)} placeholder="مثال: سيروم فيتامين سي" /></Field>
        <Field label="اسم المنتج"><input className="inp" value={f.product} onChange={(e) => set('product')(e.target.value)} placeholder="اللي هيظهر في الإعلانات" /></Field>
        <Field label="فئة المنتج">
          <select className="inp" value={f.category} onChange={(e) => set('category')(e.target.value)}>
            {CAT_KEYS.map((k) => <option key={k} value={k}>{CATS[k].name}</option>)}
          </select>
        </Field>
        <Field label="سعر البيع (ج.م)"><input className="inp" inputMode="decimal" value={f.price} onChange={(e) => set('price')(e.target.value)} placeholder="399" /></Field>
        <Field label="تكلفة المنتج (ج.م)"><input className="inp" inputMode="decimal" value={f.cost} onChange={(e) => set('cost')(e.target.value)} placeholder="150" /></Field>
        <Field label="شحن الطلب (ج.م)"><input className="inp" inputMode="decimal" value={f.ship} onChange={(e) => set('ship')(e.target.value)} placeholder="60" /></Field>
        <Field label="CPA المستهدف (ج.م)"><input className="inp" inputMode="decimal" value={f.cpaTarget} onChange={(e) => set('cpaTarget')(e.target.value)} placeholder="35" /></Field>
        <Field label="نسبة المرتجع %"><input className="inp" inputMode="decimal" value={f.ret} onChange={(e) => set('ret')(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function CodHome() {
  const router = useRouter();
  const toast = useToast();
  const session = useSession();
  const { loading, projects, error, reload } = useProjects();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState('');

  const totals = useMemo(() => {
    const list = projects.filter((p) => !p.archived);
    const sum = (f) => list.reduce((t, p) => t + (Number.isFinite(f(p)) ? f(p) : 0), 0);
    const sparkLen = Math.max(0, ...list.map((p) => (p.spark?.spend || []).length));
    const spark = Array.from({ length: sparkLen }).map((_, i) => sum((p) => (p.spark?.spend || [])[i] || 0));
    return {
      count: projects.length,
      active: projects.filter((p) => p.status === 'active' && !p.archived).length,
      weekSpend: sum((p) => p.week.spend),
      weekProfit: sum((p) => p.week.profit),
      alerts: list.reduce((t, p) => t + (p.alerts || 0), 0),
      spark,
      currency: (projects[0] && projects[0].currency) || 'ج.م',
    };
  }, [projects]);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'archived') { if (!p.archived) return false; }
      else { if (p.archived) return false; if (filter !== 'all' && p.status !== filter) return false; }
      if (query && `${p.name} ${p.product}`.toLowerCase().indexOf(query) < 0) return false;
      return true;
    });
  }, [projects, filter, q]);

  const createDemo = async () => {
    setBusy('demo');
    try {
      const d = await api('/api/cod/projects', { method: 'POST', body: { demo: true } });
      toast('اتعمل مشروع مثال ببيانات 28 يوم');
      router.push(`/cod/${d.project.id}`);
    } catch (e) {
      toast(e.message);
    } finally { setBusy(''); }
  };

  const archive = async (p) => {
    try {
      await api(`/api/cod/projects/${p.id}`, { method: 'PATCH', body: { project: { archived: !p.archived } } });
      toast(p.archived ? 'رجع من الأرشيف' : 'اتأرشف');
      reload();
    } catch (e) { toast(e.message); }
  };

  const doDelete = async () => {
    if (!del) return;
    try {
      await api(`/api/cod/projects/${del.id}`, { method: 'DELETE' });
      toast('اتمسح المشروع');
      setDel(null);
      reload();
    } catch (e) { toast(e.message); }
  };

  const actions = (
    <>
      <Btn tone="ghost" icon="spark" onClick={createDemo} disabled={busy === 'demo'}>{busy === 'demo' ? 'بنعمل…' : 'مشروع مثال'}</Btn>
      <Btn tone="primary" icon="plus" onClick={() => setNewOpen(true)}>مشروع جديد</Btn>
    </>
  );

  return (
    <Shell title="المشاريع" sub="كل منتج في مشروع لوحده: الصرف، الطلبات، المرتجع، والربح في مكان واحد." actions={actions}>
      {session.error && session.status === 401 ? (
        <Card>
          <Empty
            icon="lock" title="محتاج تسجّل الدخول" text="الأداة بتحفظ بياناتك على السيرفر، فمحتاجة حساب."
            action={<Link href="/login" className="btn primary">تسجيل الدخول</Link>}
          />
        </Card>
      ) : loading ? <Loading rows={4} /> : error ? (
        <Card><Empty icon="alert" title="مش قادرين نحمّل المشاريع" text={error} action={<Btn onClick={reload}>جرّب تاني</Btn>} /></Card>
      ) : (
        <>
          <div className="kpis" style={{ marginBottom: 14 }}>
            <Kpi label="المشاريع" value={totals.count} format={(v) => fmt(Math.round(v))} sub={`منها ${fmt(totals.active)} شغّال`} icon="box" accent="green" pill="الكل" i={0} spark={<Spark values={totals.spark.length ? totals.spark : [0, 0]} color="#2fa75b" />} />
            <Kpi label="صرف آخر 7 أيام" value={totals.weekSpend} format={(v) => `${fmt(v)}`} sub={totals.currency} icon="coin" accent="purple" i={1} spark={<Spark values={totals.spark.length ? totals.spark : [0, 0]} color="#7c5ce6" />} />
            <Kpi label="ربح آخر 7 أيام" value={totals.weekProfit} format={(v) => `${fmt(v)}`} sub={totals.currency} icon="chart" accent="orange" pill={totals.weekProfit >= 0 ? 'موجب' : 'سالب'} pillDown={totals.weekProfit < 0} i={2} spark={<Spark values={totals.spark.length ? totals.spark : [0, 0]} color="#ef8f2e" />} />
            <Kpi label="تنبيهات مفتوحة" value={totals.alerts} format={(v) => fmt(Math.round(v))} sub="محتاجة قرار النهارده" icon="bell" accent="teal" pill={totals.alerts ? 'راجع' : 'تمام'} i={3} spark={<Spark values={[0, 0]} color="#14a39a" />} />
          </div>

          <div className="toolbar">
            <label className="searchbox">
              <Icon name="search" size={15} style={{ color: '#9aa8a3' }} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم المشروع أو المنتج" aria-label="بحث" />
            </label>
            <div className="chips">
              {FILTERS.map((f) => (
                <button key={f.value} type="button" className={`chip ${filter === f.value ? 'on' : ''}`} onClick={() => setFilter(f.value)}>{f.label}</button>
              ))}
            </div>
          </div>

          {!projects.length ? (
            <Card>
              <Empty
                icon="box" title="لسه مفيش مشاريع"
                text="ابدأ بمشروع لكل منتج بتعلن عليه. حط سعره وتكلفته، وبعدين سجّل أرقامك كل يوم — الحسابات هتظهر لوحدها."
                action={<div className="row" style={{ justifyContent: 'center' }}>
                  <Btn tone="primary" icon="plus" onClick={() => setNewOpen(true)}>ضيف مشروع</Btn>
                  <Btn tone="ghost" icon="spark" onClick={createDemo}>مشروع مثال</Btn>
                </div>}
              />
            </Card>
          ) : !list.length ? (
            <Card><Empty icon="search" title="مفيش نتايج" text="مفيش مشروع بالفلتر أو البحث ده." /></Card>
          ) : (
            <div className="proj-grid">
              {list.map((p, i) => (
                <article className="card lift proj rise" key={p.id} style={{ '--i': i }}>
                  <div className="row" style={{ alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0 }}>
                      <h3>{p.name}</h3>
                      <p className="pmeta">{(p.product || 'من غير اسم منتج')} · {(CATS[p.category] || CATS.general).name}</p>
                    </div>
                    <div className="spacer" />
                    <Badge tone={p.archived ? 'v-none' : p.status === 'active' ? 'v-good' : 'v-watch'}>{p.archived ? 'مؤرشف' : STATUS[p.status]}</Badge>
                  </div>

                  <div className="mini-row">
                    <div className="mini"><span>صرف النهارده</span><b>{money(p.today.spend, { currency: p.currency })}</b></div>
                    <div className="mini"><span>طلبات النهارده</span><b>{fmt(p.today.orders)}</b></div>
                    <div className="mini"><span>ROAS بعد المرتجع</span><b>{xr(p.totals.roasAfter)}</b></div>
                    <div className="mini"><span>ربح آخر 7 أيام</span><b className={p.week.profit < 0 ? 'neg' : ''}>{money(p.week.profit, { currency: p.currency })}</b></div>
                  </div>

                  <div className="proj-foot">
                    {p.verdict ? <Badge tone={VCLS[p.verdict]}>{VLABEL[p.verdict]}</Badge> : <Badge tone="v-none">لسه مفيش بيانات</Badge>}
                    {p.alerts ? <Badge tone="orange"><Icon name="bell" size={11} />{p.alerts}</Badge> : null}
                    <div className="spacer" />
                    <Link href={`/cod/${p.id}`} className="btn primary sm">افتح المشروع</Link>
                    <button type="button" className="btn ghost sm" onClick={() => archive(p)} title={p.archived ? 'فك الأرشفة' : 'أرشفة'}>
                      <Icon name="archive" size={13} />
                    </button>
                    <button type="button" className="btn ghost sm" onClick={() => setDel(p)} title="حذف" style={{ color: '#c0392b' }}>
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <NewProject open={newOpen} onClose={() => setNewOpen(false)} onDone={(p) => { setNewOpen(false); router.push(`/cod/${p.id}`); }} />
      <Confirm
        open={!!del} title="حذف المشروع" danger
        text={del ? `«${del.name}» وكل سطور الإعلانات والتوصيل بتاعته هيتمسحوا نهائياً. مفيش رجوع غير من نسخة احتياطية.` : ''}
        confirmLabel="احذف نهائي" onConfirm={doDelete} onClose={() => setDel(null)}
      />
    </Shell>
  );
}

export default function Page() {
  return <ToastHost><CodHome /></ToastHost>;
}
