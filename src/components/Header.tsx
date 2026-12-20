'use client';

import React, { useState } from 'react';
import { Calendar, Clock, RefreshCw, BookMarked, Layers, ShieldCheck, ChevronDown, CheckCircle2, Sparkles } from 'lucide-react';
import { EditionInfo } from '@/lib/types';
import { formatEditionDate, formatToIstDateTime } from '@/lib/date-utils';

interface HeaderProps {
  currentEditionDate: string;
  editions: EditionInfo[];
  onSelectEdition: (date: string) => void;
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
  lastRefreshedUtc?: string;
  activeTab: 'all' | 'saved' | 'revision';
  onTabChange: (tab: 'all' | 'saved' | 'revision') => void;
  savedCount: number;
  onOpenSourcesModal: () => void;
  onOpenGeminiModal?: () => void;
  aiStatusLabel?: string;
  aiActive?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentEditionDate,
  editions,
  onSelectEdition,
  onRefresh,
  isRefreshing,
  lastRefreshedUtc,
  activeTab,
  onTabChange,
  savedCount,
  onOpenSourcesModal,
  onOpenGeminiModal,
  aiStatusLabel,
  aiActive
}) => {
  const [isEditionDropdownOpen, setIsEditionDropdownOpen] = useState(false);

  const activeEdition = editions.find(e => e.dateIndia === currentEditionDate);
  const isToday = activeEdition?.isToday ?? false;

  return (
    <header className="border-b border-paper-200 bg-white/90 backdrop-blur-md sticky top-0 z-30 transition-all shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Info Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 border-b border-paper-100 text-xs text-slate-500 gap-2">
          <div className="flex items-center space-x-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-teal-50 text-teal-800 border border-teal-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mr-1.5 animate-pulse"></span>
              Canonical Timezone: Asia/Kolkata (IST, UTC+05:30)
            </span>
            <span className="hidden md:inline text-slate-400">•</span>
            <div className="flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Last Refreshed: <strong className="text-slate-700 font-medium">{formatToIstDateTime(lastRefreshedUtc)}</strong></span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onOpenGeminiModal}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-semibold border shadow-2xs transition cursor-pointer ${
                aiActive
                  ? 'bg-gradient-to-r from-teal-50 to-indigo-50 text-teal-900 border-teal-200/80 hover:border-teal-400'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-400'
              }`}
              title="Open AI classifier and model settings"
            >
              <Sparkles className={`w-3.5 h-3.5 ${aiActive ? 'text-teal-700' : 'text-amber-700'}`} />
              <span>{aiStatusLabel || 'AI Settings'}</span>
            </button>
            <span className="text-slate-300">|</span>
            <button
              onClick={onOpenSourcesModal}
              className="inline-flex items-center space-x-1 text-slate-600 hover:text-teal-700 transition font-medium cursor-pointer"
              title="View configured source allowlist and audit status"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Verified Sources & Audit</span>
            </button>
          </div>
        </div>

        {/* Main Header Navigation */}
        <div className="py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start md:items-center space-x-4">
            <div className="bg-teal-800 text-white p-2.5 rounded-xl shadow-xs">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-navy-900 font-serif flex items-center">
                  <span>UPSC</span>
                  <span className="text-teal-700">.</span>
                  <span className="bg-gradient-to-r from-teal-700 via-indigo-600 to-purple-700 bg-clip-text text-transparent">Currents</span>
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                  UPSC CSE
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Real-time, syllabus-mapped study intelligence, Prelims concepts, Mains frameworks & AI Mentor
              </p>
            </div>
          </div>

          {/* Edition Selector & Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Edition Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsEditionDropdownOpen(!isEditionDropdownOpen)}
                className="inline-flex items-center space-x-2 bg-paper-50 hover:bg-paper-100 text-navy-900 px-3.5 py-2 rounded-lg border border-paper-300 font-medium text-sm transition shadow-2xs focus:ring-2 focus:ring-teal-700 cursor-pointer"
                aria-expanded={isEditionDropdownOpen}
              >
                <Calendar className="w-4 h-4 text-teal-700" />
                <span>{currentEditionDate === 'ALL' ? 'All Editions' : formatEditionDate(currentEditionDate)}</span>
                {isToday && currentEditionDate !== 'ALL' && (
                  <span className="ml-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-teal-100 text-teal-800">
                    TODAY
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isEditionDropdownOpen && (
                <div className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-64 bg-white rounded-xl shadow-lg border border-paper-200 py-1.5 z-50">
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-paper-100">
                    Select Daily Edition (IST)
                  </div>
                  <div className="max-h-60 overflow-y-auto py-1">
                    <button
                      onClick={() => {
                        onSelectEdition('ALL');
                        setIsEditionDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-paper-100 transition cursor-pointer ${
                        currentEditionDate === 'ALL' ? 'bg-teal-50/70 font-semibold text-teal-900' : 'text-slate-700'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span>All Editions</span>
                        <span className="text-[10px] text-slate-400">
                          Show all ingested news across all IST dates
                        </span>
                      </div>
                      {currentEditionDate === 'ALL' && (
                        <CheckCircle2 className="w-4 h-4 text-teal-700" />
                      )}
                    </button>
                    {editions.map(edition => (
                      <button
                        key={edition.dateIndia}
                        onClick={() => {
                          onSelectEdition(edition.dateIndia);
                          setIsEditionDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-paper-100 transition cursor-pointer ${
                          edition.dateIndia === currentEditionDate ? 'bg-teal-50/70 font-semibold text-teal-900' : 'text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span>{edition.formattedDate}</span>
                          <span className="text-[10px] text-slate-400">
                            {edition.articleCount} {edition.articleCount === 1 ? 'story' : 'stories'}
                            {edition.isToday && ' • Today'}
                          </span>
                        </div>
                        {edition.dateIndia === currentEditionDate && (
                          <CheckCircle2 className="w-4 h-4 text-teal-700" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Refresh Button */}
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center space-x-1.5 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg border border-paper-300 font-medium text-xs transition disabled:opacity-50 cursor-pointer shadow-2xs"
              title="Trigger on-demand fetch of official and news feeds"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-teal-700' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            {/* Navigation Mode Tabs */}
            <div className="inline-flex p-1 bg-paper-100 rounded-lg border border-paper-200">
              <button
                onClick={() => onTabChange('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-white text-navy-900 shadow-2xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Today's Feed
              </button>
              <button
                onClick={() => onTabChange('saved')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center space-x-1 transition cursor-pointer ${
                  activeTab === 'saved'
                    ? 'bg-white text-teal-800 shadow-2xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5 mr-1" />
                <span>Saved ({savedCount})</span>
              </button>
              <button
                onClick={() => onTabChange('revision')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'revision'
                    ? 'bg-white text-amber-800 shadow-2xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Quick Revision
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
