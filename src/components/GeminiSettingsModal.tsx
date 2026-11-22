'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, RefreshCw, Key, Shield, Cpu, HelpCircle } from 'lucide-react';

interface GeminiSettingsModalProps {
  onClose: () => void;
  onReclassified: () => void;
}

export const GeminiSettingsModal: React.FC<GeminiSettingsModalProps> = ({
  onClose,
  onReclassified
}) => {
  const [apiKey, setApiKey] = useState('');
  const [hasExistingKey, setHasExistingKey] = useState(false);
  const [modelName, setModelName] = useState('gemini-flash-lite-latest');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [activeProvider, setActiveProvider] = useState<'gemini' | 'academic-rubric'>('academic-rubric');
  
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  
  const [isReclassifying, setIsReclassifying] = useState(false);
  const [reclassifyResult, setReclassifyResult] = useState<string | null>(null);

  // Load current configuration
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/articles/reclassify');
        const data = await res.json();
        if (data.success && data.config) {
          setHasExistingKey(data.config.hasGeminiKey);
          setModelName(data.config.modelName || 'gemini-flash-lite-latest');
          setActiveProvider(data.config.provider || (data.config.hasGeminiKey ? 'gemini' : 'academic-rubric'));
        }
      } catch (err) {
        console.error('Failed to load classifier settings:', err);
      }
    }
    loadConfig();
  }, []);

  const handleTestKey = async () => {
    if (!apiKey.trim() && !hasExistingKey) {
      setTestResult({ success: false, message: 'Please enter a Gemini API Key first.' });
      return;
    }
    setIsTesting(true);
    setTestResult(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch('/api/articles/reclassify', {
        method: 'PUT',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testKeyOnly: true,
          geminiApiKey: apiKey.trim(),
          modelName
        })
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (data.success) {
        setTestResult({ success: true, message: data.message || 'Gemini API connection verified successfully!' });
        if (data.suggestedModel) {
          setModelName(data.suggestedModel);
        }
        if (Array.isArray(data.availableModels) && data.availableModels.length > 0) {
          setAvailableModels(data.availableModels);
        }
        setHasExistingKey(true);
        setActiveProvider('gemini');
      } else {
        setTestResult({ success: false, message: data.message || 'API connection failed. Check your key.' });
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        setTestResult({ success: false, message: 'Connection test timed out (10s). Check network connectivity.' });
      } else {
        setTestResult({ success: false, message: err.message || 'Network error connecting to Gemini API.' });
      }
    } finally {
      setIsTesting(false);
    }
  };

  const handleReclassifyAll = async () => {
    setIsReclassifying(true);
    setReclassifyResult(null);
    try {
      const res = await fetch('/api/articles/reclassify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: apiKey.trim() || undefined,
          modelName
        })
      });
      const data = await res.json();
      if (data.success) {
        setReclassifyResult(data.message || 'All articles re-classified successfully!');
        if (apiKey.trim()) {
          setHasExistingKey(true);
          setActiveProvider('gemini');
        }
        onReclassified();
      } else {
        setReclassifyResult(`Error: ${data.error || 'Failed to re-classify.'}`);
      }
    } catch (err: any) {
      setReclassifyResult(`Error: ${err.message || 'Network error during re-classification.'}`);
    } finally {
      setIsReclassifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-paper-300 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-paper-200 bg-paper-50 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-lg bg-teal-800 text-white">
              <Sparkles className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-navy-950 font-serif">
                AI Subject Classifier (Gemini & Academic Engine)
              </h3>
              <p className="text-xs text-slate-500">
                Guarantees accurate subject classification aligned with UPSC CSE syllabus boundaries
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

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
          
          {/* Active Classifier Banner */}
          <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/60 flex items-center justify-between text-xs text-teal-950">
            <div className="flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-teal-700" />
              <span>
                Active Classifier: <strong>{hasExistingKey ? `Google Gemini AI (${modelName})` : 'High-Precision Academic Rubric Engine'}</strong>
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-300 uppercase">
              {hasExistingKey ? 'Gemini AI Active' : 'Academic Fallback Active'}
            </span>
          </div>

          {/* Core Rule Explanation */}
          <div className="bg-paper-50 p-4 rounded-xl border border-paper-200 text-xs space-y-2">
            <h4 className="font-bold text-navy-900 uppercase tracking-wider text-[11px] flex items-center">
              <Shield className="w-3.5 h-3.5 mr-1 text-teal-700" />
              <span>Multi-Subject Recognition & Classification Standards</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-700 leading-relaxed">
              <li>
                <strong>Multi-Subject Correlations:</strong> Recognizes that single news developments correlate with multiple UPSC subjects (e.g., Digital Governance spans <em>Polity & Governance</em> and <em>Science & Technology</em>; Border Agreements span <em>International Relations</em> and <em>History</em>).
              </li>
              <li>
                <strong>Panchayati Raj & Zila Panchayat (ZP):</strong> Strictly classified under <strong>Polity & Governance (GS II)</strong>. Never mislabeled as Science & Technology, even when digital portals or administrative tools are mentioned.
              </li>
              <li>
                <strong>Banking & Central Bank (RBI):</strong> Repo rates, VRR auctions, and liquidity measures strictly classified under <strong>Economy (GS III)</strong>.
              </li>
              <li>
                <strong>Science & Technology:</strong> Reserved strictly for real space missions (ISRO), semiconductor fabrication, quantum computing, and biotechnology breakthroughs. Substring matches like naked 'ai' in 'chair' or 'affairs' are completely eliminated.
              </li>
            </ul>
          </div>

          {/* Gemini API Key Configuration Form */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-navy-900 text-xs">
                Gemini API Key (Google AI Studio):
              </label>
              {hasExistingKey && (
                <span className="text-[11px] text-emerald-700 font-semibold flex items-center">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Key configured in environment
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={hasExistingKey ? "•••••••••••••••••••••••••••••••• (Key Configured - enter new to override)" : "Enter AIzaSy... from Google AI Studio"}
                  className="w-full pl-9 pr-3 py-2 bg-paper-50 border border-paper-300 rounded-lg text-xs font-mono text-slate-800 focus:bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
                />
              </div>

              <button
                type="button"
                onClick={handleTestKey}
                disabled={isTesting}
                className="px-3 py-2 bg-white border border-paper-300 hover:bg-paper-100 rounded-lg text-xs font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50 shrink-0"
              >
                {isTesting ? 'Testing...' : 'Test Connection'}
              </button>
            </div>

            {testResult && (
              <div className={`p-2.5 rounded-lg border text-xs flex items-center space-x-1.5 ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {testResult.success ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                <span>{testResult.message}</span>
              </div>
            )}

            {/* Model Selection */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Gemini Model:
                </label>
                <select
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full p-2 bg-paper-50 border border-paper-300 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-teal-700 font-medium"
                >
                  <option value="gemini-flash-lite-latest">Gemini Flash Lite (Fast & Reliable - Recommended)</option>
                  <option value="gemini-flash-latest">Gemini Flash Latest</option>
                  <option value="gemini-3.8-flash">Gemini 3.8 Flash</option>
                  <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite</option>
                  <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                  {availableModels.filter(m => ![
                    'gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-3.8-flash',
                    'gemini-3.5-flash-lite', 'gemini-2.0-flash', 'gemini-1.5-flash'
                  ].includes(m)).map(m => (
                    <option key={m} value={m}>{m} (Active on your API Key)</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Fallback Engine:
                </label>
                <div className="p-2 bg-paper-100 border border-paper-200 rounded-lg text-xs text-slate-600 font-medium truncate">
                  UPSC Academic Rubric (Active)
                </div>
              </div>
            </div>
          </div>

          {/* Big Actionable Re-classify Button */}
          <div className="pt-2 border-t border-paper-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="font-bold text-navy-900 text-xs">
                  Re-classify All Existing Articles
                </h5>
                <p className="text-[11px] text-slate-500">
                  Re-runs all articles through the classifier to fix any misclassified stories (e.g. Zila Panchayat).
                </p>
              </div>

              <button
                type="button"
                onClick={handleReclassifyAll}
                disabled={isReclassifying}
                className="px-4 py-2.5 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-lg text-xs transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center space-x-1.5 shadow-xs shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isReclassifying ? 'animate-spin' : ''}`} />
                <span>{isReclassifying ? 'Re-classifying Articles...' : 'Re-classify All Articles Now'}</span>
              </button>
            </div>

            {reclassifyResult && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-950 font-medium">
                {reclassifyResult}
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-paper-200 bg-paper-50 flex items-center justify-between text-xs text-slate-500">
          <span>Google Gemini API • UPSC Academic Taxonomy v2.0</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-navy-900 hover:bg-navy-800 text-white font-semibold rounded-lg text-xs transition cursor-pointer"
          >
            Close Settings
          </button>
        </div>

      </div>
    </div>
  );
};
