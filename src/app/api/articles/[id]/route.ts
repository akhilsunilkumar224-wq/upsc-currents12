import { NextRequest, NextResponse } from 'next/server';
import { getArticleById } from '@/lib/db';
import { initializeCuratedSeedData } from '@/lib/seed-data';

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

    return NextResponse.json({ success: true, article });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch article' },
      { status: 500 }
    );
  }
}
