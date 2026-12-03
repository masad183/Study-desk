import { useState } from "react";
import { Bookmark, CheckCircle2, Eye, EyeOff, RotateCcw, Send, XCircle } from "lucide-react";
import { generateQuiz } from "../services/studyApi";
import type { QuizResult } from "../types/study";
import { ErrorBanner } from "./ErrorBanner";

interface QuizGeneratorViewProps {
  quiz: QuizResult | null;
  onQuizChange: (quiz: QuizResult | null) => void;
  onQuizCompleted: () => void;
  onSaveItem: (quiz: QuizResult) => void;
}

const QUESTION_COUNTS = [3, 5, 8];
const DIFFICULTIES = ["Introductory", "Intermediate", "Advanced"];
const OPTION_LETTERS = ["A", "B", "C", "D"];

const SAMPLE_QUIZ_TOPICS = [
  "Data Structures & Algorithms",
  "Human Anatomy & Physiology",
  "Macroeconomics Principles",
  "Organic Chemistry Functional Groups",
];

export function QuizGeneratorView({
  quiz,
  onQuizChange,
  onQuizCompleted,
  onSaveItem,
}: QuizGeneratorViewProps) {
  const [topic, setTopic] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleGenerate = async (topicOverride?: string) => {
    const query = (topicOverride ?? topic).trim();
    if (!query) {
      setError("Please enter a subject or topic to create a multiple-choice quiz.");
      return;
    }
    if (topicOverride) {
      setTopic(topicOverride);
    }

    setError(null);
    setSubmitted(false);
    setShowAnswerKey(false);
    setAnswers({});
    setSaved(false);
    setIsLoading(true);

    try {
      const result = await generateQuiz(query, questionCount, difficulty);
      onQuizChange(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate the quiz right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = () => {
    if (!quiz) return;
    setSubmitted(true);
    onQuizCompleted();
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setShowAnswerKey(false);
  };

  const handleSave = () => {
    if (!quiz || saved) return;
    onSaveItem(quiz);
    setSaved(true);
  };

  const totalQuestions = quiz?.questions.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const correctCount = quiz
    ? quiz.questions.filter((q) => answers[q.id] === q.correctIndex).length
    : 0;
  const scorePct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-slate-900">Quiz Generator</h1>
        <p className="text-sm text-slate-600">
          Create interactive multiple-choice practice quizzes with instant grading and answer
          explanations.
        </p>
      </div>

      {/* Config Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGenerate();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 space-y-2">
            <label htmlFor="quiz-topic-input" className="block text-sm font-semibold text-slate-800">
              Quiz Topic
            </label>
            <input
              id="quiz-topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Example: Operating Systems scheduling, Microeconomics elasticity..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="lg:col-span-2 space-y-2">
            <span className="block text-sm font-semibold text-slate-800">Questions</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {QUESTION_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setQuestionCount(cnt)}
                  className={`rounded-md py-2 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                    questionCount === cnt
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <span className="block text-sm font-semibold text-slate-800">Difficulty</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`rounded-md px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    difficulty === diff
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Quick topics:</span>
            {SAMPLE_QUIZ_TOPICS.map((sample) => (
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
            <span>{isLoading ? "Creating Quiz..." : "Generate Quiz"}</span>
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
            Writing multiple-choice questions and explanations...
          </p>
          <div className="space-y-3">
            <div className="h-5 w-1/2 rounded bg-slate-100 animate-pulse" />
            <div className="h-24 w-full rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-24 w-full rounded-lg bg-slate-100 animate-pulse" />
          </div>
        </div>
      )}

      {!isLoading && quiz && (
        <div className="space-y-5">
          {/* Quiz Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-blue-700">{quiz.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{totalQuestions} questions</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{answeredCount} answered</span>
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">{quiz.quizTitle}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowAnswerKey((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {showAnswerKey ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide Answer Key</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Show Answer Key</span>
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

          {/* Score Summary Banner */}
          {submitted && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 p-5">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-800">Quiz Score</p>
                <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {correctCount} / {totalQuestions} Correct ({scorePct}%)
                </p>
              </div>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-2 rounded-lg bg-white border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retake Quiz</span>
              </button>
            </div>
          )}

          {/* Question Cards */}
          <div className="space-y-4">
            {quiz.questions.map((q, qIdx) => {
              const selected = answers[q.id];
              const reveal = submitted || showAnswerKey;
              const isCorrect = selected === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                      <span className="text-blue-700 mr-2 tabular-nums">Q{qIdx + 1}.</span>
                      {q.question}
                    </h3>

                    {submitted && selected !== undefined && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          isCorrect ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Correct</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Incorrect</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = selected === optIdx;
                      const isRightOption = optIdx === q.correctIndex;

                      let btnStyle =
                        "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50";

                      if (reveal) {
                        if (isRightOption) {
                          btnStyle = "border-emerald-300 bg-emerald-50 text-emerald-950";
                        } else if (isChosen && !isRightOption) {
                          btnStyle = "border-red-300 bg-red-50 text-red-950";
                        } else {
                          btnStyle = "border-slate-200 bg-slate-50/50 text-slate-500";
                        }
                      } else if (isChosen) {
                        btnStyle = "border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600";
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="font-mono text-xs font-semibold mt-0.5 shrink-0">
                              {OPTION_LETTERS[optIdx]}.
                            </span>
                            <span className="leading-relaxed">{opt}</span>
                          </div>

                          {reveal && isRightOption && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              <span>Correct Answer</span>
                            </span>
                          )}
                          {reveal && isChosen && !isRightOption && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                              <XCircle className="h-4 w-4" aria-hidden="true" />
                              <span>Your Choice</span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {reveal && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-600 tabular-nums">
                {answeredCount} of {totalQuestions} questions answered
              </p>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Submit Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
