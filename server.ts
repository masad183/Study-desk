import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-4-hydrogen";
const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "Gemini API key is not configured. Please add GEMINI_API_KEY in the Settings > Secrets panel."
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 500;
    err.code = "MISSING_API_KEY";
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      const status = (error as { status?: number })?.status;
      const isTransient =
        status === 503 ||
        status === 502 ||
        msg.includes("unavailable") ||
        msg.includes("econnreset") ||
        msg.includes("timeout");

      if (!isTransient || attempt === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function parseApiError(error: unknown): { status: number; message: string; code: string } {
  const errObj = error as { status?: number; statusCode?: number; code?: string; message?: string };
  const rawMessage = errObj?.message || "An unexpected error occurred while generating your study response.";
  const lower = rawMessage.toLowerCase();

  if (errObj?.code === "MISSING_API_KEY") {
    return { status: 500, message: rawMessage, code: "MISSING_API_KEY" };
  }
  if (errObj?.status === 403 || lower.includes("permission_denied") || lower.includes("api_key_invalid") || lower.includes("api key not valid")) {
    return {
      status: 403,
      message: "The configured Gemini API key is invalid or lacks permission. Please verify it in the Settings > Secrets panel.",
      code: "API_KEY_INVALID",
    };
  }
  if (errObj?.status === 429 || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      message: "AI request quota has been temporarily reached. Please wait a moment and try again, or check your quota in Settings > Secrets.",
      code: "QUOTA_EXCEEDED",
    };
  }
  if (errObj?.status === 404 || lower.includes("not_found")) {
    return {
      status: 404,
      message: "The AI study model could not be found. Please try again shortly.",
      code: "MODEL_NOT_FOUND",
    };
  }
  if (errObj?.statusCode === 400 || errObj?.status === 400) {
    return {
      status: 400,
      message: rawMessage,
      code: "BAD_REQUEST",
    };
  }
  return {
    status: 500,
    message: rawMessage,
    code: "INTERNAL_ERROR",
  };
}

