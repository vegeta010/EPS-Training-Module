"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, KeyRound, Power, CheckCircle2 } from "lucide-react";

interface EmpRow {
  user_id: string;
  employee_code: string;
  full_name: string;
  email: string;
  role_code: string;
  role_name: string;
  department_id: string;
  department_name: string;
  designation: string;
  training_deadline: string | null;
  current_level_number: number;
  total_xp: number;
  is_active: number;
}

export function EmployeeManagementClient({
  employees,
  departments,
  paths,
  canEdit,
}: {
  employees: EmpRow[];
  departments: Array<{ id: string; name: string }>;
  paths: Array<{ id: string; title: string }>;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const [employeeCode, setEmployeeCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState(departments[0]?.id || "");
  const [roleCode, setRoleCode] = useState("employee");
  const [designation, setDesignation] = useState("Process Trainee");
  const [assignedPathId, setAssignedPathId] = useState(paths[0]?.id || "path_common");
  const [trainingDeadline, setTrainingDeadline] = useState("2027-01-31");

  const filtered = employees.filter((e) => {
    const q = search.toLowerCase();
    return (
      !q ||
      e.full_name.toLowerCase().includes(q) ||
      e.employee_code.toLowerCase().includes(q) ||
      e.department_name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q)
    );
  });

  async function addEmployee(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeCode,
        fullName,
        email,
        departmentId,
        roleCode,
        designation,
        assignedPathId,
        trainingDeadline,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(
        `Employee ${data.employeeCode} created with default temporary password "WelcomeEPACK!2026" (must reset on login).`
      );
      setEmployeeCode("");
      setFullName("");
      setEmail("");
      router.refresh();
    } else {
      setMsg(data.error || "Failed to add employee.");
    }
  }

  async function toggleActive(userId: string) {
    const res = await fetch("/api/admin/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action: "toggle_active" }),
    });
    if (res.ok) {
      setMsg("Employee account status updated.");
      router.refresh();
    }
  }

  async function issueReset(userId: string, name: string) {
    const res = await fetch("/api/admin/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action: "issue_reset_link" }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Secure reset link issued for ${name}: ${data.resetLink}`);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-[#41D9FF]/35 bg-[#41D9FF]/10 px-4 py-3 text-xs text-[#41D9FF] flex items-center gap-2 break-all">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}

      {canEdit && (
        <form onSubmit={addEmployee} className="panel-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#41D9FF]" /> Onboard New Employee Account
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required placeholder="Employee ID (e.g. EMP-2026-0200)" value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            <input required type="email" placeholder="Corporate Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            <input required placeholder="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]">
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select value={roleCode} onChange={(e) => setRoleCode(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]">
              <option value="employee">Employee</option>
              <option value="trainer">Trainer</option>
              <option value="department_manager">Department Manager</option>
              <option value="training_admin">Training Administrator</option>
              <option value="hr_admin">HR Administrator</option>
            </select>
            <select value={assignedPathId} onChange={(e) => setAssignedPathId(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]">
              {paths.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <input type="date" value={trainingDeadline} onChange={(e) => setTrainingDeadline(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]" />
          </div>
          <button type="submit" className="rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white">
            Create Employee & Enrol in Academy
          </button>
        </form>
      )}

      {/* Employee Directory Table */}
      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#101827] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#F5F7FA]">
            Employee Directory ({filtered.length})
          </h2>
          <input
            type="search"
            placeholder="Search by name, ID, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-1.5 text-xs text-[#F5F7FA] w-64"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-[#0B1220] font-mono text-[10px] uppercase text-[#AAB6C6]">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Level / XP</th>
                <th className="px-4 py-3">Status</th>
                {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map((emp) => (
                <tr key={emp.user_id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-[#41D9FF]">{emp.employee_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#F5F7FA]">{emp.full_name}</p>
                    <p className="text-[11px] text-[#AAB6C6]">{emp.email}</p>
                  </td>
                  <td className="px-4 py-3 text-[#AAB6C6]">{emp.department_name}</td>
                  <td className="px-4 py-3 text-[#F5F7FA]">{emp.role_name}</td>
                  <td className="px-4 py-3 font-mono text-[#F5F7FA]">
                    L{String(emp.current_level_number).padStart(2, "0")} • {emp.total_xp} XP
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-mono text-[10px] ${
                        emp.is_active ? "text-[#25C481]" : "text-[#FF5D68]"
                      }`}
                    >
                      {emp.is_active ? "ACTIVE" : "DEACTIVATED"}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => issueReset(emp.user_id, emp.full_name)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#101827] px-2.5 py-1 text-[11px] text-[#41D9FF]"
                        title="Issue Secure Password Reset"
                      >
                        <KeyRound className="h-3 w-3" /> Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(emp.user_id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#101827] px-2.5 py-1 text-[11px] text-[#AAB6C6] hover:text-white"
                      >
                        <Power className="h-3 w-3" /> {emp.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
