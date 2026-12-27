'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Shell from '../../../components/cod/Shell';
import Alerts from '../../../components/cod/alerts';
import { Btn, Card, Empty, Loading, ToastHost, Seg, Badge, useToast } from '../../../components/cod/ui';
import Dash from '../../../components/cod/sec-dash';
import { Cost, Market, Bundle, Fees } from '../../../components/cod/sec-econ';
import { Ads, Compare } from '../../../components/cod/sec-ads';
import { Courier, TestPlan, WeekPlan, Rules, Report } from '../../../components/cod/sec-ops';
import { useProject } from '../../../components/cod/data';
import { STATUS, SECS } from '../../../lib/cod/angles';
import { econ } from '../../../lib/cod/metrics';
import { effSet, projectAlerts } from '../../../lib/cod/summary';

const VALID = new Set(SECS.map(([k]) => k));

function ProjectView() {
  const params = useParams();
  const router = useRouter();
  const sp = useSearchParams();
  const id = params?.id;
  const toast = useToast();
  const { loading, error, project, settings, daily, deliveries, dismissed, accounts, reload, saveProject, addDaily, delDaily, importRows, addDeliveries, delDelivery, dismissAlert, generatePlan, reloadAccounts } = useProject(id);

  const [section, setSection] = useState(() => {
    const s = sp?.get('s');
    return s && VALID.has(s) ? s : 'dash';
  });
  const [range, setRange] = useState('30');

  useEffect(() => {
    const s = sp?.get('s');
    if (s && VALID.has(s) && s !== section) setSection(s);
  }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (key) => {
    setSection(key);
    router.replace(`/cod/${id}?s=${key}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const s = useMemo(() => (project && settings ? effSet(project, settings) : null), [project, settings]);
  const ec = useMemo(() => (project && s ? econ(project, s) : null), [project, s]);
  const alerts = useMemo(
    () => (project && s ? projectAlerts(project, daily, deliveries, settings, dismissed).visible : []),
    [project, daily, deliveries, settings, dismissed, s],
  );

  if (loading) {
    return (
      <Shell title="بنحمّل المشروع…" sub="لحظة">
        <Loading rows={4} />
      </Shell>
    );
  }

  if (error || !project || !s || !ec) {
    return (
      <Shell title="مشروع" sub="">
        <Card>
          <Empty
            icon="alert"
            title={error === 'سجّل الدخول الأول' ? 'محتاج تسجّل الدخول' : 'مش قادرين نحمّل المشروع'}
            text={error || 'المشروع مش موجود.'}
            action={error === 'سجّل الدخول الأول'
              ? <Link href="/login" className="btn primary">تسجيل الدخول</Link>
              : <div className="row" style={{ justifyContent: 'center' }}><Btn onClick={reload}>جرّب تاني</Btn><Link href="/cod" className="btn ghost">كل المشاريع</Link></div>}
          />
        </Card>
      </Shell>
    );
  }

  const save = async (patch) => {
    try { await saveProject(patch); } catch (e) { toast(e.message); }
  };

  const headerActions = (
    <>
      <div className="seg" role="group" aria-label="حالة المشروع">
        {Object.keys(STATUS).map((k) => (
          <button key={k} type="button" className={project.status === k ? 'on' : ''} onClick={() => save({ status: k })}>{STATUS[k]}</button>
        ))}
      </div>
      <Link href={`/cod/${project.id}?s=report`} className="btn"><span>التقرير</span></Link>
    </>
  );

  const common = { p: project, s, ec, daily, onSave: save };

  return (
    <Shell
      project={project}
      section={section}
      onSection={go}
      title={project.name}
      sub={`${project.product || 'بدون اسم منتج'} · ${s.currency} · ${project.archived ? 'مؤرشف' : STATUS[project.status]}`}
      actions={headerActions}
      alertCount={alerts.length}
    >
      <div className="crumbs">
        <Link href="/cod">المشاريع</Link>
        <span>/</span>
        <span>{project.name}</span>
      </div>

      {section === 'dash' ? (
        <Dash
          {...common} range={range} setRange={setRange} onGo={go}
          alerts={alerts} onDismiss={async (key) => { try { await dismissAlert(key); } catch (e) { toast(e.message); } }}
        />
      ) : null}
      {section === 'cost' ? <Cost {...common} /> : null}
      {section === 'market' ? <Market {...common} /> : null}
      {section === 'ads' ? (
        <Ads
          {...common} range={range} setRange={setRange}
          onAddDaily={addDaily} onDelDaily={delDaily} onImport={importRows}
          accounts={accounts} onReloadAccounts={reloadAccounts} onReload={reload}
          projects={[{ id: project.id, name: project.name }]}
        />
      ) : null}
      {section === 'compare' ? <Compare {...common} range={range} setRange={setRange} /> : null}
      {section === 'courier' ? <Courier {...common} deliveries={deliveries} onAddDeliveries={addDeliveries} onDelDelivery={delDelivery} /> : null}
      {section === 'bundle' ? <Bundle {...common} /> : null}
      {section === 'test' ? <TestPlan {...common} /> : null}
      {section === 'plan' ? <WeekPlan {...common} onGenerate={generatePlan} /> : null}
      {section === 'rules' ? <Rules {...common} /> : null}
      {section === 'fee' ? <Fees {...common} settings={settings} onSaveSettings={() => {}} /> : null}
      {section === 'report' ? <Report {...common} /> : null}
    </Shell>
  );
}

export default function Page() {
  return (
    <ToastHost>
      <ProjectView />
    </ToastHost>
  );
}
