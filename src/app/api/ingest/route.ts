import { NextResponse } from 'next/server';
import { runIngestionPipeline } from '@/lib/ingestion/pipeline';
import { getLastIngestionRun } from '@/lib/db';

export async function GET() {
  try {
    const lastRun = getLastIngestionRun();
    return NextResponse.json({ success: true, lastRun });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch ingestion status' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const runResult = await runIngestionPipeline();
    return NextResponse.json({
      success: true,
      message: 'Ingestion completed successfully',
      run: runResult
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Ingestion execution failed' },
      { status: 500 }
    );
  }
}
