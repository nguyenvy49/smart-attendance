import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import classroomReducer from './slices/classroomSlice';
import studentReducer from './slices/studentSlice';
import sessionReducer from './slices/sessionSlice';
import reviewReducer from './slices/reviewSlice';
import dashboardReducer from './slices/dashboardSlice';
import attendanceReducer from './slices/attendanceSlice';

export const store = configureStore({
  reducer: {
    classrooms: classroomReducer,
    students: studentReducer,
    sessions: sessionReducer,
    reviews: reviewReducer,
    dashboard: dashboardReducer,
    attendance: attendanceReducer,
  },
  devTools: process.env.NODE_ENV !== 'production',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed custom hooks for safe usage across components
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
