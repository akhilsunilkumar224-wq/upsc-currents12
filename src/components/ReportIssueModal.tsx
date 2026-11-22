'use client';

import React, { useState } from 'react';
import { X, Send, AlertCircle, CheckCircle } from 'lucide-react';

interface ReportIssueModalProps {
  articleId: string;
  articleTitle: string;
  onClose: () => void;
}

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  articleId,
  articleTitle,
  onClose
}) => {
  const [issueType, setIssueType] = useState('syllabus_mismatch');
  const [userNotes, setUserNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/articles/${articleId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueType, userNotes })
      });
      if (res.ok) {
        setSubmitted(true);
        setTimeout(() => {
          onClose();
        }, 1800);
      }
    } catch {
      // Gracefully handle
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl border border-paper-300 w-full max-w-md p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-navy-950 font-serif mb-1">
          Report Editorial or Syllabus Issue
        </h3>
        <p className="text-xs text-slate-500 mb-4 truncate">
          Target: <strong>{articleTitle}</strong>
        </p>

        {submitted ? (
          <div className="py-8 text-center text-teal-800 space-y-2">
            <CheckCircle className="w-10 h-10 mx-auto text-teal-600 animate-bounce" />
            <p className="text-sm font-semibold">Report Received</p>
            <p className="text-xs text-slate-500">
              Our academic review team will inspect this mapping against official UPSC guidelines.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Issue Category:</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full p-2 bg-paper-50 border border-paper-300 rounded-lg text-slate-800 focus:ring-1 focus:ring-teal-700"
              >
                <option value="syllabus_mismatch">Incorrect UPSC Paper or Subject Mapping</option>
                <option value="fact_discrepancy">Factual Error in Quick Brief or Prelims Facts</option>
                <option value="pyq_mismatch">Unverified or Inaccurate Previous Question Link</option>
                <option value="book_reference_error">Inaccurate Static Reference Pointer</option>
                <option value="broken_source">Broken or Unreachable Source Link</option>
                <option value="other">Other Editorial Feedback</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Specific Feedback or Correction Suggestion:
              </label>
              <textarea
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                rows={3}
                placeholder="Describe the discrepancy or cite the official notification..."
                className="w-full p-2 bg-paper-50 border border-paper-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:ring-1 focus:ring-teal-700"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border border-paper-300 text-slate-600 hover:bg-paper-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-lg bg-teal-800 hover:bg-teal-900 text-white font-semibold transition cursor-pointer disabled:opacity-50 inline-flex items-center space-x-1"
              >
                <Send className="w-3.5 h-3.5 mr-1" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Report'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
