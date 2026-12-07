'use client';

import { useState, useEffect, useMemo, ChangeEvent } from 'react';
import {
  FileSpreadsheet,
  Download,
  Users,
  Clock,
  Search,
  GraduationCap,
  RefreshCw,
  Send
} from 'lucide-react';
import { API_BASE_URL, getApiBaseUrl, getAuthHeaders } from '@/lib/api';
import { useToast } from '@/components/common/Toast';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchSessions } from '@/store/slices/sessionSlice';
import { fetchClassrooms } from '@/store/slices/classroomSlice';

export default function ReportsPage() {
  const { success, error } = useToast();
  const dispatch = useAppDispatch();

  const { items: sessions, loading: loadingSessions } = useAppSelector((state) => state.sessions);
  const { items: classes, loading: loadingClasses } = useAppSelector((state) => state.classrooms);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'sessions' | 'classes'>('sessions');
  const [sendingSessionId, setSendingSessionId] = useState<string | null>(null);

  const handleSendAlerts = async (sessionId: string) => {
    setSendingSessionId(sessionId);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/sessions/${sessionId}/send-alerts`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ sessionId }),
      });
      if (res.status === 401 || res.status === 403) {
        error('Yêu cầu đăng nhập', 'Vui lòng đăng nhập tài khoản Giảng viên/Admin để gửi cảnh báo.');
        return;
      }
      const data = await res.json();
      if (res.ok) {
        success('Đã gửi cảnh báo học vụ', data.message || `Đã gửi thông báo thành công.`);
      } else {
        error('Không thể gửi cảnh báo', data.message || 'Lỗi khi gửi email cảnh báo.');
      }
    } catch {
      error('Lỗi kết nối', 'Không thể kết nối đến máy chủ thông báo.');
    } finally {
      setSendingSessionId(null);
    }
  };

  const loading = loadingSessions || loadingClasses;

  useEffect(() => {
    dispatch(fetchSessions());
    dispatch(fetchClassrooms());
  }, [dispatch]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const q = searchQuery.toLowerCase();
      return (
        s.subjectName.toLowerCase().includes(q) ||
        s.classCode.toLowerCase().includes(q) ||
        s.subjectCode.toLowerCase().includes(q)
      );
    });
  }, [sessions, searchQuery]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        icon={<FileSpreadsheet className="w-5 h-5 text-emerald-600" />}
        iconBg="bg-emerald-50 border border-emerald-200/80"
        title="Báo cáo & Xuất Bảng Điểm danh Excel"
        tag="EXCEL EXPORTER"
        tagVariant="emerald"
        subtitle="Xuất bảng điểm danh theo ca học, tổng kết chuyên cần theo lớp (.xlsx) và gửi cảnh báo vắng học tự động"
        actions={
          <button
            type="button"
            onClick={() => {
              dispatch(fetchSessions());
              dispatch(fetchClassrooms());
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới dữ liệu</span>
          </button>
        }
      />

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Tổng số Ca học</span>
            <div className="text-xl font-bold font-mono text-slate-900 mt-0.5 tabular-nums">
              {sessions.length} phiên
            </div>
          </div>
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-card p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Lớp học phần Quản lý</span>
            <div className="text-xl font-bold font-mono text-slate-900 mt-0.5 tabular-nums">
              {classes.length} lớp
            </div>
          </div>
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-card p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Định dạng Xuất chuẩn</span>
            <div className="text-xl font-bold font-mono text-emerald-600 mt-0.5">
              Excel (.xlsx)
            </div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="surface-card p-5 space-y-4">
        {/* Navigation Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('sessions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${activeTab === 'sessions'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50'
                }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Điểm danh Theo Ca học ({sessions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('classes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${activeTab === 'classes'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50'
                }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Tổng kết Chuyên cần Theo Lớp ({classes.length})</span>
            </button>
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo môn học, mã lớp..."
              value={searchQuery}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Tab 1: Sessions Export Table */}
        {activeTab === 'sessions' && (
          <div>
            {filteredSessions.length === 0 ? (
              <EmptyState
                icon={<Clock className="w-8 h-8 text-slate-400" />}
                title="Không có ca học nào"
                description="Chưa có phiên điểm danh nào được ghi nhận hoặc không tìm thấy kết quả phù hợp."
              />
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Học phần / Môn học</th>
                      <th>Lớp</th>
                      <th>Ngày diễn ra</th>
                      <th>Khung giờ</th>
                      <th>Sĩ số Hiện diện</th>
                      <th>Tỷ lệ</th>
                      <th className="text-right">Tải file</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSessions.map((s) => {
                      const rate = s.totalStudents > 0 ? Math.round((s.totalPresent / s.totalStudents) * 100) : 0;
                      return (
                        <tr key={s.id}>
                          <td className="font-semibold text-slate-900">
                            <div>{s.subjectName}</div>
                            <div className="text-[11px] font-mono text-slate-400">{s.subjectCode}</div>
                          </td>
                          <td className="font-mono font-medium text-slate-700">{s.classCode}</td>
                          <td className="font-mono text-slate-600 text-xs">{s.sessionDate}</td>
                          <td className="font-mono text-slate-500 text-xs">
                            {s.startTime} - {s.endTime}
                          </td>
                          <td className="font-mono font-semibold tabular-nums text-slate-800">
                            {s.totalPresent} / {s.totalStudents} SV
                          </td>
                          <td>
                            <span className="font-mono text-xs font-bold tabular-nums text-emerald-600">
                              {rate}%
                            </span>
                          </td>
                          <td className="text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => handleSendAlerts(s.id)}
                                disabled={sendingSessionId === s.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 hover:shadow-2xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                title="Gửi cảnh báo vắng mặt tới sinh viên"
                              >
                                <Send className={`w-3.5 h-3.5 ${sendingSessionId === s.id ? 'animate-pulse' : ''}`} />
                                <span>{sendingSessionId === s.id ? 'Đang gửi...' : 'Cảnh báo vắng'}</span>
                              </button>
                              <a
                                href={`${API_BASE_URL || ''}/api/reports/sessions/${s.id}/export-excel`}
                                download
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 hover:shadow-2xs transition-all active:scale-95"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Xuất Excel</span>
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Classes Export Table */}
        {activeTab === 'classes' && (
          <div>
            {classes.length === 0 ? (
              <EmptyState
                icon={<Users className="w-8 h-8 text-slate-400" />}
                title="Chưa có danh mục lớp học"
                description="Vui lòng tạo lớp học tại trang Quản lý Lớp & Sinh viên trước."
              />
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã Lớp</th>
                      <th>Tên Lớp học phần</th>
                      <th>Tổng số Sinh viên</th>
                      <th>Phạm vi Báo cáo</th>
                      <th className="text-right">Tải file Bảng Tổng kết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classes.map((c) => (
                      <tr key={c.id}>
                        <td className="font-mono font-bold text-slate-900">{c.classCode}</td>
                        <td className="font-semibold text-slate-800">{c.className}</td>
                        <td className="font-mono tabular-nums text-slate-700">{c.studentCount} SV</td>
                        <td className="text-slate-500 text-xs">Toàn bộ các ca học trong học kỳ</td>
                        <td className="text-right">
                          <a
                            href={`${API_BASE_URL || ''}/api/reports/classes/${c.id}/export-excel`}
                            download
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:shadow-2xs transition-all active:scale-95"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Bảng Chuyên cần (.xlsx)</span>
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
