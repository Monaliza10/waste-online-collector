"use client";

import { useEffect, useState } from "react";
import { createClient } from "../lib/supabaseClient";

interface TaskRecord {
  id: string;
  description: string;
  status: string;
  collector_id: string | null;
  created_at: string;
}

export default function UserRecords({
  user,
  onOpenInbox,
}: {
  user: any;
  onOpenInbox: (taskId: string, collectorEmail?: string) => void;
}) {
  const supabase = createClient();
  const [records, setRecords] = useState<TaskRecord[]>([]);
  const [collectorEmails, setCollectorEmails] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRecords = async () => {
    setError("");
    const { data, error: taskError } = await supabase
      .from("tasks")
      .select("id,description,status,collector_id,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (taskError) {
      setError("Unable to load records");
      setLoading(false);
      return;
    }

    const taskRows = data || [];
    setRecords(taskRows);

    const collectorIds = Array.from(new Set(taskRows.map((task: TaskRecord) => task.collector_id).filter(Boolean))) as string[];
    if (collectorIds.length > 0) {
      const { data: profileRows } = await supabase.from("profiles").select("id,email").in("id", collectorIds);

      const emailMap = (profileRows || []).reduce((acc: Record<string, string>, row: any) => {
        if (row?.id && row?.email) {
          acc[row.id] = row.email;
        }
        return acc;
      }, {} as Record<string, string>);

      setCollectorEmails(emailMap);
    } else {
      setCollectorEmails({});
    }

    setLoading(false);
  };

  useEffect(() => {
    setLoading(true);
    fetchRecords();

    const channel = supabase
      .channel("realtime:user-records")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
        fetchRecords();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user.id]);

  if (loading) {
    return <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Loading records...</div>;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-[0_18px_45px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">My Submitted Records</h3>
          <p className="mt-1 text-sm text-slate-600">Track accepted requests and message your assigned collector like an inbox.</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{records.length} records</span>
      </div>

      {error && <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {records.length === 0 ? (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          No records yet. Submit a task first and it will appear here.
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {records.map((task: TaskRecord) => {
            const isAccepted = task.status === "accepted";
            const collectorEmail = task.collector_id ? collectorEmails[task.collector_id] : "";

            return (
              <li key={task.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Task</p>
                    <p className="mt-1 font-medium text-slate-900">{task.description}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      Submitted: {new Date(task.created_at).toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {isAccepted
                        ? `Collector accepted${collectorEmail ? `: ${collectorEmail}` : ""}`
                        : "Waiting for collector acceptance"}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isAccepted ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isAccepted ? "accepted" : task.status}
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenInbox(task.id, collectorEmail)}
                      disabled={!isAccepted}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {isAccepted ? "Open Inbox" : "Inbox Available After Acceptance"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
