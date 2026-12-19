"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, HelpCircle, Keyboard } from "lucide-react";

export function SupportTicketForm() {
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("content");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ ok?: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, category, message }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatus({
        ok: true,
        text: `Escalation ticket (${data.ticketId}) sent to EPACK Trainers & Training Administration.`,
      });
      setSubject("");
      setMessage("");
    } else {
      setStatus({ ok: false, text: data.error || "Submission failed." });
    }
    setLoading(false);
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 panel-surface rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
          Escalate Question to Certified EPACK Trainer
        </h2>
        <p className="text-xs text-[#AAB6C6]">
          Need clarification on plant-specific SOPs, machine parameters, or assessment retakes?
          Submit a ticket directly to your trainers.
        </p>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#AAB6C6] mb-1">Subject</label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Question about Level 01 assessment"
                className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB6C6] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
              >
                <option value="content">Course / Technical Content</option>
                <option value="safety_question">Safety / EHS Clarification</option>
                <option value="assessment">Assessment / Retake Request</option>
                <option value="technical">Video / Technical Issue</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#AAB6C6] mb-1">Details</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question clearly..."
              className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3.5 text-xs text-[#F5F7FA]"
            />
          </div>

          {status && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
                status.ok
                  ? "border-[#25C481]/40 bg-[#25C481]/10 text-[#25C481]"
                  : "border-[#FF5D68]/40 bg-[#FF5D68]/10 text-[#FF5D68]"
              }`}
            >
              {status.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              {status.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
          >
            <Send className="h-3.5 w-3.5" /> {loading ? "Submitting..." : "Send to Trainer"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="panel-surface rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[#41D9FF]" /> Frequently Asked Questions
          </h3>
          {[
            [
              "Why didn't skipping to the end of a video mark it complete?",
              "The academy verifies actual watched segments against the configured watch threshold (e.g. 70%) so lessons aren't accidentally completed without viewing.",
            ],
            [
              "How do I unlock Level 02 and earn my certificate?",
              "Complete the lessons in Level 01 (Introduction to EPS) and pass the Level 01 Final Assessment.",
            ],
            [
              "Can I switch 3D views to 2D on slower devices?",
              "Yes! Every 3D explorer includes a one-click 2D Fallback toggle, and you can enable Reduced Motion in your Profile.",
            ],
          ].map(([q, a]) => (
            <div key={q} className="rounded-xl border border-white/[0.07] bg-[#0B1220] p-3.5 text-xs">
              <p className="font-semibold text-[#F5F7FA]">{q}</p>
              <p className="text-[#AAB6C6] mt-1 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>

        <div className="panel-surface rounded-2xl p-5 space-y-2.5 text-xs">
          <h3 className="font-semibold text-[#F5F7FA] flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[#41D9FF]" /> Video Player Shortcuts
          </h3>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-[#AAB6C6]">
            <span>Space — Play / Pause</span>
            <span>← / → — Seek 5s</span>
          </div>
        </div>
      </div>
    </div>
  );
}
