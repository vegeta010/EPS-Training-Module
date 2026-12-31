"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ArrowRight } from "lucide-react";
import { formatDisplayDateTime } from "@/lib/format-date";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  action_url: string | null;
  is_read: number;
  created_at: string;
}

export function NotificationsClient({ initial }: { initial: NotificationItem[] }) {
  const [items, setItems] = useState(initial);

  async function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId: id }),
    });
  }

  async function markAll() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
  }

  const unread = items.filter((i) => !i.is_read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#AAB6C6]">
          {unread} unread notification{unread === 1 ? "" : "s"}
        </p>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#141F30] px-4 py-2 text-xs font-medium text-[#41D9FF] hover:border-[#41D9FF]/50"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        )}
      </div>

      <div className="space-y-3">
        {items.map((n) => (
          <div
            key={n.id}
            className={`panel-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border ${
              n.is_read ? "border-white/[0.06] opacity-80" : "border-[#41D9FF]/35"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#246BFD]/15 text-[#41D9FF]">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-[#41D9FF]">{n.type}</span>
                  <span className="text-[10px] text-[#AAB6C6]">
                    {formatDisplayDateTime(n.created_at)}
                  </span>
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#41D9FF]" />}
                </div>
                <h3 className="text-sm font-semibold text-[#F5F7FA] mt-0.5">{n.title}</h3>
                <p className="text-xs text-[#AAB6C6] mt-1">{n.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-[#AAB6C6] hover:text-white"
                >
                  Mark Read
                </button>
              )}
              {n.action_url && (
                <Link
                  href={n.action_url}
                  onClick={() => markRead(n.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#246BFD] px-3.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  Open <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="panel-surface rounded-2xl p-8 text-center text-xs text-[#AAB6C6]">
            No notifications right now.
          </div>
        )}
      </div>
    </div>
  );
}
