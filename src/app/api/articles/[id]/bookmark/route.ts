import { NextRequest, NextResponse } from 'next/server';
import { toggleBookmark } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json().catch(() => ({}));
    const isBookmarked = toggleBookmark(params.id, body.notes);

    return NextResponse.json({
      success: true,
      articleId: params.id,
      isBookmarked
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to toggle bookmark' },
      { status: 500 }
    );
  }
}
