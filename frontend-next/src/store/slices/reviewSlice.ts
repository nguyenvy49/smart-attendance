import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { PendingReview, ReviewDecisionDto, getErrorMessage } from '@/types';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';

interface ReviewState {
  items: PendingReview[];
  loading: boolean;
  error: string | null;
  processingId: string | null;
}

const initialState: ReviewState = {
  items: [],
  loading: false,
  error: null,
  processingId: null,
};

export const fetchReviews = createAsyncThunk<PendingReview[], void, { rejectValue: string }>(
  'reviews/fetchReviews',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/reviews`);
      if (!res.ok) {
        throw new Error(`Lỗi tải hàng chờ nghi vấn: HTTP ${res.status}`);
      }
      return (await res.json()) as PendingReview[];
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const approveReview = createAsyncThunk<string, string, { rejectValue: string }>(
  'reviews/approveReview',
  async (recordId, { rejectWithValue }) => {
    const payload: ReviewDecisionDto = { recordId, approved: true };
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/reviews/approve`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error('Vui lòng đăng nhập tài khoản Giảng viên/Admin để duyệt.');
      }
      if (!res.ok) {
        throw new Error('Không thể duyệt ca điểm danh');
      }
      return recordId;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const rejectReview = createAsyncThunk<string, { recordId: string; reason: string }, { rejectValue: string }>(
  'reviews/rejectReview',
  async ({ recordId, reason }, { rejectWithValue }) => {
    const payload: ReviewDecisionDto = { recordId, approved: false, reason };
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/reviews/reject`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error('Vui lòng đăng nhập tài khoản Giảng viên/Admin để từ chối.');
      }
      if (!res.ok) {
        throw new Error('Không thể từ chối ca điểm danh');
      }
      return recordId;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const reviewSlice = createSlice({
  name: 'reviews',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch Reviews
      .addCase(fetchReviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchReviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Lỗi không xác định';
      })
      // Approve
      .addCase(approveReview.pending, (state, action) => {
        state.processingId = action.meta.arg;
      })
      .addCase(approveReview.fulfilled, (state, action) => {
        state.processingId = null;
        state.items = state.items.filter((r) => r.recordId !== action.payload);
      })
      .addCase(approveReview.rejected, (state) => {
        state.processingId = null;
      })
      // Reject
      .addCase(rejectReview.pending, (state, action) => {
        state.processingId = action.meta.arg.recordId;
      })
      .addCase(rejectReview.fulfilled, (state, action) => {
        state.processingId = null;
        state.items = state.items.filter((r) => r.recordId !== action.payload);
      })
      .addCase(rejectReview.rejected, (state) => {
        state.processingId = null;
      });
  },
});

export default reviewSlice.reducer;
