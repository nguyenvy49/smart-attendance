'use client';

import { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Check,
  X,
  RefreshCw,
  Eye,
  ShieldCheck,
  Maximize2,
  CheckCheck
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';
import { useToast } from '@/components/common/Toast';
import { PageHeader } from '@/components/common/PageHeader';
import { Modal } from '@/components/common/Modal';
import { EmptyState } from '@/components/common/EmptyState';
import { EntityId } from '@/types';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchReviews, approveReview, rejectReview } from '@/store/slices/reviewSlice';

export default function ReviewsPage() {
  const { success, error, info } = useToast();
  const dispatch = useAppDispatch();

  const { items: reviews, loading, processingId } = useAppSelector((state) => state.reviews);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchReviews());
  }, [dispatch]);

  const handleApprove = async (recordId: EntityId, studentName: string): Promise<void> => {
    try {
      const resultAction = await dispatch(approveReview(recordId));
      if (approveReview.fulfilled.match(resultAction)) {
        success('Đã duyệt hiện diện', `Xác nhận hiện diện thành công cho sinh viên ${studentName}.`);
      } else {
        error('Lỗi khi duyệt hiện diện', resultAction.payload || 'Không thể thực hiện duyệt');
      }
    } catch {
      error('Lỗi khi duyệt hiện diện', 'Đã có lỗi xảy ra');
    }
  };

  const handleReject = async (recordId: EntityId, studentName: string): Promise<void> => {
    const reason = prompt('Nhập lý do từ chối hiện diện:', 'Nghi vấn giả mạo hoặc không khớp danh tính');
    if (reason === null) return;

    try {
      const resultAction = await dispatch(rejectReview({ recordId, reason }));
      if (rejectReview.fulfilled.match(resultAction)) {
        info('Đã từ chối hiện diện', `Ghi nhận từ chối cho ${studentName}. Lý do: ${reason}`);
      } else {
        error('Lỗi khi từ chối hiện diện', resultAction.payload || 'Không thể từ chối');
      }
    } catch {
      error('Lỗi khi từ chối hiện diện', 'Đã có lỗi xảy ra');
    }
  };

  const handleBatchApproveHighConfidence = async (): Promise<void> => {
    const highConf = reviews.filter((r) => r.similarityScore >= 0.7 && r.livenessScore >= 0.7);
    if (highConf.length === 0) {
      info('Không có trường hợp phù hợp', 'Không có ca nào đạt độ tin cậy >= 70% để duyệt tự động.');
      return;
    }

    if (!confirm(`Bạn có chắc muốn duyệt tự động ${highConf.length} trường hợp có độ tin cậy >= 70%?`)) {
      return;
    }

    try {
      for (const item of highConf) {
        await dispatch(approveReview(item.recordId));
      }
      success('Duyệt hàng loạt thành công', `Đã xác nhận hiện diện cho ${highConf.length} sinh viên.`);
    } catch {
      error('Lỗi duyệt hàng loạt', 'Không thể duyệt tất cả trường hợp');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        icon={<ShieldAlert className="w-5 h-5 text-amber-600" />}
        iconBg="bg-amber-50 border border-amber-200"
        title="Hàng chờ Duyệt Nghi vấn Hiện diện (M7)"
        tag="BORDERLINE AUDIT"
        tagVariant="amber"
        subtitle="Đối chiếu ảnh bằng chứng lúc quét và vector gốc cho các trường hợp độ tương đồng biên hoặc cảnh báo liveness"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch(fetchReviews())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-2xs transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới ({reviews.length})</span>
            </button>

            {reviews.length > 0 && (
              <button
                type="button"
                onClick={handleBatchApproveHighConfidence}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors shadow-2xs"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Duyệt nhanh ca $\ge 70\%$</span>
              </button>
            )}
          </div>
        }
      />

      {/* Main Review List */}
      {loading ? (
        <div className="surface-card p-12 text-center text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
          <p className="text-xs">Đang kiểm tra hàng chờ nghi vấn qua Redux store...</p>
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-8 h-8 text-emerald-500" />}
          title="Hàng chờ trống — Không có trường hợp nghi vấn"
          description="Tất cả các ca điểm danh đều đạt độ tin cậy cao trên ngưỡng T = 0.75 hoặc đã được xử lý xong."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reviews.map((rev) => {
            const isProcessing = processingId === rev.recordId;
            const simPercent = Math.round(rev.similarityScore * 100);
            const livePercent = Math.round(rev.livenessScore * 100);

            return (
              <div
                key={rev.recordId}
                className="surface-card p-5 space-y-4 flex flex-col justify-between hover:border-blue-300 hover:shadow-md transition-all group"
              >
                {/* Header of Card */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-50 to-orange-100 border border-amber-200 text-amber-800 font-mono font-bold flex items-center justify-center text-xs shadow-2xs">
                      {rev.fullName.split(' ').map((n) => n[0]).filter(Boolean).slice(-2).join('').toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                        {rev.fullName}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono mt-0.5">
                        <span className="font-bold text-slate-700">{rev.studentCode}</span>
                        <span>•</span>
                        <span className="text-slate-500">{rev.classCode}</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2.5 py-1 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Cần duyệt
                  </span>
                </div>

                {/* Evidence Image Preview */}
                <div className="relative rounded-lg overflow-hidden bg-slate-950 aspect-4/3 flex items-center justify-center border border-slate-800 shadow-inner group/img">
                  {rev.evidenceImagePath ? (
                    <img
                      src={`${API_BASE_URL || ''}${rev.evidenceImagePath}`}
                      alt="Ảnh bằng chứng"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                    />
                  ) : (
                    <div className="text-center p-4 text-slate-400">
                      <Eye className="w-8 h-8 mx-auto mb-1 text-slate-500 opacity-60" />
                      <span className="text-[11px]">Ảnh bằng chứng cắt tự động</span>
                    </div>
                  )}

                  {rev.evidenceImagePath && (
                    <button
                      type="button"
                      onClick={() => setSelectedImage(`${API_BASE_URL || ''}${rev.evidenceImagePath}`)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/90 transition-all backdrop-blur-md cursor-pointer"
                      title="Phóng to ảnh"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="absolute bottom-2 inset-x-2 flex items-center justify-between text-[10px] font-mono bg-black/75 text-slate-200 px-2.5 py-1 rounded-md backdrop-blur-md border border-white/10">
                    <span>{rev.timestamp ? new Date(rev.timestamp).toLocaleTimeString('vi-VN') : 'Vừa ghi nhận'}</span>
                    <span className="text-emerald-400 font-bold">CROP 112×112</span>
                  </div>
                </div>

                {/* Metric Telemetry Gauges */}
                <div className="space-y-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/90 text-xs">
                  {/* Similarity Gauge */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[11px] font-medium">Độ tương đồng khuôn mặt:</span>
                      <span className={`font-mono font-bold tabular-nums ${simPercent >= 70 ? 'text-emerald-600' : 'text-amber-600'
                        }`}>
                        {simPercent}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${simPercent >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        style={{ width: `${simPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Liveness Gauge */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[11px] font-medium">Anti-spoofing (Liveness):</span>
                      <span className={`font-mono font-bold tabular-nums ${livePercent >= 70 ? 'text-emerald-600' : 'text-rose-600'
                        }`}>
                        {livePercent}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${livePercent >= 70 ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        style={{ width: `${livePercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleReject(rev.recordId, rev.fullName)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-all disabled:opacity-50 cursor-pointer active:scale-95"
                  >
                    <X className="w-4 h-4" />
                    <span>Từ chối</span>
                  </button>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleApprove(rev.recordId, rev.fullName)}
                    className="btn-emerald-glow flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white shadow-sm transition-all disabled:opacity-50 cursor-pointer active:scale-95"
                  >
                    <Check className="w-4 h-4" />
                    <span>Xác nhận</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Image Zoom Modal */}
      {selectedImage && (
        <Modal
          isOpen={!!selectedImage}
          onClose={() => setSelectedImage(null)}
          title="Kiểm tra Ảnh Bằng chứng Gốc"
          subtitle="Hình ảnh ghi nhận từ Camera Kiosk tại thời điểm điểm danh"
          footer={
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800"
            >
              Đóng xem ảnh
            </button>
          }
        >
          <div className="flex items-center justify-center p-2 bg-slate-950 rounded-xl overflow-hidden">
            <img
              src={selectedImage}
              alt="Ảnh phóng to"
              className="max-h-[60vh] object-contain rounded-lg"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
