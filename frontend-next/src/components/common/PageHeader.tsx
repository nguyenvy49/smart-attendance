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
  iconBg = 'bg-blue-50 text-blue-600 border border-blue-200/80',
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
    <div className="surface-card px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 truncate">
              {title}
            </h1>
            {tag && (
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${tagStyles[tagVariant]}`}
              >
                {tag}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex items-center flex-wrap gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
