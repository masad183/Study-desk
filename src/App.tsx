import { useEffect, useState } from "react";
import { ChatAssistantView } from "./components/ChatAssistantView";
import { DashboardView } from "./components/DashboardView";
import { EnglishLearningView } from "./components/EnglishLearningView";
import { MathSolverView } from "./components/MathSolverView";
import { NAV_ITEMS, Navigation } from "./components/Navigation";
import { NotesGeneratorView } from "./components/NotesGeneratorView";
import { QuizGeneratorView } from "./components/QuizGeneratorView";
import type {
  ChatMessage,
  EnglishResult,
  MathSolution,
  QuizResult,
  SavedStudyItem,
  StudyActivityStats,
  StudyNotesResult,
  StudySection,
} from "./types/study";

const STATS_STORAGE_KEY = "smart-study-helper-stats-v1";
const SAVED_STORAGE_KEY = "smart-study-helper-saved-v1";

const DEFAULT_STATS: StudyActivityStats = {
  questionsAsked: 0,
  mathSolved: 0,
  notesGenerated: 0,
  quizzesCompleted: 0,
};

function loadInitialStats(): StudyActivityStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<StudyActivityStats>;
    return {
      questionsAsked: Number(parsed.questionsAsked) || 0,
      mathSolved: Number(parsed.mathSolved) || 0,
      notesGenerated: Number(parsed.notesGenerated) || 0,
      quizzesCompleted: Number(parsed.quizzesCompleted) || 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function loadInitialSaved(): SavedStudyItem[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedStudyItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<StudySection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState<StudyActivityStats>(loadInitialStats);
  const [savedItems, setSavedItems] = useState<SavedStudyItem[]>(loadInitialSaved);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [mathSolution, setMathSolution] = useState<MathSolution | null>(null);
  const [studyNotes, setStudyNotes] = useState<StudyNotesResult | null>(null);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [englishResult, setEnglishResult] = useState<EnglishResult | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage errors
    }
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedItems));
    } catch {
      // Ignore storage errors
    }
  }, [savedItems]);

  const incrementStat = (key: keyof StudyActivityStats) => {
    setStats((prev) => ({ ...prev, [key]: prev[key] + 1 }));
  };

  const addSavedItem = (item: Omit<SavedStudyItem, "id" | "createdAt">) => {
    const entry: SavedStudyItem = {
      ...item,
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setSavedItems((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleOpenSavedItem = (item: SavedStudyItem) => {
    if (item.type === "math") {
      setMathSolution(item.payload as MathSolution);
      setActiveSection("math");
    } else if (item.type === "notes") {
      setStudyNotes(item.payload as StudyNotesResult);
      setActiveSection("notes");
    } else if (item.type === "quiz") {
      setQuizResult(item.payload as QuizResult);
      setActiveSection("quiz");
    } else if (item.type === "english") {
      setEnglishResult(item.payload as EnglishResult);
      setActiveSection("english");
    }
  };

  const handleDeleteSavedItem = (id: string) => {
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label ?? "Dashboard";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <Navigation
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        savedCount={savedItems.length}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={setMobileMenuOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Top Bar */}
        <header className="hidden lg:flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white px-8 shrink-0">
          <div className="flex items-center gap-2 text-sm text-slate-500 whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection("dashboard")}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Smart Study Helper
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900">{activeNavLabel}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeSection !== "chat" ? (
              <button
                type="button"
                onClick={() => setActiveSection("chat")}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask AI Assistant
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection("dashboard")}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Dashboard
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeSection === "dashboard" && (
            <DashboardView
              stats={stats}
              savedItems={savedItems}
              onNavigate={setActiveSection}
              onOpenSavedItem={handleOpenSavedItem}
              onDeleteSavedItem={handleDeleteSavedItem}
            />
          )}

          {activeSection === "chat" && (
            <ChatAssistantView
              messages={chatMessages}
              onUpdateMessages={setChatMessages}
              onQuestionAsked={() => incrementStat("questionsAsked")}
            />
          )}

          {activeSection === "math" && (
            <MathSolverView
              solution={mathSolution}
              onSolutionChange={setMathSolution}
              onSolved={() => incrementStat("mathSolved")}
              onSaveItem={(sol) =>
                addSavedItem({
                  type: "math",
                  title: sol.problemRestatement,
                  subtitle: sol.conceptName,
                  payload: sol,
                })
              }
            />
          )}

          {activeSection === "notes" && (
            <NotesGeneratorView
              notes={studyNotes}
              onNotesChange={setStudyNotes}
              onGenerated={() => incrementStat("notesGenerated")}
              onSaveItem={(notes) =>
                addSavedItem({
                  type: "notes",
                  title: notes.topicTitle,
                  subtitle: notes.academicLevel,
                  payload: notes,
                })
              }
            />
          )}

          {activeSection === "quiz" && (
            <QuizGeneratorView
              quiz={quizResult}
              onQuizChange={setQuizResult}
              onQuizCompleted={() => incrementStat("quizzesCompleted")}
              onSaveItem={(quiz) =>
                addSavedItem({
                  type: "quiz",
                  title: quiz.quizTitle,
                  subtitle: `${quiz.difficulty} · ${quiz.questions.length} questions`,
                  payload: quiz,
                })
              }
            />
          )}

          {activeSection === "english" && (
            <EnglishLearningView
              result={englishResult}
              onResultChange={setEnglishResult}
              onSaveItem={(res) =>
                addSavedItem({
                  type: "english",
                  title: res.title,
                  subtitle: res.mode,
                  payload: res,
                })
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
