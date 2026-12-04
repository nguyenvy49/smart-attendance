import * as signalR from '@microsoft/signalr';

export interface RealtimeAttendanceEvent {
  sessionId: string;
  studentId?: string;
  studentCode?: string;
  fullName?: string;
  status: number; // 1 = Present, 2 = PendingReview, 3 = Rejected
  similarityScore: number;
  livenessScore: number;
  checkInTime: string;
  verificationMethod: string;
  flaggedForReview: boolean;
  message: string;
}

let hubConnection: signalR.HubConnection | null = null;

export function getSignalRHubUrl(): string {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname || 'localhost';
    // If running on Next.js dev server port 3000, backend is on port 5000
    return `http://${hostname}:5000/hubs/attendance`;
  }
  return 'http://localhost:5000/hubs/attendance';
}

export function getAttendanceHubConnection(): signalR.HubConnection {
  if (!hubConnection) {
    const hubUrl = getSignalRHubUrl();
    hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();
  }
  return hubConnection;
}

export async function startHubConnection(): Promise<signalR.HubConnection | null> {
  const connection = getAttendanceHubConnection();
  if (connection.state === signalR.HubConnectionState.Disconnected) {
    try {
      await connection.start();
      console.log('[SignalR] Connected to AttendanceHub at:', getSignalRHubUrl());
    } catch (err) {
      console.warn('[SignalR] Could not connect to AttendanceHub:', err);
      return null;
    }
  }
  return connection;
}

export async function joinSessionGroup(sessionId: string): Promise<void> {
  const connection = await startHubConnection();
  if (connection && connection.state === signalR.HubConnectionState.Connected) {
    try {
      await connection.invoke('JoinSession', sessionId);
    } catch (err) {
      console.warn('[SignalR] JoinSession error:', err);
    }
  }
}

export async function leaveSessionGroup(sessionId: string): Promise<void> {
  const connection = getAttendanceHubConnection();
  if (connection && connection.state === signalR.HubConnectionState.Connected) {
    try {
      await connection.invoke('LeaveSession', sessionId);
    } catch (err) {
      console.warn('[SignalR] LeaveSession error:', err);
    }
  }
}
