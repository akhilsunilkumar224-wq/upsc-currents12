'use client';

import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, Building2, Newspaper, ExternalLink, CheckCircle2, AlertCircle } from 'lucide-react';
import { Source, IngestionRun } from '@/lib/types';
import { formatToIstDateTime } from '@/lib/date-utils';

interface SourcesModalProps {
  onClose: () => void;
}

export const SourcesModal: React.FC<SourcesModalProps> = ({ onClose }) => {
  const [sources, setSources] = useState<Source[]>([]);
  const [lastRun, setLastRun] = useState<IngestionRun | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSourcesAndRun() {
      try {
        const [srcRes, ingRes] = await Promise.all([
          fetch('/api/sources'),
          fetch('/api/ingest')
        ]);
        const srcData = await srcRes.json();
        const ingData = await ingRes.json();
        if (srcData.success) setSources(srcData.sources);
        if (ingData.success) setLastRun(ingData.lastRun);
      } catch (err) {
        console.error('Failed to load sources modal data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadSourcesAndRun();
  }, []);

  return (
    <div className="fixed inset-0 z-60 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-paper-300 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-paper-200 bg-paper-50 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-lg bg-teal-800 text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-navy-950 font-serif">
                Configured Source Allowlist & Ingestion Audit
              </h3>
              <p className="text-xs text-slate-500">
                Official primary channels and verified journalism with bounded retries
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-paper-300 text-slate-400 hover:text-slate-700 hover:bg-paper-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
          
          {/* Audit Record Summary */}
          {lastRun && (
            <div className="bg-paper-50 rounded-xl p-4 border border-paper-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                  Latest Ingestion Audit Status
                </span>
                <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                  lastRun.status === 'success'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {lastRun.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-slate-600">
                <div>
                  <span className="text-slate-400 block text-[10px]">Run Started:</span>
                  <strong>{formatToIstDateTime(lastRun.startedAtUtc)}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Total Processed:</span>
                  <strong>{lastRun.totalIngested} stories</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Fault Isolation:</span>
                  <span className="text-teal-700 font-semibold">Active & Monitored</span>
                </div>
              </div>
            </div>
          )}

          {/* Sources List */}
          <div>
            <h4 className="font-bold text-navy-900 text-xs uppercase tracking-wider mb-3">
              Configured Allowlist Sources ({sources.length}):
            </h4>

            <div className="space-y-3">
              {sources.map(source => (
                <div key={source.id} className="p-3.5 rounded-xl border border-paper-200 bg-white shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {source.type === 'official_primary' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Building2 className="w-3 h-3 mr-1" />
                          Official Primary
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          <Newspaper className="w-3 h-3 mr-1" />
                          Reputable Journalism
                        </span>
                      )}
                      <strong className="text-sm font-bold text-navy-900">{source.name}</strong>
                    </div>

                    <a
                      href={source.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-teal-700 hover:text-teal-900 text-xs inline-flex items-center space-x-0.5"
                    >
                      <span>Visit Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {source.reliabilityNotes}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-paper-100">
                    <span>Code: <code>{source.code}</code></span>
                    <span>Status: <strong className="text-teal-700">Enabled</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ethical & Legal Guardrails */}
          <div className="bg-teal-50/50 p-4 rounded-xl border border-teal-200 text-xs text-teal-950 space-y-1.5">
            <div className="flex items-center font-bold text-teal-900">
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-teal-700" />
              <span>Ethical Web Ingestion Principles</span>
            </div>
            <p className="leading-relaxed">
              Our ingestion engine strictly queries public RSS endpoints, open government disclosures, and respects robots.txt directives and rate limits. We do not bypass paywalls or store copyrighted full-text articles; all analyses are original synthesis mapped to the UPSC syllabus.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-paper-200 bg-paper-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
