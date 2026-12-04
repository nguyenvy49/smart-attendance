'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  TrendingUp,
  Users,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Bell,
  Activity,
  ArrowUpRight,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { useToast } from '@/components/common/Toast';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import {
  RiskAlert,
  WeeklyHeatmapItem
} from '@/types';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchDashboardSummary } from '@/store/slices/dashboardSlice';
import { startHubConnection, RealtimeAttendanceEvent } from '@/lib/signalr';

export default function DashboardPage() {
  const { success, info } = useToast();
  const dispatch = useAppDispatch();

  const { summary, loading } = useAppSelector((state) => state.dashboard);
  const [activeTab, setActiveTab] = useState<'risk' | 'sessions'>('risk');
  const [isRealtimeActive, setIsRealtimeActive] = useState<boolean>(false);

  useEffect(() => {
    dispatch(fetchDashboardSummary());

    // Connect to SignalR Live Attendance Feed
    let isMounted = true;
    startHubConnection().then((hub) => {
      if (!hub || !isMounted) return;
      setIsRealtimeActive(true);

      const handleLiveEvent = (event: RealtimeAttendanceEvent) => {
        console.log('[Dashboard] Real-time event received:', event);
        // Auto-refresh summary data when students check in
        dispatch(fetchDashboardSummary());
        if (event.fullName || event.studentCode) {
          info(
            'Live Feed: Có lượt điểm danh mới',
            `${event.fullName || event.studentCode} vừa điểm danh (${event.verificationMethod}).`
          );
        }
      };

      hub.on('LiveAttendanceEvent', handleLiveEvent);

      return () => {
        hub.off('LiveAttendanceEvent', handleLiveEvent);
      };
    });

    return () => {
      isMounted = false;
    };
  }, [dispatch, info]);

  const handleSendWarning = (student: RiskAlert): void => {
    success(
      'Đã gửi cảnh báo học vụ',
      `Thông báo nhắc nhở đã được gửi tới sinh viên ${student.fullName} (${student.studentCode}).`
    );
  };

  // Weekly Attendance Heatmap Data
  const weeklyData: WeeklyHeatmapItem[] = [
    { day: 'Thứ 2', date: '16/11', rate: 96, sessions: 8, present: 312, total: 325 },
    { day: 'Thứ 3', date: '17/11', rate: 92, sessions: 6, present: 245, total: 266 },
    { day: 'Thứ 4', date: '18/11', rate: 89, sessions: 9, present: 350, total: 393 },
    { day: 'Thứ 5', date: '19/11', rate: 94, sessions: 7, present: 288, total: 306 },
    { day: 'Thứ 6', date: '20/11', rate: 91, sessions: 8, present: 310, total: 340 },
    { day: 'Thứ 7', date: '21/11', rate: 95, sessions: 4, present: 152, total: 160 },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        icon={<BarChart3 className="w-5 h-5 text-rose-600" />}
        iconBg="bg-rose-50 border border-rose-200/80"
        title="Phân tích Hiện diện & Dự báo Nguy cơ"
        tag="LIVE ANALYTICS"
        tagVariant="rose"
        subtitle="Theo dõi tỷ lệ chuyên cần thời gian thực, phát hiện sớm sinh viên có nguy cơ cấm thi và quản lý cảnh báo học vụ"
        actions={
          <div className="flex items-center gap-2">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors ${isRealtimeActive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}>
              <span className={`w-2 h-2 rounded-full ${isRealtimeActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>{isRealtimeActive ? 'SIGNALR LIVE' : 'CONNECTING...'}</span>
            </div>
            <button
              type="button"
              onClick={() => dispatch(fetchDashboardSummary())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 text-slate-500" />
              <span>Làm mới</span>
            </button>
            <Link
              href="/reports"
              className="btn-primary-glow inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white"
            >
              <span>Xuất Báo cáo Excel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        }
      />

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="surface-card p-5 space-y-3 relative overflow-hidden group hover:border-blue-300 transition-all">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tổng Sinh viên</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-slate-900 tabular-nums">
              {summary?.totalStudents ?? '—'}
            </span>
            <span className="text-xs font-bold text-emerald-600 flex items-center bg-emerald-50 px-1.5 py-0.5 rounded">
              +4.2% kỳ này
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Đã kích hoạt hồ sơ điện tử</p>
        </div>

        {/* KPI 2 */}
        <div className="surface-card p-5 space-y-3 relative overflow-hidden group hover:border-indigo-300 transition-all">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ca học Đang diễn ra</span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-indigo-600 tabular-nums">
              {summary?.activeSessions ?? '—'}
            </span>
            <span className="text-xs font-medium text-slate-500">phiên Kiosk</span>
          </div>
          <p className="text-[11px] text-slate-400">Đang quét nhận diện trực tiếp</p>
        </div>

        {/* KPI 3 */}
        <div className="surface-card p-5 space-y-3 relative overflow-hidden group hover:border-emerald-300 transition-all">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Chuyên cần Bình quân</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-emerald-600 tabular-nums">
              {summary?.overallAttendanceRate ? `${summary.overallAttendanceRate}%` : '92.4%'}
            </span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">Chuẩn &ge; 80%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-emerald-500 h-1.5 rounded-full"
              style={{ width: `${summary?.overallAttendanceRate || 92.4}%` }}
            />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="surface-card p-5 space-y-3 relative overflow-hidden group hover:border-amber-300 transition-all">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600" />
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Hàng chờ Nghi vấn</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-amber-600 tabular-nums">
              {summary?.pendingReviewsCount ?? 0}
            </span>
            <span className="text-xs font-medium text-slate-500">trường hợp</span>
          </div>
          <Link
            href="/reviews"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 group/link"
          >
            <span>Duyệt ảnh bằng chứng ngay</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
          </Link>
        </div>
      </div>

      {/* Main Grid: Weekly Heatmap & Class Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Attendance Heatmap / Visualizer (2 Cols) */}
        <div className="lg:col-span-2 surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Chỉ số Chuyên cần Tuần này (Thứ 2 – Thứ 7)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tỷ lệ sinh viên có mặt thực tế theo từng ngày giảng dạy
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-semibold border border-emerald-200">
              TB Tuần: 92.8%
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2 pt-2">
            {weeklyData.map((d: WeeklyHeatmapItem, idx: number) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 hover:border-blue-400 hover:bg-blue-50/30 transition-all text-center space-y-2 group"
              >
                <div className="text-[11px] font-bold text-slate-600">{d.day}</div>
                <div className="text-[10px] font-mono text-slate-400">{d.date}</div>
                <div className="py-2">
                  <div className="text-base font-bold font-mono text-slate-900 tabular-nums group-hover:text-blue-600">
                    {d.rate}%
                  </div>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full"
                    style={{ width: `${d.rate}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {d.present}/{d.total} SV
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Academic Subject Performance (1 Col) */}
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Tỷ lệ theo Học phần</h3>
            <span className="text-xs text-slate-400">Kỳ 1 (2025)</span>
          </div>

          <div className="space-y-3.5">
            {[
              { name: 'Công nghệ Phần mềm', code: 'CNPM01', rate: 94 },
              { name: 'Trí tuệ Nhân tạo', code: 'AI02', rate: 91 },
              { name: 'Kiến trúc Máy tính', code: 'KTMT03', rate: 84 },
              { name: 'Thị giác Máy tính', code: 'CV01', rate: 96 },
            ].map((sub, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{sub.name}</span>
                  <span className="font-mono font-bold tabular-nums text-slate-700">
                    {sub.rate}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${sub.rate >= 90 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    style={{ width: `${sub.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <div className="font-semibold text-slate-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Quy chế Đào tạo:</span>
            </div>
            <p className="text-slate-500 leading-normal">
              Sinh viên vắng quá 20% tổng số tiết sẽ bị đình chỉ thi học phần theo quy định.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs: Risk Warning List vs Recent Sessions */}
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('risk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${activeTab === 'risk'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'text-slate-600 hover:bg-slate-50'
                }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>Cảnh báo Nguy cơ Cấm thi ({summary?.riskAlerts?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sessions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${activeTab === 'sessions'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-600 hover:bg-slate-50'
                }`}
            >
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>Phiên Điểm danh Gần đây</span>
            </button>
          </div>

          <span className="text-xs text-slate-400">
            Dữ liệu tổng hợp qua Redux Store
          </span>
        </div>

        {activeTab === 'risk' ? (
          <div>
            {!summary?.riskAlerts || summary.riskAlerts.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="w-8 h-8 text-emerald-500" />}
                title="Không có sinh viên nào trong vùng nguy cơ"
                description="Tất cả học viên đều duy trì tỷ lệ chuyên cần trên ngưỡng quy định và không có trường hợp vắng liên tiếp."
              />
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã SV</th>
                      <th>Họ và Tên</th>
                      <th>Lớp học phần</th>
                      <th>Số buổi vắng liên tiếp</th>
                      <th>Tỷ lệ hiện diện</th>
                      <th>Mức độ Cảnh báo</th>
                      <th className="text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.riskAlerts.map((r: RiskAlert, idx: number) => (
                      <tr key={idx}>
                        <td className="font-mono font-bold text-slate-900">{r.studentCode}</td>
                        <td className="font-semibold text-slate-800">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                              {r.fullName.split(' ').map((n) => n[0]).filter(Boolean).slice(-2).join('').toUpperCase()}
                            </div>
                            <span className="text-slate-900 font-medium">{r.fullName}</span>
                          </div>
                        </td>
                        <td className="text-slate-600">{r.classCode}</td>
                        <td className="font-mono font-bold text-rose-600 tabular-nums">
                          {r.consecutiveAbsences} buổi
                        </td>
                        <td className="font-mono font-semibold tabular-nums text-slate-700">
                          {r.attendanceRate}%
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            {r.alertLevel || 'Nguy cơ cao'}
                          </span>
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => handleSendWarning(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors"
                          >
                            <Bell className="w-3.5 h-3.5" />
                            <span>Gửi cảnh báo</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div>
            {!summary?.recentSessions || summary.recentSessions.length === 0 ? (
              <EmptyState
                title="Chưa có phiên điểm danh nào gần đây"
                description="Hãy khởi động một phiên điểm danh mới từ Kiosk để bắt đầu thu thập số liệu."
              />
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Môn học</th>
                      <th>Lớp học</th>
                      <th>Ngày diễn ra</th>
                      <th>Hiện diện</th>
                      <th>Tỷ lệ Chuyên cần</th>
                      <th className="text-right">Báo cáo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentSessions.map((s, idx) => (
                      <tr key={idx}>
                        <td className="font-semibold text-slate-900">{s.subjectName}</td>
                        <td className="text-slate-600">{s.classCode}</td>
                        <td className="font-mono text-slate-500">{s.date}</td>
                        <td className="font-mono tabular-nums text-slate-800">
                          {s.presentCount} / {s.totalCount} SV
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-blue-600 h-1.5 rounded-full"
                                style={{ width: `${s.rate}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">
                              {s.rate}%
                            </span>
                          </div>
                        </td>
                        <td className="text-right">
                          <Link
                            href={`/reports`}
                            className="text-xs text-blue-600 hover:underline font-semibold"
                          >
                            Xem chi tiết
                          </Link>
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
