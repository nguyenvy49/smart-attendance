'use client';

import { useState, useEffect, useMemo, ChangeEvent, FormEvent } from 'react';
import {
  Users,
  Plus,
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  ShieldX,
  Building,
  Search,
  CheckCircle2,
  Download,
  Filter,
  Eye,
  RefreshCw,
  UserPlus,
  BookOpen
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';
import { useToast } from '@/components/common/Toast';
import { Modal } from '@/components/common/Modal';
import { Pagination } from '@/components/common/Pagination';
import { BiometricConsentBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import {
  Student,
  BiometricConsentFilter,
  CreateClassroomDto,
  CreateStudentDto,
  ConsentRequestDto,
  getErrorMessage
} from '@/types';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchClassrooms, createClassroom, setSelectedClassId } from '@/store/slices/classroomSlice';
import { fetchStudents, createStudent, updateStudentConsent } from '@/store/slices/studentSlice';

export default function ClassesPage() {
  const { success, error, info } = useToast();
  const dispatch = useAppDispatch();

  const { items: classes, selectedClassId } = useAppSelector((state) => state.classrooms);
  const { items: students, loading } = useAppSelector((state) => state.students);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [consentFilter, setConsentFilter] = useState<BiometricConsentFilter>('all');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Row Selection
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Modals
  const [isAddClassModalOpen, setIsAddClassModalOpen] = useState<boolean>(false);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<Student | null>(null);

  // Forms
  const [newClassCode, setNewClassCode] = useState<string>('');
  const [newClassName, setNewClassName] = useState<string>('');
  const [newAcademicYear, setNewAcademicYear] = useState<string>('2025-2026');
  const [newFaculty, setNewFaculty] = useState<string>('Khoa Công nghệ Thông tin');

  const [newStudentCode, setNewStudentCode] = useState<string>('');
  const [newFullName, setNewFullName] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPhone, setNewPhone] = useState<string>('');

  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState<boolean>(false);

  useEffect(() => {
    dispatch(fetchClassrooms());
  }, [dispatch]);

  useEffect(() => {
    if (!selectedClassId) return;
    dispatch(fetchStudents(selectedClassId));
    setSelectedStudentIds([]);
    setPage(1);
  }, [selectedClassId, dispatch]);

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  // Filtered & Paginated Students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesSearch =
        s.studentCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.email && s.email.toLowerCase().includes(searchQuery.toLowerCase()));

      let matchesConsent = true;
      if (consentFilter === 'active') {
        matchesConsent = s.biometricConsent && s.biometricActive;
      } else if (consentFilter === 'revoked') {
        matchesConsent = s.biometricConsent && !s.biometricActive;
      } else if (consentFilter === 'unregistered') {
        matchesConsent = !s.biometricConsent;
      }

      return matchesSearch && matchesConsent;
    });
  }, [students, searchQuery, consentFilter]);

  const paginatedStudents = useMemo(() => {
    const startIndex = (page - 1) * pageSize;
    return filteredStudents.slice(startIndex, startIndex + pageSize);
  }, [filteredStudents, page, pageSize]);

  // Selection handlers
  const handleSelectAll = (checked: boolean): void => {
    if (checked) {
      setSelectedStudentIds(paginatedStudents.map((s) => s.id));
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleSelectRow = (id: string, checked: boolean): void => {
    if (checked) {
      setSelectedStudentIds((prev) => [...prev, id]);
    } else {
      setSelectedStudentIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleCreateClass = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!newClassCode.trim() || !newClassName.trim()) {
      error('Vui lòng nhập đầy đủ thông tin mã lớp và tên lớp');
      return;
    }

    const payload: CreateClassroomDto = {
      classCode: newClassCode,
      className: newClassName,
      academicYear: newAcademicYear,
      faculty: newFaculty,
    };

    try {
      const resultAction = await dispatch(createClassroom(payload));
      if (createClassroom.fulfilled.match(resultAction)) {
        success('Tạo lớp học thành công', `Lớp ${newClassCode} đã được thêm vào hệ thống.`);
        setIsAddClassModalOpen(false);
        setNewClassCode('');
        setNewClassName('');
      } else {
        error('Không thể tạo lớp học', resultAction.payload || 'Lỗi thêm lớp');
      }
    } catch {
      error('Không thể tạo lớp học', 'Đã có lỗi xảy ra');
    }
  };

  const handleCreateStudent = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!newStudentCode.trim() || !newFullName.trim()) {
      error('Vui lòng nhập mã sinh viên và họ tên');
      return;
    }

    const payload: CreateStudentDto = {
      studentCode: newStudentCode,
      fullName: newFullName,
      email: newEmail,
      phone: newPhone,
      classroomId: selectedClassId,
    };

    try {
      const resultAction = await dispatch(createStudent(payload));
      if (createStudent.fulfilled.match(resultAction)) {
        success('Thêm sinh viên thành công', `Sinh viên ${newFullName} (${newStudentCode}) đã được ghi danh.`);
        setIsAddStudentModalOpen(false);
        setNewStudentCode('');
        setNewFullName('');
        setNewEmail('');
        setNewPhone('');
      } else {
        error('Không thể thêm sinh viên', resultAction.payload || 'Lỗi ghi danh');
      }
    } catch {
      error('Không thể thêm sinh viên', 'Đã có lỗi xảy ra');
    }
  };

  const handleToggleConsent = async (student: Student): Promise<void> => {
    const nextConsent = !student.biometricActive;
    const payload: ConsentRequestDto = {
      studentId: student.id,
      grantConsent: student.biometricConsent ? nextConsent : true,
    };

    try {
      const resultAction = await dispatch(updateStudentConsent(payload));
      if (updateStudentConsent.fulfilled.match(resultAction)) {
        success(
          nextConsent ? 'Đã kích hoạt quyền sinh trắc' : 'Đã rút quyền Consent',
          `Cập nhật quyền thành công cho sinh viên ${student.fullName}.`
        );
        if (selectedStudentDetail && selectedStudentDetail.id === student.id) {
          setSelectedStudentDetail({ ...selectedStudentDetail, biometricActive: nextConsent });
        }
      } else {
        error('Lỗi khi cập nhật consent', resultAction.payload || 'Lỗi cập nhật');
      }
    } catch {
      error('Lỗi khi cập nhật consent', 'Đã có lỗi xảy ra');
    }
  };

  const handleImportExcel = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!importFile || !selectedClassId) {
      error('Vui lòng chọn file Excel để import.');
      return;
    }

    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);

      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/api/reports/classes/${selectedClassId}/import-students`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(errData.message || 'Lỗi khi upload file');
      }

      const resData = (await res.json()) as { message?: string; count?: number };
      success('Import Excel thành công', resData.message || 'Đã nhập danh sách sinh viên.');
      setIsImportModalOpen(false);
      setImportFile(null);
      dispatch(fetchStudents(selectedClassId));
    } catch (err: unknown) {
      error('Lỗi import Excel', getErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        icon={<Users className="w-5 h-5 text-indigo-600" />}
        iconBg="bg-indigo-50 border border-indigo-200"
        title="Quản lý Danh mục Lớp & Sinh viên (M2 • M9)"
        tag="ACADEMIC ROSTER"
        tagVariant="indigo"
        subtitle="Quản lý thông tin học viên, quyền riêng tư sinh trắc học và đồng bộ hồ sơ đào tạo qua Redux Store"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddClassModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-2xs transition-colors"
            >
              <Building className="w-3.5 h-3.5 text-slate-500" />
              <span>Thêm Lớp học</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddStudentModalOpen(true)}
              disabled={!selectedClassId}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs transition-colors disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Sinh viên</span>
            </button>
          </div>
        }
      />

      {/* Main Grid: Left Class List, Right Student Table */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Column: Classroom List */}
        <div className="lg:col-span-1 surface-card p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-slate-400" />
              <span>Danh mục Lớp</span>
            </h3>
            <span className="text-[11px] font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
              {classes.length} Lớp
            </span>
          </div>

          <div className="space-y-1 max-h-[600px] overflow-y-auto">
            {classes.length === 0 ? (
              <p className="text-xs text-slate-400 p-4 text-center">Chưa có lớp nào.</p>
            ) : (
              classes.map((cls) => {
                const isSelected = cls.id === selectedClassId;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => dispatch(setSelectedClassId(cls.id))}
                    className={`w-full text-left p-2.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 border ${isSelected
                        ? 'bg-blue-50/80 border-blue-200 font-semibold text-blue-900 shadow-2xs'
                        : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                      }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900">{cls.classCode}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {cls.className}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${isSelected
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-600'
                        }`}
                    >
                      {cls.studentCount} SV
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Students Table & CRM Toolbar */}
        <div className="lg:col-span-3 surface-card p-5 space-y-4">
          {/* Top Bar for Selected Class */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {selectedClass ? `${selectedClass.className} (${selectedClass.classCode})` : 'Chọn lớp học'}
                </h2>
                {selectedClass && (
                  <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {selectedClass.academicYear}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Khoa Công nghệ Thông tin • {filteredStudents.length} sinh viên hiển thị
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                disabled={!selectedClassId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5 text-slate-600" />
                <span>Import Excel</span>
              </button>

              <a
                href={`${API_BASE_URL || ''}/api/reports/classes/${selectedClassId}/export-excel`}
                download
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors ${!selectedClassId ? 'pointer-events-none opacity-50' : ''
                  }`}
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Xuất Chuyên cần</span>
              </a>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm mã SV, họ tên hoặc email..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[11px] text-slate-500">Lọc Sinh trắc:</span>
              <select
                aria-label="Lọc trạng thái Sinh trắc"
                value={consentFilter}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setConsentFilter(e.target.value as BiometricConsentFilter);
                  setPage(1);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-hidden focus:border-blue-500"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Đã đăng ký (Active)</option>
                <option value="revoked">Đã rút quyền (Revoked)</option>
                <option value="unregistered">Chưa cấp Consent</option>
              </select>
            </div>
          </div>

          {/* Batch Actions Bar (when rows are selected) */}
          {selectedStudentIds.length > 0 && (
            <div className="flex items-center justify-between p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>Đã chọn {selectedStudentIds.length} sinh viên</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    info('Chức năng đang xử lý', `Xuất báo cáo cho ${selectedStudentIds.length} học viên.`);
                  }}
                  className="px-2.5 py-1 rounded bg-white border border-blue-300 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                >
                  Xuất danh sách đã chọn
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds([])}
                  className="text-xs text-blue-600 hover:underline px-2 py-1"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {/* Data Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-10 text-center">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả sinh viên trang này"
                        checked={
                          paginatedStudents.length > 0 &&
                          paginatedStudents.every((s) => selectedStudentIds.includes(s.id))
                        }
                        onChange={(e: ChangeEvent<HTMLInputElement>) => handleSelectAll(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                    </th>
                    <th>Mã SV</th>
                    <th>Họ và Tên</th>
                    <th>Email / Điện thoại</th>
                    <th>Trạng thái Sinh trắc</th>
                    <th>Góc 3D</th>
                    <th className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-400" />
                        Đang đồng bộ dữ liệu qua Redux...
                      </td>
                    </tr>
                  ) : paginatedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12">
                        <EmptyState
                          title="Không tìm thấy sinh viên"
                          description="Không có bản ghi nào phù hợp với điều kiện tìm kiếm hoặc lớp này chưa có sinh viên."
                          action={
                            <button
                              type="button"
                              onClick={() => setIsAddStudentModalOpen(true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Thêm sinh viên đầu tiên</span>
                            </button>
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    paginatedStudents.map((s) => {
                      const isSelected = selectedStudentIds.includes(s.id);
                      return (
                        <tr
                          key={s.id}
                          className={isSelected ? 'bg-blue-50/40' : undefined}
                        >
                          <td className="text-center">
                            <input
                              type="checkbox"
                              aria-label={`Chọn sinh viên ${s.fullName}`}
                              checked={isSelected}
                              onChange={(e: ChangeEvent<HTMLInputElement>) => handleSelectRow(s.id, e.target.checked)}
                              className="rounded border-slate-300 text-blue-600"
                            />
                          </td>
                          <td className="font-mono font-semibold text-slate-900">
                            {s.studentCode}
                          </td>
                          <td className="font-semibold text-slate-800">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300/80 text-slate-700 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                                {s.fullName.split(' ').map((n) => n[0]).filter(Boolean).slice(-2).join('').toUpperCase()}
                              </div>
                              <span className="text-slate-900 font-medium">{s.fullName}</span>
                            </div>
                          </td>
                          <td className="text-slate-500">
                            <div>{s.email || '—'}</div>
                            <div className="text-[11px] font-mono text-slate-400">{s.phone || ''}</div>
                          </td>
                          <td>
                            <BiometricConsentBadge
                              hasConsent={s.biometricConsent}
                              isActive={s.biometricActive}
                              count={s.enrolledAnglesCount}
                            />
                          </td>
                          <td>
                            <span className="font-mono text-xs font-semibold text-slate-700">
                              {s.enrolledAnglesCount} / 5
                            </span>
                          </td>
                          <td className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedStudentDetail(s)}
                                title="Xem chi tiết"
                                className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleConsent(s)}
                                title={s.biometricActive ? 'Rút quyền Consent' : 'Kích hoạt lại Consent'}
                                className={`p-1 rounded transition-colors ${s.biometricActive
                                    ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                                  }`}
                              >
                                {s.biometricActive ? (
                                  <ShieldX className="w-4 h-4" />
                                ) : (
                                  <ShieldCheck className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredStudents.length > 0 && (
              <div className="px-4 border-t border-slate-100">
                <Pagination
                  page={page}
                  limit={pageSize}
                  total={filteredStudents.length}
                  onPageChange={(p: number) => setPage(p)}
                  onLimitChange={(lim: number) => {
                    setPageSize(lim);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Thêm Lớp học */}
      <Modal
        isOpen={isAddClassModalOpen}
        onClose={() => setIsAddClassModalOpen(false)}
        title="Thêm Lớp học Mới"
        titleIcon={<Building className="w-5 h-5 text-indigo-600" />}
        subtitle="Khởi tạo mã lớp học phần mới cho học kỳ hiện tại"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAddClassModalOpen(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="add-class-form"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs"
            >
              Lưu Lớp học
            </button>
          </>
        }
      >
        <form id="add-class-form" onSubmit={handleCreateClass} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mã Lớp học *
            </label>
            <input
              type="text"
              required
              placeholder="VD: 21DTH01"
              value={newClassCode}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setNewClassCode(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tên Lớp / Học phần *
            </label>
            <input
              type="text"
              required
              placeholder="VD: Công nghệ Phần mềm K21 - Lớp 01"
              value={newClassName}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setNewClassName(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Niên khóa
              </label>
              <input
                type="text"
                value={newAcademicYear}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewAcademicYear(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Khoa quản lý
              </label>
              <input
                type="text"
                value={newFaculty}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewFaculty(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal: Thêm Sinh viên */}
      <Modal
        isOpen={isAddStudentModalOpen}
        onClose={() => setIsAddStudentModalOpen(false)}
        title="Thêm Sinh viên Ghi danh"
        titleIcon={<UserPlus className="w-5 h-5 text-blue-600" />}
        subtitle={`Ghi danh học viên vào lớp ${selectedClass?.classCode || ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAddStudentModalOpen(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="add-student-form"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-2xs"
            >
              Thêm Sinh viên
            </button>
          </>
        }
      >
        <form id="add-student-form" onSubmit={handleCreateStudent} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mã Sinh viên *
              </label>
              <input
                type="text"
                required
                placeholder="VD: 21110123"
                value={newStudentCode}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewStudentCode(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và Tên *
              </label>
              <input
                type="text"
                required
                placeholder="VD: Trần Văn Bình"
                value={newFullName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewFullName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Địa chỉ Email
            </label>
            <input
              type="email"
              placeholder="VD: tranvanbinh@uni.edu.vn"
              value={newEmail}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setNewEmail(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Số điện thoại
            </label>
            <input
              type="tel"
              placeholder="VD: 0912345678"
              value={newPhone}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setNewPhone(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500 focus:bg-white font-mono"
            />
          </div>
        </form>
      </Modal>

      {/* Modal: Import Excel */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Nhập Danh sách Sinh viên từ Excel"
        titleIcon={<FileSpreadsheet className="w-5 h-5 text-emerald-600" />}
        subtitle={`Đồng bộ hồ sơ sinh viên vào lớp ${selectedClass?.classCode || ''}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              form="import-excel-form"
              disabled={!importFile || importing}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-2xs disabled:opacity-50"
            >
              {importing ? 'Đang nhập file...' : 'Tiến hành Import'}
            </button>
          </>
        }
      >
        <form id="import-excel-form" onSubmit={handleImportExcel} className="space-y-4">
          <div className="p-4 border-2 border-dashed border-slate-200 rounded-xl text-center bg-slate-50 hover:bg-slate-100/50 transition-colors">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">
              Kéo thả hoặc nhấp để chọn file Excel (.xlsx, .xls)
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Các cột bắt buộc: Mã SV, Họ và Tên, Email, Điện thoại
            </p>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e: ChangeEvent<HTMLInputElement>) => setImportFile(e.target.files?.[0] || null)}
              className="mt-3 text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>
          {importFile && (
            <div className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Đã chọn: <strong>{importFile.name}</strong> ({(importFile.size / 1024).toFixed(1)} KB)</span>
            </div>
          )}
        </form>
      </Modal>

      {/* Modal: Xem Chi tiết Sinh viên */}
      {selectedStudentDetail && (
        <Modal
          isOpen={!!selectedStudentDetail}
          onClose={() => setSelectedStudentDetail(null)}
          title={`Hồ sơ Sinh viên: ${selectedStudentDetail.fullName}`}
          titleIcon={<Users className="w-5 h-5 text-indigo-600" />}
          subtitle={`Mã số: ${selectedStudentDetail.studentCode}`}
          footer={
            <button
              type="button"
              onClick={() => setSelectedStudentDetail(null)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800"
            >
              Đóng
            </button>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500">Mã sinh viên:</span>
                <p className="font-mono font-bold text-slate-800">{selectedStudentDetail.studentCode}</p>
              </div>
              <div>
                <span className="text-slate-500">Lớp học phần:</span>
                <p className="font-bold text-slate-800">{selectedStudentDetail.classCode}</p>
              </div>
              <div>
                <span className="text-slate-500">Email:</span>
                <p className="text-slate-800">{selectedStudentDetail.email || 'Chưa cập nhật'}</p>
              </div>
              <div>
                <span className="text-slate-500">Số điện thoại:</span>
                <p className="font-mono text-slate-800">{selectedStudentDetail.phone || 'Chưa cập nhật'}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Quyền riêng tư Sinh trắc (Consent)</span>
                <BiometricConsentBadge
                  hasConsent={selectedStudentDetail.biometricConsent}
                  isActive={selectedStudentDetail.biometricActive}
                  count={selectedStudentDetail.enrolledAnglesCount}
                />
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {selectedStudentDetail.biometricConsent && selectedStudentDetail.biometricActive
                  ? 'Sinh viên đã đồng thuận lưu trữ vector đặc trưng khuôn mặt (AES-256 GCM) và đang hoạt động trên hệ thống điểm danh.'
                  : 'Sinh viên chưa kích hoạt quyền hoặc đã rút lại đồng thuận xử lý sinh trắc học theo chuẩn bảo mật quyền riêng tư.'}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleToggleConsent(selectedStudentDetail)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border ${selectedStudentDetail.biometricActive
                      ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    }`}
                >
                  {selectedStudentDetail.biometricActive ? 'Rút quyền Consent' : 'Kích hoạt Consent'}
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
