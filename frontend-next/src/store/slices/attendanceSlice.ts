import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  AttendanceResult,
  AttendanceFrameRequest,
  ManualCheckInDto,
  getErrorMessage
} from '@/types';
import { getApiBaseUrl } from '@/lib/api';

interface AttendanceState {
  lastResult: AttendanceResult | null;
  recentRecords: AttendanceResult[];
  isScanning: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  lastResult: null,
  recentRecords: [],
  isScanning: false,
  loading: false,
  error: null,
};

export const processAttendanceFrame = createAsyncThunk<AttendanceResult, AttendanceFrameRequest, { rejectValue: string }>(
  'attendance/processFrame',
  async (req, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/attendance/frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) {
        throw new Error('Lỗi xử lý khung hình');
      }
      return (await res.json()) as AttendanceResult;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const manualCheckIn = createAsyncThunk<string, ManualCheckInDto, { rejectValue: string }>(
  'attendance/manualCheckIn',
  async (dto, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/attendance/manual-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message || 'Không thể thực hiện điểm danh bù');
      }
      return dto.studentCode;
    } catch (err: unknown) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    setIsScanning: (state, action) => {
      state.isScanning = action.payload;
    },
    clearAttendanceHistory: (state) => {
      state.recentRecords = [];
      state.lastResult = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(processAttendanceFrame.fulfilled, (state, action) => {
        const item: AttendanceResult = {
          ...action.payload,
          timestamp: new Date().toLocaleTimeString('vi-VN'),
        };
        state.lastResult = item;
        if (action.payload.decision === 1 || action.payload.decision === 2) {
          state.recentRecords = [item, ...state.recentRecords.slice(0, 9)];
        }
      });
  },
});

export const { setIsScanning, clearAttendanceHistory } = attendanceSlice.actions;
export default attendanceSlice.reducer;
