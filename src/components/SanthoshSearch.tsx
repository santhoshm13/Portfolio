import { SignalField } from './SignalField';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search,
  Trophy,
  X,
  ArrowRight,
  ArrowDown,
  ChevronDown,
  ArrowUpRight,
  FileText,
  Download,
  Eye,
  ShieldCheck,
  Layers,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { SearchApiResponse, SearchTurn } from '../types/search';
import { SafeMarkdown } from './SafeMarkdown';

const SUGGESTED_SEARCHES = [
  'Who is Santhosh M?',
  'Explore his projects',
  'What are his technical skills?',
  'View his achievements',
  'Explore his hackathon experience',
  'View his resume',
];

function getClassificationBadge(result: SearchApiResponse): { label: string; subtle: boolean } {
  if (result.unavailable) return { label: 'Not Documented', subtle: true };
  switch (result.classification) {
    case 'ALLOWED':
      return { label: 'Portfolio Result', subtle: false };
    case 'MIXED':
      return { label: 'Partial Scope', subtle: false };
    case 'GREETING':
      return { label: 'Assistant', subtle: true };
    case 'OUT_OF_SCOPE':
      return { label: 'Out of Scope', subtle: true };
    case 'SECURITY_VIOLATION':
      return { label: 'Restricted Request', subtle: true };
    case 'AMBIGUOUS':
      return { label: 'Needs Context', subtle: true };
    default:
      return { label: 'Result', subtle: true };
  }
}

