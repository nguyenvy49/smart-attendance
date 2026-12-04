'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  Wifi,
  ShieldCheck,
  Camera,
  Sparkles,
  Info,
  Sliders,
  ChevronRight,
  RotateCw,
  Lock,
  Timer
} from 'lucide-react';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface EdgeQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string;
}

export function EdgeQrModal({ isOpen, onClose, sessionId }: EdgeQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedFlag, setCopiedFlag] = useState<boolean>(false);
  const [fullUrl, setFullUrl] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'qr' | 'guide'>('qr');
  const [secondsLeft, setSecondsLeft] = useState<number>(20);
  const [qrToken, setQrToken] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { success } = useToast();

  const fetchDynamicToken = useCallback(async () => {
    if (!sessionId) return;
    try {
      setIsRefreshing(true);
      // Call Next.js proxy route or direct backend API
      const res = await fetch(`/api/sessions/${sessionId}/dynamic-qr-token`);
      if (res.ok) {
        const data = await res.json();
        if (data.token) {
          setQrToken(data.token);
          setSecondsLeft(data.expiresInSeconds || 20);
        }
      }
    } catch (err) {
      console.warn('Could not fetch dynamic QR token, fallback to standard link', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [sessionId]);

  // Initial and periodic token refresh (every 20s)
  useEffect(() => {
    if (!isOpen || !sessionId) return;

    fetchDynamicToken();
    const interval = setInterval(() => {
      fetchDynamicToken();
    }, 20000);

    return () => clearInterval(interval);
  }, [isOpen, sessionId, fetchDynamicToken]);

  // Countdown timer 1s tick
  useEffect(() => {
    if (!isOpen) return;

    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 20));
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen]);

  // Generate QR code whenever host, sessionId, or dynamic qrToken changes
  useEffect(() => {
    if (!isOpen) return;

    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    const port = typeof window !== 'undefined' ? window.location.port || '3000' : '3000';
    const effectiveHost = (hostname === 'localhost' || hostname === '127.0.0.1') ? '192.168.2.64' : hostname;

    const queryParams = new URLSearchParams();
    if (sessionId) queryParams.set('session', sessionId);
    if (qrToken) queryParams.set('qrToken', qrToken);

    const targetUrl = `http://${effectiveHost}:${port}/edge-camera?${queryParams.toString()}`;
    setFullUrl(targetUrl);

    QRCode.toDataURL(targetUrl, {
      margin: 1.5,
      width: 360,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed to generate QR code', err));
  }, [isOpen, sessionId, qrToken]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      success('Đã sao chép liên kết!', 'Dán vào trình duyệt Chrome hoặc Safari trên điện thoại.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleCopyFlag = async () => {
    try {
      await navigator.clipboard.writeText('chrome://flags/#unsafely-treat-insecure-origin-as-secure');
      setCopiedFlag(true);
      success('Đã sao chép đường dẫn flag Chrome!', 'Dán vào thanh địa chỉ Chrome trên điện thoại.');
      setTimeout(() => setCopiedFlag(false), 2000);
    } catch {
      // Fallback
    }
  };

  const progressPercent = Math.max(0, Math.min(100, (secondsLeft / 20) * 100));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kết Nối Điện Thoại Quét Mặt (Mã QR Động)"
      titleIcon={<Smartphone className="w-5 h-5 text-indigo-600" />}
      subtitle="Mã QR bảo mật tự động đổi mỗi 20 giây - Chống chia sẻ chụp ảnh điểm danh hộ từ xa"
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="flex p-1 bg-slate-100/90 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'qr'
                ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Mã QR Động & Link</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Mở Khóa Camera Live (10s)</span>
          </button>
        </div>

        {activeTab === 'qr' ? (
          <div className="flex flex-col items-center text-center space-y-4">
            {/* Dynamic Security Countdown Badge */}
            <div className="w-full bg-indigo-50/70 border border-indigo-200/90 rounded-lg p-2.5 flex items-center justify-between text-xs text-indigo-900 shadow-2xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="font-semibold text-slate-800">Mã QR Bảo Mật (TOTP)</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono font-bold text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200">
                <Timer className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                <span>Đổi sau: {secondsLeft}s</span>
              </div>
            </div>

            {/* Countdown Progress Bar */}
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-full transition-all duration-1000 ease-linear rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* High-tech QR Frame */}
            <div className="relative p-4 bg-gradient-to-b from-white to-slate-50 border border-slate-200/90 rounded-xl shadow-xs flex items-center justify-center group">
              {/* Corner Accent Brackets */}
              <div className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-indigo-500 rounded-tl-sm" />
              <div className="absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-indigo-500 rounded-tr-sm" />
              <div className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-indigo-500 rounded-bl-sm" />
              <div className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-indigo-500 rounded-br-sm" />

              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Mã QR Edge Camera"
                  className={`w-52 h-52 rounded-lg object-contain shadow-2xs transition-opacity duration-300 ${
                    isRefreshing ? 'opacity-50' : 'opacity-100'
                  }`}
                />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center bg-slate-100 rounded-lg text-slate-400 text-xs font-mono">
                  Đang khởi tạo mã QR động...
                </div>
              )}

              {/* Status Pill on top of QR */}
              <div className="absolute -bottom-2.5 px-3 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-md border border-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>ANTI-PROXY ACTIVE (20S)</span>
              </div>
            </div>

            {/* URL Box & Copy */}
            <div className="w-full bg-slate-50 border border-slate-200/90 rounded-lg p-3 flex items-center justify-between gap-2 shadow-2xs">
              <div className="text-left overflow-hidden min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold block uppercase tracking-wider">
                  Link kết nối tức thời:
                </span>
                <p className="text-xs font-mono font-bold text-slate-900 truncate select-all">
                  {fullUrl}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={fetchDynamicToken}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer active:scale-95"
                  title="Làm mới mã QR ngay"
                >
                  <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-indigo-600' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer active:scale-95"
                  title="Sao chép liên kết"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
                <a
                  href={fullUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-300 transition-all shadow-2xs cursor-pointer active:scale-95"
                  title="Mở tab mới"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Quick 3-step Instructions */}
            <div className="w-full text-left space-y-2 bg-gradient-to-br from-indigo-50/60 to-violet-50/40 border border-indigo-100 rounded-lg p-3 text-xs text-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-md bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  1
                </div>
                <p className="text-slate-800">
                  Kết nối điện thoại cùng mạng Wi-Fi lớp học (<span className="font-mono font-bold text-indigo-800">192.168.2.x</span>).
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-md bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  2
                </div>
                <p className="text-slate-800">
                  Mở camera điện thoại quét mã QR. <b>Lưu ý:</b> Mã QR tự hủy sau 20s để chống chụp ảnh gửi bạn ở nhà điểm danh hộ.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-md bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  3
                </div>
                <p className="text-slate-800">
                  Hướng khuôn mặt vào màn hình điện thoại, hệ thống sẽ tự động bắt diện mạo và bắn kết quả về máy giảng viên tức thì.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-left space-y-3.5 text-xs text-slate-700">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <Info className="w-4 h-4 shrink-0" />
                <span>Tại sao cần mở khóa?</span>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800/90">
                Chính sách bảo mật Chrome & Safari trên di động mặc định chặn Camera WebRTC qua HTTP mạng nội bộ. Chỉ cần cấu hình 1 lần duy nhất trong 10 giây:
              </p>
            </div>

            <div className="space-y-3 bg-slate-50 border border-slate-200/90 rounded-lg p-3.5">
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block">Bước 1: Mở cờ bảo mật trên Chrome ĐT</span>
                <p className="text-slate-600 text-[11px]">
                  Dán dòng sau vào thanh địa chỉ của Chrome trên điện thoại:
                </p>
                <div className="flex items-center gap-1.5 bg-white p-1.5 rounded border border-slate-200">
                  <span className="font-mono text-[10px] text-blue-700 truncate select-all flex-1">
                    chrome://flags/#unsafely-treat-insecure-origin-as-secure
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyFlag}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0"
                    title="Sao chép cờ"
                  >
                    {copiedFlag ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-900 block">Bước 2: Thêm địa chỉ LAN và Bật (Enabled)</span>
                <p className="text-slate-600 text-[11px]">
                  Nhập <span className="font-mono font-bold text-slate-800">http://192.168.2.64:3000</span> vào ô văn bản, sau đó chọn <b>Enabled</b> ở menu thả xuống.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-900 block">Bước 3: Khởi động lại Chrome</span>
                <p className="text-slate-600 text-[11px]">
                  Bấm nút <b>Relaunch</b> ở góc dưới. Từ giờ camera trên điện thoại sẽ bật video trực tiếp siêu mượt!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
