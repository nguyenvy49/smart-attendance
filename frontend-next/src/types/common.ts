/**
 * Common API Envelope and Error Handling Types
 */

export type EntityId = string;
export type IsoDateString = string;

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  statusCode?: number;
}

export interface ApiErrorResponse {
  message?: string;
  title?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

/**
 * Safely extracts an error message from an unknown catch-clause variable without using `any`.
 */
export function getErrorMessage(err: unknown, fallbackMessage = 'Đã có lỗi xảy ra'): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (typeof err === 'string') {
    return err;
  }
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallbackMessage;
}
