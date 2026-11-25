import { NextRequest, NextResponse } from 'next/server';
import { getArticleById } from '@/lib/db';
import { initializeCuratedSeedData } from '@/lib/seed-data';
import { enrichArticleWithGemini } from '@/lib/classification/reclassify';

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
    const enrichedArticle = await enrichArticleWithGemini(article, forceEnrich);

    return NextResponse.json({ success: true, article: enrichedArticle });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch article' },
      { status: 500 }
    );
  }
}

export async function POST(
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

    const enrichedArticle = await enrichArticleWithGemini(article, true);
    return NextResponse.json({ success: true, article: enrichedArticle });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to enrich article' },
      { status: 500 }
    );
  }
}