function parseJsonSafe<T>(rawText: string | undefined, fallbackMsg: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(fallbackMsg);
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // 1. AI Chat Assistant
  app.post("/api/study/chat", async (req, res) => {
    try {
      const { messages, subject } = req.body as {
        messages?: Array<{ role: "user" | "model"; text: string }>;
        subject?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({
          error: "Please enter a question before sending.",
          code: "EMPTY_INPUT",
        });
      }

      const lastMsg = messages[messages.length - 1];
      if (!lastMsg?.text || !lastMsg.text.trim()) {
        return res.status(400).json({
          error: "Your message cannot be empty.",
          code: "EMPTY_INPUT",
        });
      }

      if (lastMsg.text.length > 6000) {
        return res.status(400).json({
          error: "Your message is too long. Please keep questions under 6,000 characters.",
          code: "INPUT_TOO_LONG",
        });
      }

      const ai = getGeminiClient();
      const subjectLine = subject && subject !== "General Academic"
        ? `Focus specifically on the university discipline of ${subject}.`
        : "Cover any university academic discipline clearly.";

      const contents = messages.slice(-14).map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: m.text }],
      }));

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents,
          config: {
            systemInstruction:
              `You are Smart Study Helper, a knowledgeable, patient, and encouraging university academic tutor. ${subjectLine} ` +
              "Explain concepts clearly in simple, structured language suitable for university students. " +
              "Use clean Markdown headings (###), bullet points, and bold key terms where helpful. " +
              "Do not use filler fluff; get straight to accurate, well-reasoned academic explanations and examples.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const reply = response.text?.trim();
      if (!reply) {
        throw new Error("The AI tutor returned an empty response. Please rephrase your question and try again.");
      }

      return res.json({ reply });
    } catch (error) {
      const parsed = parseApiError(error);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // 2. Mathematics Solver
  app.post("/api/study/math", async (req, res) => {
    try {
      const { problem } = req.body as { problem?: string };
      if (!problem || !problem.trim()) {
        return res.status(400).json({
          error: "Please enter a mathematics problem or equation to solve.",
          code: "EMPTY_INPUT",
        });
      }
      if (problem.length > 3000) {
        return res.status(400).json({
          error: "Please keep the mathematics problem under 3,000 characters.",
          code: "INPUT_TOO_LONG",
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Solve and explain this university mathematics problem step by step in simple language:\n\n${problem.trim()}`,
          config: {
            systemInstruction:
              "You are an expert university mathematics tutor. Break down every problem into clear, logical, numbered steps using simple language so any student can follow along. " +
              "Write mathematical expressions cleanly using standard readable Unicode math notation (e.g., x², √, ∫, ∑, ≠, ≤, ≥, π, →, ±) and clear ASCII fractions or parentheses rather than raw LaTeX dollar-sign markup.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                problemRestatement: {
                  type: Type.STRING,
                  description: "Clear restatement of what the problem is asking to find.",
                },
                conceptName: {
                  type: Type.STRING,
                  description: "Primary mathematical topic or theorem used (e.g. Integration by Parts, Quadratic Formula).",
                },
                steps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      stepNumber: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                      expression: {
                        type: Type.STRING,
                        description: "The mathematical equation or calculation for this step.",
                      },
                    },
                    required: ["stepNumber", "title", "explanation", "expression"],
                  },
                },
                finalAnswer: {
                  type: Type.STRING,
                  description: "The concise final answer with units if applicable.",
                },
                verificationTip: {
                  type: Type.STRING,
                  description: "A quick way the student can double-check this answer.",
                },
              },
              required: ["problemRestatement", "conceptName", "steps", "finalAnswer", "verificationTip"],
            },
          },
        })
      );

      const data = parseJsonSafe(
        response.text,
        "Unable to structure the math solution. Please try rephrasing the problem."
      );
      return res.json(data);
    } catch (error) {
      const parsed = parseApiError(error);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // 3. Study Notes Generator
  app.post("/api/study/notes", async (req, res) => {
    try {
      const { topic, level } = req.body as { topic?: string; level?: string };
      if (!topic || !topic.trim()) {
        return res.status(400).json({
          error: "Please enter an academic topic to generate study notes.",
          code: "EMPTY_INPUT",
        });
      }
      if (topic.length > 2000) {
        return res.status(400).json({
          error: "Topic description is too long. Please keep it under 2,000 characters.",
          code: "INPUT_TOO_LONG",
        });
      }

      const validLevel = level && ["Introductory", "Undergraduate", "Exam Cram"].includes(level)
        ? level
        : "Undergraduate";

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Create short, easy-to-review university study notes on: "${topic.trim()}". Target depth: ${validLevel}.`,
          config: {
            systemInstruction:
              "You are an academic study coach creating concise, high-clarity revision notes for university students. " +
              "Keep explanations crisp, accessible, and well-organized so students can review quickly before lectures or exams.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                topicTitle: { type: Type.STRING },
                academicLevel: { type: Type.STRING },
                summary: {
                  type: Type.STRING,
                  description: "A 2-3 sentence plain-language overview of the topic.",
                },
                keyConcepts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: ["title", "explanation"],
                  },
                },
                formulasOrTerms: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                    },
                    required: ["term", "definition"],
                  },
                },
                examTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["topicTitle", "academicLevel", "summary", "keyConcepts", "formulasOrTerms", "examTips"],
            },
          },
        })
      );

      const data = parseJsonSafe(
        response.text,
        "Unable to generate study notes for that topic. Please try again."
      );
      return res.json(data);
    } catch (error) {
      const parsed = parseApiError(error);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // 4. Quiz Generator
  app.post("/api/study/quiz", async (req, res) => {
    try {
      const { topic, questionCount, difficulty } = req.body as {
        topic?: string;
        questionCount?: number;
        difficulty?: string;
      };

      if (!topic || !topic.trim()) {
        return res.status(400).json({
          error: "Please enter a topic to generate quiz questions.",
          code: "EMPTY_INPUT",
        });
      }
      if (topic.length > 2000) {
        return res.status(400).json({
          error: "Quiz topic is too long. Please keep it under 2,000 characters.",
          code: "INPUT_TOO_LONG",
        });
      }

      const count = Math.min(10, Math.max(3, Number(questionCount) || 5));
      const validDifficulty =
        difficulty && ["Introductory", "Intermediate", "Advanced"].includes(difficulty)
          ? difficulty
          : "Intermediate";

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate ${count} university-level multiple-choice questions (MCQs) with 4 options each about: "${topic.trim()}". Difficulty level: ${validDifficulty}.`,
          config: {
            systemInstruction:
              "You are a university professor writing fair, clear, academically accurate multiple-choice questions. " +
              "Each question must have exactly 4 distinct options, a zero-based correctIndex (0, 1, 2, or 3), and a clear explanation of why the correct answer is right.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                quizTitle: { type: Type.STRING },
                topic: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.INTEGER },
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctIndex: {
                        type: Type.INTEGER,
                        description: "Zero-based index (0 to 3) of the correct option.",
                      },
                      explanation: { type: Type.STRING },
                    },
                    required: ["id", "question", "options", "correctIndex", "explanation"],
                  },
                },
              },
              required: ["quizTitle", "topic", "difficulty", "questions"],
            },
          },
        })
      );

      const data = parseJsonSafe<{
        quizTitle: string;
        topic: string;
        difficulty: string;
        questions: Array<{
          id: number;
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>;
      }>(response.text, "Unable to generate quiz questions. Please try again.");

      // Ensure valid 4-option bounds
      data.questions = (data.questions || []).map((q, idx) => ({
        ...q,
        id: idx + 1,
        options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
        correctIndex:
          typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex < 4
            ? q.correctIndex
            : 0,
      }));

      return res.json(data);
    } catch (error) {
      const parsed = parseApiError(error);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // 5. English Learning Coach
  app.post("/api/study/english", async (req, res) => {
    try {
      const { input, mode } = req.body as { input?: string; mode?: string };
      if (!input || !input.trim()) {
        return res.status(400).json({
          error: "Please enter a sentence, grammar topic, or vocabulary word to analyze.",
          code: "EMPTY_INPUT",
        });
      }
      if (input.length > 3500) {
        return res.status(400).json({
          error: "Please keep your text under 3,500 characters.",
          code: "INPUT_TOO_LONG",
        });
      }

      const validMode =
        mode && ["Grammar & Structure", "Vocabulary & Usage", "Academic Writing Polish"].includes(mode)
          ? mode
          : "Grammar & Structure";

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Mode: ${validMode}\n\nStudent input:\n"${input.trim()}"`,
          config: {
            systemInstruction:
              "You are an experienced university English language and academic writing instructor. " +
              "Explain English grammar, vocabulary, and sentence structure clearly in plain, encouraging language. " +
              "Break down sentence parts, offer an improved academic version when applicable, and highlight useful vocabulary with natural university-level examples.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                mode: { type: Type.STRING },
                title: { type: Type.STRING },
                overview: {
                  type: Type.STRING,
                  description: "Clear summary explanation addressing the student's input.",
                },
                grammarBreakdown: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      element: { type: Type.STRING },
                      role: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: ["element", "role", "explanation"],
                  },
                },
                improvedSentence: {
                  type: Type.STRING,
                  description: "A polished, natural, university-appropriate rewrite or model example.",
                },
                vocabularyList: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      partOfSpeech: { type: Type.STRING },
                      meaning: { type: Type.STRING },
                      academicExample: { type: Type.STRING },
                    },
                    required: ["word", "partOfSpeech", "meaning", "academicExample"],
                  },
                },
                practiceTip: {
                  type: Type.STRING,
                  description: "A concise practical rule or memory tip for the student.",
                },
              },
              required: [
                "mode",
                "title",
                "overview",
                "grammarBreakdown",
                "improvedSentence",
                "vocabularyList",
                "practiceTip",
              ],
            },
          },
        })
      );

      const data = parseJsonSafe(
        response.text,
        "Unable to analyze the English input. Please try again."
      );
      return res.json(data);
    } catch (error) {
      const parsed = parseApiError(error);
      return res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Study Helper server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
