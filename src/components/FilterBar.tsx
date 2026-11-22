'use client';

import React from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { SubjectType, StageType, GSPaperType } from '@/lib/types';

export const UPSC_SUBJECTS: SubjectType[] = [
  'Polity & Governance',
  'History',
  'Geography',
  'Economy',
  'Environment & Ecology',
  'Science & Technology',
  'International Relations',
  'Internal Security',
  'Social Justice',
  'Society',
  'Art & Culture',
  'Ethics',
  'Disaster Management'
];

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedSubject: string;
  onSubjectChange: (sub: string) => void;
  selectedStage: string;
  onStageChange: (st: string) => void;
  selectedPaper: string;
  onPaperChange: (paper: string) => void;
  totalFilteredCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedSubject,
  onSubjectChange,
  selectedStage,
  onStageChange,
  selectedPaper,
  onPaperChange,
  totalFilteredCount
}) => {
  const hasActiveFilters = searchQuery !== '' || selectedSubject !== 'All' || selectedStage !== 'All' || selectedPaper !== 'All';

  const clearAllFilters = () => {
    onSearchChange('');
    onSubjectChange('All');
    onStageChange('All');
    onPaperChange('All');
  };

  return (
    <div className="bg-white border-b border-paper-200 py-3 px-4 sm:px-6 lg:px-8 mb-6 shadow-2xs">
      <div className="max-w-7xl mx-auto space-y-3">
        {/* Search & Stage Filters Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by topic, keyword, article headline, or syllabus code (e.g. Article 262, MPC, Ramsar)..."
              className="w-full pl-9 pr-9 py-2 bg-paper-50 border border-paper-300 rounded-lg text-sm text-navy-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700 transition"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Stage & Paper Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Stage Selector */}
            <div className="flex items-center space-x-1 bg-paper-50 p-1 rounded-lg border border-paper-200">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">Stage:</span>
              {['All', 'Prelims', 'Mains', 'Essay'].map((st) => (
                <button
                  key={st}
                  onClick={() => onStageChange(st)}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    selectedStage === st
                      ? 'bg-teal-700 text-white font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Paper Selector */}
            <div className="flex items-center space-x-1 bg-paper-50 p-1 rounded-lg border border-paper-200">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">Paper:</span>
              {['All', 'GS I', 'GS II', 'GS III', 'GS IV'].map((p) => (
                <button
                  key={p}
                  onClick={() => onPaperChange(p)}
                  className={`px-2 py-1 rounded-md font-medium transition cursor-pointer ${
                    selectedPaper === p
                      ? 'bg-navy-800 text-white font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Clear Filters Button */}
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 font-medium transition cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Horizontal Scrollable Subject Navigation Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
          <button
            onClick={() => onSubjectChange('All')}
            className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer shrink-0 ${
              selectedSubject === 'All'
                ? 'bg-navy-900 text-white'
                : 'bg-paper-100 text-slate-700 hover:bg-paper-200'
            }`}
          >
            All Subjects ({totalFilteredCount})
          </button>

          {UPSC_SUBJECTS.map((subject) => (
            <button
              key={subject}
              onClick={() => onSubjectChange(subject)}
              className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer shrink-0 ${
                selectedSubject === subject
                  ? 'bg-teal-700 text-white font-semibold shadow-2xs'
                  : 'bg-paper-100 text-slate-700 hover:bg-paper-200 hover:text-navy-900'
              }`}
            >
              {subject}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
