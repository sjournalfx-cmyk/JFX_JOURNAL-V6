import { NextRequest, NextResponse } from 'next/server';
import { generateMQL5Code } from '@/lib/ea/mql5Script';

const FALLBACK_BACKEND = 'http://127.0.0.1:3000/api/ea-webhook';

/**
 * EA Download endpoint - generates a customized MQL5 EA file
 * with the user's sync key and backend URL pre-configured
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const syncKey = searchParams.get('syncKey')?.trim() || 'default_user';
    const overrideBackend = searchParams.get('backendUrl')?.trim();

    // Validate sync key format
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(syncKey)) {
      return NextResponse.json(
        { error: 'Invalid sync key format. Use 3-64 alphanumeric characters, underscores, or hyphens.' },
        { status: 400 }
      );
    }

    // Determine the backend URL
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const proto = req.headers.get('x-forwarded-proto') || 'https';
    const origin = host ? `${proto}://${host}` : 'http://127.0.0.1:3000';

    let backendUrl = overrideBackend || `${origin}/api/ea-webhook`;

    // Validate URL format
    try {
      new URL(backendUrl);
    } catch {
      backendUrl = FALLBACK_BACKEND;
    }

    const code = generateMQL5Code(syncKey, backendUrl);

    // Generate filename with timestamp for versioning
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const filename = `JFX_JOURNAL_BRIDGE_${timestamp}.mq5`;

    return new NextResponse(code, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error: any) {
    console.error('EA download error:', error);
    return NextResponse.json(
      { error: 'Failed to generate EA file' },
      { status: 500 }
    );
  }
}
