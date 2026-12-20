'use client';

import React from 'react';
import { AlertCircle, Calendar, ArrowRight, Info, AlertTriangle } from 'lucide-react';
import { formatEditionDate } from '@/lib/date-utils';

interface StaleDataBannerProps {
  currentEditionDate: string;
  isToday: boolean;
  articleCount: number;
  hasSampleData: boolean;
  latestAvailableDate?: string;
  onSelectLatest: () => void;
}

export const StaleDataBanner: React.FC<StaleDataBannerProps> = ({
  currentEditionDate,
  isToday,
  articleCount,
  hasSampleData,
  latestAvailableDate,
  onSelectLatest
}) => {
  // Case 0: Viewing all editions (default immediate news feed)
  if (currentEditionDate === 'ALL') {
    if (hasSampleData) {
      return (
        <div className="bg-teal-50/70 border-b border-teal-200 px-4 py-2 text-xs text-teal-900">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Info className="w-4 h-4 text-teal-700 shrink-0" />
              <span>
                Showing <strong>all {articleCount} news items</strong> across all editions (includes sample case studies alongside ingested articles). Use the edition selector to filter by a single IST date.
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  // Case 1: Empty edition today
  if (isToday && articleCount === 0) {
    return (
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-xs text-amber-900 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Today's Edition ({formatEditionDate(currentEditionDate)})</strong>: No verified news items have been ingested for today yet. News desks and government gazettes publish throughout the day.
            </span>
          </div>

          {latestAvailableDate && latestAvailableDate !== currentEditionDate && (
            <button
              onClick={onSelectLatest}
              className="inline-flex items-center space-x-1 font-semibold text-amber-950 underline underline-offset-2 hover:text-black cursor-pointer shrink-0"
            >
              <span>View Latest Available Edition ({latestAvailableDate})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Case 2: Browsing past edition
  if (!isToday) {
    return (
      <div className="bg-paper-100 border-b border-paper-300 px-4 py-2.5 text-xs text-slate-700 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              You are viewing an archive daily edition: <strong>{formatEditionDate(currentEditionDate)}</strong> (Asia/Kolkata).
            </span>
          </div>

          <button
            onClick={onSelectLatest}
            className="inline-flex items-center space-x-1 font-semibold text-teal-800 hover:text-teal-950 underline underline-offset-2 cursor-pointer shrink-0"
          >
            <span>Jump to Today's Edition</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Case 3: Sample / Demo data notice
  if (hasSampleData) {
    return (
      <div className="bg-teal-50/70 border-b border-teal-200 px-4 py-2 text-xs text-teal-900">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Info className="w-4 h-4 text-teal-700 shrink-0" />
            <span>
              <strong>Curated Demonstration Edition:</strong> Articles are structured sample case studies illustrating the 9-point UPSC syllabus rubric, static references, and verified PYQ matching. Trigger "Refresh" to pull live feeds.
            </span>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
