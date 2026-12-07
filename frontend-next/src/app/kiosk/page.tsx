'use client';

import { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import {
  Camera,
  Users,
  Clock,
  Play,
  Square,
  Volume2,
  VolumeX,
  UserPlus,
  Zap,
  AlertTriangle,
  Smartphone,
  QrCode,
  Globe,
  Building2,
  FileSpreadsheet,
  Send,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { useToast } from '@/components/common/Toast';
import { PageHeader } from '@/components/common/PageHeader';
import { Modal } from '@/components/common/Modal';
import { EdgeQrModal } from '@/components/common/EdgeQrModal';
import {
  AttendanceResult,
  AttendanceDecision,
  ManualCheckInDto,
  AttendanceFrameRequest,
  SessionCloseSummary,
  OpenGateAttendanceResult,
  getErrorMessage
} from '@/types';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchSessions, setSelectedSessionId, incrementPresentCount, closeSession, clearCloseSummary } from '@/store/slices/sessionSlice';
import { processAttendanceFrame, processOpenGateFrame, manualCheckIn, setIsScanning as setReduxIsScanning } from '@/store/slices/attendanceSlice';
import { startHubConnection, joinSessionGroup, leaveSessionGroup, RealtimeAttendanceEvent } from '@/lib/signalr';
import type * as signalR from '@microsoft/signalr';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';

export default function KioskPage() {
  const { success, error, warning, info } = useToast();
  const dispatch = useAppDispatch();

  const { items: sessions, selectedSessionId, lastCloseSummary } = useAppSelector((state) => state.sessions);
  const { lastResult, lastOpenGateResult, recentRecords, isScanning } = useAppSelector((state) => state.attendance);

  const [kioskMode, setKioskMode] = useState<'session' | 'open_gate'>('session');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isManualModalOpen, setIsManualModalOpen] = useState<boolean>(false);
  const [isEdgeModalOpen, setIsEdgeModalOpen] = useState<boolean>(false);
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState<boolean>(false);
  const [isClosingSession, setIsClosingSession] = useState<boolean>(false);
  const [isSendingAlerts, setIsSendingAlerts] = useState<boolean>(false);
  const [manualStudentCode, setManualStudentCode] = useState<string>('');
  const [manualReason, setManualReason] = useState<string>('Sinh viên đến muộn có phép');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const kioskFileInputRef = useRef<HTMLInputElement>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Synthesize Web Audio feedback pings
  const playSound = (type: 'success' | 'warning' | 'error'): void => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtxConstructor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxConstructor) return;

      const audioCtx = new AudioCtxConstructor();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } else if (type === 'warning') {
        osc.frequency.setValueAtTime(440, audioCtx.currentTime);
        osc.frequency.setValueAtTime(370, audioCtx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
      }
    } catch {
      // Audio context might be restricted
    }
  };

  useEffect(() => {
    dispatch(fetchSessions());
    return () => {
      stopCamera();
    };
  }, [dispatch]);

  // Connect to SignalR AttendanceHub for real-time live events (single listener + guaranteed cleanup)
  useEffect(() => {
    let active = true;
    let hubConnection: signalR.HubConnection | null = null;
    const eventName = kioskMode === 'open_gate' ? 'LiveAttendanceEvent' : 'AttendanceRecorded';

    const handleRealtimeAttendance = (event: RealtimeAttendanceEvent) => {
      if (!active) return;
      if (kioskMode === 'session' && selectedSessionId && event.sessionId !== selectedSessionId) {
        return;
      }

      // Refresh exact attendance counts from DB (prevents double-increment drift)
      dispatch(fetchSessions());

      // Local Kiosk / Manual check-ins already play sound & show toast on HTTP response;
      // only trigger SignalR toast + sound for remote/mobile check-ins
      if (event.verificationMethod?.includes('MOBILE')) {
        playSound('success');
        success(
          'Điểm danh Real-time (Điện thoại)',
          `${event.fullName || 'Sinh viên'} (${event.studentCode || ''}) vừa điểm danh qua QR động.`
        );
      }
    };

    async function initSignalR() {
      const connection = await startHubConnection();
      if (!connection || !active) return;
      hubConnection = connection;

      if (kioskMode === 'session' && selectedSessionId) {
        await joinSessionGroup(selectedSessionId);
      }

      connection.on(eventName, handleRealtimeAttendance);
    }

    initSignalR();

    return () => {
      active = false;
      if (hubConnection) {
        hubConnection.off(eventName, handleRealtimeAttendance);
      }
      if (kioskMode === 'session' && selectedSessionId) {
        leaveSessionGroup(selectedSessionId);
      }
    };
  }, [selectedSessionId, kioskMode, dispatch]);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId);

  const startCamera = async (): Promise<void> => {
    setCameraError(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'Trình duyệt đang chặn Camera Live qua kết nối HTTP mạng LAN. Hãy sử dụng nút "Chụp Ảnh Camera Điện Thoại" bên dưới hoặc truy cập bằng HTTPS.';
      setCameraError(msg);
      error('Chặn quyền Camera', msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      dispatch(setReduxIsScanning(true));
      startScanningLoop();
      success('Camera đã kích hoạt', 'Hệ thống đang quét khuôn mặt thời gian thực.');
    } catch (err: unknown) {
      setCameraError(getErrorMessage(err, 'Không thể mở Camera. Vui lòng cấp quyền webcam hoặc sử dụng chế độ Mô phỏng/Chụp ảnh máy.'));
      dispatch(setReduxIsScanning(false));
    }
  };

  const handleNativeFileCapture = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (kioskMode === 'session' && !selectedSessionId) {
      warning('Chưa chọn ca học', 'Vui lòng chọn một ca học trước khi điểm danh.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const dataUrl = evt.target?.result as string;
      if (dataUrl) {
        info('Đang xử lý ảnh...', 'Gửi khung hình tới AI Service...');
        const imageBase64 = dataUrl.split(',')[1];

        if (kioskMode === 'open_gate') {
          try {
            const actionResult = await dispatch(processOpenGateFrame({ imageBase64, deviceSource: 'file_open_gate' }));
            if (processOpenGateFrame.fulfilled.match(actionResult)) {
              handleOpenGateResultFeedback(actionResult.payload);
            }
          } catch {
            error('Lỗi xử lý', 'Không thể nhận diện ảnh chụp cổng trường.');
          }
        } else {
          const payload: AttendanceFrameRequest = {
            sessionId: selectedSessionId,
            imageBase64,
          };
          try {
            const actionResult = await dispatch(processAttendanceFrame(payload));
            if (processAttendanceFrame.fulfilled.match(actionResult)) {
              handleScanResultFeedback(actionResult.payload);
            }
          } catch {
            error('Lỗi xử lý', 'Không thể nhận diện ảnh chụp.');
          }
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const stopCamera = (): void => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    dispatch(setReduxIsScanning(false));
  };

  const startScanningLoop = (): void => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

    scanIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || !canvasRef.current) return;
      if (kioskMode === 'session' && !selectedSessionId) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.readyState !== 4) return;

      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageBase64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

      if (kioskMode === 'open_gate') {
        try {
          const actionResult = await dispatch(processOpenGateFrame({ imageBase64, deviceSource: 'kiosk_open_gate' }));
          if (processOpenGateFrame.fulfilled.match(actionResult)) {
            handleOpenGateResultFeedback(actionResult.payload);
          }
        } catch {
          // Suppress continuous errors
        }
      } else {
        const payload: AttendanceFrameRequest = {
          sessionId: selectedSessionId,
          imageBase64,
        };

        try {
          const actionResult = await dispatch(processAttendanceFrame(payload));
          if (processAttendanceFrame.fulfilled.match(actionResult)) {
            handleScanResultFeedback(actionResult.payload);
          }
        } catch {
          // Continuous frame errors are suppressed
        }
      }
    }, 1800);
  };

  const handleScanResultFeedback = (result: AttendanceResult): void => {
    if (result.success && result.decision === AttendanceDecision.Verified) {
      playSound('success');
      dispatch(fetchSessions());
      success('Điểm danh thành công', `${result.fullName || ''} (${result.studentCode || ''})`);
    } else if (result.decision === AttendanceDecision.PendingReview) {
      playSound('warning');
      warning('Cần giảng viên duyệt', `Trường hợp nghi vấn: ${result.fullName || 'Chưa rõ'}`);
    } else if (!result.success && result.message) {
      playSound('error');
    }
  };

  const handleOpenGateResultFeedback = (result: OpenGateAttendanceResult): void => {
    if (result.success) {
      playSound('success');
      if (result.assignedSessionId) {
        dispatch(fetchSessions());
        success(
          'Điểm danh lớp thành công',
          `${result.fullName} (${result.studentCode}) • ${result.subjectName || ''} - ${result.roomNumber || ''}`
        );
      } else {
        success(
          'Vào cổng trường hợp lệ',
          `${result.fullName} (${result.studentCode}) • Lớp ${result.classCode || ''}`
        );
      }
    } else {
      playSound('error');
    }
  };

  const handleCloseSession = async (): Promise<void> => {
    if (!selectedSessionId) return;
    setIsClosingSession(true);
    try {
      const res = await dispatch(closeSession(selectedSessionId));
      if (closeSession.fulfilled.match(res)) {
        setIsSummaryModalOpen(true);
        success('Đã kết thúc buổi học', res.payload.message || 'Thống kê buổi học đã hoàn tất.');
      } else {
        error('Lỗi khi kết thúc', (res.payload as string) || 'Không thể kết thúc phiên.');
      }
    } finally {
      setIsClosingSession(false);
    }
  };

  const handleResendAlerts = async (): Promise<void> => {
    if (!selectedSessionId) return;
    setIsSendingAlerts(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/sessions/${selectedSessionId}/send-alerts`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ sessionId: selectedSessionId }),
      });
      const data = await res.json();
      if (res.ok) {
        success('Cảnh báo đã được gửi', data.message || `Đã gửi cảnh báo tới sinh viên vắng mặt.`);
      } else {
        error('Lỗi gửi cảnh báo', data.message || 'Không thể gửi email cảnh báo.');
      }
    } catch {
      error('Lỗi kết nối', 'Không thể kết nối đến máy chủ thông báo.');
    } finally {
      setIsSendingAlerts(false);
    }
  };

  const handleDownloadExcel = (): void => {
    if (!selectedSessionId) return;
    const url = `${getApiBaseUrl()}/api/reports/sessions/${selectedSessionId}/export-excel`;
    window.open(url, '_blank');
  };

  // Simulation Mode for testing / demonstration without webcam
  const handleSimulateScan = async (): Promise<void> => {
    if (kioskMode === 'session' && !selectedSessionId) {
      error('Vui lòng chọn ca học trước khi mô phỏng');
      return;
    }

    try {
      info('Đang gửi khung hình mô phỏng', 'Tạo khung hình JPEG hợp lệ và gửi tới AI Service...');

      // Generate a valid 320x240 JPEG frame on an offscreen canvas (avoids malformed dummy JPEG errors)
      const simCanvas = document.createElement('canvas');
      simCanvas.width = 320;
      simCanvas.height = 240;
      const ctx = simCanvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 320, 240);
        grad.addColorStop(0, '#e2e8f0');
        grad.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 320, 240);
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(160, 105, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(160, 210, 70, 50, 0, Math.PI, 0);
        ctx.fill();
      }
      const validSimBase64 = simCanvas.toDataURL('image/jpeg', 0.85).split(',')[1];

      if (kioskMode === 'open_gate') {
        const actionResult = await dispatch(
          processOpenGateFrame({ imageBase64: validSimBase64, deviceSource: 'simulate_open_gate' })
        );
        if (processOpenGateFrame.fulfilled.match(actionResult)) {
          handleOpenGateResultFeedback(actionResult.payload);
        } else {
          error('Lỗi mô phỏng', actionResult.payload || 'Không thể xử lý');
        }
      } else {
        const payload: AttendanceFrameRequest = {
          sessionId: selectedSessionId,
          imageBase64: validSimBase64,
        };

        const actionResult = await dispatch(processAttendanceFrame(payload));
        if (processAttendanceFrame.fulfilled.match(actionResult)) {
          handleScanResultFeedback(actionResult.payload);
        } else {
          error('Lỗi mô phỏng', actionResult.payload || 'Không thể xử lý');
        }
      }
    } catch (err: unknown) {
      error('Lỗi mô phỏng', getErrorMessage(err));
    }
  };

  const handleManualCheckIn = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!manualStudentCode.trim() || !selectedSessionId) return;

    const payload: ManualCheckInDto = {
      sessionId: selectedSessionId,
      studentCode: manualStudentCode,
      reason: manualReason,
    };

    try {
      const actionResult = await dispatch(manualCheckIn(payload));
      if (manualCheckIn.fulfilled.match(actionResult)) {
        success('Điểm danh bù thành công', `Đã ghi nhận hiện diện cho sinh viên ${manualStudentCode}.`);
        setIsManualModalOpen(false);
        setManualStudentCode('');
        dispatch(fetchSessions());
      } else {
        error('Không thể điểm danh bù', actionResult.payload || 'Lỗi điểm danh');
      }
    } catch {
      error('Không thể điểm danh bù', 'Đã có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        icon={<Camera className="w-5 h-5 text-blue-600" />}
        iconBg="bg-blue-50 border border-blue-200/80"
        title="Kiosk Điểm danh Trực tiếp"
        tag="LIVE EDGE AI"
        tagVariant="indigo"
        subtitle="Nhận diện khuôn mặt ArcFace 512-D, chống giả mạo thụ động và đồng bộ thời gian thực qua SignalR"
        actions={
          <div className="flex items-center gap-2">
            {/* Mode Toggle Switcher */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setKioskMode('session')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${kioskMode === 'session'
                  ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Theo Lớp Học</span>
              </button>
              <button
                type="button"
                onClick={() => setKioskMode('open_gate')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${kioskMode === 'open_gate'
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Cổng Trường 1:N</span>
              </button>
            </div>

            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/90 text-[11px] font-mono font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              <span>SIGNALR LIVE</span>
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white transition-colors cursor-pointer"
              title={soundEnabled ? 'Tắt âm báo' : 'Bật âm báo'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-blue-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
          </div>
        }
      />

      {/* Main Kiosk Grid: Camera Scanner Left, Live Feed Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera HUD Area (2 Cols) */}
        <div className="lg:col-span-2 surface-card p-5 space-y-4">
          {/* Mode-Specific Status / Session Selector & Action Strip */}
          {kioskMode === 'session' ? (
            <div className="space-y-2.5 p-3 rounded-xl bg-slate-50/90 border border-slate-200/90 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <select
                    aria-label="Chọn Ca học điểm danh"
                    value={selectedSessionId}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => dispatch(setSelectedSessionId(e.target.value))}
                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-bold focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all truncate flex-1 shadow-2xs cursor-pointer"
                  >
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subjectName} ({s.classCode}) • {s.sessionDate}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSession && (
                  <div className="flex items-center gap-2 font-mono text-xs text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-2xs shrink-0">
                    <span className="text-slate-400 font-sans">Hiện diện:</span>
                    <span className="font-bold text-emerald-600 tabular-nums">
                      {selectedSession.totalPresent}/{selectedSession.totalStudents} SV
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {selectedSession.totalStudents > 0 ? `${Math.round((selectedSession.totalPresent / selectedSession.totalStudents) * 100)}%` : '0%'}
                    </span>
                  </div>
                )}
              </div>

              {/* Contextual Session Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEdgeModalOpen(true)}
                    disabled={!selectedSessionId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 hover:bg-blue-100/80 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <QrCode className="w-3.5 h-3.5 text-blue-600" />
                    <span>Mã QR Động (20s)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsManualModalOpen(true)}
                    disabled={!selectedSessionId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-slate-500" />
                    <span>Điểm danh bù</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCloseSession}
                  disabled={!selectedSessionId || isClosingSession}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                  title="Đóng phiên, đối chiếu sinh viên vắng và tự động gửi cảnh báo học vụ"
                >
                  <Square className="w-3 h-3 text-rose-600 fill-rose-600" />
                  <span>{isClosingSession ? 'Đang chốt ca...' : 'Kết thúc & Chốt ca'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-50 border border-indigo-200/90 shadow-2xs text-xs">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                  <Globe className="w-4 h-4 animate-spin-slow" />
                </div>
                <div>
                  <div className="font-extrabold text-indigo-950 flex items-center gap-1.5">
                    <span>CHẾ ĐỘ CỔNG TRƯỜNG / TỰ DO (OPEN GATE 1:N)</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-200/70 text-indigo-800 font-mono">SCALABLE</span>
                  </div>
                  <p className="text-[11px] text-indigo-700/80">
                    Sinh viên bất kỳ đứng trước camera: Hệ thống nhận diện 1:N toàn trường, tự động đối soát ca học đang mở hoặc cấp thẻ vào trường.
                  </p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 border border-indigo-200 text-indigo-700 font-mono text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>SIMD 1:N MATCH</span>
              </div>
            </div>
          )}

          {/* Video Viewport with HUD reticle */}
          <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-16/9 flex items-center justify-center border border-slate-800 shadow-lg">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${isScanning ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {!isScanning && (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center overflow-hidden bg-gradient-to-b from-slate-900/90 via-slate-950 to-slate-950">
                {/* Ambient radar ripples in background */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                  <div className="w-64 h-64 rounded-full border border-blue-500 animate-ping duration-1000" />
                  <div className="absolute w-96 h-96 rounded-full border border-indigo-500/50" />
                  <div className="absolute w-[450px] h-[450px] rounded-full border border-blue-400/20" />
                </div>

                <div className="relative z-10 max-w-md mx-auto space-y-3.5">
                  <div className="inline-flex p-3 rounded-xl bg-blue-500/10 border border-blue-400/20 text-blue-400 shadow-md shadow-blue-500/10 backdrop-blur-md">
                    <Camera className="w-7 h-7" />
                  </div>

                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-[10px] font-mono font-semibold text-slate-300 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      KIOSK STANDBY MODE
                    </div>
                    <h4 className="text-base font-bold text-white tracking-tight">
                      Hệ Thống Sẵn Sàng Điểm Danh
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Chọn ca học và kích hoạt camera để nhận diện khuôn mặt tức thời với thuật toán chống giả mạo Anti-Spoofing.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="btn-primary-glow inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer active:scale-95"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Mở Camera Quét</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => kioskFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900/90 border border-emerald-600/60 shadow-md cursor-pointer transition-all active:scale-95"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Chụp Camera ĐT</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSimulateScan}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 cursor-pointer transition-all active:scale-95"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Test Mô phỏng</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <input
              type="file"
              accept="image/*"
              capture="user"
              ref={kioskFileInputRef}
              onChange={handleNativeFileCapture}
              className="hidden"
            />

            {/* Active HUD Overlays when scanning */}
            {isScanning && (
              <>
                {/* Laser scanline animation */}
                <div className="absolute inset-x-8 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-laser pointer-events-none shadow-[0_0_12px_rgba(34,211,238,0.8)]" />

                {/* Target Bounding Box Reticle */}
                <div className="absolute w-56 h-64 border border-cyan-400/40 rounded-xl pointer-events-none flex flex-col items-center justify-between p-2 backdrop-blur-[1px]">
                  {/* Four Corner Tech Brackets */}
                  <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-cyan-400 rounded-tl-sm shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-cyan-400 rounded-tr-sm shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                  <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-cyan-400 rounded-bl-sm shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-cyan-400 rounded-br-sm shadow-[0_0_8px_rgba(34,211,238,0.6)]" />

                  <div className="w-full flex items-center justify-between text-[9px] font-mono text-cyan-300/80 px-2">
                    <span>AI RETICLE</span>
                    <span>HD 720P</span>
                  </div>

                  {/* Center subtle crosshair */}
                  <div className="w-6 h-6 border border-cyan-400/30 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
                  </div>

                  <span className="text-[10px] font-mono font-bold text-cyan-300 bg-slate-900/90 px-2.5 py-0.5 rounded-full border border-cyan-500/30 shadow-md">
                    SCANNING BIO-VECTOR
                  </span>
                </div>

                {/* Bottom Status bar overlay */}
                <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-[11px] font-mono text-white border border-slate-800 shadow-lg">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                    <span className="text-slate-200 font-semibold tracking-wide">LIVE SCANNER ACTIVE</span>
                  </div>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:bg-rose-500/30 transition-colors font-sans font-semibold cursor-pointer text-xs"
                  >
                    <Square className="w-3 h-3 fill-rose-400" />
                    <span>Dừng quét</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Live Biometric Telemetry Strip */}
          {lastResult && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>Telemetry Sinh Trắc Học Tức Thời</span>
                </span>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                  LATENCY &lt; 150MS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Similarity Score Card */}
                <div className="p-2.5 rounded-lg bg-white border border-slate-200/90 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Độ tương đồng</span>
                    <span className="font-mono font-bold text-blue-600 tabular-nums">
                      {Math.round(lastResult.similarityScore * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.round(lastResult.similarityScore * 100))}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Ngưỡng đạt &ge; 70%
                  </div>
                </div>

                {/* Liveness Score Card */}
                <div className="p-2.5 rounded-lg bg-white border border-slate-200/90 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Chống giả mạo</span>
                    <span className="font-mono font-bold text-emerald-600 tabular-nums">
                      {Math.round(lastResult.livenessScore * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.round(lastResult.livenessScore * 100))}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Anti-Spoofing &ge; 75%
                  </div>
                </div>

                {/* Decision Badge Card */}
                <div className="p-2.5 rounded-lg bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between">
                  <span className="text-slate-500 text-xs font-medium">Kết luận phiên</span>
                  <div className="mt-1">
                    {lastResult.success && lastResult.decision === AttendanceDecision.Verified ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-xs font-bold border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        HỢP LỆ (VERIFIED)
                      </span>
                    ) : lastResult.decision === AttendanceDecision.PendingReview ? (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md text-xs font-bold border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        NGHI VẤN (REVIEW)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md text-xs font-bold border border-rose-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        TỪ CHỐI (REJECTED)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Attendance Roll Call Feed (1 Col) */}
        <div className="surface-card p-5 space-y-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span>Ghi nhận Vừa qua</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Lịch sử điểm danh trực tiếp</p>
            </div>
            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold border border-emerald-200 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              LIVE FEED
            </span>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {recentRecords.length === 0 ? (
              <div className="text-center py-16 text-slate-400 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-300">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-600">Chưa có lượt quét nào</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Dữ liệu sinh viên sẽ xuất hiện tự động tại đây</p>
                </div>
              </div>
            ) : (
              recentRecords.map((rec, idx) => {
                const initials = (rec.fullName || 'SV')
                  .split(' ')
                  .map((w) => w[0])
                  .filter(Boolean)
                  .slice(-2)
                  .join('')
                  .toUpperCase();

                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white border border-slate-200/90 hover:border-blue-200 hover:shadow-xs transition-all space-y-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200 flex items-center justify-center text-xs font-bold text-blue-700 font-mono shrink-0 shadow-2xs">
                        {initials}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs text-slate-900 truncate">
                            {rec.fullName || 'Không xác định'}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">
                            {rec.timestamp}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] mt-0.5">
                          <span className="font-mono text-slate-500 font-medium">
                            {rec.studentCode || 'N/A'}
                          </span>
                          <span className="font-mono font-bold text-emerald-600 text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-100">
                            {Math.round(rec.similarityScore * 100)}% match
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal: Điểm danh bù */}
      <Modal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        title="Điểm danh Bù Thủ công"
        titleIcon={<UserPlus className="w-5 h-5 text-blue-600" />}
        subtitle={`Ghi nhận hiện diện cho sinh viên trong phiên ${selectedSession?.classCode || ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsManualModalOpen(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="manual-checkin-form"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs"
            >
              Xác nhận Điểm danh
            </button>
          </>
        }
      >
        <form id="manual-checkin-form" onSubmit={handleManualCheckIn} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mã Sinh viên *
            </label>
            <input
              type="text"
              required
              placeholder="VD: 21110123"
              value={manualStudentCode}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setManualStudentCode(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lý do điểm danh bù *
            </label>
            <input
              type="text"
              required
              value={manualReason}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setManualReason(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
            />
          </div>
        </form>
      </Modal>

      <EdgeQrModal
        isOpen={isEdgeModalOpen}
        onClose={() => setIsEdgeModalOpen(false)}
        sessionId={selectedSessionId}
      />

      {/* Modal: Báo Cáo Tổng Kết & Cảnh Báo Vắng Học (Phase 2 Automation) */}
      <Modal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        title="Báo Cáo Tổng Kết Buổi Học & Cảnh Báo Học Vụ"
        titleIcon={<FileSpreadsheet className="w-5 h-5 text-indigo-600" />}
        subtitle={lastCloseSummary ? `${lastCloseSummary.subjectName} (${lastCloseSummary.subjectCode}) • Lớp: ${lastCloseSummary.className} • Phòng: ${lastCloseSummary.roomNumber}` : 'Thống kê kết thúc phiên'}
        footer={
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-2xs transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Tải Báo Cáo Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={handleResendAlerts}
                disabled={isSendingAlerts || !lastCloseSummary?.absentStudents?.length}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingAlerts ? 'Đang gửi...' : 'Gửi lại Cảnh Báo Email'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsSummaryModalOpen(false)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        }
      >
        {lastCloseSummary && (
          <div className="space-y-4">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400">Sĩ số lớp</span>
                <p className="text-xl font-mono font-extrabold text-slate-800">{lastCloseSummary.totalStudents}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-emerald-600">Có mặt</span>
                <p className="text-xl font-mono font-extrabold text-emerald-700">{lastCloseSummary.totalPresent}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-rose-600">Vắng mặt</span>
                <p className="text-xl font-mono font-extrabold text-rose-700">{lastCloseSummary.totalAbsent}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-blue-600">Chuyên cần</span>
                <p className="text-xl font-mono font-extrabold text-blue-700">{lastCloseSummary.attendanceRate.toFixed(1)}%</p>
              </div>
            </div>

            {/* Notification alert banner */}
            <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Đã tự động gửi thông báo học vụ</p>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Báo cáo tổng kết buổi học đã được gửi tới email giảng viên. Đồng thời, {lastCloseSummary.absentStudents?.length || 0} cảnh báo chuyên cần đã được gửi tự động tới các sinh viên vắng mặt.
                </p>
              </div>
            </div>

            {/* Absentee list */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                  <span>Danh sách Sinh viên Vắng mặt ({lastCloseSummary.absentStudents?.length || 0})</span>
                </span>
                {lastCloseSummary.highRiskStudents?.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    {lastCloseSummary.highRiskStudents.length} SV nguy cơ cấm thi
                  </span>
                )}
              </div>

              {lastCloseSummary.absentStudents?.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  🎉 Toàn bộ sinh viên trong lớp đã có mặt đầy đủ!
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {lastCloseSummary.absentStudents.map((st) => (
                    <div key={st.studentId} className="p-2.5 flex items-center justify-between text-xs hover:bg-slate-50">
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{st.fullName}</span>
                          <span className="text-slate-400 font-mono text-[11px]">({st.studentCode})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Vắng lũy kế: <span className="font-bold text-slate-700">{st.cumulativeAbsenceCount}</span> buổi
                          {st.absenceRate > 0 && ` (${st.absenceRate.toFixed(1)}%)`}
                        </div>
                      </div>

                      <div>
                        {st.isHighRisk ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            <span>NGUY CƠ CẤM THI</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            VẮNG LẦN {st.cumulativeAbsenceCount}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
