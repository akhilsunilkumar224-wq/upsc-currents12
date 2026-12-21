'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  RefreshCw,
  Lightbulb,
  ArrowRight,
  BookOpen,
  HelpCircle,
  AlertCircle,
  FileText,
  Network,
  RotateCcw
} from 'lucide-react';
import { Article } from '@/lib/types';
import { getUserPreferredModel } from '@/lib/user-preferences-client';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-navy-950">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="px-1 py-0.5 rounded bg-paper-100 text-teal-900 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderMentorMarkdown(text: string): React.ReactNode {
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    if (/^-{3,}$/.test(line)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2 border-paper-200" />);
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      blocks.push(
        <div
          key={`h-${i}`}
          className={
            level <= 2
              ? 'font-bold text-navy-950 text-[13px] pt-1 font-serif'
              : 'font-bold text-teal-900 text-xs pt-0.5'
          }
        >
          {renderInlineMarkdown(content, `h-${i}`)}
        </div>
      );
      i++;
      continue;
    }

    if (/^(\*|-|•)\s+/.test(line)) {
      const items: React.ReactNode[] = [];
      const start = i;
      while (i < lines.length && /^(\*|-|•)\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^(\*|-|•)\s+/, '');
        items.push(
          <li key={`ul-${i}`} className="leading-relaxed">
            {renderInlineMarkdown(itemText, `ul-${i}`)}
          </li>
        );
        i++;
      }
      blocks.push(
        <ul key={`ul-group-${start}`} className="list-disc pl-4 space-y-1">
          {items}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: React.ReactNode[] = [];
      const start = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, '');
        items.push(
          <li key={`ol-${i}`} className="leading-relaxed">
            {renderInlineMarkdown(itemText, `ol-${i}`)}
          </li>
        );
        i++;
      }
      blocks.push(
        <ol key={`ol-group-${start}`} className="list-decimal pl-4 space-y-1">
          {items}
        </ol>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInlineMarkdown(line, `p-${i}`)}
      </p>
    );
    i++;
  }

  return <div className="space-y-2">{blocks}</div>;
}

interface ArticleChatDrawerProps {
  article: Article;
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings?: () => void;
}

const STARTER_PROMPTS = [
  {
    icon: Lightbulb,
    label: 'Simplify with Analogy',
    prompt: 'I am finding this concept difficult. Can you explain the underlying mechanism in simple terms using an everyday analogy?'
  },
  {
    icon: Network,
    label: 'Cross-Paper Correlations',
    prompt: 'How can I connect this topic across other UPSC General Studies papers (e.g. GS I, II, III, IV or Essay)?'
  },
  {
    icon: FileText,
    label: '150-Word Mains Framework',
    prompt: 'Draft a crisp 150-word GS Mains answer framework for this issue, with an introduction, dimensional sub-headings, and a forward-looking conclusion.'
  },
  {
    icon: HelpCircle,
    label: 'Test Prelims MCQs',
    prompt: 'Create 2 authentic UPSC Prelims style multiple-choice questions based on this article with explanations.'
  }
];

