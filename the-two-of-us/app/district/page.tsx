"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

type Difficulty = "casual" | "standard" | "expert";
type GameMode = "quick" | "classic" | "marathon";

const themes: Record<string, { name: string; eyebrow: string; description: string; accent: string; glow: string; icon: string; route: string }> = {
  romance: { name: "Love Island", eyebrow: "THE CONNECTION LAB", description: "Little questions, big memories and the small details that make you a team.", accent: "#f2a9c1", glow: "rgba(242,169,193,.18)", icon: "♡", route: "arcade" },
  bollywood: { name: "Bollywood Boulevard", eyebrow: "LIGHTS · CAMERA · ACTION", description: "Guess the films, finish the dialogues and step into the stories you both love.", accent: "#e9b765", glow: "rgba(233,183,101,.18)", icon: "✦", route: "arcade" },
  marvel: { name: "Hero Academy", eyebrow: "THE MULTIVERSE ARCHIVE", description: "Test your knowledge across cinematic stories and Marvel Comics continuity.", accent: "#83c9f2", glow: "rgba(131,201,242,.18)", icon: "✧", route: "arcade" },
  knowledge: { name: "Knowledge Quarter", eyebrow: "THE CURIOSITY CLUB", description: "Travel across history, science, geography and the wonderfully unexpected.", accent: "#8bd9b4", glow: "rgba(139,217,180,.18)", icon: "⌘", route: "arcade" },
  movies: { name: "Cinema City", eyebrow: "BEYOND THE FRAME", description: "Decode scenes, identify stories and see who knows the silver screen best.", accent: "#c4a9f4", glow: "rgba(196,169,244,.18)", icon: "▣", route: "arcade" },
  spicy: { name: "Velvet Lounge", eyebrow: "A PRIVATE DATE NIGHT", description: "A playful, grown-up conversation deck. Both people set the pace; skipping is always okay.", accent: "#eea3ce", glow: "rgba(238,163,206,.18)", icon: "◒", route: "velvet" },
  mystery: { name: "The Observatory", eyebrow: "TWO MINDS · ONE CASE", description: "Follow the evidence, connect the clues and solve a story together.", accent: "#d9c59d", glow: "rgba(217,197,157,.16)", icon: "⌕", route: "puzzle" },
  competitive: { name: "Arcade Central", eyebrow: "FRIENDLY RIVALRY", description: "Quick rounds, clever challenges and bragging rights up for grabs.", accent: "#83dce8", glow: "rgba(131,220,232,.18)", icon: "⌁", route: "arcade" },
};

const difficulties: { id: Difficulty; label: string; detail: string }[] = [
  { id: "casual", label: "Casual", detail: "Relaxed questions · lighter challenge" },
  { id: "standard", label: "Standard", detail: "A balanced mix · recommended" },
  { id: "expert", label: "Expert", detail: "Trickier questions · sharper challenge" },
];
const modes: { id: GameMode; label: string; detail: string; count: string }[] = [
  { id: "quick", label: "Quick Play", detail: "Jump in and finish a short round.", count: "5 prompts" },
  { id: "classic", label: "Classic", detail: "The full, balanced game session.", count: "10 prompts" },
  { id: "marathon", label: "Marathon", detail: "Stay longer and explore the full deck.", count: "Full deck" },
];

