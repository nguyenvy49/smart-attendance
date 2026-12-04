import Link from 'next/link';
import {
  Camera,
  ScanFace,
  ShieldAlert,
  Users,
  BarChart3,
  FileSpreadsheet,
  Lock,
  Cpu,
  ShieldCheck,
  ArrowRight,
  Smartphone,
  Radio,
  QrCode,
  Globe
} from 'lucide-react';

export default function HomePage() {
  const modules = [
    {
      title: 'Kiosk Điểm danh Trực tiếp',
      desc: 'Quét khuôn mặt tốc độ cao, hỗ trợ chế độ Theo Lớp Học và Cổng Trường 1:N toàn trường kèm SignalR thời gian thực.',
      href: '/kiosk',
      icon: Camera,
      meta: 'ArcFace • 1:N Open-Gate',
      iconBg: 'bg-blue-50 text-blue-600 border-blue-200/80',
      accent: 'group-hover:border-blue-300',
    },
    {
      title: 'Đăng ký Sinh trắc 5 Góc',
      desc: 'Quy trình đồng thuận sinh trắc học chuẩn pháp lý, thu thập 5 góc mặt 3D, kiểm định độ nét và mã hóa AES-256-GCM.',
      href: '/enroll',
      icon: ScanFace,
      meta: '5 Góc 3D • AES-256-GCM',
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
      accent: 'group-hover:border-emerald-300',
    },
    {
      title: 'Hàng chờ Duyệt Nghi vấn',
      desc: 'Đối chiếu trực quan ảnh bằng chứng với hồ sơ sinh viên cho các lượt quét có độ tương đồng trung bình hoặc cảnh báo giả mạo.',
      href: '/reviews',
      icon: ShieldAlert,
      meta: 'Ma trận 3 tầng • Review Queue',
      iconBg: 'bg-amber-50 text-amber-600 border-amber-200/80',
      accent: 'group-hover:border-amber-300',
    },
    {
      title: 'Quản lý Lớp & Sinh viên',
      desc: 'Tổ chức lớp học phần, ca học, hồ sơ sinh viên, quản lý quyền sinh trắc học và nhập danh sách hàng loạt từ Excel.',
      href: '/classes',
      icon: Users,
      meta: 'PostgreSQL • Import Excel',
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200/80',
      accent: 'group-hover:border-indigo-300',
    },
    {
      title: 'Dashboard Chuyên cần',
      desc: 'Theo dõi tỷ lệ hiện diện trực tiếp qua SignalR, bản đồ nhiệt theo tuần và phát hiện sớm sinh viên có nguy cơ cấm thi.',
      href: '/dashboard',
      icon: BarChart3,
      meta: 'Live SignalR • Cảnh báo học vụ',
      iconBg: 'bg-rose-50 text-rose-600 border-rose-200/80',
      accent: 'group-hover:border-rose-300',
    },
    {
      title: 'Báo cáo & Xuất Excel',
      desc: 'Xuất bảng điểm danh theo từng ca học hoặc tổng kết chuyên cần cả học kỳ chuẩn Microsoft Excel (.xlsx) và gửi cảnh báo vắng.',
      href: '/reports',
      icon: FileSpreadsheet,
      meta: 'ClosedXML • Auto Alerts',
      iconBg: 'bg-teal-50 text-teal-600 border-teal-200/80',
      accent: 'group-hover:border-teal-300',
    },
  ];

  const pillars = [
    {
      title: 'Zero Face Photo Storage',
      desc: 'Không lưu ảnh khuôn mặt gốc, chỉ lưu vector đặc trưng 512 chiều đã mã hóa bảo vệ quyền riêng tư.',
      icon: Lock,
      color: 'bg-blue-50 text-blue-600 border-blue-200/80',
    },
    {
      title: 'Chống điểm danh hộ (QR 20s)',
      desc: 'Mã QR động ký số HMAC-SHA256 xoay vòng mỗi 20 giây kết hợp Anti-Spoofing chống ảnh chụp màn hình.',
      icon: QrCode,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
    },
    {
      title: 'Kiến trúc Edge-Cloud',
      desc: 'Next.js Frontend + .NET 9 Web API (PostgreSQL & SignalR) + Python FastAPI InsightFace ArcFace.',
      icon: Cpu,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200/80',
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      {/* Hero Command Banner */}
      <section className="surface-card relative overflow-hidden p-6 sm:p-8 lg:p-10">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-72 h-72 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy & Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80">
              <Radio className="w-3.5 h-3.5 text-blue-600" />
              <span>Hệ thống Điểm danh Sinh trắc học Thời gian thực</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.18]">
              Nhận diện Khuôn mặt{' '}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                ArcFace & Chống giả mạo
              </span>
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              Tự động hóa quy trình điểm danh lớp học và cổng trường 1:N với độ chính xác cao, tích hợp Passive Anti-Spoofing, mã QR động 20 giây và đồng bộ trực tiếp về Dashboard giảng viên qua SignalR.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/kiosk"
                className="btn-primary-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white"
              >
                <Camera className="w-4 h-4" />
                <span>Mở Kiosk Điểm danh</span>
              </Link>
              <Link
                href="/enroll"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs transition-colors"
              >
                <ScanFace className="w-4 h-4 text-emerald-600" />
                <span>Đăng ký Sinh viên</span>
              </Link>
              <Link
                href="/edge-camera"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-blue-700 bg-blue-50/70 hover:bg-blue-50 border border-blue-200/70 transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>Edge Mobile</span>
              </Link>
            </div>

            {/* Clean KPI Strip */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
              <div>
                <div className="text-xl font-extrabold font-mono text-slate-900 tabular-nums">512-D</div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">ArcFace Vector</div>
              </div>
              <div>
                <div className="text-xl font-extrabold font-mono text-emerald-600 tabular-nums">20s</div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">Dynamic TOTP QR</div>
              </div>
              <div>
                <div className="text-xl font-extrabold font-mono text-blue-600 tabular-nums">1:N</div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">Open-Gate Campus</div>
              </div>
            </div>
          </div>

          {/* Right Compact Dark Biometric HUD */}
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-5 text-white shadow-lg relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(rgba(59,130,246,0.18)_1px,transparent_1px)] [background-size:20px_20px] opacity-40" />

              <div className="relative z-10 flex items-center justify-between text-[11px] font-mono mb-4">
                <span className="inline-flex items-center gap-2 text-emerald-400 font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE BIOMETRIC ENGINE
                </span>
                <span className="text-slate-400">ANTI-SPOOF v2</span>
              </div>

              {/* Target Reticle */}
              <div className="relative my-3 flex items-center justify-center">
                <div className="relative w-44 h-44 rounded-xl bg-slate-900/90 border border-blue-500/30 flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#22d3ee] animate-laser" />
                  <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-blue-400 rounded-tl-xs" />
                  <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-blue-400 rounded-tr-xs" />
                  <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-blue-400 rounded-bl-xs" />
                  <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-blue-400 rounded-br-xs" />
                  <ScanFace className="w-16 h-16 text-blue-400/30" />
                  <div className="absolute bottom-2.5 inset-x-2.5 py-1 px-2 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-center text-[10px] font-mono font-bold">
                    MATCH 98.4% • REAL
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-4 grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">CRYPTO</span>
                  <span className="text-blue-400 font-bold">AES-256</span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400">REALTIME</span>
                  <span className="text-emerald-400 font-bold">SIGNALR</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Balanced 3x2 Modules Bento Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              Phân hệ chức năng chính
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Truy cập nhanh các công cụ vận hành, quản lý sinh trắc và báo cáo chuyên cần
            </p>
          </div>
          <Link
            href="/dashboard"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
          >
            <span>Xem tổng quan số liệu</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className={`surface-card surface-card-hover group p-5 flex flex-col justify-between ${mod.accent}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${mod.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-50 text-slate-500 border border-slate-200/80">
                      {mod.meta}
                    </span>
                  </div>

                  <h3 className="font-bold text-[15px] text-slate-900 group-hover:text-blue-600 transition-colors">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                    {mod.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-400 group-hover:text-slate-600 transition-colors">
                    Mở phân hệ
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Architecture & Security Trust Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pillars.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="surface-card p-4 flex items-start gap-3.5">
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-900">{item.title}</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Compact Wireless Edge Banner */}
      <section className="rounded-xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 border border-slate-800 p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/30 text-blue-300 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Biến điện thoại thành thiết bị điểm danh Edge không dây
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Quét mã QR động 20 giây từ Kiosk để điểm danh trực tiếp trên iOS/Android mà không cần cài ứng dụng.
            </p>
          </div>
        </div>

        <Link
          href="/edge-camera"
          className="btn-emerald-glow inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white shrink-0"
        >
          <Smartphone className="w-4 h-4" />
          <span>Mở Edge Camera</span>
        </Link>
      </section>
    </div>
  );
}
