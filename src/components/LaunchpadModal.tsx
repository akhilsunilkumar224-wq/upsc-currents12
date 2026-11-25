'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Key,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Cpu,
  ArrowRight,
  Eye,
  EyeOff,
  RefreshCw,
  Compass,
  Zap,
  BookOpen
} from 'lucide-react';

interface LaunchpadModalProps {
  isOpen: boolean;
  onLaunched: () => void;
  onExploreOffline: () => void;
}

export const LaunchpadModal: React.FC<LaunchpadModalProps> = ({
  isOpen,
  onLaunched,
  onExploreOffline
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-pro');
  const [availableModels, setAvailableModels] = useState<string[]>([
    'gemini-2.5-pro',
    'gemini-2.5-flash',
    'gemini-flash-latest',
    'gemini-flash-lite-latest'
  ]);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ valid: boolean; message: string } | null>(null);
  
  // Launching sequence
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchStep, setLaunchStep] = useState<string>('');
  const [launchError, setLaunchError] = useState<string | null>(null);

  // Load existing config if available
  useEffect(() => {
    if (isOpen) {
      fetch('/api/articles/reclassify')
        .then(res => res.json())
        .then(data => {
          if (data.success && data.config) {
            if (data.config.modelName) {
              setSelectedModel(data.config.modelName);
            }
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Connection test with fast bounded timeout
  const handleTestConnection = async () => {
    const keyToTest = apiKey.trim();
    if (!keyToTest) {
      setTestResult({ valid: false, message: 'Please enter your Google Gemini API key first.' });
      return;
    }

    setIsTesting(true);
    setTestResult(null);
    setLaunchError(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const res = await fetch('/api/articles/reclassify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          geminiApiKey: keyToTest,
          modelName: selectedModel,
          testKeyOnly: true
        })
      });
      clearTimeout(timeoutId);

      const data = await res.json();
      if (data.success) {
        setTestResult({
          valid: true,
          message: data.message || 'Connected successfully to Gemini AI.'
        });
        if (data.suggestedModel) {
          setSelectedModel(data.suggestedModel);
        }
        if (Array.isArray(data.availableModels) && data.availableModels.length > 0) {
          setAvailableModels(data.availableModels);
        }
      } else {
        setTestResult({
          valid: false,
          message: data.message || 'Connection test failed. Please verify your API key.'
        });
      }
    } catch (err: any) {
      setTestResult({
        valid: false,
        message: err.name === 'AbortError'
          ? 'Connection test timed out after 10s. Verify your network or key.'
          : (err.message || 'Network error while testing connection.')
      });
    } finally {
      setIsTesting(false);
    }
  };

  // Launch UPSC.Currents: Saves key, triggers real-time ingestion and multi-subject classification
  const handleLaunch = async () => {
    const keyToSave = apiKey.trim();
    if (!keyToSave) {
      setLaunchError('Please enter your Gemini API key to launch with real-time AI classification.');
      return;
    }

    setIsLaunching(true);
    setLaunchError(null);

    try {
      // Step 1: Save key & model
      setLaunchStep('Configuring Gemini AI engine...');
      const saveRes = await fetch('/api/articles/reclassify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: keyToSave,
          modelName: selectedModel,
          provider: 'gemini'
        })
      });
      const saveData = await saveRes.json();
      if (!saveData.success) {
        throw new Error(saveData.message || 'Failed to save Gemini credentials.');
      }

      // Step 2: Fetch and dynamically classify real-time feeds (20s bounded timeout)
      setLaunchStep('Ingesting live primary sources and synthesizing 9-point UPSC notes...');
      const ingestController = new AbortController();
      const ingestTimeout = setTimeout(() => ingestController.abort(), 20000);
      try {
        await fetch('/api/ingest', { method: 'POST', signal: ingestController.signal });
      } catch (e) {
        // Ingestion proceeds or resolves gracefully
      } finally {
        clearTimeout(ingestTimeout);
      }

      // Step 3: Deep-enrich existing edition articles with Gemini AI 9-point synthesis
      setLaunchStep('Enriching Study 9-Point Breakdowns across the edition...');
      const reclassifyController = new AbortController();
      const reclassifyTimeout = setTimeout(() => reclassifyController.abort(), 45000);
      try {
        await fetch('/api/articles/reclassify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: reclassifyController.signal,
          body: JSON.stringify({ modelName: selectedModel })
        });
      } catch (e) {
        // Individual articles also auto-enrich on click if still pending
      } finally {
        clearTimeout(reclassifyTimeout);
      }

      // Step 4: Done!
      setLaunchStep('Ready! Opening UPSC.Currents...');
      setTimeout(() => {
        setIsLaunching(false);
        onLaunched();
      }, 400);

    } catch (err: any) {
      setLaunchError(err.message || 'An error occurred during real-time launch. Please try again.');
      setIsLaunching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-paper-200 overflow-hidden relative">
        
        {/* Glow Header Accent */}
        <div className="h-2.5 bg-gradient-to-r from-teal-500 via-indigo-500 to-purple-600 animate-pulseGlow" />

        <div className="p-6 sm:p-8">
          
          {/* Top Brand & Badge */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200/80 mb-3 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse"></span>
              <span>Next-Gen UPSC CSE Daily Intelligence</span>
            </div>
            
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-950 font-serif tracking-tight">
              Welcome to <span className="bg-gradient-to-r from-teal-700 via-indigo-600 to-purple-700 bg-clip-text text-transparent">UPSC.Currents</span>
            </h2>
            
            <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
              Connect your Gemini API key to ingest live news feeds and classify every development into UPSC GS I-IV, Prelims concepts, and Mains frameworks in real time.
            </p>
          </div>

          {/* Key Input Card */}
          <div className="bg-paper-50 rounded-2xl border border-paper-200 p-5 mb-5 space-y-4">
            
            {/* Input Label & Link */}
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-navy-900 uppercase tracking-wider flex items-center space-x-1.5">
                <Key className="w-3.5 h-3.5 text-teal-700" />
                <span>Google Gemini API Key</span>
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-teal-700 hover:text-teal-900 inline-flex items-center space-x-1 transition"
              >
                <span>Get a free key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Input Field with Show/Hide */}
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setTestResult(null);
                  setLaunchError(null);
                }}
                placeholder="AIzaSy..."
                disabled={isLaunching}
                className="w-full bg-white border border-paper-300 rounded-xl px-4 py-2.5 pr-10 text-sm font-mono text-navy-950 placeholder:text-slate-400 focus:ring-2 focus:ring-teal-700 focus:border-teal-700 outline-none transition shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                aria-label={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Model Selector & Test Button Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Selected Model:
                </label>
                <div className="relative">
                  <select
                    value={selectedModel}
                    onChange={(e) => {
                      setSelectedModel(e.target.value);
                      setTestResult(null);
                    }}
                    disabled={isLaunching}
                    className="w-full bg-white border border-paper-300 rounded-lg px-3 py-2 text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-teal-700 focus:border-teal-700 outline-none cursor-pointer"
                  >
                    {availableModels.map(m => (
                      <option key={m} value={m}>
                        {m} {m.includes('pro') ? '★ (Best for Deep 9-Point Analysis)' : m === 'gemini-2.5-flash' ? '(Fast & Detailed)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isTesting || !apiKey.trim() || isLaunching}
                  className="w-full py-2 px-3 bg-white hover:bg-paper-100 text-slate-700 border border-paper-300 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
                >
                  {isTesting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-700" />
                      <span>Checking...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                      <span>Test Key</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Connection Test Result Feedback */}
            {testResult && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start space-x-2 animate-fadeIn ${
                  testResult.valid
                    ? 'bg-teal-50/80 border border-teal-200 text-teal-900'
                    : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}
              >
                {testResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 leading-relaxed">
                  <p className="font-semibold">{testResult.message}</p>
                </div>
              </div>
            )}

            {/* Launch Progress Feedback */}
            {isLaunching && (
              <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-950 flex items-center space-x-3 animate-fadeIn">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                <div>
                  <p className="font-bold text-indigo-900">Launching Real-Time Engine...</p>
                  <p className="text-[11px] text-indigo-700">{launchStep}</p>
                </div>
              </div>
            )}

            {/* Launch Error Notice */}
            {launchError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{launchError}</p>
              </div>
            )}

          </div>

          {/* Value Highlights */}
          <div className="grid grid-cols-3 gap-3 mb-6 text-center">
            <div className="p-2.5 bg-paper-100/60 rounded-xl border border-paper-200">
              <Zap className="w-4 h-4 text-amber-600 mx-auto mb-1" />
              <p className="text-[11px] font-bold text-navy-950">Real-Time Ingestion</p>
              <p className="text-[10px] text-slate-500">Live feed classification</p>
            </div>
            <div className="p-2.5 bg-paper-100/60 rounded-xl border border-paper-200">
              <BookOpen className="w-4 h-4 text-teal-700 mx-auto mb-1" />
              <p className="text-[11px] font-bold text-navy-950">Multi-Subject</p>
              <p className="text-[10px] text-slate-500">Cross-paper linkages</p>
            </div>
            <div className="p-2.5 bg-paper-100/60 rounded-xl border border-paper-200">
              <Sparkles className="w-4 h-4 text-purple-600 mx-auto mb-1" />
              <p className="text-[11px] font-bold text-navy-950">AI Article Mentor</p>
              <p className="text-[10px] text-slate-500">In-article concept chat</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleLaunch}
              disabled={isLaunching || !apiKey.trim()}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-teal-700 via-indigo-700 to-purple-800 hover:from-teal-800 hover:via-indigo-800 hover:to-purple-900 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLaunching ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Launching Real-Time Engine...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-teal-200" />
                  <span>Launch UPSC.Currents</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExploreOffline}
              disabled={isLaunching}
              className="w-full py-2.5 px-4 bg-transparent hover:bg-paper-100 text-slate-600 hover:text-navy-900 rounded-xl text-xs font-medium transition cursor-pointer text-center"
            >
              Explore with Offline Academic Engine (No API Key Required)
            </button>
          </div>

          <p className="text-[10px] text-slate-400 text-center mt-4">
            Security Guarantee: Your Gemini API Key is stored safely on your local server session and used exclusively to synthesize UPSC study notes.
          </p>

        </div>
      </div>
    </div>
  );
};
