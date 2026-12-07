/**
 * Trả về base URL cho API backend.
 * - Trên trình duyệt: trả về '' (relative URL) để tự động đi qua Next.js Rewrite Proxy (/api/* -> backend :5000)
 *   hoặc sử dụng NEXT_PUBLIC_API_URL nếu được chỉ định tường minh.
 * - Trên server (SSR): gọi trực tiếp http://127.0.0.1:5000 hoặc BACKEND_INTERNAL_URL.
 */
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    }
    return '';
  }
  return (process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');
}

export const API_BASE_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '') : '')
  : (process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');

export interface StoredAuthUser {
  userId: string;
  username: string;
  fullName: string;
  email: string;
  role: string;
  studentId?: string | null;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export function getStoredUser(): StoredAuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? (JSON.parse(raw) as StoredAuthUser) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: StoredAuthUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('token', token);
  localStorage.setItem('auth_user', JSON.stringify(user));
  window.dispatchEvent(new Event('auth-changed'));
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('auth_user');
  window.dispatchEvent(new Event('auth-changed'));
}

export function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = { ...extra };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = getAuthHeaders({
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  });

  const url = `${baseUrl}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      throw new Error('Phiên đăng nhập hết hạn hoặc chưa đăng nhập. Vui lòng đăng nhập tại trang /login.');
    }
    if (response.status === 403) {
      throw new Error('Bạn không có quyền thực hiện thao tác này (yêu cầu quyền Giảng viên hoặc Quản trị viên).');
    }

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as { message?: string };
      throw new Error(errorData.message || `Yêu cầu thất bại với mã lỗi HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  } catch (err: unknown) {
    if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
      console.error(`[API Connection Error] Không thể kết nối tới: ${url}`, err);
      throw new Error(
        `Không thể kết nối tới Backend API tại ${url || endpoint}. Vui lòng đảm bảo backend .NET đang chạy trên cổng 5000.`
      );
    }
    throw err;
  }
}