function DistrictSetup() {
  const params = useSearchParams();
  const room = params.get("room") || params.get("room?room") || params.toString().match(/(?:^|&)room(?:%3Froom|\?room)=([^&]+)/i)?.[1] || null;
  const id = params.get("district") || "romance";
  const theme = themes[id] || themes.romance;
  const difficultyOptions = id === "spicy" ? [{id:"casual" as Difficulty,label:"Gentle",detail:"Warm, playful prompts"},{id:"standard" as Difficulty,label:"Flirty",detail:"A little more personal"},{id:"expert" as Difficulty,label:"Bold",detail:"More intimate, always optional"}] : difficulties;
  const [player, setPlayer] = useState<{ body: string; slot: number } | null>(null);
  const [error, setError] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [mode, setMode] = useState<GameMode>("classic");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!room) { setError("Open a private room first, then choose a district."); return; }
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user) { setError("Sign in through the lobby first."); return; }
      const { data, error: memberError } = await client.from("room_players")
        .select("character_slot,character_choice").eq("room_id", room).eq("user_id", user.id).maybeSingle();
      if (memberError || !data) { setError("This account is not a member of this room."); return; }
      if (active) setPlayer({ slot: data.character_slot, body: data.character_choice === "woman" ? "woman" : "man" });
    }
    void load();
    return () => { active = false; };
  }, [room]);

  const startGame = () => {
    if (starting) return;
    setStarting(true);
    const query = new URLSearchParams({ difficulty, mode });
    if (room) query.set("room", room);
    const destination = theme.route === "puzzle" ? "/puzzle" : theme.route === "velvet" ? "/velvet" : "/arcade";
    if (theme.route === "arcade") query.set("category", id === "competitive" ? "competitive" : id);
    window.location.href = destination + "?" + query.toString();
  };

  if (error) return <main className="grid min-h-screen place-items-center bg-[#090d17] px-6 text-white"><div className="max-w-md text-center"><p className="text-sm text-white/70">{error}</p><a href="/play" className="mt-5 inline-block rounded-full border border-white/15 px-5 py-3 text-xs">RETURN TO LOBBY</a></div></main>;
  if (!player) return <main className="grid min-h-screen place-items-center bg-[#090d17] text-white"><div className="text-center"><div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-white/80"/><p className="text-xs tracking-[.2em] text-white/45">PREPARING YOUR GAME</p></div></main>;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090d17] text-[#f6f0e8]">
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse at 82% 8%, ${theme.glow}, transparent 35%), radial-gradient(ellipse at 12% 85%, rgba(92,111,160,.12), transparent 42%)` }} />
      <div className="pointer-events-none absolute inset-0 opacity-[.16]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px)", backgroundSize: "54px 54px", maskImage: "linear-gradient(to bottom,black,transparent 85%)" }} />
      <div className="relative mx-auto max-w-6xl px-5 py-7 md:px-10 md:py-10">
        <header className="flex items-center justify-between">
          <a href={"/city-explore" + (room ? "?room=" + room : "")} className="text-[10px] tracking-[.24em] text-white/45 transition hover:text-white/80">← BACK TO CITY</a>
          <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-2 text-[9px] tracking-[.16em] text-white/55">{player.body.toUpperCase()} · PLAYER {player.slot}</span>
        </header>
        <section className="mt-12 grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
          <div>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border text-3xl" style={{ color: theme.accent, borderColor: theme.accent + "55", background: theme.glow, boxShadow: `0 0 50px ${theme.glow}` }}>{theme.icon}</div>
            <p className="mt-8 text-[9px] font-semibold tracking-[.32em]" style={{ color: theme.accent }}>{theme.eyebrow}</p>
            <h1 className="mt-3 max-w-xl font-serif text-5xl leading-[1.02] md:text-7xl">{theme.name}<span style={{ color: theme.accent }}>.</span></h1>
            <p className="mt-5 max-w-lg text-sm leading-7 text-white/55">{theme.description}</p>
            <div className="mt-8 flex items-center gap-3 text-[10px] tracking-[.12em] text-white/35"><span className="h-px w-8" style={{ background: theme.accent }}/> NO 3D LOBBY · LIGHTWEIGHT GAME SETUP</div>
          </div>
          <section className="rounded-[28px] border border-white/10 bg-[#111a28]/90 p-5 shadow-2xl shadow-black/30 backdrop-blur-xl md:p-7">
            <div className="flex items-center justify-between"><div><p className="text-[9px] tracking-[.25em] text-white/40">01 / SET YOUR CHALLENGE</p><h2 className="mt-2 font-serif text-3xl">How do you want to play?</h2></div><span className="text-[10px]" style={{ color: theme.accent }}>✦</span></div>
            <p className="mb-3 mt-7 text-[9px] tracking-[.2em] text-white/40">{id === "spicy" ? "COMFORT LEVEL" : "DIFFICULTY"}</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {difficultyOptions.map((option) => <button key={option.id} onClick={() => setDifficulty(option.id)} className={`rounded-xl border p-3 text-left transition ${difficulty === option.id ? "border-white/35 bg-white/[.09]" : "border-white/[.08] bg-white/[.025] hover:bg-white/[.06]"}`} style={difficulty === option.id ? { boxShadow: `inset 0 0 0 1px ${theme.accent}55` } : undefined}><span className="block text-sm" style={{ color: difficulty === option.id ? theme.accent : "#f6f0e8" }}>{option.label}</span><span className="mt-2 block text-[10px] leading-4 text-white/40">{option.detail}</span></button>)}
            </div>
            <div className="mb-3 mt-7 flex items-end justify-between"><p className="text-[9px] tracking-[.2em] text-white/40">GAME MODE</p><span className="text-[9px] tracking-widest text-white/30">SESSION LENGTH</span></div>
            <div className="grid gap-2">
              {modes.map((option, index) => <button key={option.id} onClick={() => setMode(option.id)} className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${mode === option.id ? "border-white/30 bg-white/[.08]" : "border-white/[.08] bg-white/[.025] hover:bg-white/[.05]"}`}><span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg text-xs" style={{ background: mode === option.id ? theme.glow : "rgba(255,255,255,.05)", color: theme.accent }}>{String(index + 1).padStart(2, "0")}</span><span><span className="block text-sm">{option.label}</span><span className="mt-1 block text-[10px] text-white/40">{option.detail}</span></span></span><span className="text-[9px] tracking-widest" style={{ color: theme.accent }}>{option.count}</span></button>)}
            </div>
            <button onClick={startGame} disabled={starting} className="mt-7 flex w-full items-center justify-center gap-3 rounded-full px-6 py-4 text-[10px] font-bold tracking-[.2em] text-[#11131a] transition hover:brightness-110 disabled:opacity-50" style={{ background: theme.accent }}>{starting ? "LOADING GAME…" : "START GAME"} <span className="text-base">↗</span></button>
            <p className="mt-3 text-center text-[9px] leading-5 text-white/30">Choose a shorter session to keep the experience quick and lightweight.</p>
          </section>
        </section>
      </div>
    </main>
  );
}

export default function DistrictPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#090d17] text-white"><p className="text-xs tracking-[.2em] text-white/45">PREPARING YOUR GAME…</p></main>}><DistrictSetup /></Suspense>;
}
