'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, RefreshCw, Shield, Cpu, Lock } from 'lucide-react';
import {
  clearStoredAdminKey,
  getAdminAuthHeaders,
  getStoredAdminKey,
  setStoredAdminKey
} from '@/lib/admin-auth-client';
import { ALLOWED_GEMINI_MODELS, isAllowedUserGeminiModel } from '@/lib/ai/gemini-models';
import { getUserPreferredModel, setUserPreferredModel } from '@/lib/user-preferences-client';

interface GeminiSettingsModalProps {
  onClose: () => void;
  onReclassified: () => void;
}

export const GeminiSettingsModal: React.FC<GeminiSettingsModalProps> = ({
  onClose,
  onReclassified
}) => {
  const [hasServerKey, setHasServerKey] = useState(false);
  const [modelName, setModelName] = useState('gemini-flash-lite-latest');
  const [autoClassifyNew, setAutoClassifyNew] = useState(true);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [activeProvider, setActiveProvider] = useState<'gemini' | 'deterministic-rules'>('deterministic-rules');

  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ success: boolean; text: string } | null>(null);

  const [isReclassifying, setIsReclassifying] = useState(false);
  const [dryRun, setDryRun] = useState(true);
  const [reclassifyResult, setReclassifyResult] = useState<string | null>(null);

  const [adminAuthRequired, setAdminAuthRequired] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [serverProvider, setServerProvider] = useState<'gemini' | 'deterministic-rules'>('deterministic-rules');
  const [serverAutoClassifyNew, setServerAutoClassifyNew] = useState(true);

  useEffect(() => {
    setAdminKey(getStoredAdminKey());
    const savedUserModel = getUserPreferredModel();
    if (savedUserModel) {
      setModelName(savedUserModel);
    }
    async function loadConfig() {
      try {
        const res = await fetch('/api/articles/reclassify');
        const data = await res.json();
        if (data.success && data.config) {
          const srvProvider = data.config.provider || 'deterministic-rules';
          const srvAuto = Boolean(data.config.autoClassifyNew ?? true);
          setHasServerKey(Boolean(data.config.hasGeminiKey));
          setAdminAuthRequired(Boolean(data.config.adminAuthRequired));
          setModelName(savedUserModel || data.config.modelName || 'gemini-flash-lite-latest');
          setAutoClassifyNew(srvAuto);
          setServerAutoClassifyNew(srvAuto);
          setActiveProvider(srvProvider);
          setServerProvider(srvProvider);
        }
      } catch {
        setSaveMessage({ success: false, text: 'Could not load current AI settings.' });
      }
    }
    loadConfig();
  }, []);

  const handleAdminKeyChange = (value: string) => {
    setAdminKey(value);
    setStoredAdminKey(value);
  };

  const handleClearAdminKey = () => {
    setAdminKey('');
    clearStoredAdminKey();
  };

  const handleTestServerConnection = async () => {
    setIsTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/articles/reclassify', {
        method: 'PUT',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }, adminKey),
        body: JSON.stringify({
          testKeyOnly: true,
          modelName
        })
      });
      const data = await res.json();
      if (res.status === 401) {
        setAdminAuthRequired(true);
      }
      if (data.success) {
        setTestResult({ success: true, message: data.message || 'Server Gemini connection verified.' });
      } else {
        setTestResult({ success: false, message: data.message || data.error || 'Connection check failed.' });
      }
      if (Array.isArray(data.availableModels) && data.availableModels.length > 0) {
        setAvailableModels(data.availableModels);
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err?.message || 'Network error checking Gemini connection.' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      // 1. Always save the user's own Gemini model choice locally (no admin password needed)
      const savedPersonalModel = isAllowedUserGeminiModel(modelName)
        ? setUserPreferredModel(modelName)
        : false;

      const changedServerOnlyFields =
        activeProvider !== serverProvider || autoClassifyNew !== serverAutoClassifyNew;

      // 2. If server requires admin auth and user has not entered an admin password,
      // save the personal model preference cleanly without hitting an Unauthorized error.
      if (adminAuthRequired && !adminKey.trim()) {
        if (savedPersonalModel) {
          setSaveMessage({
            success: true,
            text: changedServerOnlyFields
              ? `Your Gemini model is saved as "${modelName}" for your browser & AI Mentor. Server-wide Provider/Auto-classify changes need the admin password.`
              : `Your Gemini model is saved as "${modelName}". You can switch anytime—no admin password needed.`
          });
        } else {
          setSaveMessage({
            success: false,
            text: 'Enter the admin password below to change server-wide settings.'
          });
        }
        return;
      }

      // 3. Save server-wide defaults when allowed (local dev or valid admin password)
      const res = await fetch('/api/articles/reclassify', {
        method: 'PUT',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }, adminKey),
        body: JSON.stringify({
          provider: activeProvider,
          modelName,
          fastModel: modelName,
          chatModel: modelName,
          autoClassifyNew
        })
      });
      const data = await res.json();
      if (res.status === 401) {
        setAdminAuthRequired(true);
        setSaveMessage({
          success: savedPersonalModel,
          text: savedPersonalModel
            ? `Your personal Gemini model is saved as "${modelName}". To update server-wide defaults too, enter the valid admin password.`
            : 'Enter the valid admin password below to update server-wide defaults.'
        });
        return;
      }
      if (data.success && data.config) {
        const srvProvider = data.config.provider || 'deterministic-rules';
        const srvAuto = Boolean(data.config.autoClassifyNew ?? true);
        setHasServerKey(Boolean(data.config.hasGeminiKey));
        setActiveProvider(srvProvider);
        setServerProvider(srvProvider);
        setAutoClassifyNew(srvAuto);
        setServerAutoClassifyNew(srvAuto);
        setSaveMessage({ success: true, text: data.message || 'Preferences saved.' });
      } else {
        setSaveMessage({
          success: false,
          text: data.error || 'Failed to save preferences.'
        });
      }
    } catch (err: any) {
      setSaveMessage({ success: false, text: err?.message || 'Network error saving preferences.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReclassifyBatch = async () => {
    setIsReclassifying(true);
    setReclassifyResult(null);
    try {
      const res = await fetch('/api/articles/reclassify', {
        method: 'POST',
        headers: getAdminAuthHeaders({ 'Content-Type': 'application/json' }, adminKey),
        body: JSON.stringify({
          dryRun,
          batchSize: 10
        })
      });
      const data = await res.json();
      if (res.status === 401) {
        setAdminAuthRequired(true);
      }
      if (data.success) {
        setReclassifyResult(data.message || 'Batch complete.');
        if (!dryRun) onReclassified();
      } else {
        setReclassifyResult(
          res.status === 401
            ? 'Error: Enter the valid admin password above before running a batch.'
            : `Error: ${data.error || 'Re-classification failed.'}`
        );
      }
    } catch (err: any) {
      setReclassifyResult(`Error: ${err?.message || 'Network error.'}`);
    } finally {
      setIsReclassifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-paper-300 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-5 border-b border-paper-200 bg-paper-50 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-lg bg-teal-800 text-white">
              <Sparkles className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-navy-950 font-serif">
                AI Pipeline Settings &amp; Model Policy
              </h3>
              <p className="text-xs text-slate-500">
                Server-managed Gemini integration — no user API key entry required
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

        <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
          {/* Active Engine Banner */}
          <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            hasServerKey && activeProvider === 'gemini'
              ? 'border-teal-200 bg-teal-50/60 text-teal-950'
              : 'border-amber-200 bg-amber-50/60 text-amber-950'
          }`}>
            <div className="flex items-center space-x-2">
              <Cpu className="w-4 h-4 shrink-0" />
              <span>
                Active Engine:{' '}
                <strong>
                  {hasServerKey && activeProvider === 'gemini'
                    ? `Gemini AI (${modelName})`
                    : 'Conservative Deterministic Rules'}
                </strong>
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 border uppercase">
                {hasServerKey ? 'Server Key Loaded' : 'Server Key Missing'}
              </span>
              {hasServerKey && (
                <button
                  type="button"
                  onClick={handleTestServerConnection}
                  disabled={isTesting}
                  className="px-2.5 py-1 bg-white border border-paper-300 hover:bg-paper-100 rounded-md text-[11px] font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
                >
                  {isTesting ? 'Checking...' : 'Check Status'}
                </button>
              )}
            </div>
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

          {/* Pipeline Guardrails */}
          <div className="bg-paper-50 p-4 rounded-xl border border-paper-200 text-xs space-y-1.5">
            <h4 className="font-bold text-navy-900 uppercase tracking-wider text-[11px] flex items-center">
              <Shield className="w-3.5 h-3.5 mr-1 text-teal-700" />
              <span>Staged Evidence-First Guarantees</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-700 leading-relaxed">
              <li>Staged calls: Classification → Evidence Extraction → Syllabus Validation → Synthesis → Local Retrieval.</li>
              <li>Excluded items stop after Stage 1 (zero synthesis token spend).</li>
              <li>AI output is marked <code>ai_validated</code> or <code>needs_review</code>, never human-verified.</li>
              <li>PYQs and static book pointers come strictly from audited local catalogues (empty results allowed).</li>
            </ul>
          </div>

          {/* Model & Provider Selection */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Gemini Model (Your Choice):
                </label>
                <select
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full p-2 bg-paper-50 border border-paper-300 rounded-lg text-xs text-slate-800 font-medium"
                >
                  {ALLOWED_GEMINI_MODELS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                  {availableModels
                    .filter(m => !isAllowedUserGeminiModel(m))
                    .map(m => (
                      <option key={m} value={m}>{m} (available — admin only)</option>
                    ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Anyone can choose &amp; save their own Gemini model for AI Mentor chat — no admin password required.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Provider Mode{adminAuthRequired ? ' (Server Admin)' : ''}:
                </label>
                <select
                  value={activeProvider}
                  onChange={(e) => setActiveProvider(e.target.value as 'gemini' | 'deterministic-rules')}
                  className="w-full p-2 bg-paper-50 border border-paper-300 rounded-lg text-xs text-slate-800 font-medium"
                >
                  <option value="gemini">Gemini AI (Staged Pipeline)</option>
                  <option value="deterministic-rules">Conservative Deterministic Rules</option>
                </select>
              </div>
            </div>

            {adminAuthRequired && (
              <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-amber-950 flex items-center space-x-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    <span>Admin Password (Optional — only for server-wide settings &amp; batches)</span>
                  </label>
                  {adminKey && (
                    <button
                      type="button"
                      onClick={handleClearAdminKey}
                      className="text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => handleAdminKeyChange(e.target.value)}
                  placeholder="Enter server ADMIN_API_SECRET"
                  autoComplete="off"
                  className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoClassifyNew}
                  onChange={(e) => setAutoClassifyNew(e.target.checked)}
                  className="rounded border-paper-300 text-teal-700"
                />
                <span>Auto-classify newly ingested articles</span>
              </label>

              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={isSaving}
                className="px-4 py-1.5 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>

            {saveMessage && (
              <div className={`p-2.5 rounded-lg border text-xs ${
                saveMessage.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {saveMessage.text}
              </div>
            )}
          </div>

          {/* Safe Dry-Run / Paginated Batch Reclassification */}
          <div className="pt-3 border-t border-paper-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="font-bold text-navy-900 text-xs">
                  Batch Re-classification (Resumable &amp; Non-Destructive)
                </h5>
                <p className="text-[11px] text-slate-500">
                  Processes up to 10 non-sample articles per batch. Preserves prior valid analyses on error.
                </p>
                <label className="inline-flex items-center space-x-1.5 text-[11px] text-slate-700 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dryRun}
                    onChange={(e) => setDryRun(e.target.checked)}
                    className="rounded border-paper-300 text-teal-700"
                  />
                  <span>Dry run (preview eligible articles without calling Gemini)</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleReclassifyBatch}
                disabled={isReclassifying}
                className="px-4 py-2.5 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-lg text-xs transition cursor-pointer disabled:opacity-50 inline-flex items-center justify-center space-x-1.5 shadow-xs shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isReclassifying ? 'animate-spin' : ''}`} />
                <span>{isReclassifying ? 'Running...' : dryRun ? 'Run Dry-Run Preview' : 'Run Batch (10)'}</span>
              </button>
            </div>

            {reclassifyResult && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-950 font-medium">
                {reclassifyResult}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-paper-200 bg-paper-50 flex items-center justify-between text-xs text-slate-500">
          <span>Gyan Khosh Staged Pipeline v1.0 • Schema v2.0</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-navy-900 hover:bg-navy-800 text-white font-semibold rounded-lg text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
