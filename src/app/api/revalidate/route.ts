import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { DADOS_EP_CACHE_TAG } from '@/services/googleSheetsApi';

function isAuthorized(req: NextRequest): boolean {
  const expectedToken =
    process.env.REVALIDATE_TOKEN?.trim() ||
    process.env.GOOGLE_SCRIPT_TOKEN?.trim();

  if (!expectedToken) {
    return false;
  }

  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;
  const headerToken = req.headers.get('x-revalidate-token')?.trim();
  const queryToken = req.nextUrl.searchParams.get('token')?.trim();

  const provided = bearerToken || headerToken || queryToken;
  return Boolean(provided && provided === expectedToken);
}

async function handleRevalidate(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: 'Token de revalidação inválido ou ausente.' },
      { status: 401 }
    );
  }

  revalidateTag(DADOS_EP_CACHE_TAG);

  return NextResponse.json({
    ok: true,
    revalidatedTag: DADOS_EP_CACHE_TAG,
    timestamp: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  return handleRevalidate(req);
}

export async function GET(req: NextRequest) {
  return handleRevalidate(req);
}
