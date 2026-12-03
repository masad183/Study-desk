export type StudySection =
  | "dashboard"
  | "chat"
  | "math"
  | "notes"
  | "quiz"
  | "english";

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

export interface MathStep {
  stepNumber: number;
  title: string;
  explanation: string;
  expression: string;
}

export interface MathSolution {
  problemRestatement: string;
  conceptName: string;
  steps: MathStep[];
  finalAnswer: string;
  verificationTip: string;
}

export interface StudyNoteConcept {
  title: string;
  explanation: string;
}

export interface StudyNoteTerm {
  term: string;
  definition: string;
}

export interface StudyNotesResult {
  topicTitle: string;
  academicLevel: string;
  summary: string;
  keyConcepts: StudyNoteConcept[];
  formulasOrTerms: StudyNoteTerm[];
  examTips: string[];
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizResult {
  quizTitle: string;
  topic: string;
  difficulty: string;
  questions: QuizQuestion[];
}

export interface GrammarElement {
  element: string;
  role: string;
  explanation: string;
}

export interface VocabularyItem {
  word: string;
  partOfSpeech: string;
  meaning: string;
  academicExample: string;
}

export type EnglishMode =
  | "Grammar & Structure"
  | "Vocabulary & Usage"
  | "Academic Writing Polish";

export interface EnglishResult {
  mode: string;
  title: string;
  overview: string;
  grammarBreakdown: GrammarElement[];
  improvedSentence: string;
  vocabularyList: VocabularyItem[];
  practiceTip: string;
}

export interface StudyActivityStats {
  questionsAsked: number;
  mathSolved: number;
  notesGenerated: number;
  quizzesCompleted: number;
}

export interface SavedStudyItem {
  id: string;
  type: "math" | "notes" | "quiz" | "english";
  title: string;
  subtitle: string;
  createdAt: string;
  payload: MathSolution | StudyNotesResult | QuizResult | EnglishResult;
}
