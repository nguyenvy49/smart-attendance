'use client';

import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Clock, ShieldCheck, ShieldX } from 'lucide-react';

export type StatusVariant =
  | 'success'
  | 'danger'
  | 'warning'
  | 'neutral'
  | 'info'
  | 'primary';

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
  icon?: boolean;
  size?: 'sm' | 'md';
}

export function StatusBadge({
  label,
  variant = 'neutral',
  icon = true,
  size = 'md',
}: StatusBadgeProps) {
  const styles: Record<StatusVariant, { bg: string; text: string; border: string; dot: string }> = {
    success: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
    },
    danger: {
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
      dot: 'bg-rose-500',
    },
    warning: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
    },
    neutral: {
      bg: 'bg-slate-100',
      text: 'text-slate-600',
      border: 'border-slate-200',
      dot: 'bg-slate-400',
    },
    info: {
      bg: 'bg-sky-50',
      text: 'text-sky-700',
      border: 'border-sky-200',
      dot: 'bg-sky-500',
    },
    primary: {
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      border: 'border-indigo-200',
      dot: 'bg-indigo-500',
    },
  };

  const current = styles[variant];
  const sizeClasses = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${current.bg} ${current.text} ${current.border} ${sizeClasses}`}
    >
      {icon && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${current.dot}`} />}
      <span>{label}</span>
    </span>
  );
}

export function BiometricConsentBadge({
  hasConsent,
  isActive,
  count = 0,
}: {
  hasConsent: boolean;
  isActive: boolean;
  count?: number;
}) {
  if (!hasConsent) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <ShieldX className="w-3 h-3 text-rose-500" />
        Chưa cấp Consent
      </span>
    );
  }

  if (!isActive) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <AlertTriangle className="w-3 h-3 text-amber-500" />
        Đã rút quyền
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
      <ShieldCheck className="w-3 h-3 text-emerald-600" />
      Đã kích hoạt {count > 0 ? `(${count}/5 góc)` : ''}
    </span>
  );
}
