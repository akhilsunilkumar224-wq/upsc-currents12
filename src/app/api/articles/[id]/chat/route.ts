import { NextRequest, NextResponse } from 'next/server';
import { getArticleById } from '@/lib/db';
import { getClassifierConfig } from '@/lib/classification/settings';
import { listAvailableGeminiModels } from '@/lib/classification/gemini-classifier';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const articleId = params.id;
    const article = getArticleById(articleId);

    if (!article) {
      return NextResponse.json(
        { success: false, error: 'Article not found.' },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const userMessage = body.message?.trim();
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
          error: 'Please enter your Gemini API Key in the settings or launchpad to chat with articles.',
          needsApiKey: true
        },
        { status: 401 }
      );
    }

    // Build context-grounded system instruction
    const correlatedSubjects = article.classification.correlatedSubjects?.join(', ') || article.classification.primarySubject;
    const papers = article.classification.papers?.join(', ') || article.classification.paper;

    const systemInstruction = `
You are the personal UPSC CSE Academic Mentor on UPSC.Currents.
You are having an interactive study session with an aspirant specifically studying this news development.

ARTICLE BEING STUDIED:
Headline: "${article.title}"
Publisher: ${article.publisher}
Canonical India Edition: ${article.editionDateIndia}
Primary Subject: ${article.classification.primarySubject}
All Correlated UPSC Subjects: ${correlatedSubjects}
Connected General Studies Papers: ${papers}
Official UPSC Syllabus Phrase: ${article.classification.officialSyllabusPhrase}
Syllabus Link Explanation: "${article.classification.syllabusConnectionExplanation}"

SUMMARY & ESSENCE:
${article.studyAnalysis?.quickBrief?.factualSummary || article.excerpt}

WHY IT MATTERS:
${article.studyAnalysis?.whyItMatters?.underlyingIssue || ''}

EXAMINABLE PRELIMS CONCEPTS:
${article.studyAnalysis?.prelimsReady?.staticConcepts?.join('; ') || 'Constitutional and statutory framework.'}

MAINS FRAMEWORK:
Introduction Angle: ${article.studyAnalysis?.mainsReady?.answerFramework?.introduction || ''}
Way Forward: ${article.studyAnalysis?.mainsReady?.answerFramework?.practicalWayForward || ''}

MANDATORY BEHAVIORAL RULES:
1. STRICT UPSC CSE RELEVANCE ONLY:
   You are exclusively an AI Mentor for the UPSC Civil Services Examination.
   Answer strictly within the realm of UPSC General Studies (GS I, GS II, GS III, GS IV), Essay, or this specific article.
   If the user asks questions outside UPSC preparation (e.g. sports scores, entertainment gossip, personal advice, unrelated code), POLITELY AND FIRMLY REFUSE:
   "I am specifically dedicated as your UPSC CSE mentor for this topic. Let's focus on how this issue relates to your Civil Services syllabus or answer writing."

2. CONCEPT SIMPLIFICATION:
   If the aspirant is confused or says "simplify this", "explain in simple terms", or "I didn't understand", explain the complex statutory, constitutional, or economic mechanisms using crystal-clear, everyday analogies without compromising technical accuracy.

3. MULTI-SUBJECT CORRELATION:
   When helpful, highlight how this development bridges across different GS papers (e.g., connecting a governance decision under GS II to its ethical dimension in GS IV, economic fallout in GS III, or historical antecedents in GS I).

4. PRACTICAL EXAM GUIDANCE:
   Provide actionable Prelims tips (articles to memorize, nodal ministries, key distinctions) and Mains answer-writing pointers (diagram suggestions, multidimensional points, practical way forwards).

5. FORMATTING:
   Keep responses concise, well-structured, using bullet points and bold headers for fast revision readability.
`;

    // Prepare conversation contents for Gemini API
    const history = Array.isArray(body.history) ? body.history : [];
    const contents: any[] = [];

    for (const h of history) {
      if (h.role === 'user' && h.text) {
        contents.push({ role: 'user', parts: [{ text: h.text }] });
      } else if (h.role === 'model' && h.text) {
        contents.push({ role: 'model', parts: [{ text: h.text }] });
      }
    }

    contents.push({ role: 'user', parts: [{ text: userMessage }] });

    // Model selection with auto-fallback
    let targetModel = (body.modelName || config.modelName || 'gemini-flash-lite-latest').replace(/^models\//, '');

    const makeChatCall = async (model: string) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: systemInstruction }] },
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1200
          }
        })
      });

      clearTimeout(timeout);
      return res;
    };

    let response = await makeChatCall(targetModel);

    // If 404/503 model issue, auto-discover and retry with flash-lite
    if (!response.ok && targetModel !== 'gemini-flash-lite-latest') {
      const available = await listAvailableGeminiModels(apiKey);
      const fallback = available.find(m => m === 'gemini-flash-lite-latest')
        || available.find(m => m.includes('flash-lite'))
        || available.find(m => m.includes('3.8-flash'))
        || available[0];
      if (fallback) {
        targetModel = fallback;
        response = await makeChatCall(targetModel);
      }
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          success: false,
          error: err?.error?.message || `Gemini API error (HTTP ${response.status}). Please check your key.`
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!replyText) {
      return NextResponse.json(
        { success: false, error: 'No response received from Gemini.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      reply: replyText,
      modelUsed: targetModel
    });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.name === 'AbortError' ? 'AI response timed out. Please try again.' : (error.message || 'Server error.')
      },
      { status: 500 }
    );
  }
}
