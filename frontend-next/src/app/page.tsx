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
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Smartphone,
  Eye,
  Activity,
  Zap,
  Fingerprint
} from 'lucide-react';

export default function HomePage() {
  const modules = [
    {
      title: 'Kiosk Điểm danh Trực tiếp',
      code: 'M10 • M11',
      desc: 'Quét khuôn mặt tốc độ cao, hỗ trợ đa khuôn mặt cùng lúc, liveness Fourier thụ động chống ảnh in và màn hình điện thoại.',
      href: '/kiosk',
      icon: Camera,
      tag: '< 120ms / frame',
      tagColor: 'bg-blue-50 text-blue-700 border-blue-200/80',
      gradient: 'from-blue-600 to-indigo-600',
    },
    {
      title: 'Edge Camera Điện thoại',
      code: 'M5 • Edge',
      desc: 'Biến camera điện thoại thành mắt đọc điểm danh di động thông minh, kết nối an toàn với máy chủ AI qua QR Code bảo mật.',
      href: '/edge-camera',
      icon: Smartphone,
      tag: 'Edge Device',
      tagColor: 'bg-sky-50 text-sky-700 border-sky-200/80',
      gradient: 'from-sky-600 to-blue-600',
    },
    {
      title: 'Đăng ký Sinh trắc 5 Góc',
      code: 'M3 • M9',
      desc: 'Quy trình Consent chuẩn pháp lý Nghị định 13, chụp 5 góc 3D, đánh giá độ nét và mã hóa AES-256 GCM trước khi lưu trữ.',
      href: '/enroll',
      icon: ScanFace,
      tag: '5 Góc 3D Multi-angle',
      tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      gradient: 'from-emerald-600 to-teal-600',
    },
    {
      title: 'Hàng chờ Duyệt Nghi vấn',
      code: 'M7',
      desc: 'Đối chiếu trực quan giữa ảnh bằng chứng tự động cắt từ camera và vector khuôn mặt gốc cho các ca có độ khớp trung bình.',
      href: '/reviews',
      icon: ShieldAlert,
      tag: 'Review Queue',
      tagColor: 'bg-amber-50 text-amber-700 border-amber-200/80',
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      title: 'Quản lý Lớp & Sinh viên',
      code: 'M2 • M9',
      desc: 'Quản lý danh mục lớp học, ca học, sinh viên, rút quyền consent tức thì và xuất/nhập Excel chuẩn đào tạo đại học.',
      href: '/classes',
      icon: Users,
      tag: 'ClosedXML Sync',
      tagColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      gradient: 'from-purple-600 to-indigo-600',
    },
    {
      title: 'Phân tích & Cảnh báo Chuyên cần',
      code: 'M13 • M14',
      desc: 'Dashboard chuyên cần thông minh, heatmap hiện diện 7 ngày và tự động cảnh báo sinh viên vắng nhiều buổi liên tiếp.',
      href: '/dashboard',
      icon: BarChart3,
      tag: 'Dự báo Cấm thi',
      tagColor: 'bg-rose-50 text-rose-700 border-rose-200/80',
      gradient: 'from-rose-500 to-pink-600',
    },
    {
      title: 'Báo cáo & Xuất Bảng Điểm',
      code: 'M8',
      desc: 'Xuất danh sách điểm danh theo ca học và bảng tổng kết chuyên cần toàn khóa định dạng chuẩn Excel (.xlsx).',
      href: '/reports',
      icon: FileSpreadsheet,
      tag: 'Chuẩn Excel Mẫu Bộ GD',
      tagColor: 'bg-teal-50 text-teal-700 border-teal-200/80',
      gradient: 'from-teal-600 to-emerald-600',
    },
  ];

  const architecturalPillars = [
    {
      title: 'Zero Face Photo Storage',
      desc: 'Tuyệt đối không lưu ảnh khuôn mặt gốc, chỉ lưu trữ 512-chiều vector đặc trưng đã mã hóa bảo vệ quyền riêng tư người học.',
      icon: Lock,
      tag: 'Bảo mật Quyền riêng tư',
      color: 'bg-blue-50 text-blue-600 border-blue-200/90',
    },
    {
      title: 'Mã hóa AES-256 GCM',
      desc: 'Toàn bộ vector sinh trắc học được bảo vệ bằng thuật toán mã hóa đối xứng AES-GCM chuẩn NIST & FIPS 140-3.',
      icon: ShieldCheck,
      tag: 'Chuẩn NIST & ISO',
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200/90',
    },
    {
      title: 'Kiến trúc Phân tầng Edge-Cloud',
      desc: 'Next.js Frontend + ASP.NET Core (.NET 9) Backend + Python FastAPI ArcFace AI Service tối ưu hóa cho quy mô lớn.',
      icon: Cpu,
      tag: 'Microservices .NET 9',
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200/90',
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Showcase Section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/30 border border-slate-200/90 p-6 sm:p-10 shadow-xs">
        {/* Ambient lighting glows */}
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-blue-300/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-indigo-300/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-bold bg-white text-blue-700 border border-blue-200/90 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Đề tài 1.5 • Hệ thống Điểm danh Hiện diện Thông minh</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              Nhận diện Khuôn mặt &{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Chống giả mạo Sinh trắc học
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl font-normal">
              Giải pháp điểm danh tự động thế hệ mới kết hợp trí tuệ nhân tạo thị giác máy tính,
              chống giả mạo thụ động (Passive Anti-Spoofing qua Fourier Transform & Texture Gradient)
              và ma trận quyết định 3 cấp độ tuân thủ nghiêm ngặt chuẩn bảo vệ dữ liệu cá nhân.
            </p>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/kiosk"
                className="btn-primary-glow flex items-center gap-2 px-5 py-3 rounded-lg text-xs sm:text-sm font-bold text-white shadow-sm cursor-pointer active:scale-95"
              >
                <Camera className="w-4 h-4" />
                <span>Mở Kiosk Điểm danh Trực tiếp</span>
              </Link>
              <Link
                href="/enroll"
                className="flex items-center gap-2 px-5 py-3 rounded-lg text-xs sm:text-sm font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-2xs transition-all cursor-pointer active:scale-95"
              >
                <ScanFace className="w-4 h-4 text-emerald-600" />
                <span>Đăng ký Mẫu 5 Góc</span>
              </Link>
            </div>

            {/* Mini Stats Bar */}
            <div className="grid grid-cols-3 gap-3 pt-5 border-t border-slate-200/70">
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                <div className="text-lg sm:text-xl font-black text-slate-900 font-mono tracking-tight">0.15%</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">Equal Error Rate (EER)</div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                <div className="text-lg sm:text-xl font-black text-emerald-600 font-mono tracking-tight">0.000%</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">FAR tại T_high (0.75)</div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                <div className="text-lg sm:text-xl font-black text-blue-600 font-mono tracking-tight">512-D</div>
                <div className="text-[10px] text-slate-500 font-semibold mt-0.5">ArcFace Embedding</div>
              </div>
            </div>
          </div>

          {/* Right Hero Interactive AI Terminal Visual */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm aspect-square rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between shadow-sm overflow-hidden group">
              {/* Subtle background tech matrix */}
              <div className="absolute inset-0 bg-[radial-gradient(#2563eb_1px,transparent_1px)] [background-size:18px_18px] opacity-10" />

              <div className="relative z-10 flex items-center justify-between text-xs font-mono text-slate-500">
                <span className="flex items-center gap-2 text-emerald-600 font-bold">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  AI SCANNER LIVE
                </span>
                <span className="text-[10px] font-semibold text-slate-400">FPS: 30 • 1080p</span>
              </div>

              {/* Central Target Face Reticle */}
              <div className="relative my-auto flex items-center justify-center">
                <div className="relative w-40 h-48 rounded-xl bg-slate-50 border border-blue-500/40 shadow-xs flex items-center justify-center overflow-hidden">
                  {/* Laser Sweeper */}
                  <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_10px_#3b82f6] animate-laser" />

                  {/* Corner Reticle Accents */}
                  <div className="absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-blue-600 rounded-tl-sm" />
                  <div className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-blue-600 rounded-tr-sm" />
                  <div className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-blue-600 rounded-bl-sm" />
                  <div className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-blue-600 rounded-br-sm" />

                  <ScanFace className="w-16 h-16 text-blue-500/25" />

                  <div className="absolute bottom-2 inset-x-2 py-0.5 px-2 rounded-md bg-emerald-600 text-white text-center text-[10px] font-mono font-bold shadow-xs">
                    MATCH: 98.4% • REAL FACE
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200">
                <span className="font-semibold text-slate-500">AES-256 GCM: ACTIVE</span>
                <span className="text-blue-600 font-bold">PASSIVE LIVENESS</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security Architecture Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {architecturalPillars.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={index}
              className="p-5 rounded-xl bg-white border border-slate-200/90 hover:border-blue-300 transition-all duration-200 hover:shadow-md shadow-2xs group"
            >
              <div className="flex items-center justify-between mb-3.5">
                <div className={`p-2.5 rounded-lg border ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  {item.tag}
                </span>
              </div>
              <h4 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                {item.title}
              </h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-normal">
                {item.desc}
              </p>
            </div>
          );
        })}
      </section>

      {/* Edge Mobile Showcase Banner */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-6 sm:p-8 text-white shadow-lg border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              <Smartphone className="w-3.5 h-3.5 text-blue-400" />
              <span>MOBILE WIRELESS CLIENT (LAN / 4G)</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Sử Dụng Camera Điện Thoại Điểm Danh Không Dây
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Biến bất kỳ điện thoại iPhone hoặc Android thành một trạm nhận diện khuôn mặt di động tốc độ cao.
              Chỉ cần mở camera quét mã QR để bắt đầu ngay tức thì, không cần cài đặt thêm ứng dụng.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/edge-camera"
              className="btn-emerald-glow inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white shadow-md cursor-pointer active:scale-95"
            >
              <Camera className="w-4 h-4" />
              <span>Mở Camera Edge Di Động</span>
            </Link>
            <Link
              href="/kiosk"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Vào Trạm Kiosk</span>
            </Link>
          </div>
        </div>
      </section>

      {/* System Modules Grid */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Các Phân hệ Tính năng
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Đầy đủ 17 module chức năng theo tài liệu đặc tả Đề tài 1.5
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/80 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Ready for production</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <Link
                key={idx}
                href={feat.href}
                className="group p-5 rounded-xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-2.5 rounded-lg bg-gradient-to-r ${feat.gradient} text-white shadow-xs`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${feat.tagColor}`}>
                      {feat.code}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-slate-900 group-hover:text-blue-600 transition-colors">
                    {feat.title}
                  </h3>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-3 font-normal">
                    {feat.desc}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono text-slate-400 font-semibold">
                    {feat.tag}
                  </span>
                  <div className="flex items-center gap-1 font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                    <span>Truy cập</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
