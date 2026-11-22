'use client';

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, CheckCircle2, RotateCcw } from 'lucide-react';
import { Article } from '@/lib/types';

interface QuickRevisionDeckProps {
  articles: Article[];
  onOpenStudyView: (article: Article) => void;
  onExitRevisionMode: () => void;
}

export const QuickRevisionDeck: React.FC<QuickRevisionDeckProps> = ({
  articles,
  onOpenStudyView,
  onExitRevisionMode
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revisedIds, setRevisedIds] = useState<Set<string>>(new Set());

  if (!articles || articles.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-paper-300 p-8 text-center max-w-xl mx-auto my-12">
        <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-navy-950 font-serif mb-1">
          No Articles to Revise
        </h3>
        <p className="text-xs text-slate-500 mb-6">
          There are no items currently available in this view. Bookmark articles or select a daily edition with coverage.
        </p>
        <button
          onClick={onExitRevisionMode}
          className="px-4 py-2 bg-teal-800 text-white rounded-lg text-xs font-semibold hover:bg-teal-900 transition cursor-pointer"
        >
          Return to Daily Feed
        </button>
      </div>
    );
  }

  const currentArticle = articles[currentIndex];
  const { studyAnalysis, classification } = currentArticle;
  const quickRevision = studyAnalysis?.quickRevision;
  const isRevised = revisedIds.has(currentArticle.id);

  const toggleRevised = () => {
    const updated = new Set(revisedIds);
    if (updated.has(currentArticle.id)) {
      updated.delete(currentArticle.id);
    } else {
      updated.add(currentArticle.id);
    }
    setRevisedIds(updated);
  };

  const handleNext = () => {
    if (currentIndex < articles.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      {/* Top Deck Bar */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onExitRevisionMode}
          className="text-xs font-medium text-slate-600 hover:text-navy-900 inline-flex items-center space-x-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          <span>Back to Feed</span>
        </button>

        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <span>Card <strong>{currentIndex + 1}</strong> of <strong>{articles.length}</strong></span>
          <span>•</span>
          <span className="text-teal-700 font-semibold">{revisedIds.size} Marked Revised</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-paper-200 h-1.5 rounded-full overflow-hidden mb-6">
        <div
          className="bg-teal-700 h-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / articles.length) * 100}%` }}
        />
      </div>

      {/* Active Revision Card */}
      <div className="bg-white rounded-2xl border border-paper-300 p-6 sm:p-8 shadow-md relative">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-navy-900 text-white">
              {classification.paper}
            </span>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
              {classification.primarySubject}
            </span>
          </div>

          <button
            onClick={toggleRevised}
            className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
              isRevised
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-paper-100 text-slate-600 hover:bg-paper-200 border border-paper-300'
            }`}
          >
            <CheckCircle2 className={`w-3.5 h-3.5 ${isRevised ? 'text-emerald-700' : 'text-slate-400'}`} />
            <span>{isRevised ? 'Revised' : 'Mark as Revised'}</span>
          </button>
        </div>

        <h3 className="text-lg sm:text-xl font-bold text-navy-950 font-serif leading-snug mb-5">
          {currentArticle.title}
        </h3>

        {/* 4-Box Flashcard Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6 text-xs sm:text-sm">
          <div className="bg-paper-50 p-4 rounded-xl border border-paper-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Core Issue:
            </span>
            <p className="text-slate-800 leading-relaxed font-medium">
              {quickRevision?.coreIssue || currentArticle.excerpt}
            </p>
          </div>

          <div className="bg-paper-50 p-4 rounded-xl border border-paper-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
              Static Reference Link:
            </span>
            <p className="text-slate-800 leading-relaxed font-medium">
              {quickRevision?.staticLink || 'Standard Reference Guide'}
            </p>
          </div>

          <div className="bg-teal-50/60 p-4 rounded-xl border border-teal-200">
            <span className="text-[11px] font-bold text-teal-900 uppercase tracking-wider block mb-1">
              Prelims Takeaway:
            </span>
            <p className="text-teal-950 leading-relaxed font-medium">
              {quickRevision?.prelimsTakeaway || 'Verify statutory/constitutional basis.'}
            </p>
          </div>

          <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-200">
            <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider block mb-1">
              Mains Angle:
            </span>
            <p className="text-blue-950 leading-relaxed font-medium">
              {quickRevision?.mainsAngle || 'Structure along administrative and socio-economic dimensions.'}
            </p>
          </div>
        </div>

        {quickRevision?.keyCaveat && (
          <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-xs text-amber-900 mb-6">
            <strong>Key Caveat:</strong> {quickRevision.keyCaveat}
          </div>
        )}

        {/* Card Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-paper-200">
          <button
            onClick={() => onOpenStudyView(currentArticle)}
            className="text-xs font-semibold text-teal-800 hover:text-teal-950 underline underline-offset-2 cursor-pointer"
          >
            Read Complete 9-Section Study Breakdown →
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-3.5 py-1.5 rounded-lg border border-paper-300 text-xs font-semibold text-slate-700 hover:bg-paper-100 disabled:opacity-40 transition cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex === articles.length - 1}
              className="px-4 py-1.5 rounded-lg bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold disabled:opacity-40 transition cursor-pointer inline-flex items-center space-x-1"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
