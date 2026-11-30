'use client';

import React, { ReactNode } from 'react';

interface PageHeaderProps {
  icon: ReactNode;
  iconBg?: string;
  title: string;
  tag?: string;
  tagVariant?: 'indigo' | 'emerald' | 'amber' | 'cyan' | 'rose';
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({
  icon,
  iconBg = 'bg-slate-900 text-white',
  title,
  tag,
  tagVariant = 'indigo',
  subtitle,
  actions,
}: PageHeaderProps) {
  const tagStyles = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/80',
    cyan: 'bg-sky-50 text-sky-700 border-sky-200/80',
    rose: 'bg-rose-50 text-rose-700 border-rose-200/80',
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white/95 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-3.5">
        <div className={`p-2.5 rounded-lg shadow-2xs shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            {tag && (
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${tagStyles[tagVariant]}`}
              >
                {tag}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
}
