'use client';

import React, { useState } from 'react';
import {
  X,
  Bookmark,
  Share2,
  AlertTriangle,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  HelpCircle,
  FileText,
  Scale,
  Award,
  Compass,
  Building,
  Flag,
  Copy,
  Check,
  Network,
  MessageSquare,
  RefreshCw
} from 'lucide-react';
import { Article } from '@/lib/types';
import { getAdminAuthHeaders } from '@/lib/admin-auth-client';
import { ReportIssueModal } from './ReportIssueModal';
import { getSubjectBadgeStyle } from './ArticleCard';
import { ArticleChatDrawer } from './ArticleChatDrawer';

function renderPointwiseText(text?: string, textColorClass = 'text-slate-700') {
  if (!text) return null;
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  if (lines.length <= 1 && !text.trim().startsWith('•')) {
    return <p className={`leading-relaxed ${textColorClass}`}>{text}</p>;
  }

  return (
    <ul className={`space-y-1.5 list-disc list-inside ${textColorClass}`}>
      {lines.map((line, idx) => (
        <li key={idx} className="leading-relaxed">
          {line.replace(/^[•\-*]\s*/, '')}
        </li>
      ))}
    </ul>
  );
}

interface ArticleDetailModalProps {
  article: Article | null;
  onClose: () => void;
  onToggleBookmark: (articleId: string) => void;
  onOpenSettings?: () => void;
  onArticleUpdated?: (updated: Article) => void;
}

