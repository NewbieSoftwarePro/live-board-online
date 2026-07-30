"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();

    const { error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/board");
    router.refresh();
  }

  return (
    <div className="corkboard min-h-screen flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="paper-card w-full max-w-sm rounded-sm p-8 relative -rotate-1"
      >
        {/* pin */}
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full shadow-md"
          style={{ background: "var(--pin)" }}
        />

        <h1 className="text-3xl font-bold mb-1 tracking-tight" style={{ color: "var(--ink)" }}>
          Live Board
        </h1>
        <p className="text-sm mb-6" style={{ color: "var(--ink)", opacity: 0.6 }}>
          {mode === "login" ? "Log in to your board" : "Create an account"}
        </p>

        <label className="block text-sm font-medium mb-1" style={{ color: "var(--ink)" }}>
          Email
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border-2 border-black/10 bg-white/70 rounded-md px-3 py-2 mb-4 outline-none focus:border-black/30 text-neutral-900"
        />

        <label className="block text-sm font-medium mb-1" style={{ color: "var(--ink)" }}>
          Password
        </label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border-2 border-black/10 bg-white/70 rounded-md px-3 py-2 mb-4 outline-none focus:border-black/30 text-neutral-900"
        />

        {error && (
          <p className="text-sm mb-4 font-medium" style={{ color: "var(--pin)" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full text-white rounded-md py-2 font-semibold disabled:opacity-50 transition-transform hover:-translate-y-0.5"
          style={{ background: "var(--ink)" }}
        >
          {loading ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
        </button>

        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="w-full text-sm mt-4 underline"
          style={{ color: "var(--ink)", opacity: 0.7 }}
        >
          {mode === "login"
            ? "Need an account? Sign up"
            : "Already have an account? Log in"}
        </button>
      </form>
    </div>
  );
}
