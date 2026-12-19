"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export function AdminAnalyticsCharts({
  departmentStats,
}: {
  departmentStats: Array<{
    department: string;
    employees: number;
    avgXp: number;
    completions: number;
  }>;
}) {
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="panel-surface rounded-2xl p-5 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#F5F7FA]">
            Department Average XP & Engagement
          </h3>
          <p className="text-[11px] text-[#AAB6C6]">
            Average academy XP across departments
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentStats} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="department" tick={{ fill: "#AAB6C6", fontSize: 10 }} />
              <YAxis tick={{ fill: "#AAB6C6", fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B1220",
                  border: "1px solid rgba(65,217,255,0.3)",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "#F5F7FA",
                }}
              />
              <Bar dataKey="avgXp" name="Avg XP" fill="#246BFD" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel-surface rounded-2xl p-5 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#F5F7FA]">
            Completed Levels by Department
          </h3>
          <p className="text-[11px] text-[#AAB6C6]">
            Total completed course modules per team
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentStats} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="department" tick={{ fill: "#AAB6C6", fontSize: 10 }} />
              <YAxis tick={{ fill: "#AAB6C6", fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B1220",
                  border: "1px solid rgba(65,217,255,0.3)",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "#F5F7FA",
                }}
              />
              <Bar dataKey="completions" name="Completed Levels" fill="#41D9FF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
