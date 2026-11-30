/**
 * Trả về base URL cho API backend.
 * - Trên trình duyệt: trả về '' (relative URL) để tự động đi qua Next.js Rewrite Proxy (/api/* -> backend :5000)
 *   hoặc sử dụng NEXT_PUBLIC_API_URL nếu được chỉ định tường minh.
 * - Trên server (SSR): gọi trực tiếp http://127.0.0.1:5000 hoặc BACKEND_INTERNAL_URL.
 */
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    // Nếu có biến môi trường NEXT_PUBLIC_API_URL và không rỗng thì ưu tiên dùng
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    }
    // Mặc định trả về rỗng để gọi relative URL (/api/...) qua Next.js Proxy
    return '';
  }
  return (process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');
}

export const API_BASE_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '') : '')
  : (process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${baseUrl}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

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
