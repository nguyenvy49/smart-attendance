import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { DashboardSummary, getErrorMessage } from '@/types';
import { getApiBaseUrl } from '@/lib/api';

interface DashboardState {
  summary: DashboardSummary | null;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  summary: null,
  loading: false,
  error: null,
};

export const fetchDashboardSummary = createAsyncThunk<DashboardSummary, void, { rejectValue: string }>(
  'dashboard/fetchSummary',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/dashboard/summary`);
      if (!res.ok) {
        throw new Error(`Lỗi tải tóm tắt Dashboard: HTTP ${res.status}`);
      }
      return (await res.json()) as DashboardSummary;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardSummary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
      })
      .addCase(fetchDashboardSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Lỗi không xác định';
      });
  },
});

export default dashboardSlice.reducer;
