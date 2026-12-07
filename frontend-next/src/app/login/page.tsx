'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ScanFace, Lock, User, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { getApiBaseUrl, saveAuthSession } from '@/lib/api';
import { useToast } from '@/components/common/Toast';

export default function LoginPage() {
  const router = useRouter();
  const { success, error } = useToast();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        error('Đăng nhập thất bại', data.message || 'Tài khoản hoặc mật khẩu không chính xác.');
        return;
      }

      saveAuthSession(data.token, {
        userId: data.userId,
        username: data.username,
        fullName: data.fullName,
        email: data.email,
        role: data.role,
        studentId: data.studentId,
      });

      success('Đăng nhập thành công', `Chào mừng ${data.fullName || data.username} (${data.role}).`);
      router.push('/dashboard');
    } catch {
      error('Lỗi kết nối', 'Không thể kết nối tới máy chủ xác thực.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md space-y-5">
        {/* Brand */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
              <ScanFace className="w-6 h-6" />
            </div>
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Đăng nhập SmartAttend AI
          </h1>
          <p className="text-xs text-slate-500">
            Xác thực JWT cho Giảng viên & Quản trị viên hệ thống điểm danh sinh trắc học
          </p>
        </div>

        {/* Form Card */}
        <div className="surface-card p-6 sm:p-7 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Tên đăng nhập hoặc Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin hoặc giangvien1"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-glow w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-bold text-white cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Accounts Quick Fill */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <KeyRound className="w-3.5 h-3.5 text-blue-500" />
              <span>Tài khoản mẫu (Click để điền nhanh)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('admin', 'Admin@123456')}
                className="p-2.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-800">Quản trị viên</div>
                <div className="text-[10px] font-mono text-slate-500 mt-0.5">admin • Admin</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('giangvien1', 'Teacher@123456')}
                className="p-2.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-800">Giảng viên</div>
                <div className="text-[10px] font-mono text-slate-500 mt-0.5">giangvien1 • Lecturer</div>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <Link href="/" className="hover:text-blue-600 font-medium">
            ← Quay lại Trang chủ
          </Link>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            JWT HS256
          </span>
        </div>
      </div>
    </div>
  );
}
