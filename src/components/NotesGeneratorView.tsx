import { useState } from "react";
import { Bookmark, Check, Copy, Send } from "lucide-react";
import { generateStudyNotes } from "../services/studyApi";
import type { StudyNotesResult } from "../types/study";
import { ErrorBanner } from "./ErrorBanner";

interface NotesGeneratorViewProps {
  notes: StudyNotesResult | null;
  onNotesChange: (notes: StudyNotesResult | null) => void;
  onGenerated: () => void;
  onSaveItem: (notes: StudyNotesResult) => void;
}

const LEVELS = ["Introductory", "Undergraduate", "Exam Cram"];

const SAMPLE_TOPICS = [
  "Cellular Respiration & ATP Synthesis",
  "Supply, Demand & Market Equilibrium",
  "Binary Search Trees & Time Complexity",
  "Thermodynamics: First & Second Laws",
];

export function NotesGeneratorView({
  notes,
  onNotesChange,
  onGenerated,
  onSaveItem,
}: NotesGeneratorViewProps) {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("Undergraduate");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleGenerate = async (topicOverride?: string) => {
    const query = (topicOverride ?? topic).trim();
    if (!query) {
      setError("Please enter an academic topic to generate study notes.");
      return;
    }
    if (topicOverride) {
      setTopic(topicOverride);
    }

    setError(null);
    setSaved(false);
    setIsLoading(true);

    try {
      const result = await generateStudyNotes(query, level);
      onNotesChange(result);
      onGenerated();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate study notes right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!notes) return;
    const text = [
      `${notes.topicTitle} (${notes.academicLevel})`,
      "",
      `Overview:\n${notes.summary}`,
      "",
      "Key Concepts:",
      ...notes.keyConcepts.map((c) => `- ${c.title}: ${c.explanation}`),
      "",
      "Key Terms & Formulas:",
      ...notes.formulasOrTerms.map((f) => `- ${f.term}: ${f.definition}`),
      "",
      "Exam Tips:",
      ...notes.examTips.map((t) => `- ${t}`),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSave = () => {
    if (!notes || saved) return;
    onSaveItem(notes);
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-slate-900">Study Notes Generator</h1>
        <p className="text-sm text-slate-600">
          Generate short, easy-to-review lecture notes on any academic subject.
        </p>
      </div>

      {/* Input Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGenerate();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 space-y-2">
            <label htmlFor="notes-topic-input" className="block text-sm font-semibold text-slate-800">
              Academic Topic
            </label>
            <input
              id="notes-topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Example: Photosynthesis light-dependent reactions, Keynesian economics..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="md:col-span-4 space-y-2">
            <span className="block text-sm font-semibold text-slate-800">Study Depth</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`rounded-md px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    level === lvl
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Quick topics:</span>
            {SAMPLE_TOPICS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleGenerate(sample)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isLoading ? "Generating..." : "Generate Notes"}</span>
          </button>
        </div>
      </form>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => handleGenerate()}
          onDismiss={() => setError(null)}
        />
      )}

      {isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <p className="text-sm font-semibold text-blue-700">
            Organizing clear study notes for your topic...
          </p>
          <div className="space-y-3">
            <div className="h-5 w-1/2 rounded bg-slate-100 animate-pulse" />
            <div className="h-20 w-full rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-28 w-full rounded-lg bg-slate-100 animate-pulse" />
          </div>
        </div>
      )}

      {!isLoading && notes && (
        <article className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-blue-700">{notes.academicLevel} Study Sheet</p>
              <h2 className="font-display text-xl font-bold text-slate-900">{notes.topicTitle}</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Notes</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saved}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:text-blue-700 disabled:border-blue-200 disabled:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{saved ? "Saved" : "Save"}</span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-7">
            <section className="space-y-2">
              <h3 className="font-display text-sm font-semibold text-slate-900">Quick Overview</h3>
              <p className="text-[15px] leading-relaxed text-slate-700 max-w-3xl">{notes.summary}</p>
            </section>

            <section className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">Key Concepts</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {notes.keyConcepts.map((concept, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-1.5"
                  >
                    <h4 className="font-display text-sm font-semibold text-blue-900">
                      {idx + 1}. {concept.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-slate-700">{concept.explanation}</p>
                  </div>
                ))}
              </div>
            </section>

            {notes.formulasOrTerms.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Important Terms & Formulas
                </h3>
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                  {notes.formulasOrTerms.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-4 py-3 bg-white"
                    >
                      <dt className="sm:col-span-4 font-display text-sm font-semibold text-slate-900">
                        {item.term}
                      </dt>
                      <dd className="sm:col-span-8 text-sm leading-relaxed text-slate-700">
                        {item.definition}
                      </dd>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {notes.examTips.length > 0 && (
              <section className="rounded-xl border border-blue-200 bg-blue-50/60 p-5 space-y-2.5">
                <h3 className="font-display text-sm font-semibold text-blue-900">
                  Exam & Revision Tips
                </h3>
                <ul className="space-y-1.5 pl-5 list-disc text-sm text-slate-800">
                  {notes.examTips.map((tip, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {tip}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
