import { useState } from "react";
import { Bookmark, Check, Copy, Send } from "lucide-react";
import { analyzeEnglish } from "../services/studyApi";
import type { EnglishMode, EnglishResult } from "../types/study";
import { ErrorBanner } from "./ErrorBanner";

interface EnglishLearningViewProps {
  result: EnglishResult | null;
  onResultChange: (result: EnglishResult | null) => void;
  onSaveItem: (result: EnglishResult) => void;
}

const MODES: EnglishMode[] = [
  "Grammar & Structure",
  "Vocabulary & Usage",
  "Academic Writing Polish",
];

const MODE_EXAMPLES: Record<EnglishMode, string[]> = {
  "Grammar & Structure": [
    "Although the experiment was carefully designed, however the results were inconclusive.",
    "Explain the difference between passive voice and active voice in research papers.",
  ],
  "Vocabulary & Usage": [
    "ubiquitous, empirical, mitigate",
    "Explain the difference between 'affect' and 'effect' with university essay examples.",
  ],
  "Academic Writing Polish": [
    "In this paper we are going to talk about why renewable energy is very good and important for cities.",
    "The students didn't get good grades because the test was super hard and confusing.",
  ],
};

export function EnglishLearningView({
  result,
  onResultChange,
  onSaveItem,
}: EnglishLearningViewProps) {
  const [mode, setMode] = useState<EnglishMode>("Grammar & Structure");
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleAnalyze = async (overrideInput?: string) => {
    const query = (overrideInput ?? input).trim();
    if (!query) {
      setError("Please enter a sentence, grammar question, or vocabulary word to analyze.");
      return;
    }
    if (overrideInput) {
      setInput(overrideInput);
    }

    setError(null);
    setSaved(false);
    setIsLoading(true);

    try {
      const data = await analyzeEnglish(query, mode);
      onResultChange(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to analyze your English text right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyRewrite = async () => {
    if (!result?.improvedSentence) return;
    try {
      await navigator.clipboard.writeText(result.improvedSentence);
      setCopiedRewrite(true);
      setTimeout(() => setCopiedRewrite(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSave = () => {
    if (!result || saved) return;
    onSaveItem(result);
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-slate-900">English Learning</h1>
        <p className="text-sm text-slate-600">
          Improve English grammar, expand academic vocabulary, and understand sentence structure.
        </p>
      </div>

      {/* Mode Selector + Input Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAnalyze();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-slate-800">Learning Focus</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                  mode === m
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="english-input" className="block text-sm font-semibold text-slate-800">
            Sentence, Paragraph, or English Topic
          </label>
          <textarea
            id="english-input"
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste a sentence to check its grammar and structure, or enter vocabulary words to study..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Try sample:</span>
            {MODE_EXAMPLES[mode].map((example, idx) => (
              <button
                key={example}
                type="button"
                onClick={() => handleAnalyze(example)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors cursor-pointer"
              >
                Example {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isLoading ? "Analyzing..." : "Analyze & Explain"}</span>
          </button>
        </div>
      </form>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => handleAnalyze()}
          onDismiss={() => setError(null)}
        />
      )}

      {isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <p className="text-sm font-semibold text-blue-700">
            Analyzing grammar, vocabulary, and sentence structure...
          </p>
          <div className="space-y-3">
            <div className="h-5 w-1/2 rounded bg-slate-100 animate-pulse" />
            <div className="h-20 w-full rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-28 w-full rounded-lg bg-slate-100 animate-pulse" />
          </div>
        </div>
      )}

      {!isLoading && result && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-blue-700">{result.mode}</p>
              <h2 className="font-display text-lg font-bold text-slate-900">{result.title}</h2>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saved}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:text-blue-700 disabled:border-blue-200 disabled:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saved ? "Saved" : "Save"}</span>
            </button>
          </div>

          <div className="p-6 space-y-7">
            <section className="space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900">Explanation</h3>
              <p className="text-[15px] leading-relaxed text-slate-700 max-w-3xl">
                {result.overview}
              </p>
            </section>

            {result.improvedSentence && (
              <section className="rounded-xl border border-blue-200 bg-blue-50/60 p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-semibold text-blue-900">
                    Polished Academic Version
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyRewrite}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    {copiedRewrite ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[15px] font-medium leading-relaxed text-slate-900">
                  {result.improvedSentence}
                </p>
              </section>
            )}

            {result.grammarBreakdown.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Grammar & Sentence Structure Breakdown
                </h3>
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                  {result.grammarBreakdown.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 px-4 py-3.5 bg-white"
                    >
                      <div className="md:col-span-3 font-mono text-xs font-semibold text-blue-800 pt-0.5">
                        {item.element}
                      </div>
                      <div className="md:col-span-3 text-xs font-semibold text-slate-900 pt-0.5">
                        {item.role}
                      </div>
                      <div className="md:col-span-6 text-sm leading-relaxed text-slate-700">
                        {item.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {result.vocabularyList.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Key Vocabulary & Usage
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {result.vocabularyList.map((vocab, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-1.5"
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-sm font-bold text-slate-900">
                          {vocab.word}
                        </span>
                        <span className="text-xs italic text-slate-500">{vocab.partOfSpeech}</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{vocab.meaning}</p>
                      <p className="pt-1 text-xs leading-relaxed text-slate-600">
                        <span className="font-semibold text-slate-800">Example: </span>
                        {vocab.academicExample}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {result.practiceTip && (
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">Study Tip: </span>
                {result.practiceTip}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