export const ArticleChatDrawer: React.FC<ArticleChatDrawerProps> = ({
  article,
  isOpen,
  onClose
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeModel, setActiveModel] = useState<string>('gemini-flash-lite-latest');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsApiKey, setNeedsApiKey] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Initialize or reset chat on article change and pick up user's saved model preference
  useEffect(() => {
    if (isOpen) {
      const preferred = getUserPreferredModel();
      if (preferred) {
        setActiveModel(preferred);
      }
      if (messages.length === 0) {
        setMessages([
          {
            id: 'init-1',
            role: 'model',
            text: `Namaste Aspirant! I am your dedicated UPSC CSE Academic Mentor for **"${article.title}"**.\n\nI am strictly grounded in UPSC General Studies and this development. How can I assist your preparation today?\n\n- Need a **complex concept simplified** with an everyday analogy?\n- Want to map **cross-subject linkages** across GS I, II, III, or IV?\n- Need a crisp **Mains answer framework** or **Prelims MCQ practice**?`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, article.id]);

  // Scroll to bottom on message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    setInputMessage('');
    setErrorMessage(null);
    setNeedsApiKey(false);

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Build history for backend
      const history = newMessages.slice(0, -1).map(m => ({
        role: m.role,
        text: m.text
      }));

      const preferredModel = getUserPreferredModel();
      const res = await fetch(`/api/articles/${article.id}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history,
          ...(preferredModel ? { modelName: preferredModel } : {})
        })
      });

      const data = await res.json();

      if (data.success && data.reply) {
        if (data.modelUsed) setActiveModel(data.modelUsed);
        setMessages(prev => [
          ...prev,
          {
            id: `model-${Date.now()}`,
            role: 'model',
            text: data.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        if (data.needsApiKey) {
          setNeedsApiKey(true);
        }
        setErrorMessage(data.error || 'Failed to get mentor response.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error reaching UPSC mentor.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: `init-${Date.now()}`,
        role: 'model',
        text: `Chat reset. Ready to mentor you on **"${article.title}"**. What concept or exam angle shall we examine?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setErrorMessage(null);
  };

  return (
    <div className="absolute inset-y-0 right-0 w-full sm:w-[460px] md:w-[500px] bg-white border-l border-paper-300 shadow-2xl z-40 flex flex-col animate-slideLeft">
      
      {/* Header */}
      <div className="p-4 border-b border-paper-200 bg-paper-50 flex items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-teal-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white shrink-0 shadow-xs animate-wiggle">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-navy-950 font-serif truncate">
                UPSC AI Mentor
              </h3>
              <span className="text-[10px] font-semibold bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded border border-teal-200">
                {activeModel.replace(/^models\//, '')}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {article.title}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          <button
            onClick={handleResetChat}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-paper-200 transition cursor-pointer"
            title="Clear Chat History"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-paper-200 transition cursor-pointer"
            title="Close Chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Strict Mentor Notice */}
      <div className="px-3.5 py-1.5 bg-amber-50/80 border-b border-amber-200/60 text-[11px] text-amber-900 flex items-center justify-between">
        <span className="truncate">
          Article-scoped AI Mentor • Practice MCQs are AI-generated, not PYQs
        </span>
      </div>

      {/* Chat Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-paper-50/40">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-2xs ${
                m.role === 'user'
                  ? 'bg-teal-800 text-white rounded-br-xs'
                  : 'bg-white border border-paper-200 text-navy-950 rounded-bl-xs'
              }`}
            >
              {m.role === 'model' ? (
                renderMentorMarkdown(m.text)
              ) : (
                <div className="whitespace-pre-wrap">{m.text}</div>
              )}
            </div>
            <span className="text-[10px] text-slate-400 mt-1 px-1">
              {m.timestamp}
            </span>
          </div>
        ))}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-start space-x-2">
            <div className="bg-white border border-paper-200 rounded-2xl rounded-bl-xs p-3.5 shadow-2xs flex items-center space-x-2 text-xs text-slate-500">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-700" />
              <span>Synthesizing UPSC study insights...</span>
            </div>
          </div>
        )}

        {/* Error Notice */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-2">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Starter Prompts */}
      <div className="p-2.5 bg-white border-t border-paper-200">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
          Quick Aspirant Starters:
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {STARTER_PROMPTS.map((sp, idx) => {
            const Icon = sp.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(sp.prompt)}
                disabled={isLoading}
                className="text-left p-2 rounded-lg bg-paper-50 hover:bg-teal-50 border border-paper-200 hover:border-teal-200 text-slate-700 hover:text-teal-950 transition text-[11px] flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="truncate font-medium">{sp.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-3 bg-white border-t border-paper-200">
        <div className="flex items-end space-x-2 bg-paper-50 border border-paper-300 rounded-xl p-2 focus-within:ring-2 focus-within:ring-teal-700 focus-within:border-teal-700 transition">
          <textarea
            ref={inputRef}
            rows={2}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask mentor to simplify, connect GS papers, or draft answers..."
            disabled={isLoading}
            className="w-full bg-transparent text-xs text-navy-950 placeholder:text-slate-400 outline-none resize-none font-sans"
          />
          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || isLoading}
            className="p-2 rounded-lg bg-teal-800 text-white hover:bg-teal-900 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shrink-0 shadow-2xs"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-[10px] text-slate-400 mt-1.5 text-center">
          Press <strong>Enter</strong> to send • <strong>Shift + Enter</strong> for new line
        </p>
      </div>

    </div>
  );
};
