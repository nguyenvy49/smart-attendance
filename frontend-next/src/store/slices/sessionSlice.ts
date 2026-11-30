import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Session, getErrorMessage } from '@/types';
import { getApiBaseUrl } from '@/lib/api';

interface SessionState {
  items: Session[];
  selectedSessionId: string;
  loading: boolean;
  error: string | null;
}

const initialState: SessionState = {
  items: [],
  selectedSessionId: '',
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
      });
  },
});

export const { setSelectedSessionId, incrementPresentCount } = sessionSlice.actions;
export default sessionSlice.reducer;
