'use client';

import { useState, useEffect } from 'react';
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
  ChevronRight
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
  const { success } = useToast();

  useEffect(() => {
    if (!isOpen) return;

    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    const port = typeof window !== 'undefined' ? window.location.port || '3000' : '3000';
    // Use the LAN IP if hostname is localhost or loopback
    const effectiveHost = (hostname === 'localhost' || hostname === '127.0.0.1') ? '192.168.2.64' : hostname;
    const targetUrl = `http://${effectiveHost}:${port}/edge-camera${sessionId ? `?session=${sessionId}` : ''}`;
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
  }, [isOpen, sessionId]);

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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kết Nối Điện Thoại Làm Camera Quét (Edge)"
      titleIcon={<Smartphone className="w-5 h-5 text-blue-600" />}
      subtitle="Quét mã QR để biến smartphone thành trạm điểm danh di động tốc độ cao"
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
                ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Mã QR & Link</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Mở Khóa Camera Live (10s)</span>
          </button>
        </div>

        {activeTab === 'qr' ? (
          <div className="flex flex-col items-center text-center space-y-4">
            {/* High-tech QR Frame */}
            <div className="relative p-4 bg-gradient-to-b from-white to-slate-50 border border-slate-200/90 rounded-xl shadow-xs flex items-center justify-center group">
              {/* Corner Accent Brackets */}
              <div className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-blue-500 rounded-tl-sm" />
              <div className="absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-blue-500 rounded-tr-sm" />
              <div className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-blue-500 rounded-bl-sm" />
              <div className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-blue-500 rounded-br-sm" />

              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Mã QR Edge Camera"
                  className="w-52 h-52 rounded-lg object-contain shadow-2xs"
                />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center bg-slate-100 rounded-lg text-slate-400 text-xs font-mono">
                  Đang khởi tạo mã QR...
                </div>
              )}

              {/* Status Pill on top of QR */}
              <div className="absolute -bottom-2.5 px-3 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-md border border-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>LAN WI-FI ONLINE</span>
              </div>
            </div>

            {/* URL Box & Copy */}
            <div className="w-full bg-slate-50 border border-slate-200/90 rounded-lg p-3 flex items-center justify-between gap-2 shadow-2xs">
              <div className="text-left overflow-hidden min-w-0">
                <span className="text-[10px] text-slate-500 font-semibold block uppercase tracking-wider">
                  Link kết nối nội bộ (LAN):
                </span>
                <p className="text-xs font-mono font-bold text-slate-900 truncate select-all">
                  {fullUrl}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 transition-all shadow-2xs cursor-pointer active:scale-95"
                  title="Sao chép liên kết"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
                <a
                  href={fullUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 transition-all shadow-2xs cursor-pointer active:scale-95"
                  title="Mở tab mới"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Quick 3-step Instructions */}
            <div className="w-full text-left space-y-2 bg-gradient-to-br from-blue-50/60 to-indigo-50/40 border border-blue-100 rounded-lg p-3 text-xs text-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-md bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  1
                </div>
                <p className="text-slate-800">
                  Kết nối điện thoại cùng mạng Wi-Fi với máy tính (<span className="font-mono font-bold text-blue-800">192.168.2.x</span>).
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-md bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  2
                </div>
                <p className="text-slate-800">
                  Mở camera iPhone hoặc Android / Zalo quét mã QR phía trên.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-md bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  3
                </div>
                <p className="text-slate-800">
                  Bấm <span className="font-bold text-emerald-700">"Chụp Ảnh Camera Máy"</span> hoặc bật Camera Live để bắt đầu điểm danh!
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-amber-50/80 border border-amber-200 text-amber-900 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Tại sao điện thoại chặn Camera qua HTTP?</span>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Để bảo vệ quyền riêng tư, Chrome & Safari mặc định khóa quyền quay video trực tiếp khi vào bằng IP mạng nội bộ (không có HTTPS).
              </p>
            </div>

            {/* Quick Unblock Guide for Chrome */}
            <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2.5 shadow-2xs">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Mở khóa trong 15 giây trên Chrome Android:</span>
              </h4>

              <div className="space-y-2 text-slate-600 text-xs">
                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-blue-600">bước 1.</span>
                  <div className="flex-1">
                    <span>Mở tab mới trên Chrome điện thoại, gõ:</span>
                    <div className="mt-1 flex items-center gap-1.5">
                      <code className="text-[11px] font-mono bg-slate-100 text-blue-700 px-2 py-1 rounded-md border border-slate-200 break-all select-all flex-1">
                        chrome://flags
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyFlag}
                        className="px-2 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md border border-blue-200 shrink-0 cursor-pointer"
                      >
                        {copiedFlag ? 'Đã chép!' : 'Chép link'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-blue-600">bước 2.</span>
                  <div>
                    <span>Tìm mục <strong>"Insecure origins treated as secure"</strong> & chuyển sang <strong>Enabled</strong>.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-blue-600">bước 3.</span>
                  <div className="flex-1">
                    <span>Dán địa chỉ IP máy chủ của bạn vào ô bên dưới:</span>
                    <div className="mt-1 flex items-center gap-1.5">
                      <code className="text-[11px] font-mono bg-slate-100 text-slate-900 px-2 py-1 rounded-md border border-slate-200 select-all flex-1 font-bold">
                        http://192.168.2.64:3000
                      </code>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="px-2 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-md border border-emerald-200 shrink-0 cursor-pointer"
                      >
                        {copied ? 'Đã chép!' : 'Chép IP'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-blue-600">bước 4.</span>
                  <div>
                    <span>Bấm nút <strong>Relaunch</strong> (Khởi động lại Chrome). Từ nay camera quét sẽ chạy mượt mà 30FPS!</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Native fallback tip */}
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Nếu không muốn cấu hình: Chỉ cần bấm <strong>"Chụp Ảnh Camera Máy"</strong> là chụp được ngay 100%!</span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
