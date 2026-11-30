import { NextRequest, NextResponse } from 'next/server';

const BACKEND_INTERNAL_URL = (process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');

async function proxyRequest(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const pathStr = (path || []).join('/');
  const search = req.nextUrl.search || '';
  const targetUrl = `${BACKEND_INTERNAL_URL}/api/${pathStr}${search}`;

  const startTime = Date.now();

  try {
    const headers: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      // Avoid forwarding host and connection headers that can confuse the backend
      if (!['host', 'connection', 'content-length'].includes(key.toLowerCase())) {
        headers[key] = value;
      }
    });

    const init: RequestInit = {
      method: req.method,
      headers,
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const contentType = req.headers.get('content-type') || '';
      if (contentType.includes('multipart/form-data')) {
        // Forward form data directly
        init.body = await req.formData();
      } else {
        const bodyText = await req.text();
        if (bodyText) {
          init.body = bodyText;
        }
      }
    }

    const backendRes = await fetch(targetUrl, init);
    const duration = Date.now() - startTime;

    console.log(
      `📡 [API-PROXY] ${req.method} /api/${pathStr}${search} -> HTTP ${backendRes.status} (${duration}ms)`
    );

    const resContentType = backendRes.headers.get('content-type') || '';

    // Handle binary files (like Excel exports)
    if (
      resContentType.includes('application/vnd.openxmlformats') ||
      resContentType.includes('application/octet-stream')
    ) {
      const arrayBuffer = await backendRes.arrayBuffer();
      const responseHeaders = new Headers();
      backendRes.headers.forEach((val, k) => responseHeaders.set(k, val));
      return new NextResponse(arrayBuffer, {
        status: backendRes.status,
        headers: responseHeaders,
      });
    }

    // Default text/json response
    const textData = await backendRes.text();
    return new NextResponse(textData, {
      status: backendRes.status,
      headers: {
        'content-type': resContentType || 'application/json',
      },
    });
  } catch (error: unknown) {
    const duration = Date.now() - startTime;
    console.error(`❌ [API-PROXY ERROR] ${req.method} /api/${pathStr}:`, error);
    return NextResponse.json(
      {
        message: `Không thể kết nối tới Backend .NET API tại ${targetUrl}`,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
export const PATCH = proxyRequest;
