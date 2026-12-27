'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from './icons';
import { SECS } from '../../lib/cod/angles';

/* الهيكل: سايدبار أخضر مليان على اليمين (RTL)، ومحتوى على خلفية فاتحة.
   على الموبايل السايدبار بيتحوّل لدرج بيتفتح من اليمين. */

export default function Shell({ children, project, section, onSection, title, sub, actions, alertCount = 0 }) {
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [section, project?.id]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const nav = (key, label, icon, href, on, badge) => {
    const inner = (
      <>
        <Icon name={icon} size={16} />
        <span>{label}</span>
        {badge ? <span className="sd-badge">{badge}</span> : null}
      </>
    );
    if (href) {
      return (
        <Link key={key} href={href} className={`sd-item ${on ? 'on' : ''}`} onClick={() => setOpen(false)}>
          {inner}
        </Link>
      );
    }
    return (
      <button key={key} type="button" className={`sd-item ${on ? 'on' : ''}`} onClick={() => { onSection?.(key); setOpen(false); }}>
        {inner}
      </button>
    );
  };

  return (
    <div className="shell">
      {open ? <div className="backdrop" onClick={() => setOpen(false)} role="presentation" /> : null}
      <aside className={`side ${open ? 'open' : ''}`} aria-label="القائمة">
        <div className="brand">
          <div className="brand-logo"><Icon name="chart" size={18} /></div>
          <div>
            <div className="brand-name">COD Tracker</div>
            <div className="brand-sub">متتبع إعلانات الدفع عند الاستلام</div>
          </div>
        </div>

        <div className="side-scroll">
          <div className="sd-group">المشاريع</div>
          {nav('projects', 'كل المشاريع', 'box', '/cod', !project)}
          {project ? nav('dash', 'لوحة المشروع', 'chart', null, section === 'dash', alertCount || null) : null}

          {project ? (
            <>
              <div className="sd-group">المشروع</div>
              {SECS.filter(([k]) => k !== 'dash').map(([k, label, icon]) => nav(k, label, icon, null, section === k))}
            </>
          ) : null}

          <div className="sd-group">الحساب</div>
          {nav('settings', 'الإعدادات والنسخ', 'settings', '/cod/settings', false)}
        </div>

        <div className="side-foot">
          <div className="sd-item" style={{ cursor: 'default', fontSize: 11.5, color: 'rgba(255,255,255,.72)' }}>
            <Icon name="lock" size={14} />
            <span>بياناتك محفوظة على السيرفر</span>
          </div>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="افتح القائمة">
            <Icon name="menu" size={18} />
          </button>
          <span className="tt">{project ? project.name : 'المشاريع'}</span>
        </div>

        {(title || actions) ? (
          <div className="page-head">
            <div>
              <h1>{title}</h1>
              {sub ? <p className="sub">{sub}</p> : null}
            </div>
            {actions ? <div className="head-actions">{actions}</div> : null}
          </div>
        ) : null}

        {children}
      </div>
    </div>
  );
}
