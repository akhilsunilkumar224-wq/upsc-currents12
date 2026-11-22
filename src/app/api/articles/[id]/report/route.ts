import { NextRequest, NextResponse } from 'next/server';
import { saveArticleReport } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    if (!body.issueType) {
      return NextResponse.json(
        { success: false, error: 'Issue type is required' },
        { status: 400 }
      );
    }

    saveArticleReport(params.id, body.issueType, body.userNotes || '');

    return NextResponse.json({
      success: true,
      message: 'Thank you for your report. Our editorial team will review this article.'
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to submit report' },
      { status: 500 }
    );
  }
}
