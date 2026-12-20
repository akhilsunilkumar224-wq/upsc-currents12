import { NextRequest, NextResponse } from 'next/server';
import { getArticleById } from '@/lib/db';
import { initializeCuratedSeedData } from '@/lib/seed-data';
import { enrichArticleWithGemini } from '@/lib/classification/reclassify';
import { checkRateLimit, getClientKey, requireAdminAuth, sanitizeErrorMessage } from '@/lib/ai/security';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    initializeCuratedSeedData();
    const article = getArticleById(params.id);

    if (!article) {
      return NextResponse.json(
        { success: false, error: 'Article not found' },
        { status: 404 }
      );
    }

    const forceEnrich = request.nextUrl.searchParams.get('forceEnrich') === 'true';
    if (forceEnrich) {
      const auth = requireAdminAuth(request);
      if (!auth.allowed) {
        return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 403 });
      }
    }

    const enrichedArticle = await enrichArticleWithGemini(article, forceEnrich);
    return NextResponse.json({ success: true, article: enrichedArticle });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Failed to fetch article') },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = requireAdminAuth(request);
    if (!auth.allowed) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 403 });
    }

    const rateMax = Math.max(2, Number(process.env.ADMIN_RATE_LIMIT_PER_MIN) || 10);
    const limit = checkRateLimit(`enrich:${getClientKey(request)}`, rateMax, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: `Rate limit reached. Retry in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      );
    }

    initializeCuratedSeedData();
    const article = getArticleById(params.id);

    if (!article) {
      return NextResponse.json(
        { success: false, error: 'Article not found' },
        { status: 404 }
      );
    }

    const enrichedArticle = await enrichArticleWithGemini(article, true);
    return NextResponse.json({ success: true, article: enrichedArticle });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Failed to enrich article') },
      { status: 500 }
    );
  }
}
