import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  AttendanceResult,
  AttendanceFrameRequest,
  ManualCheckInDto,
  OpenGateAttendanceResult,
  getErrorMessage
} from '@/types';
import { getApiBaseUrl, getAuthHeaders } from '@/lib/api';

export interface OpenGateFrameRequest {
  imageBase64: string;
  deviceSource?: string;
}

interface AttendanceState {
  lastResult: AttendanceResult | null;
  lastOpenGateResult: OpenGateAttendanceResult | null;
  recentRecords: AttendanceResult[];
  isScanning: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  lastResult: null,
  lastOpenGateResult: null,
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

export const processOpenGateFrame = createAsyncThunk<OpenGateAttendanceResult, OpenGateFrameRequest, { rejectValue: string }>(
  'attendance/processOpenGateFrame',
  async (req, { rejectWithValue }) => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/attendance/open-gate-frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message || 'Lỗi xử lý khung hình cổng trường');
      }
      return (await res.json()) as OpenGateAttendanceResult;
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
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(dto),
      });
      if (res.status === 401 || res.status === 403) {
        throw new Error('Vui lòng đăng nhập tài khoản Giảng viên/Admin để điểm danh bù.');
      }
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
      })
      .addCase(processOpenGateFrame.fulfilled, (state, action) => {
        state.lastOpenGateResult = action.payload;
        const item: AttendanceResult = {
          success: action.payload.success,
          decision: action.payload.decision,
          reviewStatus: action.payload.reviewStatus,
          studentId: action.payload.studentId,
          studentCode: action.payload.studentCode,
          fullName: action.payload.fullName,
          similarityScore: action.payload.similarityScore,
          livenessScore: action.payload.livenessScore,
          message: action.payload.message,
          timestamp: new Date().toLocaleTimeString('vi-VN'),
        };
        state.lastResult = item;
        if (action.payload.success) {
          state.recentRecords = [item, ...state.recentRecords.slice(0, 9)];
        }
      });
  },
});

export const { setIsScanning, clearAttendanceHistory } = attendanceSlice.actions;
export default attendanceSlice.reducer;
