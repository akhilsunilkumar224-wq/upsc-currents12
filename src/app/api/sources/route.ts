import { NextResponse } from 'next/server';
import { getSources } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sources = getSources();
    return NextResponse.json({ success: true, sources });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch sources' },
      { status: 500 }
    );
  }
}
