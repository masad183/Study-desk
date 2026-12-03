import { useEffect, useRef, useState } from "react";
import { Check, Copy, RotateCcw, Send } from "lucide-react";
import { sendStudyChat } from "../services/studyApi";
import type { ChatMessage } from "../types/study";
import { ErrorBanner } from "./ErrorBanner";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface ChatAssistantViewProps {
  messages: ChatMessage[];
  onUpdateMessages: (messages: ChatMessage[]) => void;
  onQuestionAsked: () => void;
}

const SUBJECTS = [
  "General Academic",
  "Computer Science",
  "Biology & Medicine",
  "Economics & Business",
  "Physics & Engineering",
  "History & Humanities",
];

const STARTER_PROMPTS = [
  "Explain Big O notation with simple real-world analogies.",
  "What is the difference between mitosis and meiosis?",
  "How do fiscal policy and monetary policy differ?",
  "Summarize Newton's three laws of motion for an intro exam.",
];

export function ChatAssistantView({
  messages,
  onUpdateMessages,
  onQuestionAsked,
}: ChatAssistantViewProps) {
  const [subject, setSubject] = useState<string>("General Academic");
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (promptOverride?: string) => {
    const textToSend = (promptOverride ?? input).trim();
    if (!textToSend) {
      setError("Please type an academic question before clicking Send.");
      return;
    }
    if (isLoading) return;

    setError(null);
    setLastFailedInput(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...messages, userMsg];
    onUpdateMessages(nextMessages);
    if (!promptOverride) {
      setInput("");
    }
    setIsLoading(true);

    try {
      const apiPayload = nextMessages.map((m) => ({ role: m.role, text: m.text }));
      const data = await sendStudyChat(apiPayload, subject);
      const assistantMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: "model",
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      onUpdateMessages([...nextMessages, assistantMsg]);
      onQuestionAsked();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to get a response right now. Please try again.";
      setError(message);
      setLastFailedInput(textToSend);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = () => {
    if (!lastFailedInput) return;
    // Remove the trailing failed user message so retry doesn't duplicate it
    const trimmed =
      messages.length > 0 && messages[messages.length - 1].role === "user"
        ? messages.slice(0, -1)
        : messages;
    onUpdateMessages(trimmed);
    setInput(lastFailedInput);
    setError(null);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="flex flex-col space-y-5">
      {/* Header & Subject Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Chat Assistant</h1>
          <p className="text-sm text-slate-600">
            Ask any university coursework question and follow up naturally.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onUpdateMessages([]);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Conversation</span>
          </button>
        )}
      </div>

      {/* Subject Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
        {SUBJECTS.map((subj) => {
          const active = subject === subj;
          return (
            <button
              key={subj}
              type="button"
              onClick={() => setSubject(subj)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {subj}
            </button>
          );
        })}
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={lastFailedInput ? handleRetry : undefined}
          onDismiss={() => setError(null)}
        />
      )}

      {/* Chat Transcript Box */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div
          ref={scrollRef}
          className="min-h-[340px] max-h-[520px] overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/40"
        >
          {messages.length === 0 ? (
            <div className="py-8 space-y-6">
              <div className="max-w-lg space-y-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Start a study conversation
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Choose a subject above or ask a question below. Try one of these university
                  prompts to begin:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-xl border border-slate-200 bg-white p-4 text-left text-sm text-slate-700 hover:border-blue-300 hover:bg-blue-50/40 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3.5 ${
                      isUser
                        ? "bg-blue-700 text-white"
                        : "bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-4 text-xs">
                      <span
                        className={`font-semibold ${
                          isUser ? "text-blue-100" : "text-blue-700"
                        }`}
                      >
                        {isUser ? "You" : "Smart Study Tutor"}
                      </span>
                      <span
                        className={`tabular-nums ${
                          isUser ? "text-blue-200" : "text-slate-400"
                        }`}
                      >
                        {msg.timestamp}
                      </span>
                    </div>

                    {isUser ? (
                      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <MarkdownRenderer content={msg.text} />
                    )}

                    {!isUser && (
                      <div className="mt-3 flex justify-end border-t border-slate-100 pt-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-700 transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy answer</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {isLoading && (
            <div className="flex items-start">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <p className="text-xs font-semibold text-blue-700">
                  Smart Study Tutor is writing...
                </p>
                <div className="h-3 w-5/6 rounded bg-slate-100 animate-pulse" />
                <div className="h-3 w-2/3 rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
          )}
        </div>

        {/* Input Box & Send Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="border-t border-slate-200 bg-white p-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="chat-question-input" className="sr-only">
              Ask an academic question
            </label>
            <textarea
              id="chat-question-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`Ask a ${subject.toLowerCase()} question... (Press Enter to send)`}
              className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer self-end sm:self-stretch"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isLoading ? "Sending..." : "Send"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
