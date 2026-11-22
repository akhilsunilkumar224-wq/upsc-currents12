import { NextResponse } from 'next/server';
import { getEditions } from '@/lib/db';
import { initializeCuratedSeedData } from '@/lib/seed-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    initializeCuratedSeedData();
    const editions = getEditions();
    return NextResponse.json({ success: true, editions });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch editions' },
      { status: 500 }
    );
  }
}
