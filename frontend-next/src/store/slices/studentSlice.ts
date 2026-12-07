import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Student, CreateStudentDto, ConsentRequestDto, getErrorMessage } from '@/types';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';

interface StudentState {
  items: Student[];
  loading: boolean;
  error: string | null;
}

const initialState: StudentState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchStudents = createAsyncThunk<Student[], string | undefined, { rejectValue: string }>(
  'students/fetchStudents',
  async (classroomId, { rejectWithValue }) => {
    try {
      const baseUrl = getApiBaseUrl();
      const url = classroomId
        ? `${baseUrl}/api/students?classroomId=${classroomId}`
        : `${baseUrl}/api/students`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Lỗi tải danh sách sinh viên: HTTP ${res.status}`);
      }
      return (await res.json()) as Student[];
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const createStudent = createAsyncThunk<Student, CreateStudentDto, { rejectValue: string }>(
  'students/createStudent',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/students`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(dto),
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error('Vui lòng đăng nhập tài khoản Giảng viên/Admin để thêm sinh viên.');
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message || 'Không thể tạo sinh viên');
      }
      return (await res.json()) as Student;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const updateStudentConsent = createAsyncThunk<ConsentRequestDto, ConsentRequestDto, { rejectValue: string }>(
  'students/updateConsent',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/students/consent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) {
        throw new Error('Không thể cập nhật thỏa thuận sinh trắc');
      }
      return dto;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const studentSlice = createSlice({
  name: 'students',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Lỗi không xác định';
      })
      .addCase(createStudent.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateStudentConsent.fulfilled, (state, action) => {
        const st = state.items.find((s) => s.id === action.payload.studentId);
        if (st) {
          st.biometricConsent = true;
          st.biometricActive = action.payload.grantConsent;
        }
      });
  },
});

export default studentSlice.reducer;
