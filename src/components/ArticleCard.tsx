'use client';

import React from 'react';
import { Bookmark, ExternalLink, ArrowRight, BookOpen, Sparkles, Building2, Newspaper } from 'lucide-react';
import { Article } from '@/lib/types';

interface ArticleCardProps {
  article: Article;
  onOpenStudyView: (article: Article) => void;
  onToggleBookmark: (articleId: string) => void;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  onOpenStudyView,
  onToggleBookmark
}) => {
  const { classification, sources, isBookmarked } = article;

  // Determine primary source badge
  const primarySource = sources.find(s => s.isPrimary) || sources[0];
  const isOfficial = primarySource?.sourceType === 'official_primary';

  // Importance styling
  const isHighImportance = classification.importanceScore >= 4;

  return (
    <article className="group bg-white rounded-xl border border-paper-200 hover:border-paper-400 p-5 sm:p-6 transition-all duration-200 shadow-2xs hover:shadow-xs flex flex-col justify-between relative">
      <div>
        {/* Top Badges & Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* GS Paper Badge */}
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-navy-900 text-white">
              {classification.paper}
            </span>

            {/* Primary Subject Chip */}
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-paper-100 text-navy-800 border border-paper-200">
              {classification.primarySubject}
            </span>

            {/* Stage Chip */}
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-teal-50 text-teal-800 border border-teal-200">
              {classification.stage}
            </span>

            {/* Importance Indicator */}
            {isHighImportance && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200"
                title={classification.importanceReason}
              >
                <Sparkles className="w-3 h-3 mr-1 text-amber-600" />
                HIGH PRIORITY
              </span>
            )}
          </div>

          {/* Bookmark Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(article.id);
            }}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              isBookmarked
                ? 'bg-teal-50 border-teal-300 text-teal-700'
                : 'bg-paper-50 border-paper-200 text-slate-400 hover:text-slate-600 hover:bg-paper-100'
            }`}
            title={isBookmarked ? 'Remove from Saved Revision' : 'Save for Revision'}
            aria-label="Bookmark article"
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-teal-700' : ''}`} />
          </button>
        </div>

        {/* Headline */}
        <h3
          onClick={() => onOpenStudyView(article)}
          className="text-base sm:text-lg font-bold text-navy-950 font-serif leading-snug tracking-tight mb-2 group-hover:text-teal-900 transition cursor-pointer"
        >
          {article.title}
        </h3>

        {/* Concise Significance / Excerpt */}
        <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
          {article.excerpt}
        </p>

        {/* Official Syllabus Phrase Connection */}
        <div className="bg-paper-50/80 rounded-lg p-2.5 border border-paper-200 text-xs text-slate-600 mb-4">
          <div className="flex items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            <BookOpen className="w-3 h-3 mr-1 text-teal-700" />
            <span>Syllabus Link: {classification.officialSyllabusPhrase}</span>
          </div>
          <p className="text-xs text-slate-700 italic">
            "{classification.syllabusConnectionExplanation}"
          </p>
        </div>
      </div>

      {/* Card Footer: Source Info & Action */}
      <div className="pt-3 border-t border-paper-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs">
        <div className="flex items-center space-x-2 text-slate-500">
          {/* Source Type Icon */}
          {isOfficial ? (
            <span className="inline-flex items-center text-[11px] font-medium text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              <Building2 className="w-3 h-3 mr-1" />
              Primary Official Source
            </span>
          ) : (
            <span className="inline-flex items-center text-[11px] font-medium text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
              <Newspaper className="w-3 h-3 mr-1 text-slate-500" />
              {article.publisher}
            </span>
          )}

          <span className="text-slate-300">•</span>
          <span className="text-[11px] text-slate-500">{article.publishedAtIstFormatted}</span>
        </div>

        {/* Study Button */}
        <button
          onClick={() => onOpenStudyView(article)}
          className="inline-flex items-center justify-center space-x-1 px-3 py-1.5 rounded-lg bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold transition shadow-2xs group-hover:bg-teal-700 cursor-pointer"
        >
          <span>Study 9-Point Breakdown</span>
          <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
        </button>
      </div>
    </article>
  );
};
