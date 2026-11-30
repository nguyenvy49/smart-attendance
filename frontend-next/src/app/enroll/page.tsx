'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import {
  ScanFace,
  ShieldCheck,
  Camera,
  Play,
  RefreshCw,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useToast } from '@/components/common/Toast';
import { PageHeader } from '@/components/common/PageHeader';
import { Modal } from '@/components/common/Modal';
import {
  FaceAngleConfig,
  QualityCheckResult,
  FaceEnrollmentAngleDto,
  ConsentRequestDto,
  getErrorMessage
} from '@/types';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchStudents, updateStudentConsent } from '@/store/slices/studentSlice';

const ANGLES: FaceAngleConfig[] = [
  { id: 'front', label: 'Chính diện', description: 'Nhìn thẳng trực diện vào tâm camera', degree: '0°' },
  { id: 'left_30', label: 'Nghiêng trái 30°', description: 'Quay nhẹ đầu sang bên trái khoảng 30 độ', degree: '-30°' },
  { id: 'right_30', label: 'Nghiêng phải 30°', description: 'Quay nhẹ đầu sang bên phải khoảng 30 độ', degree: '+30°' },
  { id: 'tilt_up', label: 'Ngửa lên 15°', description: 'Hơi ngửa cằm lên một góc nhỏ tự nhiên', degree: '+15°' },
  { id: 'tilt_down', label: 'Cúi xuống 15°', description: 'Cúi nhẹ đầu xuống một góc khoảng 15 độ', degree: '-15°' },
];

