"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Layers, Plus, CheckCircle2 } from "lucide-react";

export function DepartmentStudioClient({
  departments,
  paths,
  courses,
}: {
  departments: Array<{ id: string; code: string; name: string; description: string; member_count: number }>;
  paths: Array<{ id: string; title: string; description: string; department_name: string | null; course_count: number }>;
  courses: Array<{ id: string; title: string; level_number: number }>;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [deptDesc, setDeptDesc] = useState("");

  const [pathTitle, setPathTitle] = useState("");
  const [pathDept, setPathDept] = useState(departments[0]?.id || "");
  const [selectedCourses, setSelectedCourses] = useState<string[]>(["crs_lvl_01"]);

  async function addDepartment(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "department",
        name: deptName,
        code: deptCode,
        description: deptDesc,
      }),
    });
    if (res.ok) {
      setMsg(`Department "${deptName}" added.`);
      setDeptName("");
      setDeptCode("");
      setDeptDesc("");
      router.refresh();
    }
  }

  async function addPath(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "learning_path",
        name: pathTitle,
        departmentId: pathDept || null,
        courseIds: selectedCourses,
      }),
    });
    if (res.ok) {
      setMsg(`Learning Path "${pathTitle}" created with ${selectedCourses.length} courses.`);
      setPathTitle("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-[#25C481]/40 bg-[#25C481]/10 px-4 py-3 text-xs text-[#25C481] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="panel-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#41D9FF]" /> EPACK Departments ({departments.length})
          </h2>
          <div className="space-y-2.5">
            {departments.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono text-[10px] text-[#41D9FF] mr-2">{d.code}</span>
                  <span className="font-semibold text-[#F5F7FA]">{d.name}</span>
                  <p className="text-[11px] text-[#AAB6C6] mt-0.5">{d.description}</p>
                </div>
                <span className="font-mono text-[11px] text-[#AAB6C6] shrink-0">
                  {d.member_count} staff
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={addDepartment} className="pt-4 border-t border-white/10 space-y-3">
            <p className="text-xs font-semibold text-[#F5F7FA]">Add New Department</p>
            <div className="grid grid-cols-3 gap-2">
              <input required placeholder="Code (e.g. RND)" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} className="rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
              <input required placeholder="Department Name" value={deptName} onChange={(e) => setDeptName(e.target.value)} className="col-span-2 rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            </div>
            <input placeholder="Scope description" value={deptDesc} onChange={(e) => setDeptDesc(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add Department
            </button>
          </form>
        </div>

        <div className="panel-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#41D9FF]" /> Department Learning Paths ({paths.length})
          </h2>
          <div className="space-y-2.5">
            {paths.map((p) => (
              <div key={p.id} className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F5F7FA]">{p.title}</span>
                  <span className="font-mono text-[10px] text-[#41D9FF]">
                    {p.course_count} modules
                  </span>
                </div>
                <p className="text-[11px] text-[#AAB6C6] mt-0.5">
                  Target: {p.department_name || "All Employees (Common Foundation)"}
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={addPath} className="pt-4 border-t border-white/10 space-y-3">
            <p className="text-xs font-semibold text-[#F5F7FA]">Create Department Learning Path</p>
            <input required placeholder="Learning Path Title" value={pathTitle} onChange={(e) => setPathTitle(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            <select value={pathDept} onChange={(e) => setPathDept(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]">
              <option value="">All Departments (Common)</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 rounded-lg bg-[#070B12] border border-white/10">
              {courses.map((c) => {
                const checked = selectedCourses.includes(c.id);
                return (
                  <label key={c.id} className="flex items-center gap-2 text-[11px] text-[#AAB6C6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedCourses((prev) =>
                          checked ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                        )
                      }
                      className="accent-[#41D9FF]"
                    />
                    L{c.level_number}: {c.title}
                  </label>
                );
              })}
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#25C481] px-4 py-2 text-xs font-bold text-[#070B12]">
              <Plus className="h-3.5 w-3.5" /> Create Learning Path
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
