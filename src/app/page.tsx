'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { Header } from '@/components/Header';
import { FilterBar } from '@/components/FilterBar';
import { ArticleCard } from '@/components/ArticleCard';
import { ArticleDetailModal } from '@/components/ArticleDetailModal';
import { QuickRevisionDeck } from '@/components/QuickRevisionDeck';
import { SourcesModal } from '@/components/SourcesModal';
import { GeminiSettingsModal } from '@/components/GeminiSettingsModal';
import { StaleDataBanner } from '@/components/StaleDataBanner';
import { Article, EditionInfo } from '@/lib/types';
import { getCurrentIndiaDateString } from '@/lib/date-utils';
import { getAdminAuthHeaders } from '@/lib/admin-auth-client';
import { BookOpen, RefreshCw, AlertCircle, BookmarkX, Sparkles } from 'lucide-react';

export default function HomePage() {
  const [currentEditionDate, setCurrentEditionDate] = useState<string>('ALL');
  const [editions, setEditions] = useState<EditionInfo[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  
  // Navigation & View State
  const [activeTab, setActiveTab] = useState<'all' | 'saved' | 'revision'>('all');
  const [isSourcesModalOpen, setIsSourcesModalOpen] = useState(false);
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false);
  const [aiActive, setAiActive] = useState(false);
  const [aiStatusLabel, setAiStatusLabel] = useState('AI Settings');
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedStage, setSelectedStage] = useState('All');
  const [selectedPaper, setSelectedPaper] = useState('All');
  
  // Loading & Ingestion States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetch Available Editions
  const fetchEditionsList = async () => {
    try {
      const res = await fetch('/api/editions');
      if (!res.ok) {
        console.warn('Editions API returned status', res.status);
        return;
      }
      const data = await res.json();
      if (data.success && data.editions?.length > 0) {
        setEditions(data.editions);
      }
    } catch (err) {
      console.error('Failed to load editions:', err);
    }
  };

  // Fetch Articles for Selected Edition or Saved Tab
  const fetchArticlesData = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      if (activeTab === 'saved') {
        params.append('onlyBookmarked', 'true');
      } else {
        params.append('editionDateIndia', currentEditionDate);
      }

      if (selectedSubject !== 'All') params.append('subject', selectedSubject);
      if (selectedStage !== 'All') params.append('stage', selectedStage);
      if (selectedPaper !== 'All') params.append('paper', selectedPaper);
      if (searchQuery.trim()) params.append('searchQuery', searchQuery.trim());

      const res = await fetch(`/api/articles?${params.toString()}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error || `Unable to load daily edition (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (data.success) {
        setArticles(data.articles || []);
      } else {
        setFetchError(data.error || 'Failed to retrieve articles.');
      }
    } catch (err: any) {
      setFetchError(err.message || 'Network error connecting to study server.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAiStatus = async () => {
    try {
      const res = await fetch('/api/articles/reclassify');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && data.config) {
        const active = Boolean(data.config.hasGeminiKey && data.config.provider === 'gemini');
        setAiActive(active);
        setAiStatusLabel(active ? 'Gemini AI Configured' : 'Fallback Rules Mode');
      }
    } catch {}
  };

  useEffect(() => {
    fetchEditionsList();
    fetchAiStatus();
  }, []);

  useEffect(() => {
    fetchArticlesData();
  }, [currentEditionDate, activeTab, selectedSubject, selectedStage, selectedPaper, searchQuery]);

  // User-triggered Refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: getAdminAuthHeaders()
      });
      if (res.status === 401) {
        setFetchError('Admin password required to refresh feeds. Open AI Settings to enter it.');
        return;
      }
      await res.json().catch(() => null);
      await fetchEditionsList();
      await fetchArticlesData();
    } catch (err) {
      console.error('Refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Optimistic Bookmark Toggle
  const handleToggleBookmark = async (articleId: string) => {
    // Optimistic UI update
    setArticles(prev => prev.map(a => {
      if (a.id === articleId) {
        return { ...a, isBookmarked: !a.isBookmarked };
      }
      return a;
    }));

    if (selectedArticle && selectedArticle.id === articleId) {
      setSelectedArticle(prev => prev ? { ...prev, isBookmarked: !prev.isBookmarked } : null);
    }

    try {
      await fetch(`/api/articles/${articleId}/bookmark`, { method: 'POST' });
      await fetchEditionsList();
    } catch (err) {
      console.error('Bookmark toggle error:', err);
    }
  };

  // Open Full Article Study View (auto-enriches with Gemini if configured)
  const handleOpenStudyView = async (article: Article) => {
    setSelectedArticle(article);
    try {
      const res = await fetch(`/api/articles/${article.id}`);
      const data = await res.json();
      if (data.success && data.article) {
        setSelectedArticle(data.article);
        setArticles(prev => prev.map(a => (a.id === data.article.id ? data.article : a)));
      }
    } catch {
      // Keep initial article if fetch fails
    }
  };

  const handleArticleUpdated = (updated: Article) => {
    setSelectedArticle(updated);
    setArticles(prev => prev.map(a => (a.id === updated.id ? updated : a)));
  };

  // Saved Count
  const savedCount = useMemo(() => {
    return articles.filter(a => a.isBookmarked).length;
  }, [articles]);

  const activeEdition = editions.find(e => e.dateIndia === currentEditionDate);
  const isToday = currentEditionDate === 'ALL' ? false : (activeEdition?.isToday ?? (currentEditionDate === getCurrentIndiaDateString()));
  const hasSampleData = activeEdition?.isSampleEdition || articles.some(a => a.isSample);
  const latestAvailable = editions.find(e => e.articleCount > 0)?.dateIndia;

  return (
    <div className="min-h-screen flex flex-col bg-paper-50 font-sans selection:bg-teal-100 selection:text-teal-950">
      
      {/* Top Header */}
      <Header
        currentEditionDate={currentEditionDate}
        editions={editions}
        onSelectEdition={(d) => setCurrentEditionDate(d)}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        lastRefreshedUtc={activeEdition?.lastRefreshedUtc || editions.find(e => e.articleCount > 0)?.lastRefreshedUtc}
        activeTab={activeTab}
        onTabChange={(t) => setActiveTab(t)}
        savedCount={savedCount}
        onOpenSourcesModal={() => setIsSourcesModalOpen(true)}
        onOpenGeminiModal={() => setIsGeminiModalOpen(true)}
        aiActive={aiActive}
        aiStatusLabel={aiStatusLabel}
      />

      {/* Stale / Past / Sample Data Notice */}
      <StaleDataBanner
        currentEditionDate={currentEditionDate}
        isToday={isToday}
        articleCount={articles.length}
        hasSampleData={hasSampleData}
        latestAvailableDate={latestAvailable}
        onSelectLatest={() => {
          if (latestAvailable) setCurrentEditionDate(latestAvailable);
        }}
      />

      {/* Main Content Body */}
      {activeTab === 'revision' ? (
        <main className="flex-1">
          <QuickRevisionDeck
            articles={articles}
            onOpenStudyView={handleOpenStudyView}
            onExitRevisionMode={() => setActiveTab('all')}
          />
        </main>
      ) : (
        <main className="flex-1 pb-16">
          {/* Filter & Search Bar */}
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedSubject={selectedSubject}
            onSubjectChange={setSelectedSubject}
            selectedStage={selectedStage}
            onStageChange={setSelectedStage}
            selectedPaper={selectedPaper}
            onPaperChange={setSelectedPaper}
            totalFilteredCount={articles.length}
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            
            {/* View Mode Header */}
            {activeTab === 'saved' && (
              <div className="mb-6 p-4 bg-teal-50/60 rounded-xl border border-teal-200 flex items-center justify-between text-xs text-teal-950">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  <span>
                    Viewing <strong>{articles.length}</strong> saved article{articles.length === 1 ? '' : 's'} across your study session.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('all')}
                  className="font-semibold text-teal-800 hover:text-teal-950 underline underline-offset-2 cursor-pointer"
                >
                  Return to Daily Edition
                </button>
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
                {[1, 2, 3].map(n => (
                  <div key={n} className="bg-white rounded-xl border border-paper-200 p-6 space-y-4">
                    <div className="h-4 bg-paper-200 rounded w-1/3"></div>
                    <div className="h-6 bg-paper-200 rounded w-4/5"></div>
                    <div className="h-16 bg-paper-100 rounded"></div>
                    <div className="h-4 bg-paper-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            )}

            {/* Error State */}
            {fetchError && !isLoading && (
              <div className="p-8 bg-white rounded-2xl border border-rose-200 text-center max-w-lg mx-auto my-8">
                <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
                <h3 className="text-base font-bold text-navy-950 mb-1">
                  Unable to Load Daily Edition
                </h3>
                <p className="text-xs text-slate-500 mb-4">{fetchError}</p>
                <button
                  onClick={fetchArticlesData}
                  className="px-4 py-2 bg-navy-900 text-white rounded-lg text-xs font-semibold hover:bg-navy-800 transition cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Empty State */}
            {!isLoading && !fetchError && articles.length === 0 && (
              <div className="bg-white rounded-2xl border border-paper-200 p-10 text-center max-w-lg mx-auto my-12 shadow-2xs">
                {activeTab === 'saved' ? (
                  <>
                    <BookmarkX className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-navy-950 font-serif mb-1">
                      No Saved Articles Yet
                    </h3>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                      Click the bookmark icon on any article card to save high-priority topics for focused pre-exam revision.
                    </p>
                    <button
                      onClick={() => setActiveTab('all')}
                      className="px-4 py-2 bg-teal-800 text-white rounded-lg text-xs font-semibold hover:bg-teal-900 transition cursor-pointer"
                    >
                      Browse Daily Feed
                    </button>
                  </>
                ) : (
                  <>
                    <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-navy-950 font-serif mb-1">
                      No Matching Articles Found
                    </h3>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                      No stories match your current filters for {currentEditionDate}. Try clearing your search keyword or switching subjects.
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedSubject('All');
                        setSelectedStage('All');
                        setSelectedPaper('All');
                      }}
                      className="px-4 py-2 bg-teal-800 text-white rounded-lg text-xs font-semibold hover:bg-teal-900 transition cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Articles Grid */}
            {!isLoading && !fetchError && articles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    onOpenStudyView={handleOpenStudyView}
                    onToggleBookmark={handleToggleBookmark}
                  />
                ))}
              </div>
            )}

          </div>
        </main>
      )}

      {/* Detailed Study Breakdown Modal */}
      {selectedArticle && (
        <ArticleDetailModal
          article={selectedArticle}
          onClose={() => setSelectedArticle(null)}
          onToggleBookmark={handleToggleBookmark}
          onArticleUpdated={handleArticleUpdated}
        />
      )}

      {/* Configured Sources Modal */}
      {isSourcesModalOpen && (
        <SourcesModal onClose={() => setIsSourcesModalOpen(false)} />
      )}

      {/* AI Settings Modal */}
      {isGeminiModalOpen && (
        <GeminiSettingsModal
          onClose={() => {
            setIsGeminiModalOpen(false);
            fetchAiStatus();
          }}
          onReclassified={() => {
            fetchEditionsList();
            fetchArticlesData();
            fetchAiStatus();
          }}
        />
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-paper-200 bg-white py-6 text-xs text-slate-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <img src="/gyan-khosh-logo.png" alt="Gyan Khosh" className="h-6 w-auto object-contain mix-blend-multiply" />
            <span>•</span>
            <span>Canonical Edition: Asia/Kolkata</span>
          </div>
          <p className="text-slate-400">
            Engineered for high-yield UPSC CSE Prelims, Mains, and Essay preparation.
          </p>
        </div>
      </footer>

    </div>
  );
}
