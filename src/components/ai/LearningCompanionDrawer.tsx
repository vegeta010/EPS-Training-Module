"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bot,
  X,
  Send,
  Sparkles,
  BookOpen,
  ShieldAlert,
  Languages,
  ArrowUpRight,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  citations?: Array<{ lessonId: string; title: string; courseTitle: string; url: string }>;
  escalateToTrainer?: boolean;
}

export function LearningCompanionDrawer({
  open,
  onClose,
  initialLanguage = "en",
  currentLessonId,
}: {
  open: boolean;
  onClose: () => void;
  initialLanguage?: "en" | "hi";
  currentLessonId?: string;
}) {
  const [language, setLanguage] = useState<"en" | "hi">(initialLanguage);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        "Hello! I am the EPACK Learning Companion. Ask me to explain EPS concepts from your assigned modules, give examples, recap a lesson, or generate a quick practice question. I strictly use approved training library content and never invent plant specifications.",
    },
  ]);

  if (!open) return null;

  async function sendPrompt(
    promptText: string,
    mode: "ask" | "simplify" | "example" | "recap" | "practice" = "ask"
  ) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          lessonId: currentLessonId,
          mode,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          text: data.reply || data.error || "Unable to respond right now.",
          citations: data.citations || [],
          escalateToTrainer: Boolean(data.escalateToTrainer),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          text: "Connection error reaching the EPACK Learning Companion.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#41D9FF]/20 bg-[#0B1220] shadow-2xl"
        role="dialog"
        aria-label="EPACK Learning Companion"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#101827] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#246BFD]/20 border border-[#41D9FF]/35 text-[#41D9FF]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#F5F7FA]">
                EPACK Learning Companion
              </h2>
              <p className="text-[11px] text-[#41D9FF]">
                Approved Library Grounded • Private Local AI
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage((l) => (l === "en" ? "hi" : "en"))}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#141F30] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#41D9FF]/40"
              title="Toggle English / Hindi"
            >
              <Languages className="h-3.5 w-3.5 text-[#41D9FF]" />
              {language === "en" ? "EN" : "हिन्दी"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#AAB6C6] hover:bg-white/5 hover:text-white"
              aria-label="Close Companion"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Guardrail strip */}
        <div className="border-b border-white/5 bg-[#141F30]/60 px-4 py-2 text-[11px] text-[#AAB6C6] flex items-center gap-2">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#FFB547]" />
          <span>
            Uses academy course content only. Never sends confidential data externally or invents SOP limits.
          </span>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/5 px-4 py-2.5">
          {[
            { label: "What is EPS?", prompt: "What is EPS?", mode: "ask" as const },
            { label: "Explain simply", prompt: "Explain closed-cell EPS beads simply", mode: "simplify" as const },
            { label: "Give example", prompt: "Give an EPS application example", mode: "example" as const },
            { label: "Practice Q", prompt: "Give me a practice question on EPS", mode: "practice" as const },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => sendPrompt(chip.prompt, chip.mode)}
              className="inline-flex items-center gap-1 rounded-full border border-[#41D9FF]/20 bg-[#141F30] px-2.5 py-1 text-[11px] text-[#F5F7FA] hover:border-[#41D9FF]/60 hover:bg-[#1A2940]"
            >
              <Sparkles className="h-3 w-3 text-[#41D9FF]" />
              {chip.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-[#246BFD] text-white"
                    : "border border-white/10 bg-[#141F30] text-[#F5F7FA]"
                }`}
              >
                {m.text}
              </div>

              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.citations.map((c) => (
                    <Link
                      key={c.lessonId}
                      href={c.url}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#41D9FF]/25 bg-[#101827] px-2.5 py-1 text-[11px] text-[#41D9FF] hover:bg-[#141F30]"
                    >
                      <BookOpen className="h-3 w-3" />
                      {c.title}
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              )}

              {m.escalateToTrainer && (
                <Link
                  href="/help"
                  onClick={onClose}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#FFB547]/40 bg-[#FFB547]/10 px-3 py-1.5 text-[11px] font-medium text-[#FFB547] hover:bg-[#FFB547]/20"
                >
                  Ask a Trainer via Help & Support
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-xs text-[#41D9FF] animate-pulse px-2">
              Searching approved EPACK training library...
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input, "ask");
          }}
          className="border-t border-white/10 bg-[#101827] p-3"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === "hi"
                  ? "EPS के बारे में प्रश्न पूछें..."
                  : "Ask about EPS lessons, terms, or process overview..."
              }
              className="flex-1 rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA] placeholder-[#AAB6C6]/60 focus:border-[#41D9FF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#246BFD] text-white hover:bg-[#1C5CE5] disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