export default function EnrollPage() {
  const { success, error, warning, info } = useToast();
  const dispatch = useAppDispatch();

  const { items: students } = useAppSelector((state) => state.students);

  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [currentAngleIdx, setCurrentAngleIdx] = useState<number>(0);
  const [capturedAngles, setCapturedAngles] = useState<Record<string, boolean>>({});
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [isConsentModalOpen, setIsConsentModalOpen] = useState<boolean>(false);
  const [qualityFeedback, setQualityFeedback] = useState<QualityCheckResult | null>(null);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enrollFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    dispatch(fetchStudents());
  }, [dispatch]);

  useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  useEffect(() => {
    setCapturedAngles({});
    setCurrentAngleIdx(0);
    setQualityFeedback(null);
  }, [selectedStudentId]);

  const startCamera = async (): Promise<void> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      error(
        'Chặn quyền Camera Live',
        'Trình duyệt di động đang chặn Camera Live qua HTTP mạng LAN. Vui lòng nhấn "Chụp từ Camera ĐT" bên dưới hoặc truy cập bằng HTTPS.'
      );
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
      setIsCameraActive(true);
      success('Camera sẵn sàng', 'Vui lòng làm theo hướng dẫn góc chụp trên màn hình.');
    } catch (err: unknown) {
      error('Không thể mở camera', getErrorMessage(err, 'Vui lòng kiểm tra quyền truy cập webcam hoặc dùng nút Chụp từ Camera ĐT.'));
    }
  };

  const processAngleImage = async (imageBase64: string): Promise<void> => {
    if (!selectedStudent) return;
    const angle = ANGLES[currentAngleIdx];
    setIsCapturing(true);

    try {
      // 1. Check Quality
      const quality = await fetchApi<QualityCheckResult>(
        '/api/students/check-quality',
        {
          method: 'POST',
          body: JSON.stringify({ imageBase64 }),
        }
      );

      setQualityFeedback(quality);

      if (!quality.passed) {
        warning(
          'Chất lượng ảnh chưa đạt',
          'Vui lòng giữ thẳng đầu, đủ ánh sáng và không để ảnh bị rung mờ.'
        );
        setIsCapturing(false);
        return;
      }

      // 2. Enroll Angle
      const payload: FaceEnrollmentAngleDto = {
        studentId: selectedStudent.id,
        angleName: angle.id,
        imageBase64,
      };

      await fetchApi('/api/students/enroll-angle', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setCapturedAngles((prev) => ({ ...prev, [angle.id]: true }));
      success(`Đã ghi nhận góc ${angle.label}`, 'Vector đặc trưng đã được mã hóa AES-256 GCM.');

      if (currentAngleIdx < ANGLES.length - 1) {
        setCurrentAngleIdx((prev) => prev + 1);
      } else {
        success('Hoàn thành đăng ký 5 góc', 'Dữ liệu khuôn mặt đã được bảo mật thành công.');
        dispatch(fetchStudents());
      }
    } catch (err: unknown) {
      error('Lỗi chụp góc mặt', getErrorMessage(err, 'Không thể gửi ảnh tới máy chủ'));
    } finally {
      setIsCapturing(false);
    }
  };

  const handleCaptureAngle = async (): Promise<void> => {
    if (!videoRef.current || !canvasRef.current || !selectedStudent) return;

    const canvas = canvasRef.current;
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const imageBase64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
    await processAngleImage(imageBase64);
  };

  const stopCamera = (): void => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const handleGrantConsent = async (): Promise<void> => {
    if (!selectedStudent) return;
    const payload: ConsentRequestDto = {
      studentId: selectedStudent.id,
      grantConsent: true,
    };

    try {
      const resultAction = await dispatch(updateStudentConsent(payload));
      if (updateStudentConsent.fulfilled.match(resultAction)) {
        success('Đã xác nhận Consent', 'Sinh viên đã đồng thuận bảo mật sinh trắc học.');
        setIsConsentModalOpen(false);
      } else {
        error('Lỗi cấp Consent', resultAction.payload || 'Không thể cấp quyền');
      }
    } catch {
      error('Lỗi cấp Consent', 'Đã có lỗi xảy ra');
    }
  };

  const handleNativeEnrollCapture = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file || !selectedStudent) {
      if (!selectedStudent) warning('Chưa chọn sinh viên', 'Vui lòng chọn sinh viên trước khi đăng ký góc mặt.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const dataUrl = evt.target?.result as string;
      if (dataUrl) {
        info('Đang kiểm tra chất lượng...', 'Xử lý góc chụp qua AI Service...');
        const base64 = dataUrl.split(',')[1];
        await processAngleImage(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        icon={<ScanFace className="w-5 h-5 text-emerald-600" />}
        iconBg="bg-emerald-50 border border-emerald-200"
        title="Đăng ký Sinh trắc học 5 Góc & Consent (M3 • M9)"
        tag="MULTI-ANGLE ENROLLMENT"
        tagVariant="emerald"
        subtitle="Quy trình thu thập vector đặc trưng đa hướng kết nối Redux Store quản lý tập trung"
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Student Selection & 5-Angle Tracker */}
        <div className="surface-card p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              1. Chọn Sinh viên Thực hiện:
            </label>
            <select
              aria-label="Chọn sinh viên để đăng ký khuôn mặt"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500 focus:bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode}) • {s.classCode}
                </option>
              ))}
            </select>
          </div>

          {/* Student Status Summary */}
          {selectedStudent && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Đồng thuận Sinh trắc:</span>
                {selectedStudent.biometricConsent ? (
                  <span className="text-emerald-700 font-bold">Đã cấp Consent</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsConsentModalOpen(true)}
                    className="text-blue-600 hover:underline font-bold"
                  >
                    Ký thỏa thuận ngay
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Tiến độ góc chụp:</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedStudent.enrolledAnglesCount} / 5 góc hoàn thành
                </span>
              </div>
            </div>
          )}

          {/* Angle Step List */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                2. Quy trình 5 Góc Độ (Multi-angle):
              </label>
              <span className="text-[11px] font-mono font-bold text-emerald-600">
                {Object.keys(capturedAngles).length}/5 Đã lưu
              </span>
            </div>

            <div className="space-y-2">
              {ANGLES.map((a, idx) => {
                const isCurrent = idx === currentAngleIdx;
                const isDone = capturedAngles[a.id] || (selectedStudent && idx < selectedStudent.enrolledAnglesCount);

                return (
                  <div
                    key={a.id}
                    onClick={() => setCurrentAngleIdx(idx)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-all duration-200 flex items-center justify-between gap-3 ${isCurrent
                      ? 'bg-blue-50/80 border-blue-400 ring-2 ring-blue-100 shadow-xs'
                      : isDone
                        ? 'bg-emerald-50/50 border-emerald-300'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold shadow-2xs transition-all ${isDone
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                            ? 'bg-blue-600 text-white shadow-blue-500/30'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                      >
                        {isDone ? '✓' : idx + 1}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{a.label}</span>
                          {isCurrent && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{a.description}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                      {a.degree}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Area: Camera Viewport & Capture Controls (2 Cols) */}
        <div className="lg:col-span-2 surface-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Góc đang thực hiện: {ANGLES[currentAngleIdx]?.label}
                </h3>
                <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  {ANGLES[currentAngleIdx]?.degree}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {ANGLES[currentAngleIdx]?.description}
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              Bước {currentAngleIdx + 1} / 5
            </span>
          </div>

          {/* Camera Viewport */}
          <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-16/9 flex items-center justify-center border border-slate-800 shadow-lg">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${isCameraActive ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {!isCameraActive ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center overflow-hidden bg-gradient-to-b from-slate-900/90 via-slate-950 to-slate-950">
                <div className="relative z-10 max-w-sm mx-auto space-y-3">
                  <div className="inline-flex p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-emerald-400 shadow-md shadow-emerald-500/10">
                    <ScanFace className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Camera Chưa Kích Hoạt</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Mở camera live hoặc chụp ảnh từ điện thoại để đăng ký góc chụp khuôn mặt chuẩn ISO/IEC 19794-5.
                    </p>
                  </div>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={startCamera}
                      className="btn-primary-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer active:scale-95"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Mở Camera Live</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => enrollFileInputRef.current?.click()}
                      disabled={!selectedStudent?.biometricConsent}
                      className="btn-emerald-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50 cursor-pointer active:scale-95"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Chụp Bằng Camera ĐT</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Oval Guide Overlay */}
                <div className="absolute w-52 h-64 border-2 border-dashed border-emerald-400/80 rounded-[50px] pointer-events-none flex flex-col items-center justify-between p-3 shadow-[0_0_20px_rgba(52,211,153,0.3)]">
                  <div className="text-[9px] font-mono text-emerald-300 bg-slate-950/80 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    ALIGN FACE HERE
                  </div>
                  <div className="text-[10px] font-mono font-bold text-emerald-200 bg-emerald-950/90 px-3 py-1 rounded-full border border-emerald-500/40">
                    {ANGLES[currentAngleIdx]?.label} ({ANGLES[currentAngleIdx]?.degree})
                  </div>
                </div>

                <div className="absolute bottom-3 right-3">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-1.5 rounded-lg bg-black/75 backdrop-blur-md text-rose-300 text-xs font-semibold hover:bg-black border border-rose-500/30 transition-colors cursor-pointer"
                  >
                    Tắt camera
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Real-time Quality Meter Feedback */}
          {qualityFeedback && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Chất Lượng Ảnh Sinh Trắc (ISO/IEC 19794-5)</span>
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${qualityFeedback.passed
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                >
                  {qualityFeedback.passed ? 'PASSED (ĐẠT CHUẨN)' : 'FAILED (CHƯA ĐẠT)'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Sharpness gauge */}
                <div className="p-3 rounded-lg bg-white border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Độ sắc nét:</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {qualityFeedback.sharpness.toFixed(1)} / 100
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${qualityFeedback.sharpness >= 40 ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      style={{ width: `${Math.min(100, qualityFeedback.sharpness)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">Ngưỡng tối thiểu &ge; 40.0</span>
                </div>

                {/* Brightness gauge */}
                <div className="p-3 rounded-lg bg-white border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Độ sáng môi trường:</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {qualityFeedback.brightness.toFixed(1)} / 255
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${qualityFeedback.brightness >= 80 && qualityFeedback.brightness <= 200 ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      style={{ width: `${Math.min(100, (qualityFeedback.brightness / 255) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">Dải chuẩn 80 - 200</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Trigger */}
          <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              * Ảnh khuôn mặt được chuyển đổi thành vector embedding 512D và xóa ngay tức thì (Zero-photo retention).
            </span>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                disabled={isCapturing || !selectedStudent?.biometricConsent}
                onClick={() => enrollFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-emerald-600" />
                <span>Camera ĐT</span>
              </button>

              <button
                type="button"
                disabled={!isCameraActive || isCapturing || !selectedStudent?.biometricConsent}
                onClick={handleCaptureAngle}
                className="btn-emerald-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 transition-all cursor-pointer shadow-md"
              >
                {isCapturing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang trích xuất vector...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>Chụp & Lưu Góc {currentAngleIdx + 1}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <input
            type="file"
            accept="image/*"
            capture="user"
            ref={enrollFileInputRef}
            onChange={handleNativeEnrollCapture}
            className="hidden"
          />
        </div>
      </div>

      {/* Modal: Thỏa thuận Biometric Consent */}
      <Modal
        isOpen={isConsentModalOpen}
        onClose={() => setIsConsentModalOpen(false)}
        title="Thỏa thuận Quyền riêng tư Sinh trắc học (Consent)"
        titleIcon={<ShieldCheck className="w-5 h-5 text-emerald-600" />}
        subtitle="Tuân thủ tiêu chuẩn bảo vệ dữ liệu cá nhân Nghị định 13/2023/NĐ-CP"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsConsentModalOpen(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Từ chối
            </button>
            <button
              type="button"
              onClick={handleGrantConsent}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-2xs"
            >
              Tôi đồng thuận và Cam kết
            </button>
          </>
        }
      >
        <div className="space-y-3 leading-relaxed text-slate-700">
          <p>
            Bằng việc đồng ý tham gia hệ thống điểm danh nhận diện khuôn mặt của nhà trường, học viên hiểu và chấp thuận các điều khoản bảo mật sau:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>Không lưu ảnh gốc:</strong> Hệ thống chỉ trích xuất vector đặc trưng toán học 512 chiều từ khuôn mặt và lập tức xóa bỏ hình ảnh gốc.
            </li>
            <li>
              <strong>Mã hóa chuẩn cao cấp:</strong> Vector sinh trắc học được mã hóa bằng chuẩn AES-256 GCM trước khi ghi vào cơ sở dữ liệu.
            </li>
            <li>
              <strong>Quyền rút lại đồng thuận:</strong> Sinh viên có quyền yêu cầu vô hiệu hóa hoặc xóa vector nhận diện bất kỳ lúc nào tại phòng đào tạo.
            </li>
          </ul>
        </div>
      </Modal>
    </div>
  );
}
