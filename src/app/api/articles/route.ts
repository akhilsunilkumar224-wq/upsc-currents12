import { NextRequest, NextResponse } from 'next/server';
import { getArticles } from '@/lib/db';
import { initializeCuratedSeedData } from '@/lib/seed-data';
import { getCurrentIndiaDateString } from '@/lib/date-utils';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    initializeCuratedSeedData();
    const searchParams = request.nextUrl.searchParams;

    const rawEdition = searchParams.get('editionDateIndia');
    const editionDateIndia =
      rawEdition === 'ALL'
        ? undefined
        : rawEdition || getCurrentIndiaDateString();
    const subject = searchParams.get('subject') || undefined;
    const stage = searchParams.get('stage') || undefined;
    const paper = searchParams.get('paper') || undefined;
    const searchQuery = searchParams.get('searchQuery') || undefined;
    const onlyBookmarked = searchParams.get('onlyBookmarked') === 'true';

    const articles = getArticles({
      editionDateIndia: onlyBookmarked ? undefined : editionDateIndia,
      subject,
      stage,
      paper,
      searchQuery,
      onlyBookmarked,
      language: 'en'
    });

    return NextResponse.json({
      success: true,
      editionDateIndia,
      count: articles.length,
      articles
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch articles' },
      { status: 500 }
    );
  }
}
