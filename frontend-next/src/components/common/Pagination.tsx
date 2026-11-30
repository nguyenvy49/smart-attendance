'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  onLimitChange?: (nextLimit: number) => void;
  pageSizeOptions?: number[];
  compact?: boolean;
}

export function Pagination({
  page,
  limit,
  total,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50, 100],
  compact = false,
}: PaginationProps) {
  const start = total > 0 ? (page - 1) * limit + 1 : 0;
  const end = total > 0 ? Math.min(page * limit, total) : 0;
  const maxPage = Math.max(1, Math.ceil(total / limit));
  const canPrev = page > 1;
  const canNext = page < maxPage;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 py-3">
      <div className="flex items-center gap-2">
        <span className="font-medium text-slate-700">
          {total > 0 ? `${start} – ${end}` : '0 – 0'}
        </span>
        <span className="text-slate-400">trong</span>
        <span className="font-semibold text-slate-800">{total}</span>
        <span className="text-slate-400">bản ghi</span>
      </div>

      <div className="flex items-center gap-2">
        {onLimitChange && !compact && (
          <div className="flex items-center gap-1.5 mr-2">
            <span className="text-slate-500 text-[11px]">Hiển thị:</span>
            <select
              aria-label="Số bản ghi mỗi trang"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / trang
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white shadow-xs">
          <button
            type="button"
            aria-label="Trang trước"
            title="Trang trước"
            disabled={!canPrev}
            onClick={() => onPageChange(page - 1)}
            className="p-1.5 hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-2.5 py-1 text-xs font-semibold text-slate-700 border-x border-slate-100 bg-slate-50/50">
            {page} / {maxPage}
          </div>
          <button
            type="button"
            aria-label="Trang sau"
            title="Trang sau"
            disabled={!canNext}
            onClick={() => onPageChange(page + 1)}
            className="p-1.5 hover:bg-slate-50 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
