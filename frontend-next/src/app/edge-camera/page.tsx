'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Smartphone,
  Camera,
  RefreshCw,
  Zap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Wifi,
  WifiOff,
  Sliders,
  Volume2,
  VolumeX,
  Play,
  Square,
  ArrowLeft,
  Activity,
  Layers,
  ChevronDown,
  ShieldAlert,
  UploadCloud,
  HelpCircle
} from 'lucide-react';
import { useToast } from '@/components/common/Toast';
import {
  AttendanceResult,
  AttendanceDecision,
  AttendanceFrameRequest,
  getErrorMessage
} from '@/types';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchSessions, setSelectedSessionId } from '@/store/slices/sessionSlice';
import { processAttendanceFrame } from '@/store/slices/attendanceSlice';
import { getApiBaseUrl } from '@/lib/api';

function EdgeCameraContent() {
  const searchParams = useSearchParams();
  const sessionParam = searchParams.get('session');
  const qrTokenParam = searchParams.get('qrToken');

  const { success, error, warning, info } = useToast();
  const dispatch = useAppDispatch();
  const { items: sessions, selectedSessionId } = useAppSelector((state) => state.sessions);

  // Hardware and Stream State
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [scanIntervalMs, setScanIntervalMs] = useState<number>(1200);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInsecureHttp, setIsInsecureHttp] = useState<boolean>(false);
  const [showHttpGuide, setShowHttpGuide] = useState<boolean>(false);

  // Edge Telemetry
  const [nodeId] = useState<string>(() => `EDGE-NODE-${Math.floor(1000 + Math.random() * 9000)}`);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [framesProcessed, setFramesProcessed] = useState<number>(0);
  const [verifiedCount, setVerifiedCount] = useState<number>(0);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [lastMatch, setLastMatch] = useState<AttendanceResult | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [previewCapturedImage, setPreviewCapturedImage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Detect insecure context (HTTP on mobile LAN)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isSecure = window.isSecureContext || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const hasMediaDevices = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      if (!isSecure && !hasMediaDevices) {
        setIsInsecureHttp(true);
      }
    }
  }, []);

  // Sound Synthesizer via Web Audio
  const playChime = (type: 'verified' | 'review' | 'rejected') => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'verified') {
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === 'review') {
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.setValueAtTime(370, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else {
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    } catch {
      // AudioContext policy suppression
    }
  };

  // Initialize sessions
  useEffect(() => {
    dispatch(fetchSessions()).then((res) => {
      if (fetchSessions.fulfilled.match(res) && res.payload.length > 0) {
        if (sessionParam && res.payload.some((s) => s.id === sessionParam)) {
          dispatch(setSelectedSessionId(sessionParam));
        } else if (!selectedSessionId) {
          dispatch(setSelectedSessionId(res.payload[0].id));
        }
      }
    });

    return () => {
      stopCamera();
    };
  }, [dispatch, sessionParam]);

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError(null);

    // Auto-fallback session if not selected yet
    if (!selectedSessionId) {
      if (sessions.length > 0) {
        dispatch(setSelectedSessionId(sessions[0].id));
      } else {
        // Fallback default test session GUID
        dispatch(setSelectedSessionId('00000000-0000-0000-0000-000000000001'));
      }
    }

    // Check mediaDevices support
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setIsInsecureHttp(true);
      const msg =
        'Trình duyệt di động đang chặn Camera do truy cập qua HTTP mạng LAN (không phải HTTPS). ' +
        'Bạn có thể dùng nút "Chụp Ảnh Trực Tiếp" bên dưới hoặc xem hướng dẫn bật HTTPS.';
      setCameraError(msg);
      error('Chưa thể mở Camera Live', msg);
      return;
    }

    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const existingStream = videoRef.current.srcObject as MediaStream;
        existingStream.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsStreaming(true);
      setPreviewCapturedImage(null);
      startLoop();
      success('Edge Camera Đã Kết Nối', `Đang truyền luồng hình ảnh tới Cloud (${getApiBaseUrl()})`);
    } catch (err: unknown) {
      const errMsg = getErrorMessage(err, 'Không thể mở Camera điện thoại.');
      setCameraError(
        `${errMsg} (Gợi ý: Cấp quyền Camera trong cài đặt trình duyệt hoặc sử dụng tính năng Chụp ảnh trực tiếp bên dưới).`
      );
      setIsStreaming(false);
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  // Switch between Front and Back camera
  const toggleFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    if (isStreaming) {
      stopCamera();
      setTimeout(() => {
        setFacingMode(nextMode);
      }, 100);
    }
  };

  useEffect(() => {
    if (isStreaming) {
      startCamera();
    }
  }, [facingMode]);

  // Frame Transmission Loop (Edge -> Cloud)
  const startLoop = () => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);

    streamIntervalRef.current = setInterval(async () => {
      await captureAndSend();
    }, scanIntervalMs);
  };

  // Trigger one-shot or continuous capture
  const captureAndSend = async (customBase64?: string) => {
    const targetSession = selectedSessionId || (sessions.length > 0 ? sessions[0].id : '00000000-0000-0000-0000-000000000001');
    if (isProcessing) return;

    let imageBase64 = customBase64;

    if (!imageBase64) {
      if (!videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.readyState !== 4) return;

      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      imageBase64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    }

    if (!imageBase64) return;

    const payload: AttendanceFrameRequest = {
      sessionId: targetSession,
      imageBase64,
      qrToken: qrTokenParam || undefined,
    };

    setIsProcessing(true);
    const startTime = performance.now();

    try {
      const actionResult = await dispatch(processAttendanceFrame(payload));
      const endTime = performance.now();
      setLatencyMs(Math.round(endTime - startTime));
      setIsOnline(true);
      setFramesProcessed((prev) => prev + 1);

      if (processAttendanceFrame.fulfilled.match(actionResult)) {
        const res = actionResult.payload;
        setLastMatch(res);

        if (res.success && res.decision === AttendanceDecision.Verified) {
          playChime('verified');
          setVerifiedCount((prev) => prev + 1);
          success('Điểm danh thành công', `${res.fullName} (${res.studentCode || ''})`);
        } else if (res.decision === AttendanceDecision.PendingReview) {
          playChime('review');
          warning('Cần duyệt lại', `${res.fullName} - Độ tin cậy chưa đạt ngưỡng tuyệt đối.`);
        } else {
          playChime('rejected');
        }
      } else {
        if (actionResult.payload?.includes('Failed to fetch') || actionResult.payload?.includes('NetworkError')) {
          setIsOnline(false);
        }
      }
    } catch {
      setIsOnline(false);
    } finally {
      setIsProcessing(false);
    }
  };

  // Mobile Native Camera Upload Handler (Works on 100% of mobile browsers even without HTTPS!)
  const handleNativeCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const dataUrl = evt.target?.result as string;
      if (dataUrl) {
        setPreviewCapturedImage(dataUrl);
        const base64 = dataUrl.split(',')[1];
        info('Đang gửi ảnh điểm danh...', 'Xử lý qua Edge Client Cloud...');
        await captureAndSend(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans pb-8">
      {/* Hidden file input for Native Camera Capture fallback */}
      <input
        type="file"
        accept="image/*"
        capture="user"
        ref={fileInputRef}
        onChange={handleNativeCameraCapture}
        className="hidden"
      />

      {/* Edge Header Bar */}
      <header className="px-4 py-3 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link
            href="/kiosk"
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-bold text-blue-400">{nodeId}</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-950 text-blue-300 border border-blue-800">
                EDGE CLIENT
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Thiết bị giám sát di động thông minh</p>
          </div>
        </div>

        {/* Cloud Connection Badge */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium border ${
              isOnline
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80'
                : 'bg-rose-950/80 text-rose-300 border-rose-800/80 animate-pulse'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? `${latencyMs ? `${latencyMs}ms` : 'CLOUD ONLINE'}` : 'OFFLINE'}</span>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700"
            title="Bật/Tắt âm thanh"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
        </div>
      </header>

      {/* Main Edge Viewport */}
      <main className="flex-1 p-3 max-w-xl mx-auto w-full flex flex-col gap-3">
        {/* Insecure Context Notice Banner for Mobile HTTP */}
        {isInsecureHttp && (
          <div className="bg-amber-950/80 border border-amber-600/70 rounded-xl p-3 text-xs text-amber-200 space-y-2 shadow-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 font-semibold text-amber-100">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Trình duyệt đang chặn Camera Live qua HTTP</span>
              </div>
              <button
                type="button"
                onClick={() => setShowHttpGuide(!showHttpGuide)}
                className="text-[11px] underline text-amber-300 font-medium"
              >
                {showHttpGuide ? 'Đóng' : 'Xem cách mở'}
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-300/90">
              Trình duyệt Chrome/Safari chặn webcam khi vào bằng <span className="font-mono">http://IP-LAN</span>. 
              Bạn có thể nhấn nút <strong className="text-white">"Chụp Ảnh Camera Máy"</strong> bên dưới để dùng ngay lập tức!
            </p>
            {showHttpGuide && (
              <div className="pt-2 border-t border-amber-800/60 text-[11px] space-y-1 text-slate-300">
                <p><strong>Cách 1:</strong> Mở tab mới trên Chrome Android gõ: <code className="bg-black/50 px-1 rounded text-amber-300">chrome://flags/#unsafely-treat-insecure-origin-as-secure</code>, dán địa chỉ IP và chọn Enabled.</p>
                <p><strong>Cách 2:</strong> Hoặc trên máy tính chạy lệnh <code className="bg-black/50 px-1 rounded text-amber-300">npm run dev:https</code> rồi vào bằng <code className="bg-black/50 px-1 rounded text-amber-300">https://...</code>.</p>
              </div>
            )}
          </div>
        )}

        {/* Session Selector Strip */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-md">
          <label className="text-xs font-medium text-slate-400 block mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" /> Ca học mục tiêu (Target Session)
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              {sessions.length > 0 ? `${sessions.length} ca sẵn sàng` : 'Chế độ Test Mặc định'}
            </span>
          </label>
          <div className="relative">
            <select
              value={selectedSessionId || ''}
              onChange={(e) => dispatch(setSelectedSessionId(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 appearance-none pr-8"
            >
              {sessions.length === 0 && (
                <option value="00000000-0000-0000-0000-000000000001">
                  -- Ca học mô phỏng (Test Default) --
                </option>
              )}
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subjectName} ({s.classCode}) • Phòng {s.roomNumber}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>

        {/* Video Viewport / HUD */}
        <div className="relative w-full aspect-4/3 bg-black rounded-2xl overflow-hidden border-2 border-slate-800 shadow-2xl flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover transition-transform duration-200 ${
              isStreaming ? 'block' : 'hidden'
            } ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Still Preview if captured via native file input */}
          {!isStreaming && previewCapturedImage && (
            <img
              src={previewCapturedImage}
              alt="Ảnh chụp từ điện thoại"
              className="w-full h-full object-cover"
            />
          )}

          {/* Idle / Off overlay */}
          {!isStreaming && !previewCapturedImage && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mb-3">
                <Smartphone className="w-8 h-8 text-blue-400 animate-bounce" />
              </div>
              <h3 className="font-bold text-base text-white">Điện thoại làm Camera Edge</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Biến điện thoại của bạn thành một trạm nhận diện khuôn mặt không dây truyền dữ liệu về Cloud.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 mt-4 w-full max-w-xs">
                <button
                  type="button"
                  onClick={startCamera}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" /> Bật Luồng Camera Live
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4" /> Chụp Ảnh Camera Máy
                </button>
              </div>
            </div>
          )}

          {/* Live Scanner Reticle & HUD Overlay */}
          {isStreaming && (
            <>
              {/* Reticle Guides */}
              <div className="absolute inset-x-12 inset-y-8 pointer-events-none border border-blue-500/40 rounded-3xl flex items-center justify-center">
                <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-blue-400 rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-blue-400 rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-blue-400 rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-blue-400 rounded-br-xl" />

                {/* Scanning sweep beam */}
                <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-blue-400/80 to-transparent animate-pulse shadow-[0_0_15px_#38bdf8]" />
              </div>

              {/* Top HUD Telemetry */}
              <div className="absolute top-3 inset-x-3 flex justify-between items-center text-[10px] font-mono pointer-events-none">
                <div className="px-2 py-1 rounded bg-black/70 backdrop-blur-md border border-white/10 text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>LIVE • {facingMode === 'environment' ? 'BACK CAM' : 'FRONT CAM'}</span>
                </div>
                <div className="px-2 py-1 rounded bg-black/70 backdrop-blur-md border border-white/10 text-slate-300">
                  RATE: {(1000 / scanIntervalMs).toFixed(1)} FPS
                </div>
              </div>

              {/* Bottom Processing Indicator */}
              <div className="absolute bottom-3 left-3 pointer-events-none">
                {isProcessing && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-600/90 text-white text-[10px] font-mono shadow-md">
                    <Activity className="w-3 h-3 animate-spin" />
                    <span>EDGE ANALYZING...</span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Camera Error Banner */}
          {cameraError && (
            <div className="absolute inset-x-4 bottom-4 p-3 rounded-xl bg-rose-950/95 border border-rose-800 text-rose-200 text-xs flex items-start gap-2 shadow-lg z-20">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="flex-1">
                <span className="block">{cameraError}</span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 px-3 py-1 bg-white text-slate-900 rounded font-bold text-[11px] inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3 h-3" /> Chụp Bằng Camera Gốc Của Máy Ngay
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Recognition Banner / Result Alert */}
        {lastMatch && (
          <div
            className={`p-3.5 rounded-xl border transition-all duration-300 shadow-md ${
              lastMatch.decision === AttendanceDecision.Verified
                ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                : lastMatch.decision === AttendanceDecision.PendingReview
                ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {lastMatch.decision === AttendanceDecision.Verified ? (
                  <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                ) : lastMatch.decision === AttendanceDecision.PendingReview ? (
                  <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-slate-800 text-slate-400">
                    <XCircle className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm text-white">
                      {lastMatch.fullName || 'Không nhận diện được khuôn mặt'}
                    </h4>
                    {lastMatch.studentCode && (
                      <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-black/40 text-blue-300 border border-white/10">
                        {lastMatch.studentCode}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {lastMatch.decision === AttendanceDecision.Verified
                      ? 'Xác thực thành công • Đã ghi nhận có mặt'
                      : lastMatch.decision === AttendanceDecision.PendingReview
                      ? 'Cần duyệt thủ công • Độ tương đồng chưa đạt ngưỡng tuyệt đối'
                      : lastMatch.message || 'Chưa tìm thấy sinh viên khớp trong dữ liệu'}
                  </p>
                </div>
              </div>

              {lastMatch.similarityScore !== undefined && lastMatch.similarityScore > 0 && (
                <div className="text-right">
                  <div className="font-mono text-base font-black text-white">
                    {(lastMatch.similarityScore * 100).toFixed(1)}%
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">SIMILARITY</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Hardware Controls & Stream Trigger */}
        <div className="grid grid-cols-2 gap-2.5">
          {isStreaming ? (
            <button
              type="button"
              onClick={stopCamera}
              className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer border border-rose-500/40"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Dừng Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="btn-primary-glow py-3 px-4 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Bật Luồng Live</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFacingMode}
            className="py-3 px-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 border border-slate-700/80 transition-all cursor-pointer shadow-2xs"
          >
            <RefreshCw className="w-4 h-4 text-slate-300" />
            <span>Đổi Cam ({facingMode === 'environment' ? 'Sau' : 'Trước'})</span>
          </button>
        </div>

        {/* Direct Phone Native Camera Button (Universal for iOS & Android) */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="btn-emerald-glow w-full py-3.5 px-4 rounded-2xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer active:scale-95 border border-emerald-400/30"
        >
          <Camera className="w-4 h-4 text-emerald-200" />
          <span>Chụp Ảnh Bằng Camera Điện Thoại (100% Không Bị Chặn)</span>
        </button>

        {/* Edge Node Live Telemetry Grid */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 shadow-md">
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-400" /> Thống kê Edge Node
            </h4>
            <span className="text-[10px] font-mono text-slate-500">Auto-sync Cloud</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
              <span className="text-[10px] text-slate-400 block mb-0.5">Frames Đã Gửi</span>
              <span className="font-mono text-base font-bold text-white">{framesProcessed}</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
              <span className="text-[10px] text-slate-400 block mb-0.5">Xác Thực Đúng</span>
              <span className="font-mono text-base font-bold text-emerald-400">{verifiedCount}</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
              <span className="text-[10px] text-slate-400 block mb-0.5">Độ Trễ Cloud</span>
              <span className="font-mono text-base font-bold text-blue-400">
                {latencyMs ? `${latencyMs}ms` : '--'}
              </span>
            </div>
          </div>

          {/* Transmission Frequency Selector */}
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Sliders className="w-3 h-3 text-slate-400" /> Chu kỳ gửi khung hình:
            </span>
            <div className="flex items-center gap-1.5">
              {[800, 1200, 1800].map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => {
                    setScanIntervalMs(ms);
                    if (isStreaming) startLoop();
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                    scanIntervalMs === ms
                      ? 'bg-blue-600 text-white font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {(ms / 1000).toFixed(1)}s
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function EdgeCameraPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-xs">Đang nạp Edge Node...</div>}>
      <EdgeCameraContent />
    </Suspense>
  );
}
