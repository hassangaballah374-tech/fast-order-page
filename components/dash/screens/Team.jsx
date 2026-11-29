'use client';
import React from 'react';
import { useT } from '../../I18n';
import { PageHead, Empty } from '../ui';

export function TeamScreen() {
  const tx = useT();
  return (
    <>
      <PageHead title={tx('الفريق')} sub={tx('إدارة أعضاء الفريق وصلاحياتهم')} />
      <div className="card">
        <Empty icon="👥" t={tx('هذه الشاشة قيد التجهيز')} />
      </div>
    </>
  );
}
