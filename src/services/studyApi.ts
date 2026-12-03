import type {
  EnglishMode,
  EnglishResult,
  MathSolution,
  QuizResult,
  StudyNotesResult,
} from "../types/study";

export class StudyApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "UNKNOWN_ERROR") {
    super(message);
    this.name = "StudyApiError";
    this.status = status;
    this.code = code;
  }
}

async function postJson<TResponse>(url: string, body: unknown): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new StudyApiError(
      "Could not reach the Smart Study Helper server. Please check your connection and try again.",
      0,
      "NETWORK_ERROR"
    );
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    const message =
      typeof data?.error === "string" && data.error.trim()
        ? data.error
        : `Request failed with status ${response.status}. Please try again.`;
    const code = typeof data?.code === "string" ? data.code : "SERVER_ERROR";
    throw new StudyApiError(message, response.status, code);
  }

  if (!data) {
    throw new StudyApiError("The server returned an empty response. Please try again.", 500, "EMPTY_RESPONSE");
  }

  return data as unknown as TResponse;
}

export async function sendStudyChat(
  messages: Array<{ role: "user" | "model"; text: string }>,
  subject: string
): Promise<{ reply: string }> {
  return postJson<{ reply: string }>("/api/study/chat", { messages, subject });
}

export async function solveMathProblem(problem: string): Promise<MathSolution> {
  return postJson<MathSolution>("/api/study/math", { problem });
}

export async function generateStudyNotes(
  topic: string,
  level: string
): Promise<StudyNotesResult> {
  return postJson<StudyNotesResult>("/api/study/notes", { topic, level });
}

export async function generateQuiz(
  topic: string,
  questionCount: number,
  difficulty: string
): Promise<QuizResult> {
  return postJson<QuizResult>("/api/study/quiz", {
    topic,
    questionCount,
    difficulty,
  });
}

export async function analyzeEnglish(
  input: string,
  mode: EnglishMode
): Promise<EnglishResult> {
  return postJson<EnglishResult>("/api/study/english", { input, mode });
}
