import { NextRequest, NextResponse } from 'next/server';
import { runReclassificationBatch } from '@/lib/classification/reclassify';
import {
  getClassifierConfig,
  getPublicClassifierConfig,
  saveClassifierConfig
} from '@/lib/classification/settings';
import { listAvailableGeminiModels, testGeminiApiKey } from '@/lib/ai/gemini-client';
import { checkRateLimit, getClientKey, requireAdminAuth, sanitizeErrorMessage } from '@/lib/ai/security';
import { getReclassificationJob } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const jobId = request.nextUrl.searchParams.get('jobId');
    if (jobId) {
      const job = getReclassificationJob(jobId);
      if (!job) {
        return NextResponse.json({ success: false, error: 'Reclassification job not found.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, job });
    }

    const publicConfig = getPublicClassifierConfig();
    return NextResponse.json({
      success: true,
      config: publicConfig
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Failed to get classifier config.') },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = requireAdminAuth(request);
  if (!auth.allowed) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 403 });
  }

  const rateMax = Math.max(2, Number(process.env.ADMIN_RATE_LIMIT_PER_MIN) || 10);
  const limit = checkRateLimit(`reclassify:${getClientKey(request)}`, rateMax, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: `Rate limit reached. Retry in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));

    const dryRun = Boolean(body?.dryRun);
    const batchSize = typeof body?.batchSize === 'number' ? body.batchSize : 10;
    const cursorOffset = typeof body?.cursorOffset === 'number' ? body.cursorOffset : undefined;
    const jobId = typeof body?.jobId === 'string' ? body.jobId : undefined;
    const force = Boolean(body?.force);
    const includeSamples = Boolean(body?.includeSamples);

    const result = await runReclassificationBatch({
      dryRun,
      batchSize,
      cursorOffset,
      jobId,
      force,
      includeSamples
    });

    const verb = dryRun ? 'Dry run complete' : 'Re-classification batch complete';
    return NextResponse.json({
      success: true,
      message: `${verb}: processed ${result.job.processedCount}/${result.job.totalCount} (${result.job.updatedCount} updated, ${result.job.skippedCount} skipped, ${result.job.excludedCount} excluded, ${result.job.failedCount} failed).`,
      result
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Re-classification failed.') },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const auth = requireAdminAuth(request);
  if (!auth.allowed) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const currentConfig = getClassifierConfig();
    const serverKey = currentConfig.geminiApiKey || '';

    // Server-side connectivity check only (never accepts API keys from client)
    if (body?.testKeyOnly) {
      if (!serverKey) {
        return NextResponse.json({
          success: false,
          message: 'GEMINI_API_KEY is not configured in server environment (.env.local).'
        });
      }

      const requestedModel =
        typeof body.modelName === 'string' && body.modelName.trim()
          ? body.modelName.trim()
          : currentConfig.modelName;

      const test = await testGeminiApiKey(serverKey, requestedModel);
      return NextResponse.json({
        success: test.valid,
        message: test.message,
        modelVerified: test.modelVerified,
        requestedModel: test.requestedModel,
        availableModels: test.availableModels
      });
    }

    const candidateModel = typeof body?.modelName === 'string' ? body.modelName.trim() : undefined;
    if (candidateModel && serverKey) {
      const available = await listAvailableGeminiModels(serverKey);
      if (available.length > 0 && !available.includes(candidateModel.replace(/^models\//, ''))) {
        return NextResponse.json(
          {
            success: false,
            error: `Model "${candidateModel}" is not available for the configured server API key.`,
            availableModels: available
          },
          { status: 400 }
        );
      }
    }

    const saveResult = saveClassifierConfig({
      provider: body?.provider === 'deterministic-rules' || body?.provider === 'gemini' ? body.provider : undefined,
      modelName: candidateModel,
      fastModel: typeof body?.fastModel === 'string' ? body.fastModel : undefined,
      synthesisModel: typeof body?.synthesisModel === 'string' ? body.synthesisModel : undefined,
      chatModel: typeof body?.chatModel === 'string' ? body.chatModel : undefined,
      autoClassifyNew: typeof body?.autoClassifyNew === 'boolean' ? body.autoClassifyNew : undefined
    });

    return NextResponse.json({
      success: saveResult.saved,
      message: saveResult.message,
      config: saveResult.config
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: sanitizeErrorMessage(error, 'Failed to save settings.') },
      { status: 500 }
    );
  }
}
