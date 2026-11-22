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
      let activeModel = body.modelName || 'gemini-2.0-flash';
      if (trimmedKey.length > 0) {
        const testResult = await testGeminiApiKey(trimmedKey, activeModel);
        if (!testResult.valid) {
          return NextResponse.json(
            { success: false, error: `Invalid Gemini API Key: ${testResult.message}` },
            { status: 400 }
          );
        }
        if (testResult.suggestedModel) {
          activeModel = testResult.suggestedModel;
        }
      }
      saveClassifierConfig({
        geminiApiKey: trimmedKey,
        modelName: activeModel,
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
    if (body.testKeyOnly) {
      const keyToTest = (body.geminiApiKey && body.geminiApiKey.trim()) || getClassifierConfig().geminiApiKey;
      if (!keyToTest) {
        return NextResponse.json({ success: false, message: 'Please enter a Gemini API Key first.' });
      }

      const test = await testGeminiApiKey(keyToTest, body.modelName || 'gemini-2.0-flash');
      if (test.valid && test.suggestedModel) {
        saveClassifierConfig({
          modelName: test.suggestedModel
        });
      }
      return NextResponse.json({
        success: test.valid,
        message: test.message,
        suggestedModel: test.suggestedModel,
        availableModels: test.availableModels
      });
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
