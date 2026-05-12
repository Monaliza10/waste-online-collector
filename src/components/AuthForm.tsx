"use client";
import { useState } from "react";
import { createClient } from "../lib/supabaseClient";

export default function AuthForm() {
  const supabase = createClient();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<string>("user");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [actionLoading, setActionLoading] = useState<"none" | "password" | "reset" | "register">("none");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const mapAuthError = (message: string) => {
    const lower = message.toLowerCase();

    if (lower.includes("security purposes") || lower.includes("rate limit")) {
      return "Too many requests. Please wait a bit, then try again.";
    }

    if (lower.includes("email not confirmed")) {
      return "Unable to sign in right now. Please try again.";
    }

    if (lower.includes("invalid login credentials")) {
      return "Wrong email or password.";
    }

    if (lower.includes("email address") || lower.includes("invalid")) {
      return "Please enter a valid email address.";
    }

    return message;
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      await handlePasswordSignIn();
      return;
    }

    await handleRegister();
  };

  const handlePasswordSignIn = async () => {
    if (actionLoading !== "none") return;
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setActionLoading("password");
    setError("");
    setInfo("");

    try {
      const signInResult = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (signInResult.error) {
        setError(mapAuthError(signInResult.error.message));
      } else {
        setInfo("Login successful. Redirecting...");
      }
    } catch {
      setError("Unable to log in right now. Please try again.");
    } finally {
      setActionLoading("none");
    }
  };

  const handleResetPassword = async () => {
    if (actionLoading !== "none") return;

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      setError("Enter your email first to reset password.");
      return;
    }

    setActionLoading("reset");
    setError("");
    setInfo("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: window.location.origin,
      });

      if (error) {
        setError(mapAuthError(error.message));
      } else {
        setInfo("Password reset email sent. Please check your inbox.");
      }
    } catch {
      setError("Unable to send reset email right now. Please try again.");
    } finally {
      setActionLoading("none");
    }
  };

  const handleRegister = async () => {
    if (actionLoading !== "none") return;

    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    const normalizedEmail = email.trim();
    if (!normalizedFirstName) {
      setError("Please enter your first name.");
      return;
    }
    if (!normalizedLastName) {
      setError("Please enter your last name.");
      return;
    }
    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter a password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setActionLoading("register");
    setError("");
    setInfo("");

    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            first_name: normalizedFirstName,
            last_name: normalizedLastName,
            role,
          },
        },
      });

      if (error) {
        setError(mapAuthError(error.message));
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">Role</label>
            <select
              value={role}
              onChange={e => setRole(e.target.value)}
              className="w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-base text-slate-900 outline-none transition focus:border-slate-500"
              required
            >
              <option value="user">User</option>
              <option value="collector">Collector</option>
            </select>
          </div>
      } else {
        if (data.session) {
          await supabase.auth.signOut();
        }

        setInfo("Account created successfully. You can now log in.");
        setMode("login");
      }
    } catch {
      setError("Unable to register right now. Please try again.");
    } finally {
      setActionLoading("none");
    }
  };

  return (
    <div className="relative w-full max-w-[420px] overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_20px_55px_rgba(15,23,42,0.08)] sm:p-8">
      <div className="relative text-center text-slate-900">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-[2.15rem]">{mode === "login" ? "Login" : "Register"}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {mode === "login" ? "Sign in to continue." : "Create your account to get access."}
        </p>
      </div>

      <div className="relative mt-5 grid grid-cols-2 rounded-full border border-slate-200 bg-slate-100 p-1 text-sm">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
            setInfo("");
          }}
          className={`rounded-full px-4 py-2 font-semibold transition ${
            mode === "login" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-white"
          }`}
        >
          Login
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError("");
            setInfo("");
          }}
          className={`rounded-full px-4 py-2 font-semibold transition ${
            mode === "register" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-white"
          }`}
        >
          Register
        </button>
      </div>

      <form onSubmit={handleAuth} autoComplete="off" className="relative mt-8 space-y-6 text-slate-900">
        {mode === "register" && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">First name</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={firstName}
                  onChange={e => {
                    setFirstName(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-base text-slate-900 outline-none transition focus:border-slate-500"
                  required={mode === "register"}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">Last name</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={lastName}
                  onChange={e => {
                    setLastName(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-base text-slate-900 outline-none transition focus:border-slate-500"
                  required={mode === "register"}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-700">Role</label>
              <select
                value={role}
                onChange={e => setRole(e.target.value)}
                className="w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-base text-slate-900 outline-none transition focus:border-slate-500"
                required
              >
                <option value="user">User</option>
                <option value="collector">Collector</option>
              </select>
            </div>
          </>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">Email</label>
          <input
            type="email"
            placeholder=""
            value={email}
            onChange={e => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            className="w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-500"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">Password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder=""
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              className="w-full border-0 border-b border-slate-300 bg-transparent px-0 py-2 pr-16 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              className="absolute right-0 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-600 transition hover:text-slate-900"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 text-sm text-slate-600">
          <button
            type="button"
            onClick={handleResetPassword}
            className="font-semibold transition hover:text-slate-900"
            disabled={actionLoading !== "none"}
          >
            {actionLoading === "reset" ? "Sending reset email..." : "Forget Password"}
          </button>
        </div>

        {info && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-sm text-emerald-700">{info}</div>}
        {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-sm text-rose-700">{error}</div>}

        <button
          type="submit"
          className="w-full rounded-full bg-slate-900 px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
          disabled={actionLoading !== "none"}
        >
          {mode === "login"
            ? actionLoading === "password"
              ? "Signing in..."
              : "Log in"
            : actionLoading === "register"
              ? "Creating account..."
              : "Register"}
        </button>

        <p className="text-center text-xs text-slate-500">If you do not have access, ask the admin team to create your account first.</p>
      </form>
    </div>
  );
}
