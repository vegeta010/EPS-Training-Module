"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, CheckCircle2, Puzzle, FileQuestion } from "lucide-react";

export function QuizActivityStudioClient({
  quizzes,
  courses,
  questionCount,
  activityCount,
}: {
  quizzes: Array<{ id: string; title: string; passing_score: number }>;
  courses: Array<{ id: string; title: string }>;
  questionCount: number;
  activityCount: number;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  // Question Bank Form
  const [quizId, setQuizId] = useState(quizzes[0]?.id || "");
  const [qType, setQType] = useState("mcq");
  const [prompt, setPrompt] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctKey, setCorrectKey] = useState("A");
  const [explanation, setExplanation] = useState("");
  const [difficulty, setDifficulty] = useState("medium");

  // No-Code Activity Builder Form
  const [actTitle, setActTitle] = useState("");
  const [actType, setActType] = useState("matching");
  const [actCourseId, setActCourseId] = useState(courses[0]?.id || "");
  const [actInstructions, setActInstructions] = useState("");
  const [actItemsText, setActItemsText] = useState(
    "EPS | Expanded Polystyrene closed-cell foam\nPre-Expanded Bead | Expanded lightweight cellular bead\nMoulded EPS | Fused finished shape or block"
  );

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const options =
      qType === "true_false"
        ? [
            { key: "TRUE", label: "True", isCorrect: correctKey === "TRUE" },
            { key: "FALSE", label: "False", isCorrect: correctKey === "FALSE" },
          ]
        : qType === "fill_blank"
          ? []
          : [
              { key: "A", label: optA, isCorrect: correctKey === "A" },
              { key: "B", label: optB, isCorrect: correctKey === "B" },
              ...(optC ? [{ key: "C", label: optC, isCorrect: correctKey === "C" }] : []),
              ...(optD ? [{ key: "D", label: optD, isCorrect: correctKey === "D" }] : []),
            ];

    const correctAnswer =
      qType === "fill_blank"
        ? [correctKey.toLowerCase()]
        : qType === "multi_select"
          ? correctKey.split(",").map((s) => s.trim().toUpperCase())
          : correctKey.toUpperCase();

    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quizId,
        questionType: qType,
        prompt,
        explanation,
        difficulty,
        points: 10,
        options,
        correctAnswer,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Question added to Question Bank (${data.questionId})!`);
      setPrompt("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setExplanation("");
      router.refresh();
    } else {
      setMsg(data.error || "Failed to add question.");
    }
  }

  async function createActivity(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const lines = actItemsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    let config: Record<string, unknown> = {};
    if (actType === "matching" || actType === "memory") {
      config = {
        pairs: lines.map((line, i) => {
          const [left, right] = line.split("|").map((s) => s.trim());
          return actType === "memory"
            ? { id: `m${i + 1}`, frontA: left || `Term ${i + 1}`, frontB: right || "Definition" }
            : { id: `p${i + 1}`, term: left || `Term ${i + 1}`, definition: right || "Definition" };
        }),
      };
    } else if (actType === "process_sequence") {
      config = {
        steps: lines.map((line, i) => {
          const [title, detail] = line.split("|").map((s) => s.trim());
          return { id: `s${i + 1}`, order: i + 1, title: title || `Stage ${i + 1}`, detail: detail || "" };
        }),
      };
    } else {
      config = {
        items: lines.map((line, i) => {
          const [left] = line.split("|").map((s) => s.trim());
          return { id: `i${i + 1}`, label: left || `Item ${i + 1}` };
        }),
        targets: lines.map((line, i) => {
          const [, right] = line.split("|").map((s) => s.trim());
          return { id: `t${i + 1}`, prompt: right || `Target ${i + 1}`, correctItemId: `i${i + 1}` };
        }),
      };
    }

    const res = await fetch("/api/admin/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: actTitle,
        instructions: actInstructions,
        activityType: actType,
        courseId: actCourseId,
        passingScore: 70,
        xpReward: 60,
        config,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Interactive activity "${actTitle}" created cleanly (/activities/${data.slug})!`);
      setActTitle("");
      setActInstructions("");
      router.refresh();
    } else {
      setMsg(data.error || "Failed to create activity.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="panel-surface rounded-xl p-4">
          <p className="text-xs text-[#AAB6C6]">Configured Assessments</p>
          <p className="font-display text-2xl font-bold text-[#F5F7FA] mt-1">{quizzes.length}</p>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <p className="text-xs text-[#AAB6C6]">Question Bank Items</p>
          <p className="font-display text-2xl font-bold text-[#41D9FF] mt-1">{questionCount}</p>
        </div>
        <div className="panel-surface rounded-xl p-4">
          <p className="text-xs text-[#AAB6C6]">Interactive Activities & Games</p>
          <p className="font-display text-2xl font-bold text-[#25C481] mt-1">{activityCount}</p>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#25C481]/40 bg-[#25C481]/10 px-4 py-3 text-xs text-[#25C481] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Question Bank Authoring */}
        <form onSubmit={addQuestion} className="panel-surface rounded-2xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <FileQuestion className="h-4 w-4 text-[#41D9FF]" /> Add Question to Question Bank
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={quizId}
              onChange={(e) => setQuizId(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            >
              {quizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
            <select
              value={qType}
              onChange={(e) => {
                setQType(e.target.value);
                if (e.target.value === "true_false") setCorrectKey("TRUE");
                else if (e.target.value === "mcq") setCorrectKey("A");
              }}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            >
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="multi_select">Multiple Select</option>
              <option value="true_false">True or False</option>
              <option value="fill_blank">Fill in the Blank</option>
              <option value="scenario">Scenario-Based</option>
              <option value="image_based">Image-Based</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Question prompt (sourced strictly from approved EPACK training material)"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
          />
          {!["true_false", "fill_blank"].includes(qType) && (
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input required placeholder="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} className="rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
              <input required placeholder="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} className="rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
              <input placeholder="Option C (optional)" value={optC} onChange={(e) => setOptC(e.target.value)} className="rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
              <input placeholder="Option D (optional)" value={optD} onChange={(e) => setOptD(e.target.value)} className="rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder={qType === "fill_blank" ? "Accepted answer word" : "Correct Key (e.g. A or TRUE)"}
              value={correctKey}
              onChange={(e) => setCorrectKey(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Explanation shown after employee submits..."
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Question
          </button>
        </form>

        {/* No-Code Activity Builder */}
        <form onSubmit={createActivity} className="panel-surface rounded-2xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <Puzzle className="h-4 w-4 text-[#41D9FF]" /> No-Code Interactive Activity Builder
          </h2>
          <input
            required
            placeholder="Activity Title (e.g. QC Packaging Terms Matcher)"
            value={actTitle}
            onChange={(e) => setActTitle(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={actType}
              onChange={(e) => setActType(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            >
              <option value="drag_drop">Drag and Drop</option>
              <option value="matching">Matching Puzzle</option>
              <option value="process_sequence">Process Sequence Ordering</option>
              <option value="memory">Memory Card Pairs</option>
            </select>
            <select
              value={actCourseId}
              onChange={(e) => setActCourseId(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <input
            required
            placeholder="Learner instructions"
            value={actInstructions}
            onChange={(e) => setActInstructions(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2 text-xs text-[#F5F7FA]"
          />
          <div>
            <label className="block text-[11px] text-[#AAB6C6] mb-1">
              Items (one per line, format: <code className="text-[#41D9FF]">Label | Description</code>)
            </label>
            <textarea
              required
              rows={5}
              value={actItemsText}
              onChange={(e) => setActItemsText(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 font-mono text-xs text-[#F5F7FA]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#25C481] px-5 py-2.5 text-xs font-bold text-[#070B12]"
          >
            <Plus className="h-3.5 w-3.5" /> Publish Activity
          </button>
        </form>
      </div>
    </div>
  );
}
