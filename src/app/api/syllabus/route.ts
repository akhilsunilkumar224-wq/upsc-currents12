import { NextResponse } from 'next/server';
import { UPSC_SYLLABUS } from '@/lib/syllabus-data';

export async function GET() {
  return NextResponse.json({
    success: true,
    syllabusVersion: 'UPSC CSE Official Notification 2024-2026',
    items: UPSC_SYLLABUS
  });
}
