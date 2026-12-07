import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Session, SessionCloseSummary, getErrorMessage } from '@/types';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';

interface SessionState {
  items: Session[];
  selectedSessionId: string;
  lastCloseSummary: SessionCloseSummary | null;
  loading: boolean;
  error: string | null;
}

const initialState: SessionState = {
  items: [],
  selectedSessionId: '',
  lastCloseSummary: null,
  loading: false,
  error: null,
};

export const fetchSessions = createAsyncThunk<Session[], void, { rejectValue: string }>(
  'sessions/fetchSessions',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/sessions`);
      if (!res.ok) {
        throw new Error(`Lỗi tải danh sách ca học: HTTP ${res.status}`);
      }
      return (await res.json()) as Session[];
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const closeSession = createAsyncThunk<SessionCloseSummary, string, { rejectValue: string }>(
  'sessions/closeSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/sessions/${sessionId}/close`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error('Vui lòng đăng nhập tài khoản Giảng viên/Admin để chốt ca học.');
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message || 'Không thể kết thúc phiên điểm danh');
      }
      const data = await res.json();
      return data.summary as SessionCloseSummary;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const sessionSlice = createSlice({
  name: 'sessions',
  initialState,
  reducers: {
    setSelectedSessionId: (state, action: PayloadAction<string>) => {
      state.selectedSessionId = action.payload;
    },
    incrementPresentCount: (state, action: PayloadAction<string>) => {
      const sess = state.items.find((s) => s.id === action.payload);
      if (sess) {
        sess.totalPresent += 1;
      }
    },
    clearCloseSummary: (state) => {
      state.lastCloseSummary = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSessions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
        if (action.payload.length > 0 && !state.selectedSessionId) {
          state.selectedSessionId = action.payload[0].id;
        }
      })
      .addCase(fetchSessions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Lỗi không xác định';
      })
      .addCase(closeSession.fulfilled, (state, action) => {
        state.lastCloseSummary = action.payload;
        const sess = state.items.find((s) => s.id === action.payload.sessionId);
        if (sess) {
          sess.status = 2; // Closed
        }
      });
  },
});

export const { setSelectedSessionId, incrementPresentCount, clearCloseSummary } = sessionSlice.actions;
export default sessionSlice.reducer;
