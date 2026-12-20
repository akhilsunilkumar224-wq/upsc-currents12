import { NextRequest, NextResponse } from 'next/server';
import { runIngestionPipeline } from '@/lib/ingestion/pipeline';
import { getLastIngestionRun } from '@/lib/db';
import { checkRateLimit, getClientKey, requireAdminAuth, sanitizeErrorMessage } from '@/lib/ai/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const lastRun = getLastIngestionRun();
    return NextResponse.json({ success: true, lastRun });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Failed to fetch ingestion status') },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAdminAuth(request);
  if (!auth.allowed) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 403 });
  }

  const rateMax = Math.max(1, Number(process.env.ADMIN_RATE_LIMIT_PER_MIN) || 10);
  const limit = checkRateLimit(`ingest:${getClientKey(request)}`, rateMax, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: `Rate limit reached. Retry in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const runResult = await runIngestionPipeline({
      batchLimit: typeof body?.batchLimit === 'number' ? body.batchLimit : undefined,
      concurrency: typeof body?.concurrency === 'number' ? body.concurrency : undefined
    });
    return NextResponse.json({
      success: true,
      message: `Ingestion completed (${runResult.status}): ${runResult.totalIngested} added, ${runResult.excludedCount ?? 0} excluded, ${runResult.needsReviewCount ?? 0} needs review, ${runResult.deferredCount ?? 0} deferred, ${runResult.failedCount ?? 0} failed.`,
      run: runResult
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Ingestion execution failed') },
      { status: 500 }
    );
  }
}