export const SanthoshSearch: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState<number>(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchApiResponse | null>(null);
  const [history, setHistory] = useState<SearchTurn[]>([]);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [lastSubmittedQuery, setLastSubmittedQuery] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const hasResultView = Boolean(result || isLoading || error);

  const scrollToAnchor = (anchor: string, projectId?: string) => {
    if (projectId) document.getElementById(projectId)?.click();
    const id = anchor.replace(/^#/, '');
    const el = document.getElementById(id);
    if (el) {
      const compact = window.matchMedia('(max-width: 640px)').matches;
      window.scrollTo({
        top: window.scrollY + el.getBoundingClientRect().top,
        behavior: shouldReduceMotion || compact ? 'instant' : 'smooth',
      });
    }
  };

  // Global "/" shortcut to focus search, "Escape" to close resume preview modal
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && resumeModalOpen) {
        setResumeModalOpen(false);
        return;
      }
      if (e.key === '/' && !resumeModalOpen) {
        const target = e.target as HTMLElement | null;
        const isTyping =
          target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          target?.isContentEditable;
        if (!isTyping) {
          e.preventDefault();
          inputRef.current?.focus({ preventScroll: true });
          sectionRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        }
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [resumeModalOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const executeSearch = useCallback(
    async (rawQuery: string) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) {
        setError('Please enter a question about Santhosh M.');
        inputRef.current?.focus({ preventScroll: true });
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      // Keep the search header visible during the landing-to-results layout change.
      inputRef.current?.blur();
      window.scrollTo({ top: 0, behavior: 'instant' });
      setQuery(cleaned);
      setLastSubmittedQuery(cleaned);
      setActiveSuggestionIdx(-1);
      setError(null);
      setIsLoading(true);

      const timeoutId = window.setTimeout(() => controller.abort(), 14_000);

      try {
        const response = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: cleaned,
            history: history.slice(-4),
          }),
          signal: controller.signal,
        });

        const data = (await response.json().catch(() => null)) as
          | SearchApiResponse
          | { error?: string }
          | null;

        if (abortRef.current !== controller) return;
        if (!response.ok) {
          const message =
            data && 'error' in data && typeof data.error === 'string'
              ? data.error
              : 'Search is temporarily unavailable. Please try again.';
          setError(message);
          setResult(null);
          return;
        }

        if (!data || !('answer' in data)) {
          setError('Received an unexpected response from santhosh.exe.');
          setResult(null);
          return;
        }

        setResult(data);
        // Only store safe ALLOWED / GREETING / MIXED turns in follow-up context
        if (
          data.allowed &&
          data.classification !== 'SECURITY_VIOLATION' &&
          data.classification !== 'OUT_OF_SCOPE'
        ) {
          setHistory((prev) => [
            ...prev.slice(-4),
            { role: 'user', content: cleaned },
            { role: 'assistant', content: data.answer.slice(0, 320) },
          ]);
        }
      } catch (err) {
        if (abortRef.current !== controller) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('The search request timed out. Please try again.');
        } else {
          setError(
            'Search is temporarily unavailable. Try again or browse the portfolio below.',
          );
        }
        setResult(null);
      } finally {
        window.clearTimeout(timeoutId);
        if (abortRef.current === controller) setIsLoading(false);
      }
    },
    [history],
  );

  const handleClear = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setQuery('');
    setResult(null);
    setError(null);
    setIsLoading(false);
    setActiveSuggestionIdx(-1);
    setHistory([]);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (hasResultView && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) =>
        prev < SUGGESTED_SEARCHES.length - 1 ? prev + 1 : 0,
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) =>
        prev > 0 ? prev - 1 : SUGGESTED_SEARCHES.length - 1,
      );
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (activeSuggestionIdx !== -1) {
        setActiveSuggestionIdx(-1);
      } else if (query || result || error) {
        handleClear();
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeSuggestionIdx >= 0) {
        void executeSearch(SUGGESTED_SEARCHES[activeSuggestionIdx]);
      } else {
        void executeSearch(query);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSearch(query);
  };

  const sections = result?.sections.filter(section =>
    section.anchor !== '#search' && !(section.anchor === '#projects' && result.projects.length)
  ) ?? [];
  const badge = result ? getClassificationBadge(result) : null;

  return (
    <section
      id="search"
      data-results={hasResultView || undefined}
      ref={sectionRef}
      aria-label="santhosh.exe"
      className={`relative w-full bg-[#000000] text-white border-b border-white/10 px-5 sm:px-8 md:px-12 overflow-x-clip ${
        hasResultView
          ? 'pt-24 sm:pt-28 pb-16 sm:pb-24'
          : 'pt-20 sm:pt-[84px] pb-6 sm:pb-8 min-h-screen flex flex-col justify-center'
      }`}
    >
      {!hasResultView && <SignalField />}
      {/* Subtle monochrome top radial falloff — restrained, no neon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(255,255,255,0.06),transparent_70%)]"
      />

      <div
        className={`relative z-10 mx-auto w-full transition-all duration-500 ${
          hasResultView ? 'max-w-6xl min-h-[85svh]' : 'max-w-3xl flex flex-col items-center'
        }`}
      >
        {/* Identity Header */}
        <motion.div
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className={`flex flex-col items-center text-center ${
            hasResultView ? 'results-identity mb-5' : 'mb-5 sm:mb-6'
          }`}
        >
          {/* Portrait Identity Emblem — ASCII monochrome art on pure black */}
          <div
            className={`relative rounded-xl overflow-hidden bg-[#000000] transition-all duration-500 ${
              hasResultView
                ? 'w-16 h-16 sm:w-20 sm:h-20 mb-3'
                : 'intro-face w-28 h-28 sm:w-32 sm:h-32 mb-5'
            }`}
          >
            <picture>
              <source srcSet="/images/santhosh-exe-ascii.webp" type="image/webp" />
              <img
                src="/images/santhosh-exe-ascii.jpg"
                alt="Santhosh M ASCII portrait"
                width={512}
                height={512}
                className="w-full h-full object-contain select-none"
                loading="eager"
                decoding="async"
              />
            </picture>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full border border-white/15 bg-white/[0.03] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span className="text-[10px] sm:text-[11px] font-mono tracking-[0.16em] text-zinc-300">
              santhosh.exe
            </span>
          </div>

          <h1
            className={`font-kanit font-black tracking-tight transition-all duration-500 ${
              hasResultView
                ? 'text-3xl sm:text-4xl'
                : 'intro-name'
            }`}
          >
            Santhosh M
          </h1>

          <p className="mt-2 text-base sm:text-xl text-neutral-200 leading-tight">
            2nd-year CS student at Chennai Institute of Technology
          </p>

          {!hasResultView && (
            <div className="mt-2">
              <p className="text-sm sm:text-base text-neutral-400">
                Aspiring software engineer exploring full-stack development, AI/ML and DSA.
              </p>
              <div className="intro-achievements mt-4 flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-sm sm:text-base">
                <span className="inline-flex items-center gap-2">
                  <Trophy size={17} aria-hidden="true" /> 3× Hackathon Finalist
                </span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Prominent Monochrome Search Bar */}
        <motion.form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Search santhosh.exe"
          className="w-full max-w-2xl mx-auto"
        >
          <div className="group relative flex items-center rounded-2xl bg-[#0A0A0A] border border-white/20 focus-within:border-white/70 focus-within:bg-[#0D0D0D] transition-all duration-200 shadow-[0_12px_40px_rgba(0,0,0,0.75)]">
            <Search
              size={18}
              aria-hidden="true"
              className="ml-4 text-zinc-400 group-focus-within:text-white transition-colors shrink-0"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveSuggestionIdx(-1);
              }}
              onKeyDown={handleInputKeyDown}
              maxLength={500}
              placeholder="Ask about my work…"
              aria-label="Ask about my work…"
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-transparent px-3 sm:px-3.5 py-3.5 sm:py-4 text-base sm:text-[15px] text-white placeholder:text-zinc-500 focus:outline-none font-normal"
            />

            {query && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search"
                className="p-2 mr-1 rounded-lg text-zinc-500 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            )}

            <button
              type="submit"
              disabled={isLoading}
              aria-label="Execute search"
              className="mr-2 inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl bg-white text-black font-semibold text-xs sm:text-sm tracking-wide hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span className="hidden sm:inline">Searching</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">Search</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>

          <div className="mt-2 px-1 flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-zinc-500">
            <span className="hidden sm:inline">
              Press <kbd className="px-1.5 py-0.5 rounded border border-white/15 text-zinc-300">/</kbd> to focus ·{' '}
              {!hasResultView && <span>↑↓ suggestions · </span>}
              <kbd className="px-1.5 py-0.5 rounded border border-white/15 text-zinc-300">Enter</kbd> to search
            </span>
            <span className="sm:hidden">{hasResultView ? 'Ask a follow-up question' : 'Tap a suggestion or press Search'}</span>
            <span>{query.length}/500</span>
          </div>
        </motion.form>

        {/* Suggested Searches (Intro state) */}
        <AnimatePresence initial={false}>
          {!hasResultView && (
            <motion.div
              key="suggestions-intro"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="mt-5 sm:mt-6 max-w-2xl mx-auto w-full"
            >
              <div
                role="listbox"
                aria-label="Suggested searches"
                className="flex flex-wrap justify-center gap-2"
              >
                {SUGGESTED_SEARCHES.map((suggestion, idx) => {
                  const isActive = idx === activeSuggestionIdx;
                  return (
                    <button
                      key={suggestion}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => void executeSearch(suggestion)}
                      className={`px-3.5 py-1.5 rounded-full text-xs border transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-white text-black border-white font-medium'
                          : 'bg-[#080808] text-zinc-300 border-white/15 hover:border-white/50 hover:text-white hover:bg-white/[0.05]'
                      }`}
                    >
                      {suggestion}
                    </button>
                  );
                })}
              </div>

              <div className="intro-actions mt-7 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => scrollToAnchor('#projects')}
                  className="group flex items-center gap-2 rounded-full bg-neutral-200 text-black px-5 py-3 text-sm font-medium transition hover:bg-white">
                  View projects <ArrowUpRight size={17} className="transition-transform group-hover:rotate-45" />
                </button>
                <button type="button" onClick={() => scrollToAnchor('#portfolio')}
                  className="group flex items-center gap-2 rounded-full border border-white/25 bg-black px-5 py-3 text-sm transition hover:border-white">
                  My story <ChevronDown size={17} className="transition-transform group-hover:translate-y-1" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-10 max-w-5xl mx-auto rounded-2xl border border-white/15 bg-[#080808] p-6 sm:p-8"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.2em] text-zinc-400 mb-6">
                <Loader2 size={14} className="animate-spin text-white" />
                <span>Searching the portfolio…</span>
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-4 w-3/4 rounded bg-white/10" />
                <div className="h-4 w-full rounded bg-white/10" />
                <div className="h-4 w-5/6 rounded bg-white/10" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Graceful Error State */}
        <AnimatePresence>
          {error && !isLoading && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="mt-10 max-w-3xl mx-auto rounded-2xl border border-white/25 bg-[#0A0A0A] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-zinc-300 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-white">Search could not be completed</p>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">{error}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {lastSubmittedQuery && (
                  <button
                    type="button"
                    onClick={() => void executeSearch(lastSubmittedQuery)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-4 py-2 rounded-lg border border-white/20 text-xs text-zinc-300 hover:text-white hover:border-white/50 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Structured Search Results View */}
        <AnimatePresence>
          {result && !isLoading && (
            <motion.div
              key={`result-${result.query}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 sm:mt-8"
            >
              {/* Results Metadata Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-white/10">
                <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.18em]">
                  {badge && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                        badge.subtle
                          ? 'border-white/15 bg-zinc-950 text-zinc-400'
                          : 'border-white/30 bg-white/10 text-white'
                      }`}
                    >
                      <ShieldCheck size={12} />
                      {badge.label}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={13} />
                  <span>New Search</span>
                </button>
              </div>

              {/* Partial-Scope Notice (for MIXED queries) */}
              {result.scopeNote && (
                <div className="mb-6 rounded-xl border border-white/15 bg-[#0C0C0C] px-4 py-3 text-xs sm:text-sm text-zinc-300">
                  <strong className="text-white font-medium">Scope note:</strong>{' '}
                  {result.scopeNote}
                </div>
              )}

              {/* Main Two-Column Search Engine Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Left Main Results Column */}
                <div className={sections.length || result.projects.length || result.links.length ? 'lg:col-span-8 space-y-6' : 'lg:col-span-12 space-y-6'}>
                  {/* Direct Grounded Answer */}
                  <div className="rounded-2xl border border-white/15 bg-[#070707] p-5 sm:p-7">
                    <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500 mb-3">
                      Direct Answer
                    </p>
                    <SafeMarkdown content={result.answer} />
                  </div>

                  {/* Technology Badges Strip */}
                  {result.projects.length < 2 && result.skills.length > 0 && (
                    <div className="rounded-2xl border border-white/12 bg-[#060606] p-5 sm:p-6">
                      <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500 mb-3.5">
                        Technologies Referenced
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {result.skills.map((tech) => (
                          <span
                            key={tech}
                            className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/15 text-xs font-mono text-zinc-200"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Public Resume Card */}
                  {result.showResume && result.resumeUrl && (
                    <div className="rounded-2xl border border-white/20 bg-[#0A0A0A] p-5 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <div className="p-2.5 rounded-xl border border-white/15 bg-white/[0.04] shrink-0">
                            <FileText size={20} className="text-white" />
                          </div>
                          <div>
                            <h3 className="text-base font-semibold text-white">
                              Santhosh M — Public Resume (PDF)
                            </h3>
                            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                              Public resume PDF with clickable email, WhatsApp, GitHub, LinkedIn, and LeetCode links.
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setResumeModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/25 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Eye size={14} />
                            <span>Preview</span>
                          </button>
                          <a
                            href={result.resumeUrl}
                            download="Santhosh_M_Public_Resume.pdf"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors"
                          >
                            <Download size={14} />
                            <span>Download</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <aside className="lg:col-span-4 space-y-5">
                  {result.projects.length > 0 && (
                    <div className="rounded-2xl border border-white/15 bg-[#070707] p-5">
                      <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-400">Project links</h3>
                      <ul className="divide-y divide-white/10">
                        {result.projects.map(project => (
                          <li key={project.id} className="py-3 last:pb-0">
                            <button type="button" className="flex w-full items-center justify-between text-left font-medium hover:underline"
                              aria-label={'View ' + project.title + ' in portfolio'}
                              onClick={() => scrollToAnchor(project.sectionAnchor, project.id)}>
                              {project.title} <ArrowDown size={15} />
                            </button>
                            <div className="flex flex-wrap gap-x-5 text-sm text-zinc-300">
                              {[{label:'Live demo', url:project.liveUrl}, {label:'GitHub', url:project.githubUrl}].map(({label, url}) => url && (
                                <a key={url} href={url} target="_blank" rel="noopener noreferrer"
                                  aria-label={project.title + ' — ' + label}
                                  className="inline-flex items-center gap-1 py-1 hover:text-white hover:underline">
                                  {label}<ArrowUpRight size={13} />
                                </a>
                              ))}
                              {!project.liveUrl && !project.githubUrl && <span className="text-zinc-400">In development</span>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {sections.length > 0 && (
                    <div className="rounded-2xl border border-white/12 bg-[#070707] p-5">
                      <p className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500 mb-3.5">
                        <Layers size={12} />
                        <span>Portfolio Sections</span>
                      </p>
                      <div className="space-y-2">
                        {sections.map((section) => (
                          <button
                            key={section.anchor}
                            type="button"
                            onClick={() => scrollToAnchor(section.anchor)}
                            className="w-full text-left px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#0B0B0B] hover:border-white/35 transition-colors group cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-sm font-medium text-zinc-100 group-hover:text-white">
                              <span>{section.label}</span>
                              <ArrowDown size={13} className="text-zinc-500 group-hover:text-white" />
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">
                              {section.summary}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.links.length > 0 && (
                    <div className="rounded-2xl border border-white/12 bg-[#070707] p-5">
                      <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500 mb-3.5">
                        Related links
                      </p>
                      <ul className="space-y-2">
                        {result.links.map((link) => {
                          const isExternal = link.url.startsWith('https://') || link.url.startsWith('mailto:');
                          return (
                            <li key={link.url}>
                              <a
                                href={link.url}
                                target={isExternal ? '_blank' : undefined}
                                rel={isExternal ? 'noopener noreferrer' : undefined}
                                className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-white/10 bg-[#0B0B0B] text-xs sm:text-sm text-zinc-200 hover:text-white hover:border-white/35 transition-colors"
                              >
                                <span className="truncate">{link.label}</span>
                                <ArrowUpRight size={13} className="text-zinc-500 shrink-0 ml-2" />
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                </aside>
              </div>

              {/* Related Suggested Searches */}
              {result.relatedQueries.length > 0 && (
                <div className="mt-10 pt-6 border-t border-white/10">
                  <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-zinc-500 mb-3">
                    Related searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.relatedQueries.map((related) => (
                      <button
                        key={related}
                        type="button"
                        onClick={() => void executeSearch(related)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/15 bg-[#0A0A0A] text-xs sm:text-sm text-zinc-300 hover:text-white hover:border-white/45 transition-colors cursor-pointer"
                      >
                        <Search size={12} className="text-zinc-500" />
                        <span>{related}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Classic Portfolio Navigation Link */}
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => scrollToAnchor('#portfolio')}
                  className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-zinc-500 hover:text-white transition-colors cursor-pointer"
                >
                  <span>Continue to Full Portfolio</span>
                  <ArrowDown size={13} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Public Resume Preview Modal */}
      <AnimatePresence>
        {resumeModalOpen && result?.resumeUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Santhosh M Public Resume Preview"
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
            onClick={() => setResumeModalOpen(false)}
          >
            <motion.div
              initial={shouldReduceMotion ? false : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl h-[85vh] rounded-2xl border border-white/20 bg-[#0A0A0A] overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Santhosh M — Public Resume
                  </h2>
                  <p className="text-[11px] font-mono text-zinc-500">
                    Click links inside the PDF to email, message on WhatsApp, or open profiles
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={result.resumeUrl}
                    download="Santhosh_M_Public_Resume.pdf"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors"
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setResumeModalOpen(false)}
                    aria-label="Close resume preview"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <iframe
                title="Santhosh M Public Resume PDF"
                src={result.resumeUrl}
                className="w-full flex-1 bg-zinc-900"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
