import { NextRequest, NextResponse } from 'next/server';
import { getArticleById } from '@/lib/db';
import { getClassifierConfig } from '@/lib/classification/settings';
import { runArticleMentor } from '@/lib/ai/mentor';
import { resolveUserChatModel } from '@/lib/ai/gemini-models';
import { checkRateLimit, getClientKey, sanitizeErrorMessage } from '@/lib/ai/security';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const rateLimitMax = Math.max(3, Number(process.env.AI_CHAT_RATE_LIMIT_PER_MIN) || 15);
    const clientKey = getClientKey(request);
    const limit = checkRateLimit(`chat:${clientKey}`, rateLimitMax, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Rate limit reached. Please wait ${limit.retryAfterSec}s before sending another message.`
        },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSec) }
        }
      );
    }

    const article = getArticleById(params.id);
    if (!article) {
      return NextResponse.json(
        { success: false, error: 'Article not found.' },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const userMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      return NextResponse.json(
        { success: false, error: 'Message cannot be empty.' },
        { status: 400 }
      );
    }

    const config = getClassifierConfig();
    const apiKey = config.geminiApiKey?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'AI Mentor is currently unavailable because GEMINI_API_KEY is not configured on the server.'
        },
        { status: 503 }
      );
    }

    // Security: never accept client API keys; allow only strictly allowlisted user model selection
    const serverDefaultModel = config.chatModel || config.fastModel || config.modelName;
    const selectedModel = resolveUserChatModel(body?.modelName, serverDefaultModel);

    const result = await runArticleMentor({
      article,
      userMessage,
      history: body?.history,
      apiKey,
      modelName: selectedModel
    });

    if (!result.ok || !result.reply) {
      return NextResponse.json(
        {
          success: false,
          error: sanitizeErrorMessage(result.error, 'Failed to get mentor response.')
        },
        { status: result.httpStatus && result.httpStatus >= 400 ? result.httpStatus : 502 }
      );
    }

    return NextResponse.json({
      success: true,
      reply: result.reply,
      modelUsed: result.modelUsed,
      tokenUsage: result.tokenUsage,
      latencyMs: result.latencyMs,
      disclaimer: 'AI-generated mentor guidance grounded in supplied article context. Practice MCQs are not PYQs.'
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: sanitizeErrorMessage(error, 'Mentor request failed.')
      },
      { status: 500 }
    );
  }
}
