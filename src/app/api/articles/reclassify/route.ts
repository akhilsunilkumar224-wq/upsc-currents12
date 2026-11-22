import { NextRequest, NextResponse } from 'next/server';
import { reclassifyAllArticles } from '@/lib/classification/reclassify';
import { getClassifierConfig, saveClassifierConfig } from '@/lib/classification/settings';
import { testGeminiApiKey } from '@/lib/classification/gemini-classifier';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const config = getClassifierConfig();
    return NextResponse.json({
      success: true,
      config: {
        provider: config.provider,
        hasGeminiKey: Boolean(config.geminiApiKey && config.geminiApiKey.length > 5),
        modelName: config.modelName,
        autoClassifyNew: config.autoClassifyNew
      }
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get classifier config' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    // If an API key is supplied in the request body, test and save it first
    if (body.geminiApiKey !== undefined) {
      const trimmedKey = body.geminiApiKey.trim();
      if (trimmedKey.length > 0) {
        const testResult = await testGeminiApiKey(trimmedKey, body.modelName || 'gemini-1.5-flash');
        if (!testResult.valid) {
          return NextResponse.json(
            { success: false, error: `Invalid Gemini API Key: ${testResult.message}` },
            { status: 400 }
          );
        }
      }
      saveClassifierConfig({
        geminiApiKey: trimmedKey,
        modelName: body.modelName || 'gemini-1.5-flash',
        provider: trimmedKey ? 'gemini' : 'academic-rubric'
      });
    }

    // Trigger full re-classification across all articles in DB
    const result = await reclassifyAllArticles();

    return NextResponse.json({
      success: true,
      message: `Re-classification complete! ${result.updatedCount} of ${result.totalProcessed} articles updated.`,
      result
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Re-classification failed' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    if (body.testKeyOnly && body.geminiApiKey) {
      const test = await testGeminiApiKey(body.geminiApiKey, body.modelName || 'gemini-1.5-flash');
      return NextResponse.json({ success: test.valid, message: test.message });
    }

    saveClassifierConfig(body);
    return NextResponse.json({ success: true, message: 'Settings saved successfully' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save settings' },
      { status: 500 }
    );
  }
}
