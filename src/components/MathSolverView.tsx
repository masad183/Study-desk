import { useState } from "react";
import { Bookmark, Check, Copy, Send } from "lucide-react";
import { solveMathProblem } from "../services/studyApi";
import type { MathSolution } from "../types/study";
import { ErrorBanner } from "./ErrorBanner";

interface MathSolverViewProps {
  solution: MathSolution | null;
  onSolutionChange: (solution: MathSolution | null) => void;
  onSolved: () => void;
  onSaveItem: (solution: MathSolution) => void;
}

const SAMPLE_PROBLEMS = [
  "Solve for x: 2x² - 7x + 3 = 0",
  "Find the derivative of f(x) = (3x² + 1) · ln(x)",
  "Evaluate the definite integral ∫ from 0 to 2 of (3x² + 2x) dx",
  "Solve the system: 3x + 2y = 12 and x - y = 1",
];

export function MathSolverView({
  solution,
  onSolutionChange,
  onSolved,
  onSaveItem,
}: MathSolverViewProps) {
  const [problem, setProblem] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSolve = async (problemOverride?: string) => {
    const query = (problemOverride ?? problem).trim();
    if (!query) {
      setError("Please enter a math equation or word problem to solve.");
      return;
    }
    if (problemOverride) {
      setProblem(problemOverride);
    }

    setError(null);
    setSaved(false);
    setIsLoading(true);

    try {
      const result = await solveMathProblem(query);
      onSolutionChange(result);
      onSolved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not solve this problem right now. Please check your input and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!solution) return;
    const text = [
      `Problem: ${solution.problemRestatement}`,
      `Concept: ${solution.conceptName}`,
      "",
      ...solution.steps.map(
        (s) => `Step ${s.stepNumber}: ${s.title}\n${s.explanation}\nExpression: ${s.expression}`
      ),
      "",
      `Final Answer: ${solution.finalAnswer}`,
      `Check: ${solution.verificationTip}`,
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
    if (!solution || saved) return;
    onSaveItem(solution);
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-slate-900">Mathematics Solver</h1>
        <p className="text-sm text-slate-600">
          Enter any algebra, calculus, linear algebra, or statistics problem for a simple
          step-by-step explanation.
        </p>
      </div>

      {/* Input Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSolve();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="space-y-2">
          <label htmlFor="math-problem-input" className="block text-sm font-semibold text-slate-800">
            Math Problem or Equation
          </label>
          <textarea
            id="math-problem-input"
            rows={3}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="Example: Find the derivative of f(x) = x³ · e^(2x), or solve 2x² - 5x - 3 = 0"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Examples:</span>
            {SAMPLE_PROBLEMS.map((sample, idx) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSolve(sample)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors cursor-pointer"
              >
                Sample {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isLoading ? "Solving..." : "Solve Step by Step"}</span>
          </button>
        </div>
      </form>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => handleSolve()}
          onDismiss={() => setError(null)}
        />
      )}

      {isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <p className="text-sm font-semibold text-blue-700">
            Working through your math problem step by step...
          </p>
          <div className="space-y-3">
            <div className="h-4 w-2/3 rounded bg-slate-100 animate-pulse" />
            <div className="h-16 w-full rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-16 w-full rounded-lg bg-slate-100 animate-pulse" />
          </div>
        </div>
      )}

      {!isLoading && solution && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-blue-700">{solution.conceptName}</p>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {solution.problemRestatement}
              </h2>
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
                    <span>Copy</span>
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

          <div className="p-6 space-y-6">
            <div className="space-y-4">
              {solution.steps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2.5"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      Step {step.stepNumber}
                    </span>
                    <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">{step.explanation}</p>
                  {step.expression && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 overflow-x-auto">
                      {step.expression}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 space-y-2">
              <p className="text-xs font-semibold text-blue-800">Final Answer</p>
              <p className="font-mono text-base sm:text-lg font-semibold text-slate-900">
                {solution.finalAnswer}
              </p>
              <p className="pt-1 text-sm text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">Verification tip: </span>
                {solution.verificationTip}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