export const ArticleDetailModal: React.FC<ArticleDetailModalProps> = ({
  article,
  onClose,
  onToggleBookmark,
  onArticleUpdated
}) => {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTabSection, setActiveTabSection] = useState<'all' | 'prelims' | 'mains' | 'pyqs'>('all');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);

  if (!article) return null;

  const { classification, studyAnalysis, staticBookMappings, previousQuestions, sources, isBookmarked } = article;
  const { quickBrief, whyItMatters, prelimsReady, mainsReady, essayConnection, quickRevision, citations } = studyAnalysis;

  // Correlated subjects list
  const correlated = classification.correlatedSubjects && classification.correlatedSubjects.length > 0
    ? classification.correlatedSubjects
    : [classification.primarySubject, ...(classification.secondarySubjects || [])];
  const uniqueSubjects = Array.from(new Set(correlated.filter(Boolean)));

  // GS Papers list
  const papers = classification.papers && classification.papers.length > 0
    ? classification.papers
    : [classification.paper];
  const uniquePapers = Array.from(new Set(papers.filter(Boolean)));
  const isMultiSubject = uniqueSubjects.length > 1;

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(article.canonicalUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDeepEnrich = async () => {
    setIsEnriching(true);
    setEnrichError(null);
    try {
      const res = await fetch(`/api/articles/${article.id}`, {
        method: 'POST',
        headers: getAdminAuthHeaders()
      });
      const data = await res.json();
      if (data.success && data.article) {
        onArticleUpdated?.(data.article);
        if (!data.article.studyAnalysis?.modelVersion?.startsWith('Gemini AI')) {
          setEnrichError('Server Gemini AI is not configured or unavailable right now.');
        }
      } else {
        setEnrichError(
          res.status === 401
            ? 'Admin password required. Open AI Settings to enter it, then try again.'
            : data.error ||
              (res.status === 503
                ? 'Admin authorization is unavailable on the server for manual re-enrichment.'
                : 'Failed to synthesize with Gemini AI.')
        );
      }
    } catch (err: any) {
      setEnrichError(err.message || 'Network error during Gemini AI synthesis.');
    } finally {
      setIsEnriching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/60 backdrop-blur-xs flex justify-center p-2 sm:p-4 md:p-6 animate-fadeIn">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-paper-300 flex flex-col max-h-[92vh] overflow-hidden my-auto relative">
        
        {/* Sticky Header with Controls */}
        <div className="p-4 sm:p-6 border-b border-paper-200 bg-paper-50/80 backdrop-blur-md flex items-start justify-between gap-4 sticky top-0 z-20">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {uniquePapers.map(p => (
                <span key={p} className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-navy-900 text-white">
                  {p}
                </span>
              ))}

              {uniqueSubjects.map(subj => (
                <span
                  key={subj}
                  className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${getSubjectBadgeStyle(subj)}`}
                >
                  {subj}
                </span>
              ))}

              <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-paper-200 text-slate-700">
                {classification.stage}
              </span>

              {isMultiSubject && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <Network className="w-3 h-3 mr-1 text-indigo-600" />
                  Cross-Disciplinary
                </span>
              )}

              {/* Review Status Badge */}
              {!article.isSample && studyAnalysis.reviewStatus === 'ai_validated' && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                  AI Validated (Not Human-Verified)
                </span>
              )}
              {!article.isSample && studyAnalysis.reviewStatus === 'needs_review' && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Needs Review
                </span>
              )}
              {article.isSample && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Curated Editorial Sample
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-2xl font-bold text-navy-950 font-serif leading-tight">
              {article.title}
            </h2>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2">
              <span>Published: <strong>{article.publishedAtIstFormatted}</strong></span>
              <span>•</span>
              <span>Edition: <strong>{article.editionDateIndia} (IST)</strong></span>
              <span>•</span>
              <span className="text-teal-800 font-medium">{sources.length} Source{sources.length > 1 ? 's' : ''} Documented</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              onClick={handleDeepEnrich}
              disabled={isEnriching}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold transition cursor-pointer disabled:opacity-60"
              title="Re-synthesize 9-point UPSC breakdown using Gemini AI"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEnriching ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">{isEnriching ? 'Synthesizing...' : 'Deep-Analyze AI'}</span>
            </button>

            <button
              onClick={() => setIsChatOpen(!isChatOpen)}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer shadow-2xs ${
                isChatOpen
                  ? 'bg-gradient-to-r from-teal-700 to-indigo-700 text-white border-transparent'
                  : 'bg-white hover:bg-teal-50 border-teal-200 text-teal-800'
              }`}
              title="Chat with AI Mentor on this article"
            >
              <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-teal-400 to-purple-500 animate-wiggle shrink-0 flex items-center justify-center text-white">
                <Sparkles className="w-2.5 h-2.5" />
              </div>
              <span className="hidden sm:inline">Chat with Article</span>
              <span className="sm:hidden">Chat</span>
            </button>

            <button
              onClick={() => onToggleBookmark(article.id)}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                isBookmarked
                  ? 'bg-teal-50 border-teal-300 text-teal-700'
                  : 'bg-white border-paper-300 text-slate-500 hover:text-slate-700 hover:bg-paper-100'
              }`}
              title={isBookmarked ? 'Saved in Revision List' : 'Save for Revision'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-teal-700' : ''}`} />
            </button>

            <button
              onClick={handleCopyLink}
              className="p-2 rounded-lg border border-paper-300 bg-white text-slate-500 hover:text-slate-700 hover:bg-paper-100 transition cursor-pointer"
              title="Copy canonical source URL"
            >
              {copiedLink ? <Check className="w-4 h-4 text-teal-600" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setIsReportModalOpen(true)}
              className="p-2 rounded-lg border border-paper-300 bg-white text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition cursor-pointer"
              title="Report an issue or syllabus error"
            >
              <Flag className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-lg border border-paper-300 bg-white text-slate-500 hover:text-slate-800 hover:bg-paper-100 transition cursor-pointer ml-1"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section Jump Nav */}
        <div className="bg-white border-b border-paper-200 px-4 sm:px-6 py-2 flex items-center space-x-2 overflow-x-auto text-xs shrink-0 scrollbar-none">
          <span className="font-semibold text-slate-400 text-[11px] uppercase tracking-wider mr-1">Views:</span>
          <button
            onClick={() => setActiveTabSection('all')}
            className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
              activeTabSection === 'all' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-paper-100'
            }`}
          >
            Complete 9-Section Study
          </button>
          <button
            onClick={() => setActiveTabSection('prelims')}
            className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
              activeTabSection === 'prelims' ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-paper-100'
            }`}
          >
            Prelims Ready Only
          </button>
          <button
            onClick={() => setActiveTabSection('mains')}
            className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
              activeTabSection === 'mains' ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-paper-100'
            }`}
          >
            Mains Answer Framework
          </button>
          <button
            onClick={() => setActiveTabSection('pyqs')}
            className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
              activeTabSection === 'pyqs' ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-paper-100'
            }`}
          >
            Previous Questions ({previousQuestions.length})
          </button>
        </div>

        {/* Scrollable Study Body */}
        <div className="overflow-y-auto p-4 sm:p-6 md:p-8 space-y-8 bg-paper-50/40">
          {enrichError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
              <span>{enrichError}</span>
            </div>
          )}

          {/* CROSS-DISCIPLINARY MULTI-SUBJECT CORRELATION MAP */}
          {classification.topicCorrelations && classification.topicCorrelations.length > 0 && (
            <section className="bg-gradient-to-r from-navy-900 to-slate-900 text-white rounded-xl p-5 sm:p-6 shadow-md border border-navy-800">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-navy-700/60">
                <div className="flex items-center space-x-2">
                  <Network className="w-5 h-5 text-teal-400" />
                  <h3 className="text-base font-bold text-white font-serif tracking-tight">
                    CROSS-DISCIPLINARY SYLLABUS CORRELATION MAP
                  </h3>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-navy-800 text-teal-300 border border-navy-700">
                  {classification.topicCorrelations.length} Correlated UPSC Domains
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {classification.topicCorrelations.map((tc, idx) => (
                  <div key={idx} className="bg-navy-950/70 rounded-lg p-3.5 border border-navy-700/80 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                          {tc.paper}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-white/10 text-slate-200">
                          {tc.subject}
                        </span>
                        {tc.syllabusCode && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-navy-800 text-slate-400">
                            {tc.syllabusCode}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-white mb-1">
                        {tc.topic} {tc.subtopic ? `• ${tc.subtopic}` : ''}
                      </h4>
                      <div className="text-xs leading-relaxed mt-1">
                        {renderPointwiseText(tc.whyRelated, 'text-slate-300')}
                      </div>
                    </div>
                    {tc.syllabusPhrase && (
                      <div className="mt-2.5 pt-2 border-t border-navy-800/80 text-[11px] text-teal-300/90 italic">
                        "{tc.syllabusPhrase}"
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SECTION 1: QUICK BRIEF */}
          {(activeTabSection === 'all' || activeTabSection === 'prelims') && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-paper-200 shadow-2xs">
              <div className="flex items-center space-x-2 mb-3">
                <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">1</span>
                <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                  QUICK BRIEF
                </h3>
              </div>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-sans mb-4">
                {quickBrief?.factualSummary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-paper-50 p-4 rounded-lg border border-paper-200 text-slate-700">
                <div>
                  <strong className="text-slate-900 font-semibold block mb-0.5">What Happened:</strong>
                  <span>{quickBrief?.whatHappened}</span>
                </div>
                <div>
                  <strong className="text-slate-900 font-semibold block mb-0.5">Who/What Affected:</strong>
                  <span>{quickBrief?.whoAffected}</span>
                </div>
                <div>
                  <strong className="text-slate-900 font-semibold block mb-0.5">Where & When:</strong>
                  <span>{quickBrief?.whereWhen}</span>
                </div>
                {quickBrief?.immediateTrigger && (
                  <div>
                    <strong className="text-slate-900 font-semibold block mb-0.5">Immediate Trigger:</strong>
                    <span>{quickBrief.immediateTrigger}</span>
                  </div>
                )}
                <div>
                  <strong className="text-teal-900 font-semibold block mb-0.5">Why In UPSC Daily Edition:</strong>
                  <span className="text-teal-800">{quickBrief?.whyInEdition}</span>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 2: WHY IT MATTERS */}
          {activeTabSection === 'all' && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-paper-200 shadow-2xs">
              <div className="flex items-center space-x-2 mb-3">
                <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">2</span>
                <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                  WHY IT MATTERS
                </h3>
              </div>
              <div className="space-y-4 text-sm text-slate-700">
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1.5">
                    The Underlying Structural Issue:
                  </h4>
                  <div className="text-xs sm:text-sm">
                    {renderPointwiseText(whyItMatters?.underlyingIssue, 'text-slate-700')}
                  </div>
                </div>
                {whyItMatters?.currentSignificance && (
                  <div className="bg-teal-50/50 p-3.5 rounded-lg border border-teal-100">
                    <h4 className="font-semibold text-teal-950 text-xs uppercase tracking-wider mb-1.5">
                      Current Significance for India &amp; UPSC CSE:
                    </h4>
                    <div className="text-xs sm:text-sm">
                      {renderPointwiseText(whyItMatters.currentSignificance, 'text-teal-950')}
                    </div>
                  </div>
                )}
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1.5">
                    Fact vs. Analysis vs. Uncertainty:
                  </h4>
                  {whyItMatters?.factAnalysisUncertainty ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200">
                        <span className="font-bold text-emerald-900 uppercase tracking-wider text-[10px] block mb-1">
                          Reported Facts
                        </span>
                        <ul className="space-y-1 text-slate-700 list-disc list-inside">
                          {whyItMatters.factAnalysisUncertainty.reportedFacts?.map((f, idx) => (
                            <li key={idx} className="leading-relaxed">{f}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-200">
                        <span className="font-bold text-blue-900 uppercase tracking-wider text-[10px] block mb-1">
                          Analysis / Interpretation
                        </span>
                        <ul className="space-y-1 text-slate-700 list-disc list-inside">
                          {whyItMatters.factAnalysisUncertainty.analysis?.map((a, idx) => (
                            <li key={idx} className="leading-relaxed">{a}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-amber-50/50 p-3 rounded-lg border border-amber-200">
                        <span className="font-bold text-amber-900 uppercase tracking-wider text-[10px] block mb-1">
                          Uncertain / Contested
                        </span>
                        <ul className="space-y-1 text-slate-700 list-disc list-inside">
                          {whyItMatters.factAnalysisUncertainty.uncertainties?.map((u, idx) => (
                            <li key={idx} className="leading-relaxed">{u}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="leading-relaxed bg-paper-50 p-3 rounded-lg border border-paper-200 text-xs">
                      {renderPointwiseText(whyItMatters?.reportedFactVsAnalysis, 'text-slate-700')}
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">
                    Context &amp; What Remains Uncertain:
                  </h4>
                  <div className="text-xs text-slate-600">
                    {renderPointwiseText(whyItMatters?.uncertaintiesAndContext, 'text-slate-600')}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 3: PRELIMS READY */}
          {(activeTabSection === 'all' || activeTabSection === 'prelims') && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-teal-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold text-xs">3</span>
                  <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                    PRELIMS READY
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  High-Yield Concepts
                </span>
              </div>

              {/* Static Concepts */}
              {(prelimsReady?.staticConcepts?.length ?? 0) > 0 && (
              <div className="mb-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Examinable Static Concepts &amp; Constitutional Articles:
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc list-inside">
                  {prelimsReady?.staticConcepts?.map((item, idx) => (
                    <li key={idx} className="leading-relaxed pl-1 marker:text-teal-700">{item}</li>
                  ))}
                </ul>
              </div>
              )}

              {/* Institutional Status */}
              {(prelimsReady?.institutionalStatus?.length ?? 0) > 0 && (
                <div className="mb-4 bg-indigo-50/50 p-3.5 rounded-lg border border-indigo-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-950 mb-2">
                    Institutional Status (Constitutional / Statutory / Regulatory):
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-800 list-disc list-inside">
                    {prelimsReady.institutionalStatus!.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Data, Reports, Indices, Schemes & Maps */}
              {(prelimsReady?.dataReportsIndices?.length ?? 0) > 0 && (
                <div className="mb-4 bg-paper-50 p-3.5 rounded-lg border border-paper-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">
                    Key Data, Reports, Indices, Schemes &amp; Maps:
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-800 list-disc list-inside">
                    {prelimsReady.dataReportsIndices!.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* One-Liner MCQ Option Facts */}
              {(prelimsReady?.oneLinerFacts?.length ?? 0) > 0 && (
                <div className="mb-4 bg-emerald-50/40 p-3.5 rounded-lg border border-emerald-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950 mb-2">
                    One-Liner Prelims Option Hooks:
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-800 list-disc list-inside">
                    {prelimsReady.oneLinerFacts!.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Key Exam Facts */}
              {(prelimsReady?.keyFacts?.length ?? 0) > 0 && (
              <div className="mb-4 bg-teal-50/50 p-3.5 rounded-lg border border-teal-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal-900 mb-2">
                  Key Facts to Verify:
                </h4>
                <ul className="space-y-1 text-xs text-slate-800 list-disc list-inside">
                  {prelimsReady?.keyFacts?.map((fact, idx) => (
                    <li key={idx} className="leading-relaxed">{fact}</li>
                  ))}
                </ul>
              </div>
              )}

              {(prelimsReady?.staticConcepts?.length ?? 0) === 0 &&
                (prelimsReady?.institutionalStatus?.length ?? 0) === 0 &&
                (prelimsReady?.dataReportsIndices?.length ?? 0) === 0 &&
                (prelimsReady?.oneLinerFacts?.length ?? 0) === 0 &&
                (prelimsReady?.keyFacts?.length ?? 0) === 0 &&
                (prelimsReady?.institutionsOrLaws?.length ?? 0) === 0 &&
                (prelimsReady?.commonConfusions?.length ?? 0) === 0 && (
                  <p className="text-xs text-slate-500 italic bg-paper-50 p-3 rounded-lg border border-paper-200">
                    No evidence-backed Prelims notes available yet for this article.
                  </p>
                )}

              {/* Institutions, Statutes & Bodies */}
              {prelimsReady?.institutionsOrLaws?.length > 0 && (
                <div className="mb-4 bg-paper-50 p-3.5 rounded-lg border border-paper-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">
                    Institutions, Statutes &amp; Regulatory Bodies:
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {prelimsReady.institutionsOrLaws.map((inst, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-paper-300 text-slate-800"
                      >
                        {inst}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Common Confusions & Nuanced Distinctions */}
              {prelimsReady?.commonConfusions?.length > 0 && (
                <div className="bg-amber-50/60 p-3.5 rounded-lg border border-amber-200 text-xs">
                  <div className="flex items-center text-amber-900 font-bold mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                    <span>Watch Out for Common Exam Traps:</span>
                  </div>
                  <ul className="space-y-1 text-slate-800">
                    {prelimsReady.commonConfusions.map((trap, idx) => (
                      <li key={idx} className="leading-relaxed">{trap}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* SECTION 4: MAINS READY */}
          {(activeTabSection === 'all' || activeTabSection === 'mains') && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-navy-200 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-navy-900 text-white flex items-center justify-center font-bold text-xs">4</span>
                  <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                    MAINS READY: MULTIDIMENSIONAL FRAMEWORK
                  </h3>
                </div>
                <span className="text-xs font-bold text-navy-900 bg-paper-100 px-2.5 py-1 rounded border border-paper-300">
                  Paper: {mainsReady?.gsPaper}
                </span>
              </div>

              {/* Multidimensional Angles */}
              <div className="mb-6 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Multidimensional Analytical Dimensions:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {mainsReady?.dimensions?.map((dim, idx) => (
                    <div key={idx} className="bg-paper-50 p-3.5 rounded-lg border border-paper-200">
                      <h5 className="font-bold text-xs text-navy-900 mb-1.5 text-teal-800">
                        {dim.dimension} Dimension
                      </h5>
                      <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                        {dim.points.map((p, pIdx) => (
                          <li key={pIdx} className="leading-relaxed">{p}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Structured Model Answer Framework */}
              {mainsReady?.answerFramework && (
                <div className="bg-paper-50 p-4 sm:p-5 rounded-xl border border-paper-300">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-paper-200">
                    <span className="text-xs font-bold text-navy-950 uppercase tracking-wider">
                      Model Answer Architecture
                    </span>
                    <span className="text-[11px] text-slate-500 italic">
                      Practice Guidance: {mainsReady.answerFramework.suggestedWordLimit} (~{mainsReady.answerFramework.suggestedTime})
                    </span>
                  </div>

                  <div className="space-y-3 text-xs sm:text-sm text-slate-800">
                    <div>
                      <span className="font-bold text-navy-900 block text-xs uppercase mb-0.5">Introduction:</span>
                      <p className="leading-relaxed text-slate-700 bg-white p-2.5 rounded border border-paper-200 text-xs">
                        {mainsReady.answerFramework.introduction}
                      </p>
                    </div>

                    <div>
                      <span className="font-bold text-navy-900 block text-xs uppercase mb-0.5">Organized Body Arguments:</span>
                      <ul className="space-y-1.5 bg-white p-3 rounded border border-paper-200 text-xs list-disc list-inside text-slate-700">
                        {mainsReady.answerFramework.bodyPoints.map((bp, bIdx) => (
                          <li key={bIdx} className="leading-relaxed">{bp}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <span className="font-bold text-teal-900 block text-xs uppercase mb-0.5">Practical Way Forward:</span>
                      <p className="leading-relaxed text-teal-950 bg-teal-50/60 p-2.5 rounded border border-teal-200 text-xs">
                        {mainsReady.answerFramework.practicalWayForward}
                      </p>
                    </div>

                    <div>
                      <span className="font-bold text-navy-900 block text-xs uppercase mb-0.5">Balanced Conclusion:</span>
                      <p className="leading-relaxed text-slate-700 bg-white p-2.5 rounded border border-paper-200 text-xs">
                        {mainsReady.answerFramework.conclusion}
                      </p>
                    </div>

                    {(mainsReady.answerFramework.valueAddition?.length ?? 0) > 0 && (
                      <div>
                        <span className="font-bold text-indigo-900 block text-xs uppercase mb-0.5">
                          Value Addition (Committees, Best Practices &amp; Data):
                        </span>
                        <ul className="space-y-1 bg-indigo-50/40 p-3 rounded border border-indigo-200 text-xs list-disc list-inside text-indigo-950">
                          {mainsReady.answerFramework.valueAddition!.map((va, vIdx) => (
                            <li key={vIdx} className="leading-relaxed">{va}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Stakeholder Impacts & Actionable Way Forward Points */}
              {((mainsReady?.stakeholderImpacts?.length ?? 0) > 0 || (mainsReady?.practicalWayForward?.length ?? 0) > 0) && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {mainsReady?.stakeholderImpacts?.length > 0 && (
                    <div className="bg-paper-50 p-3.5 rounded-lg border border-paper-200">
                      <h5 className="font-bold text-xs text-navy-900 uppercase tracking-wider mb-1.5">
                        Stakeholder Impact Matrix
                      </h5>
                      <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                        {mainsReady.stakeholderImpacts.map((imp, iIdx) => (
                          <li key={iIdx} className="leading-relaxed">{imp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {mainsReady?.practicalWayForward?.length > 0 && (
                    <div className="bg-teal-50/40 p-3.5 rounded-lg border border-teal-200">
                      <h5 className="font-bold text-xs text-teal-900 uppercase tracking-wider mb-1.5">
                        Policy &amp; Institutional Recommendations
                      </h5>
                      <ul className="space-y-1 text-xs text-teal-950 list-disc list-inside">
                        {mainsReady.practicalWayForward.map((rec, rIdx) => (
                          <li key={rIdx} className="leading-relaxed">{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* SECTION 5: ESSAY CONNECTION */}
          {activeTabSection === 'all' && essayConnection && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-paper-200 shadow-2xs">
              <div className="flex items-center space-x-2 mb-3">
                <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-900 flex items-center justify-center font-bold text-xs">5</span>
                <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                  ESSAY CONNECTION (BROADER THEME)
                </h3>
              </div>
              <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-200 text-xs sm:text-sm text-slate-800 space-y-2.5">
                <div>
                  <strong className="text-purple-950 font-bold block text-xs uppercase mb-1">
                    Theme: {essayConnection.broaderTheme}
                  </strong>
                  <p className="italic text-purple-900 text-xs">
                    Thesis: "{essayConnection.thesisStatement}"
                  </p>
                </div>
                <div>
                  <strong className="text-purple-950 font-semibold block text-xs uppercase mb-1">Suggested Essay Angles:</strong>
                  <ul className="list-disc list-inside space-y-1 text-xs text-purple-950">
                    {essayConnection.angles.map((ang, aIdx) => (
                      <li key={aIdx}>{ang}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 6: STATIC SYLLABUS & BOOK LINK */}
          {(activeTabSection === 'all' || activeTabSection === 'prelims' || activeTabSection === 'mains') && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-paper-200 shadow-2xs">
              <div className="flex items-center space-x-2 mb-3">
                <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">6</span>
                <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                  STATIC SYLLABUS / CONCEPTUAL REFERENCE POINTER
                </h3>
              </div>

              {/* Static References List */}
              {staticBookMappings && staticBookMappings.length > 0 ? (
              <div className="space-y-3">
                {staticBookMappings.map((bm) => (
                  <div
                    key={bm.id}
                    className={`p-4 rounded-xl border text-xs sm:text-sm ${
                      bm.verified
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center space-x-1.5">
                        <BookOpen className="w-4 h-4 text-emerald-700" />
                        <strong className="font-bold text-navy-900">{bm.resourceName}</strong>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        bm.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {bm.verified ? 'Verified Reference' : 'Verification Needed'}
                      </span>
                    </div>

                    <div className="text-xs space-y-1 text-slate-700 mt-2">
                      <p><strong>Status:</strong> {bm.verificationStatusText}</p>
                      {bm.topicTitle && <p><strong>Topic / Chapter Focus:</strong> {bm.topicTitle}</p>}
                      {bm.notes && <p className="italic text-slate-500">{bm.notes}</p>}
                    </div>
                  </div>
                ))}
              </div>
              ) : (
                <div className="p-4 bg-paper-50 rounded-xl border border-paper-200 text-xs text-slate-500 italic text-center">
                  No matching static reference pointer found in the reviewed local catalogue.
                </div>
              )}
            </section>
          )}

          {/* SECTION 7: PREVIOUS QUESTIONS (AUTHENTIC PYQ BANK) */}
          {(activeTabSection === 'all' || activeTabSection === 'pyqs') && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-paper-200 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">7</span>
                  <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                    PREVIOUS QUESTIONS (VERIFIED QUESTION BANK)
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {previousQuestions?.length || 0} Matched Question{previousQuestions?.length === 1 ? '' : 's'}
                </span>
              </div>

              {previousQuestions && previousQuestions.length > 0 ? (
                <div className="space-y-3">
                  {previousQuestions.map((pyq) => (
                    <div key={pyq.id} className="bg-paper-50 p-4 rounded-xl border border-paper-200 text-xs sm:text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-paper-200">
                        <div className="flex items-center space-x-2">
                          {/* Exam Authority Badge */}
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            pyq.examAuthority === 'UPSC'
                              ? 'bg-navy-900 text-white'
                              : 'bg-indigo-900 text-white'
                          }`}>
                            {pyq.examAuthority === 'State PSC' ? pyq.stateOrCommission || 'State PSC' : 'UPSC Official'}
                          </span>
                          <span className="font-semibold text-slate-800 text-xs">
                            {pyq.examName} ({pyq.year}) - {pyq.stage} {pyq.paper}
                          </span>
                        </div>

                        {/* Match Strength & Verification Chips */}
                        <div className="flex items-center space-x-1.5">
                          {pyq.verificationStatus !== 'verified' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                              Needs Verification
                            </span>
                          )}
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            pyq.matchStrength === 'Direct'
                              ? 'bg-teal-100 text-teal-800'
                              : pyq.matchStrength === 'Closely related'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}>
                            {pyq.matchStrength} Match
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-800 font-sans leading-relaxed mb-2.5">
                        "{pyq.questionText}"
                      </p>

                      <div className="text-[11px] text-slate-500 bg-white p-2.5 rounded border border-paper-200 space-y-0.5">
                        <p><strong>Source Reference:</strong> {pyq.sourceReference}</p>
                        <p><strong>Why Related:</strong> {pyq.relatedWhy}</p>
                        <p className="text-slate-400">Status: {pyq.exactOrParaphrased === 'exact' ? 'Exact Examination Text' : 'Paraphrased Summary'} ({pyq.rightsStatus})</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-paper-50 rounded-xl border border-paper-200 text-xs text-slate-500 italic text-center">
                  No verified previous question found in the available question bank.
                </div>
              )}
            </section>
          )}

          {/* SECTION 8: SOURCES AND VERIFICATION */}
          {activeTabSection === 'all' && (
            <section className="bg-white rounded-xl p-5 sm:p-6 border border-paper-200 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">8</span>
                  <h3 className="text-base font-bold text-navy-900 font-serif tracking-tight">
                    SOURCES AND VERIFICATION
                  </h3>
                </div>
                <button
                  onClick={() => setIsReportModalOpen(true)}
                  className="text-xs text-amber-800 hover:text-amber-900 font-medium inline-flex items-center space-x-1 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5 mr-1" />
                  <span>Report Error / Dispute Claim</span>
                </button>
              </div>

              <div className="space-y-2 mb-4">
                {sources.map((src, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-paper-50 border border-paper-200 text-xs">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900">{src.sourceName}</span>
                        {src.isPrimary && (
                          <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                            Primary Official
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-md">{src.canonicalUrl}</p>
                    </div>

                    <a
                      href={src.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-white border border-paper-300 text-teal-800 hover:bg-slate-50 font-medium text-[11px]"
                    >
                      <span>Original Link</span>
                      <ExternalLink className="w-3 h-3 ml-0.5" />
                    </a>
                  </div>
                ))}
              </div>

              {citations && citations.length > 0 && (
                <div className="text-xs text-slate-600 border-t border-paper-100 pt-3">
                  <h5 className="font-semibold text-slate-700 mb-1.5">Claim-Level Verification Trail:</h5>
                  <ul className="space-y-1 list-disc list-inside">
                    {citations.map((c, cIdx) => (
                      <li key={cIdx}>
                        <span>{c.claim}</span> — <em className="text-slate-500">[{c.sourceTitle}]</em>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* SECTION 9: QUICK REVISION RECAP */}
          <section className="bg-amber-50/60 rounded-xl p-5 sm:p-6 border border-amber-200 shadow-2xs">
            <div className="flex items-center space-x-2 mb-3">
              <span className="w-6 h-6 rounded-full bg-amber-700 text-white flex items-center justify-center font-bold text-xs">9</span>
              <h3 className="text-base font-bold text-navy-950 font-serif tracking-tight">
                QUICK REVISION RECAP (EXAM CONDENSED)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-800">
              <div className="bg-white p-3 rounded-lg border border-amber-200">
                <strong className="block text-slate-900 font-bold mb-1">Core Issue:</strong>
                <span>{quickRevision?.coreIssue}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-amber-200">
                <strong className="block text-slate-900 font-bold mb-1">Static Study Link:</strong>
                <span>{quickRevision?.staticLink}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-amber-200">
                <strong className="block text-teal-900 font-bold mb-1">One Prelims Takeaway:</strong>
                <span className="text-teal-950">{quickRevision?.prelimsTakeaway}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-amber-200">
                <strong className="block text-navy-900 font-bold mb-1">One Mains Angle:</strong>
                <span className="text-navy-950">{quickRevision?.mainsAngle}</span>
              </div>
            </div>

            {quickRevision?.keyCaveat && (
              <div className="mt-3 text-xs text-amber-900 bg-amber-100/70 p-2.5 rounded-lg border border-amber-300">
                <strong>Key Caveat:</strong> {quickRevision.keyCaveat}
              </div>
            )}

            {(quickRevision?.bulletRecap?.length ?? 0) > 0 && (
              <div className="mt-3 bg-white p-3.5 rounded-lg border border-amber-200 text-xs text-slate-800">
                <strong className="block text-navy-950 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                  60–90 Second Revision Bullets:
                </strong>
                <ul className="space-y-1 list-disc list-inside">
                  {quickRevision.bulletRecap!.map((bullet, bIdx) => (
                    <li key={bIdx} className="leading-relaxed">{bullet}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-paper-200 bg-paper-50 flex items-center justify-between text-xs text-slate-500">
          <span>Model: <code>{studyAnalysis.modelVersion}</code> • Review: <code>{studyAnalysis.reviewStatus}</code></span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white font-medium rounded-lg transition cursor-pointer"
          >
            Close Breakdown
          </button>
        </div>

        {/* Floating Animated Gemini AI Blob with Pointer Arrow */}
        {!isChatOpen && (
          <div className="absolute bottom-16 right-5 z-30 flex flex-col items-end pointer-events-auto select-none animate-fadeIn">
            {/* Arrow and Callout pointing to the blob */}
            <div className="flex items-center space-x-1.5 mb-2 bg-navy-950 text-white px-3 py-1.5 rounded-full shadow-xl border border-teal-400/50 backdrop-blur-md animate-floatBob">
              <span className="text-xs font-bold tracking-wide flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
                <span>Chat with the article</span>
              </span>
              <svg
                className="w-4 h-4 text-teal-300 animate-bounceArrow"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </div>

            {/* Wiggling & Morphing Gemini AI Blob */}
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              className="relative group p-1 focus:outline-none cursor-pointer"
              title="Chat with UPSC AI Mentor on this article"
              aria-label="Chat with the article"
            >
              {/* Pulsing ambient glow */}
              <div className="absolute inset-0 rounded-full bg-teal-400/40 blur-md group-hover:blur-lg transition-all animate-pulseGlow" />

              {/* Organic Animated Blob */}
              <div className="relative w-14 h-14 bg-gradient-to-tr from-teal-500 via-indigo-600 to-purple-600 shadow-xl flex items-center justify-center text-white animate-wiggle animate-morphBlob group-hover:scale-110 active:scale-95 transition-transform duration-200">
                <Sparkles className="w-7 h-7 drop-shadow-md animate-pulse" />
              </div>

              {/* Pill badge */}
              <span className="absolute -top-1 -right-1 bg-amber-400 text-navy-950 text-[10px] font-black px-1.5 py-0.2 rounded-full shadow-xs border border-white">
                AI
              </span>
            </button>
          </div>
        )}

        {/* Sliding In-Article AI Chat Drawer */}
        <ArticleChatDrawer
          article={article}
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
        />

      </div>

      {/* Report Issue Modal */}
      {isReportModalOpen && (
        <ReportIssueModal
          articleId={article.id}
          articleTitle={article.title}
          onClose={() => setIsReportModalOpen(false)}
        />
      )}
    </div>
  );
};
