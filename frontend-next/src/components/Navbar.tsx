'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Camera,
  ScanFace,
  ShieldAlert,
  Users,
  BarChart3,
  FileSpreadsheet,
  UserCheck,
  Smartphone,
  Sparkles
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Kiosk Điểm danh', href: '/kiosk', icon: Camera, highlight: true },
    { label: 'Edge Camera', href: '/edge-camera', icon: Smartphone, badge: 'Phone' },
    { label: 'Đăng ký 5 Góc', href: '/enroll', icon: ScanFace },
    { label: 'Duyệt Nghi vấn', href: '/reviews', icon: ShieldAlert, badge: 'M7' },
    { label: 'Lớp & Sinh viên', href: '/classes', icon: Users },
    { label: 'Phân tích', href: '/dashboard', icon: BarChart3 },
    { label: 'Báo cáo Excel', href: '/reports', icon: FileSpreadsheet },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 sm:h-18">

        {/* Brand & Identity */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative">
            <div className="absolute -inset-1 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 opacity-25 group-hover:opacity-70 blur-xs transition-all duration-300" />
            <div className="relative p-2 rounded-xl bg-white border border-slate-200 text-blue-600 group-hover:border-blue-400 group-hover:text-blue-700 transition-colors shadow-2xs">
              <ScanFace className="w-5 h-5 group-hover:scale-105 transition-transform" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-800 bg-clip-text text-transparent">
                BIM Space AI
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/80">
                v2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Smart Attendance • Edge-Cloud
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${active
                    ? 'text-blue-700 bg-white shadow-2xs border border-blue-200/90 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200/60">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Status Indicator & Kiosk Action */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-700 text-[11px] font-semibold">.NET 9 + Fast AI</span>
          </div>

          <Link
            href="/kiosk"
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-sm transition-all active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vào Kiosk</span>
          </Link>
        </div>
      </div>

      {/* Mobile Submenu Bar */}
      <div className="lg:hidden flex overflow-x-auto py-2 px-4 gap-1.5 border-t border-slate-200/80 bg-white">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap font-semibold shrink-0 transition-all ${active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
