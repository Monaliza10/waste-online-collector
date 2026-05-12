"use client";
import Navbar from "./Navbar";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import AdminPanel from "./AdminPanel";
import AuthForm from "./AuthForm";
import Chat from "./Chat";
import ImageUpload from "./ImageUpload";
import TaskManager from "./TaskManager";
import UserRecords from "./UserRecords";
import { createClient } from "../lib/supabaseClient";

const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
});

export default function Dashboard() {
  const supabase = createClient();
  const sharedCollectorEmail = (process.env.NEXT_PUBLIC_COLLECTOR_EMAIL || "").toLowerCase();
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authInitError, setAuthInitError] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<"tasks" | "chat" | "records" | "accepted">("tasks");
  const [chatPrefill, setChatPrefill] = useState("");
  const [chatContextLabel, setChatContextLabel] = useState<string | null>(null);
  const [chatTaskId, setChatTaskId] = useState<string | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [selectedLat, setSelectedLat] = useState<number | null>(null);
  const [selectedLng, setSelectedLng] = useState<number | null>(null);

  const resolveRole = async (currentUser: any) => {
    const email = (currentUser?.email || "").toLowerCase();

    if (!currentUser) return null;

    if (sharedCollectorEmail && email === sharedCollectorEmail) {
      return "collector";
    }

    const metadataRole = currentUser.user_metadata?.role;
    if (metadataRole) return metadataRole;

    if (email === "collector@smartwaste.com") {
      return "collector";
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentUser.id)
      .maybeSingle();

    return profile?.role || "user";
  };

  const syncProfile = async (currentUser: any, resolvedRole?: string | null) => {
    if (!currentUser?.id || !currentUser?.email) return;

    await supabase.from("profiles").upsert(
      {
        id: currentUser.id,
        email: currentUser.email,
        role: resolvedRole || currentUser.user_metadata?.role || "user",
      },
      { onConflict: "id" }
    );
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    await supabase.auth.signOut();
    setIsSigningOut(false);
  };

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const currentUser = sessionData.session?.user ?? null;
        setUser(currentUser);
      } catch {
        setUser(null);
        setAuthInitError(null);
      } finally {
        setLoading(false);
      }
    };

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Only clear user on an explicit sign-out event.
      if (event === "SIGNED_OUT") {
        setUser(null);
        setLoading(false);
        return;
      }

      if (session?.user) {
        setUser(session.user);
      }

      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const hydrateRoleAndProfile = async () => {
      if (!user) {
        setRole(null);
        return;
      }

      try {
        const resolvedRole = await resolveRole(user);
        if (!cancelled) {
          setRole(resolvedRole);
        }
        await syncProfile(user, resolvedRole);
      } catch {
        const email = (user?.email || "").toLowerCase();
        const fallbackRole = email === "collector@smartwaste.com" ? "collector" : "user";
        if (!cancelled) {
          setRole(fallbackRole);
        }
        await syncProfile(user, fallbackRole);
      }
    };

    hydrateRoleAndProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    const onCollectorOpenChat = (event: Event) => {
      const customEvent = event as CustomEvent<{ taskId?: string; participantEmail?: string; participantRole?: string }>;
      const taskId = customEvent.detail?.taskId || "";
      const participantEmail = customEvent.detail?.participantEmail || "";
      const participantRole = customEvent.detail?.participantRole || "user";
      const participantLabel = participantEmail || `the ${participantRole}`;

      setActiveTool("chat");
      setChatTaskId(taskId || null);
      setChatContextLabel(taskId ? `Task ${taskId}` : "Accepted task");
      setChatPrefill(`Hi ${participantLabel}, I will coordinate the pickup details for task ${taskId} here.`);
    };

    window.addEventListener("collector-open-chat", onCollectorOpenChat as EventListener);
    return () => {
      window.removeEventListener("collector-open-chat", onCollectorOpenChat as EventListener);
    };
  }, []);


  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (authInitError) return <div className="text-center mt-10 text-red-600">{authInitError}</div>;

  if (!user) {
    return (
      <div className="relative min-h-screen bg-slate-50 flex flex-col overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute top-10 -left-10 w-96 h-96 bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
        <div className="absolute top-0 -right-4 w-96 h-96 bg-sky-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-40 w-96 h-96 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-4000"></div>
        
        {/* Navbar */}
        <div className="relative z-50">
          <Navbar userEmail="" onLogout={() => {}} />
        </div>
        
        {/* Main Content */}
        <div className="relative z-10 flex-1 w-full px-4 flex items-center justify-center pb-20">
          <AuthForm />
        </div>
      </div>
    );
  }

  const isCollectorByEmail = !!user?.email && !!sharedCollectorEmail && user.email.toLowerCase() === sharedCollectorEmail;
  const effectiveRole = role === "admin" ? "admin" : role === "collector" || isCollectorByEmail ? "collector" : "user";

  if (effectiveRole === "admin") {
    return <AdminPanel user={user} />;
  }

  const roleLabel = effectiveRole === "collector" ? "Collector" : "User";
  const dashboardTitle = effectiveRole === "collector" ? "Collector Dashboard" : "Waste Collection Dashboard";
  const openUserInbox = (taskId: string, participantEmail?: string) => {
    setActiveTool("chat");
    setChatTaskId(taskId || null);
    setChatContextLabel(taskId ? `Task ${taskId}` : "My submitted task");
    setChatPrefill(
      participantEmail
        ? `Hello ${participantEmail}, I am checking the update for task ${taskId}.`
        : `Hello, I am checking the update for task ${taskId}.`
    );
  };

  return (
    <>
      <Navbar userEmail={user.email} onLogout={handleSignOut} role={effectiveRole} />
      <div className="mx-auto mt-12 w-full max-w-6xl px-4 pb-20">
      <div className="rounded-[2.5rem] border border-slate-200/50 bg-white/70 backdrop-blur-2xl p-8 shadow-[0_20px_50px_rgba(31,38,135,0.12)] sm:p-10 text-slate-900 glass-card transition-all hover:shadow-[0_20px_60px_rgba(31,38,135,0.18)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">{dashboardTitle}</h2>
            <p className="mt-2 text-slate-600">
              {effectiveRole === "collector"
                ? "Review available requests, accept tasks, and update collection progress."
                : "Track requests, upload waste photos, pin locations, and communicate in one place."}
            </p>
          </div>
          <div className="flex flex-col gap-2 md:items-end">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${
                effectiveRole === "collector"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-sky-100 text-sky-800"
              }`}
            >
              Role: {roleLabel}
            </span>
          </div>
        </div>
      </div>

      {effectiveRole === "collector" ? (
        <section className="mt-8 rounded-[2rem] border border-slate-200/50 bg-white/70 backdrop-blur-2xl shadow-[0_15px_40px_rgba(0,0,0,0.08)] p-6 sm:p-8 text-slate-900 transition-all hover:shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Collector Work Tools</h3>
              <p className="mt-1 text-sm text-slate-600">View available tasks, manage assigned tasks, and chat with users and collectors.</p>
            </div>
            <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <button
                type="button"
                onClick={() => setActiveTool("tasks")}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  activeTool === "tasks"
                    ? "bg-[#2dce89] text-white"
                    : "bg-transparent text-slate-700 hover:bg-white"
                }`}
              >
                Task Manager
              </button>
              <button
                type="button"
                onClick={() => setActiveTool("chat")}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  activeTool === "chat"
                    ? "bg-[#2dce89] text-white"
                    : "bg-transparent text-slate-700 hover:bg-white"
                }`}
              >
                Chat
              </button>
              <button
                type="button"
                onClick={() => setActiveTool("accepted")}
                className={`px-4 py-2 text-sm font-semibold transition ${
                  activeTool === "accepted"
                    ? "bg-[#2dce89] text-white"
                    : "bg-transparent text-slate-700 hover:bg-white"
                }`}
              >
                Accepted
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200/50 bg-slate-50/70 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_40px_rgb(0,0,0,0.08)] transition-all">
            {activeTool === "tasks" ? (
              <TaskManager user={user} role="collector" collectorView="default" />
            ) : activeTool === "accepted" ? (
              <TaskManager user={user} role="collector" collectorView="accepted-only" />
            ) : (
              <Chat user={user} prefillMessage={chatPrefill} contextLabel={chatContextLabel} activeTaskId={chatTaskId} />
            )}
          </div>
        </section>
      ) : (
      <>
      <div className="mt-8">
        <section className="rounded-[2rem] border border-slate-200/50 bg-white/70 backdrop-blur-2xl shadow-[0_15px_40px_rgba(0,0,0,0.08)] p-6 sm:p-8 text-slate-900 transition-all hover:shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
          <h3 className="text-xl font-bold text-slate-900">Submit Request Details</h3>
          <p className="mt-1 text-sm text-slate-600">Choose location on map, add photo and description, then upload request.</p>

          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            Quick steps: Select location first, then attach photo and description, then press Upload.
          </div>

          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-lg card-glass">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-semibold text-slate-900">Waste Location</h4>
                <button
                  type="button"
                  onClick={() => setShowLocationPicker((prev) => !prev)}
                  className="rounded-lg bg-[#2dce89] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#25b877]"
                >
                  {showLocationPicker ? "Hide Map" : "Select on Map"}
                </button>
              </div>

              {showLocationPicker ? (
                <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
                  <LocationPicker
                    onLocationSelect={(lat, lng) => {
                      setSelectedLat(lat);
                      setSelectedLng(lng);
                    }}
                  />
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-600">Map is hidden to keep the dashboard clean. Click "Select on Map" when needed.</p>
              )}

              {selectedLat !== null && selectedLng !== null && (
                <p className="mt-3 text-xs text-sky-700">
                  Selected location: {selectedLat.toFixed(5)}, {selectedLng.toFixed(5)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-lg card-glass">
              <ImageUpload user={user} selectedLat={selectedLat} selectedLng={selectedLng} />
            </div>
          </div>
        </section>
      </div>

      <section className="mt-8 rounded-[2rem] border border-slate-200/50 bg-white/70 backdrop-blur-2xl shadow-[0_15px_40px_rgba(0,0,0,0.08)] p-6 sm:p-8 text-slate-900 transition-all hover:shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Work Tools</h3>
            <p className="text-sm text-slate-600">Switch between task management and chat.</p>
          </div>
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            <button
              type="button"
              onClick={() => setActiveTool("tasks")}
              className={`px-4 py-2 text-sm font-semibold transition ${
                activeTool === "tasks"
                  ? "bg-[#2dce89] text-white"
                  : "bg-transparent text-slate-700 hover:bg-white"
              }`}
            >
              Task Manager
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("chat")}
              className={`px-4 py-2 text-sm font-semibold transition ${
                activeTool === "chat"
                  ? "bg-[#2dce89] text-white"
                  : "bg-transparent text-slate-700 hover:bg-white"
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("records")}
              className={`px-4 py-2 text-sm font-semibold transition ${
                activeTool === "records"
                  ? "bg-[#2dce89] text-white"
                  : "bg-transparent text-slate-700 hover:bg-white"
              }`}
            >
              Records
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 shadow-lg card-glass">
          {activeTool === "tasks" ? (
            <TaskManager user={user} role={role || "user"} />
          ) : activeTool === "records" ? (
            <UserRecords user={user} onOpenInbox={openUserInbox} />
          ) : (
            <Chat user={user} prefillMessage={chatPrefill} contextLabel={chatContextLabel} activeTaskId={chatTaskId} />
          )}
        </div>
      </section>
      </>
    )}
  </div>
</>
  );
}
