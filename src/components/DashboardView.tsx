import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckSquare,
  GraduationCap,
  Languages,
  MessageSquare,
  Trash2,
} from "lucide-react";
import type { SavedStudyItem, StudyActivityStats, StudySection } from "../types/study";

interface DashboardViewProps {
  stats: StudyActivityStats;
  savedItems: SavedStudyItem[];
  onNavigate: (section: StudySection) => void;
  onOpenSavedItem: (item: SavedStudyItem) => void;
  onDeleteSavedItem: (id: string) => void;
}

const TOOL_CARDS: Array<{
  id: Exclude<StudySection, "dashboard">;
  title: string;
  summary: string;
  actionLabel: string;
  icon: typeof MessageSquare;
}> = [
  {
    id: "chat",
    title: "AI Chat Assistant",
    summary: "Ask coursework questions across any subject and get clear, structured academic explanations.",
    actionLabel: "Open Chat",
    icon: MessageSquare,
  },
  {
    id: "math",
    title: "Mathematics Solver",
    summary: "Break down calculus, algebra, statistics, and equations into numbered steps in simple language.",
    actionLabel: "Solve Math",
    icon: Calculator,
  },
  {
    id: "notes",
    title: "Study Notes Generator",
    summary: "Turn complex lecture topics into concise revision sheets with key concepts and exam tips.",
    actionLabel: "Create Notes",
    icon: BookOpen,
  },
  {
    id: "quiz",
    title: "Quiz Generator",
    summary: "Practice with custom multiple-choice quizzes, instant scoring, and detailed answer explanations.",
    actionLabel: "Start Quiz",
    icon: CheckSquare,
  },
  {
    id: "english",
    title: "English Learning",
    summary: "Analyze sentence structure, learn academic vocabulary, and polish essays with clear grammar notes.",
    actionLabel: "Practice English",
    icon: Languages,
  },
];

const TYPE_LABEL: Record<SavedStudyItem["type"], string> = {
  math: "Math Solution",
  notes: "Study Notes",
  quiz: "Practice Quiz",
  english: "English Analysis",
};

export function DashboardView({
  stats,
  savedItems,
  onNavigate,
  onOpenSavedItem,
  onDeleteSavedItem,
}: DashboardViewProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-8 lg:p-10 space-y-5">
          <p className="text-xs font-semibold tracking-wide text-blue-700">
            University Academic Workspace
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: "balance" }}
          >
            Study smarter every day with focused AI academic tools
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-slate-600">
            Understand difficult concepts, work through mathematics problems step by step, create
            concise lecture notes, test yourself with multiple-choice quizzes, and sharpen your
            academic English in one clean workspace.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("chat")}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Ask AI Assistant</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("quiz")}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Practice a Quiz</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] bg-blue-50 border-t lg:border-t-0 lg:border-l border-slate-200">
          {!imageFailed ? (
            <img
              src="/src/assets/images/hero_study_workspace_1795852290304.jpg"
              alt="Clean university study desk with notebook and laptop by a sunlit window"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-blue-50 via-white to-blue-100 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-700 text-white">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-display text-sm font-semibold text-slate-800">
                Smart Study Helper Workspace
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Session Progress Strip */}
      <section aria-label="Study Session Progress" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Questions Asked</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.questionsAsked}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Math Problems Solved</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.mathSolved}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Study Notes Created</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.notesGenerated}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Quizzes Completed</p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.quizzesCompleted}
          </p>
        </div>
      </section>

      {/* 5 Academic Tools Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Academic Tools</h2>
          <p className="text-sm text-slate-500">Select a workspace to begin</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {TOOL_CARDS.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-300"
              >
                <div className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {tool.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{tool.summary}</p>
                </div>

                <div className="pt-5">
                  <button
                    type="button"
                    onClick={() => onNavigate(tool.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <span>{tool.actionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Study Library */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900">Saved Study Library</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {savedItems.length} saved
          </span>
        </div>

        {savedItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">No saved study items yet</p>
            <p className="mx-auto max-w-md text-sm text-slate-500">
              When you solve a math problem, generate study notes, or save an English breakdown,
              click Save to keep it here for quick exam review.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate("notes")}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <span>Generate First Study Note</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
            {savedItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => onOpenSavedItem(item)}
                    className="text-left font-display text-sm font-semibold text-slate-900 hover:text-blue-700 truncate block max-w-full cursor-pointer"
                  >
                    {item.title}
                  </button>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{TYPE_LABEL[item.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate max-w-xs">{item.subtitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSavedItem(item)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedItem(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
