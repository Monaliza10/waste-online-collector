"use client";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabaseClient";

interface Task {
  id: string;
  user_id: string;
  collector_id: string | null;
  status: string;
  description: string;
  image_url: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string;
}

export default function TaskManager({
  user,
  role,
  collectorView = "default",
}: {
  user: any;
  role: string;
  collectorView?: "default" | "accepted-only";
}) {
  const supabase = createClient();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [requesterEmails, setRequesterEmails] = useState<Record<string, string>>({});
  const [collectorEmails, setCollectorEmails] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [acceptingTaskId, setAcceptingTaskId] = useState<string | null>(null);
  const [emailingTaskId, setEmailingTaskId] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState("");

  useEffect(() => {
    const fetchTasks = async () => {
      let query = supabase.from("tasks").select("*").order("created_at", { ascending: false });
      if (role === "user") query = query.eq("user_id", user.id);
      if (role === "collector") {
        query = query.or(`and(collector_id.is.null,status.eq.requested),collector_id.eq.${user.id}`);
      }

      const { data, error } = await query;
      if (!error && data) {
        setTasks(data);

        if (role === "collector") {
          const requesterIds = Array.from(new Set(data.map((task: Task) => task.user_id).filter(Boolean)));
          if (requesterIds.length > 0) {
            const { data: profileRows } = await supabase.from("profiles").select("id,email").in("id", requesterIds);

            const emailMap = (profileRows || []).reduce((acc: Record<string, string>, row: any) => {
              if (row?.id && row?.email) {
                acc[row.id] = row.email;
              }
              return acc;
            }, {} as Record<string, string>);

            setRequesterEmails(emailMap);
          } else {
            setRequesterEmails({});
          }
          setCollectorEmails({});
        }

        if (role === "user") {
          const collectorIds = Array.from(new Set(data.map((task: Task) => task.collector_id).filter(Boolean)));
          if (collectorIds.length > 0) {
            const { data: profileRows } = await supabase
              .from("profiles")
              .select("id,email")
              .in("id", collectorIds as string[]);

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
          setRequesterEmails({});
        }
      }

      setLoading(false);
    };

    fetchTasks();

    const channel = supabase
      .channel("realtime:tasks")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
        fetchTasks();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [role, user.id]);

  const acceptTask = async (taskId: string) => {
    if (acceptingTaskId) return;
    setError("");
    setAcceptingTaskId(taskId);

    const { data: updatedTask, error: updateError } = await supabase
      .from("tasks")
      .update({ collector_id: user.id, status: "accepted" })
      .eq("id", taskId)
      .is("collector_id", null)
      .eq("status", "requested")
      .select("id,status,collector_id")
      .maybeSingle();

    if (updateError) {
      setError(updateError.message);
    } else if (updatedTask) {
      setTasks((prev) =>
        prev.map((task: Task) =>
          task.id === taskId
            ? {
                ...task,
                collector_id: user.id,
                status: "accepted",
              }
            : task
        )
      );
    } else {
      const { data: latestTask, error: latestTaskError } = await supabase
        .from("tasks")
        .select("id,status,collector_id")
        .eq("id", taskId)
        .maybeSingle();

      if (!latestTaskError && latestTask?.collector_id === user.id && latestTask?.status === "accepted") {
        setTasks((prev) =>
          prev.map((task: Task) =>
            task.id === taskId
              ? {
                  ...task,
                  collector_id: user.id,
                  status: "accepted",
                }
              : task
          )
        );
      } else if (!latestTaskError && latestTask?.collector_id && latestTask.collector_id !== user.id) {
        setError("This task was already accepted by another collector.");
      } else {
        setError("Task could not be accepted. Please check your Supabase UPDATE policy for collectors.");
      }
    }

    setAcceptingTaskId(null);
  };

  const sendTaskEmail = async ({
    task,
    to,
    recipientLabel,
  }: {
    task: Task;
    to: string;
    recipientLabel: string;
  }) => {
    if (!to) {
      setError("Recipient email is unavailable for this task.");
      return;
    }

    setError("");
    setEmailNotice("");
    setEmailingTaskId(task.id);

    try {
      const subject = `Waste Collection Task Update (${task.id})`;
      const text = `Hello ${recipientLabel},\n\nThis is an update regarding task ${task.id}.\n\nDescription: ${task.description}\nStatus: ${task.status}\n\nRegards,\nWaste Collection Team`;

      const response = await fetch("/api/notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to,
          subject,
          text,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || "Failed to send email.");
      }

      setEmailNotice(`Email sent to ${to}.`);
    } catch (sendError: any) {
      setError(sendError?.message || "Unable to send email right now.");
    } finally {
      setEmailingTaskId(null);
    }
  };

  if (loading) return <div>Loading tasks...</div>;

  const availableTasks = role === "collector" ? tasks.filter((task: Task) => task.status === "requested" && !task.collector_id) : [];
  const acceptedTasks = role === "collector" ? tasks.filter((task: Task) => task.collector_id === user.id && task.status === "accepted") : [];
  const myTasks = role === "collector" ? tasks.filter((task: Task) => task.collector_id === user.id) : tasks;

  const renderTaskCard = (task: Task) => {
    const requesterEmail = requesterEmails[task.user_id];
    const assignedCollectorEmail = task.collector_id ? collectorEmails[task.collector_id] : "";
    const canContactRequester = role === "collector" && task.collector_id === user.id && task.status === "accepted";
    const canContactCollector = role === "user" && !!task.collector_id && task.status === "accepted";

    return (
      <li key={task.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Request</p>
            <p className="mt-1 text-base font-medium text-slate-900">{task.description}</p>
          </div>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
              task.status === "accepted" ? "bg-emerald-100 text-emerald-800" : "bg-sky-100 text-sky-800"
            }`}
          >
            {task.status}
          </span>
        </div>

        {canContactRequester && (
          <div className="mt-3 text-xs text-sky-700">
            <span className="font-semibold">Requester:</span> {requesterEmail || "Email unavailable"}
          </div>
        )}
        {canContactCollector && (
          <div className="mt-3 text-xs text-emerald-700">
            <span className="font-semibold">Assigned collector:</span> {assignedCollectorEmail || "Email unavailable"}
          </div>
        )}

        {task.image_url && <img src={task.image_url} alt="Waste" className="mt-4 max-h-32 rounded-xl border border-slate-200 object-cover" />}

        {task.lat !== null && task.lng !== null && (
          <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2">
            <div className="text-xs text-slate-600">
              Location: {task.lat}, {task.lng}
            </div>
            <a
              href={`https://www.google.com/maps?q=${task.lat},${task.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-1 text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
            >
              View Location
            </a>
          </div>
        )}

        {role === "collector" && task.status === "requested" && !task.collector_id ? (
          <button
            type="button"
            onClick={() => acceptTask(task.id)}
            disabled={acceptingTaskId === task.id}
            className="mt-4 inline-flex items-center rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {acceptingTaskId === task.id ? "Accepting..." : "Accept Task"}
          </button>
        ) : role === "collector" ? (
          <div className="mt-3 text-xs text-slate-500">Assigned collector view</div>
        ) : null}

        {canContactRequester && (
          <button
            type="button"
            onClick={() => {
              const event = new CustomEvent("collector-open-chat", {
                detail: {
                  taskId: task.id,
                  participantEmail: requesterEmail || "",
                  participantRole: "requester",
                },
              });
              window.dispatchEvent(event);
            }}
            className="inline-flex items-center rounded-lg border border-sky-300 bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Chat User
          </button>
        )}

        {canContactCollector && (
          <div className="mt-3 flex flex-wrap gap-2">
            {assignedCollectorEmail ? (
              <button
                type="button"
                onClick={() => sendTaskEmail({ task, to: assignedCollectorEmail, recipientLabel: "Collector" })}
                disabled={emailingTaskId === task.id}
                className="inline-flex items-center rounded-lg border border-emerald-300 bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {emailingTaskId === task.id ? "Sending Email..." : "Email Collector"}
              </button>
            ) : (
              <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                Email unavailable
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                const event = new CustomEvent("collector-open-chat", {
                  detail: {
                    taskId: task.id,
                    participantEmail: assignedCollectorEmail || "",
                    participantRole: "collector",
                  },
                });
                window.dispatchEvent(event);
              }}
              className="inline-flex items-center rounded-lg border border-sky-300 bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              Chat Collector
            </button>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 text-slate-800 shadow-[0_20px_55px_rgba(15,23,42,0.08)] backdrop-blur">
      <h3 className="mb-2 text-lg font-semibold text-slate-900">
        {role === "collector" && collectorView === "accepted-only" ? "Accepted Tasks" : "Task Management"}
      </h3>
      {role === "collector" && (
        <p className="mb-4 text-sm text-slate-600">
          {collectorView === "accepted-only"
            ? "All tasks you accepted are listed here."
            : "Only unaccepted tasks are shown here. Accepted tasks move to the Accepted Tasks section automatically."}
        </p>
      )}
      {error && <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {emailNotice && <p className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{emailNotice}</p>}

      {role === "collector" ? (
        <div className="space-y-6">
          {collectorView === "default" && (
            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-700">Unaccepted Tasks</h4>
              {availableTasks.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">No unaccepted tasks right now.</div>
              ) : (
                <ul className="space-y-4">{availableTasks.map(renderTaskCard)}</ul>
              )}
            </div>
          )}

          {collectorView === "accepted-only" && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <h4 className="text-sm font-semibold text-slate-700">All Accepted Tasks</h4>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">{acceptedTasks.length}</span>
              </div>
              {acceptedTasks.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">No accepted tasks yet.</div>
              ) : (
                <ul className="space-y-4">{acceptedTasks.map(renderTaskCard)}</ul>
              )}
            </div>
          )}

          {collectorView === "accepted-only" && myTasks.length > 0 && (
            <p className="text-xs text-slate-500">Total tasks assigned to you: {myTasks.length}</p>
          )}
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">No requests yet. Submit your first request above.</div>
      ) : (
        <ul className="space-y-4">{tasks.map(renderTaskCard)}</ul>
      )}
    </div>
  );
}
