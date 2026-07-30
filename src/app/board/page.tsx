"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import DoodlePad from "@/components/DoodlePad";

type Note = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  doodle_url: string | null;
  group_name: string;
  created_at: string;
};

export default function BoardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [groupName, setGroupName] = useState("General");
  const [activeGroup, setActiveGroup] = useState("All");
  const [doodle, setDoodle] = useState<string | null>(null);
  const [showDoodlePad, setShowDoodlePad] = useState(false);

  const loadNotes = useCallback(async () => {
    const { data } = await supabase
      .from("notes")
      .select("*")
      .order("created_at", { ascending: false });
    setNotes(data ?? []);
  }, [supabase]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push("/login");
        return;
      }
      setUserId(data.user.id);
    });

    loadNotes();

    // --- Real-time subscription: this is Task 3 ---
    const channel = supabase
      .channel("notes-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notes" },
        () => {
          loadNotes(); // re-fetch on any insert/update/delete from anyone
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, router, loadNotes]);

  const groups = useMemo(() => {
    const set = new Set(notes.map((n) => n.group_name || "General"));
    return ["All", ...Array.from(set).sort()];
  }, [notes]);

  const visibleNotes = useMemo(() => {
    if (activeGroup === "All") return notes;
    return notes.filter((n) => (n.group_name || "General") === activeGroup);
  }, [notes, activeGroup]);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !title.trim()) return;

    await supabase.from("notes").insert({
      user_id: userId,
      title,
      body,
      doodle_url: doodle,
      group_name: groupName.trim() || "General",
    });

    setTitle("");
    setBody("");
    setDoodle(null);
    setShowDoodlePad(false);
  }

  async function deleteNote(id: string) {
    await supabase.from("notes").delete().eq("id", id);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  function tilt(id: string) {
    const n = id.charCodeAt(0) + id.charCodeAt(id.length - 1);
    return (n % 5) - 2; // -2deg..2deg, deterministic per note
  }

  return (
    <div className="corkboard min-h-screen p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: "var(--paper)" }}>
            Live Board
          </h1>
          <button onClick={logout} className="text-sm underline" style={{ color: "var(--paper)", opacity: 0.85 }}>
            Log out
          </button>
        </div>

        {/* Group filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setActiveGroup(g)}
              className="text-xs font-semibold px-3 py-1 rounded-full transition-opacity"
              style={{
                background: g === activeGroup ? "var(--ink)" : "var(--paper)",
                color: g === activeGroup ? "var(--paper)" : "var(--ink)",
                opacity: g === activeGroup ? 1 : 0.85,
              }}
            >
              {g}
            </button>
          ))}
        </div>

        <form onSubmit={addNote} className="paper-card rounded-sm p-4 mb-10 relative">
          <div className="absolute -top-2.5 left-6 w-3 h-3 rounded-full shadow" style={{ background: "var(--pin)" }} />
          <input
            placeholder="Note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border-2 border-black/10 bg-white/70 rounded-md px-3 py-2 mb-2 text-neutral-900"
            required
          />
          <textarea
            placeholder="Note text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full border-2 border-black/10 bg-white/70 rounded-md px-3 py-2 mb-2 text-neutral-900"
            rows={2}
          />
          <input
            placeholder="Group (e.g. AI, Design) — optional, defaults to General"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            list="group-suggestions"
            className="w-full border-2 border-black/10 bg-white/70 rounded-md px-3 py-2 mb-2 text-neutral-900 text-sm"
          />
          <datalist id="group-suggestions">
            {groups.filter((g) => g !== "All").map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>

          {!showDoodlePad && !doodle && (
            <button type="button" onClick={() => setShowDoodlePad(true)} className="text-sm underline mb-2" style={{ color: "var(--ink)" }}>
              + Add a doodle
            </button>
          )}
          {showDoodlePad && (
            <div className="mb-3">
              <DoodlePad onSave={(url) => { setDoodle(url); setShowDoodlePad(false); }} />
            </div>
          )}
          {doodle && !showDoodlePad && (
            <div className="mb-3">
              <img src={doodle} alt="doodle" className="border rounded-md" />
              <button type="button" onClick={() => setDoodle(null)} className="text-sm underline ml-2" style={{ color: "var(--ink)" }}>
                Remove doodle
              </button>
            </div>
          )}

          <button
            type="submit"
            className="text-white px-4 py-2 rounded-md text-sm font-semibold transition-transform hover:-translate-y-0.5"
            style={{ background: "var(--ink)" }}
          >
            Pin note to board
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {visibleNotes.map((note) => (
            <div
              key={note.id}
              className="paper-card rounded-sm p-4 relative transition-transform hover:scale-[1.03] hover:rotate-0"
              style={{ transform: `rotate(${tilt(note.id)}deg)` }}
            >
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full shadow" style={{ background: "var(--pin)" }} />
              <span
                className="inline-block text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full mb-2"
                style={{ background: "rgba(30,42,56,0.1)", color: "var(--ink)" }}
              >
                {note.group_name || "General"}
              </span>
              <h3 className="font-bold mb-1" style={{ color: "var(--ink)" }}>{note.title}</h3>
              <p className="text-sm mb-2 whitespace-pre-wrap" style={{ color: "var(--ink)", opacity: 0.75 }}>
                {note.body}
              </p>
              {note.doodle_url && (
                <img src={note.doodle_url} alt="doodle" className="rounded-md border border-black/10 mb-2" />
              )}
              {note.user_id === userId && (
                <button
                  onClick={() => deleteNote(note.id)}
                  className="text-xs underline absolute top-2 right-2 font-medium"
                  style={{ color: "var(--pin)" }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        {visibleNotes.length === 0 && (
          <p className="text-sm mt-8 text-center" style={{ color: "var(--paper)", opacity: 0.7 }}>
            No notes in this group yet — pin the first one above.
          </p>
        )}
      </div>
    </div>
  );
}
