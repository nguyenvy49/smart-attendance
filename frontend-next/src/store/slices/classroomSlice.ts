import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Classroom, CreateClassroomDto, getErrorMessage } from '@/types';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';

interface ClassroomState {
  items: Classroom[];
  selectedClassId: string;
  loading: boolean;
  error: string | null;
}

const initialState: ClassroomState = {
  items: [],
  selectedClassId: '',
  loading: false,
  error: null,
};

export const fetchClassrooms = createAsyncThunk<Classroom[], void, { rejectValue: string }>(
  'classrooms/fetchClassrooms',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/classrooms`);
      if (!res.ok) {
        throw new Error(`Lỗi tải danh mục lớp: HTTP ${res.status}`);
      }
      return (await res.json()) as Classroom[];
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const createClassroom = createAsyncThunk<Classroom, CreateClassroomDto, { rejectValue: string }>(
  'classrooms/createClassroom',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/classrooms`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(dto),
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error('Vui lòng đăng nhập tài khoản Giảng viên/Admin để tạo lớp học.');
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message || 'Không thể tạo lớp học');
      }
      return (await res.json()) as Classroom;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const classroomSlice = createSlice({
  name: 'classrooms',
  initialState,
  reducers: {
    setSelectedClassId: (state, action: PayloadAction<string>) => {
      state.selectedClassId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Classrooms
      .addCase(fetchClassrooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchClassrooms.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
        if (action.payload.length > 0 && !state.selectedClassId) {
          state.selectedClassId = action.payload[0].id;
        }
      })
      .addCase(fetchClassrooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Lỗi không xác định';
      })
      // Create Classroom
      .addCase(createClassroom.fulfilled, (state, action) => {
        state.items.push(action.payload);
        state.selectedClassId = action.payload.id;
      });
  },
});

export const { setSelectedClassId } = classroomSlice.actions;
export default classroomSlice.reducer;
