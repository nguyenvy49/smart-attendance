'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid,
  Camera,
  Smartphone,
  ScanFace,
  ShieldAlert,
  Users,
  BarChart3,
  FileSpreadsheet,
  Menu,
  X,
  ChevronRight,
  Database,
  Radio,
  ShieldCheck,
  LogIn,
  LogOut
} from 'lucide-react';
import { getStoredUser, clearAuthSession, StoredAuthUser } from '@/lib/api';

interface NavGroup {
  label: string;
  items: {
    title: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeTone?: 'blue' | 'amber' | 'emerald';
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Vận hành trực tiếp',
    items: [
      { title: 'Tổng quan hệ thống', href: '/', icon: LayoutGrid },
      { title: 'Kiosk Điểm danh', href: '/kiosk', icon: Camera, badge: 'LIVE', badgeTone: 'emerald' },
      { title: 'Edge Camera Di động', href: '/edge-camera', icon: Smartphone },
    ],
  },
  {
    label: 'Sinh trắc & Học vụ',
    items: [
      { title: 'Đăng ký Mẫu 5 Góc', href: '/enroll', icon: ScanFace },
      { title: 'Hàng chờ Duyệt', href: '/reviews', icon: ShieldAlert, badge: 'Review', badgeTone: 'amber' },
      { title: 'Lớp & Sinh viên', href: '/classes', icon: Users },
    ],
  },
  {
    label: 'Phân tích & Báo cáo',
    items: [
      { title: 'Dashboard Chuyên cần', href: '/dashboard', icon: BarChart3 },
      { title: 'Xuất Báo cáo Excel', href: '/reports', icon: FileSpreadsheet },
    ],
  },
];

const ROUTE_META: Record<string, { title: string; group: string }> = {
  '/': { title: 'Tổng quan hệ thống', group: 'Vận hành trực tiếp' },
  '/kiosk': { title: 'Kiosk Điểm danh', group: 'Vận hành trực tiếp' },
  '/edge-camera': { title: 'Edge Camera Di động', group: 'Vận hành trực tiếp' },
  '/enroll': { title: 'Đăng ký Sinh trắc 5 Góc', group: 'Sinh trắc & Học vụ' },
  '/reviews': { title: 'Hàng chờ Duyệt Nghi vấn', group: 'Sinh trắc & Học vụ' },
  '/classes': { title: 'Quản lý Lớp & Sinh viên', group: 'Sinh trắc & Học vụ' },
  '/dashboard': { title: 'Dashboard Phân tích Chuyên cần', group: 'Phân tích & Báo cáo' },
  '/reports': { title: 'Báo cáo & Xuất Excel', group: 'Phân tích & Báo cáo' },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authUser, setAuthUser] = useState<StoredAuthUser | null>(null);

  useEffect(() => {
    const syncAuth = () => setAuthUser(getStoredUser());
    syncAuth();
    window.addEventListener('auth-changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('auth-changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    setAuthUser(null);
    router.push('/login');
  };

  // Fullscreen distraction-free views
  if (pathname === '/edge-camera') {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        {children}
      </div>
    );
  }

  if (pathname === '/login') {
    return <>{children}</>;
  }

  const currentRoute = ROUTE_META[pathname] || { title: 'Smart Attendance', group: 'Hệ thống' };

  const badgeClass = (tone?: 'blue' | 'amber' | 'emerald') => {
    switch (tone) {
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 shrink-0">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/20 group-hover:scale-[1.03] transition-transform">
            <ScanFace className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[15px] tracking-tight text-slate-900">
                SmartAttend
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Edge-Cloud Biometrics
            </p>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Đóng menu"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`group flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-semibold transition-all ${active
                      ? 'bg-blue-50/90 text-blue-700 border border-blue-200/70 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent'
                    }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${active ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                    />
                    <span className="truncate">{item.title}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${badgeClass(item.badgeTone)}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Engine Health Card */}
      <div className="p-3 border-t border-slate-200/80 shrink-0">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Hệ thống sẵn sàng
            </span>
            <span className="text-[10px] font-mono font-semibold text-slate-400">v2.0</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono text-slate-500">
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200/70">
              <Database className="w-3 h-3 text-blue-500 shrink-0" />
              <span className="truncate">PostgreSQL</span>
            </div>
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200/70">
              <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
              <span className="truncate">AES-256</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50/70">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/90 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl z-10">
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Slim Sticky Topbar */}
        <header className="sticky top-0 z-20 h-14 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <span className="hidden sm:inline text-slate-400 font-medium truncate">
                {currentRoute.group}
              </span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="font-bold text-slate-800 truncate">
                {currentRoute.title}
              </span>
            </div>
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/90 text-[11px] font-mono text-slate-600">
              <Radio className="w-3.5 h-3.5 text-emerald-500" />
              <span className="font-semibold">ArcFace 512-D • SignalR</span>
            </div>

            {pathname !== '/kiosk' && (
              <Link
                href="/kiosk"
                className="btn-primary-glow inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white"
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mở Kiosk</span>
              </Link>
            )}

            {authUser ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden sm:block text-right leading-tight">
                  <div className="text-xs font-bold text-slate-800 max-w-[130px] truncate">
                    {authUser.fullName || authUser.username}
                  </div>
                  <div className="text-[10px] font-mono font-semibold text-blue-600">
                    {authUser.role}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-700 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Thoát</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-blue-600" />
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-slate-200/70 bg-white/60 py-4 px-4 sm:px-6 lg:px-8 text-[11px] text-slate-400">
          <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>SmartAttend AI • Hệ thống Điểm danh Sinh trắc học Edge-Cloud</span>
            <span className="font-mono">.NET 9 • PostgreSQL • FastAPI InsightFace • Next.js</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
