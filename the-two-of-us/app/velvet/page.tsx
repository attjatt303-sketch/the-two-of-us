"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

type Round = {
  title: string;
  level: string;
  copy: string;
  choices: string[];
  prompt: string;
};

const rounds: Round[] = [
  {
    title: "The First Spark",
    level: "01 · WARM UP",
    copy: "A little tension, a little mystery. Keep it playful.",
    choices: [
      "Tell me what first caught your eye about me.",
      "Hold eye contact for 20 seconds.",
      "Choose a song that describes our chemistry.",
      "Whisper one compliment you rarely say out loud.",
    ],
    prompt: "Send a voice note describing your favourite detail about your partner.",
  },
  {
    title: "Closer",
    level: "02 · FLIRT",
    copy: "Choose the mood together. Either person can pass without explanation.",
    choices: [
      "Describe your ideal slow dance together.",
      "Give your partner a three-word challenge.",
      "Pick a photo from your gallery that reminds you of a spark between you.",
      "Tell your partner one kind of affection you want more often.",
    ],
    prompt: "If both opt in: recreate a favourite romantic moment, or invent a new one.",
  },
  {
    title: "After Hours",
    level: "03 · SUGGESTIVE",
    copy: "More intimate, still fully optional. Choose a prompt or swap it.",
    choices: [
      "Describe the kind of kiss that makes time stop.",
      "Choose a wardrobe mood: elegant, playful, cosy or daring.",
      "Tell your partner a fantasy date setting—keep it as detailed or vague as you like.",
      "Ask: 'Would you like me to take the lead, or would you rather?'",
    ],
    prompt: "If both say yes: dress up or change into something that makes you feel confident, then share a private reveal. No camera or recording required.",
  },
  {
    title: "Velvet Midnight",
    level: "04 · PRIVATE",
    copy: "A private, non-graphic intimacy round. No pressure, no score, no proof.",
    choices: [
      "Choose a private outfit reveal: jacket, accessory or layer—only what you both agree to.",
      "Describe a romantic scene using only sounds, textures and atmosphere.",
      "Trade one yes, one maybe and one no for tonight.",
      "Plan a screen-free 10-minute moment together.",
    ],
    prompt: "A mutual yes is required before any real-life prompt. Stop or skip at any time; never ask for images or recordings.",
  },
];

function VelvetInner() {
  const params = useSearchParams();
  const difficulty = params.get("difficulty") || "standard";
  const mode = params.get("mode") || "classic";
  const room = params.get("room");
  const videoLibraryHref = room ? `/velvet-lounge?room=${encodeURIComponent(room)}` : "/velvet-lounge";
  const maxRounds = difficulty === "casual" ? 2 : difficulty === "expert" ? 4 : 3;
  const sessionRounds = mode === "quick" ? Math.min(1, maxRounds) : mode === "classic" ? Math.min(3, maxRounds) : maxRounds;
  const availableRounds = rounds.slice(0, sessionRounds);

  const [level, setLevel] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const [consent, setConsent] = useState(false);
  const currentRound = availableRounds[Math.min(level, availableRounds.length - 1)];

  const chooseRound = (index: number) => {
    setLevel(index);
    setChoice(null);
    setReveal(false);
    setConsent(false);
  };

  const skip = () => {
    setChoice(null);
    setReveal(false);
    setConsent(false);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#140d18] text-[#f7edf2]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_4%,rgba(181,93,151,.2),transparent_40%),radial-gradient(ellipse_at_12%_80%,rgba(110,64,112,.16),transparent_42%)]" />
      <div className="relative z-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-fuchsia-100/10 px-6 py-5">
          <a href="/world" className="font-serif text-xl">Ⅱ The Two of Us</a>
          <div className="flex flex-wrap items-center gap-4">
            <a href={videoLibraryHref} className="rounded-full border border-fuchsia-200/25 px-4 py-2 text-[9px] tracking-[.16em] text-fuchsia-100/80 hover:bg-fuchsia-100/10">OPEN VIDEO LIBRARY ↗</a>
            <span className="text-[10px] tracking-widest text-fuchsia-200/60">PRIVATE DATE NIGHT · {difficulty.toUpperCase()} · {mode.toUpperCase()}</span>
          </div>
        </header>

        <div className="mx-auto max-w-5xl px-5 py-12">
          <p className="text-[10px] tracking-[.3em] text-fuchsia-200/70">THE VELVET LOUNGE</p>
          <h1 className="mt-3 font-serif text-6xl md:text-8xl">A little closer.<br /><i className="text-rose-200">At your pace.</i></h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-white/50">A progressive date-night deck that moves from playful to intimate. Both players choose their comfort level. Every prompt is optional, and either person can pause or skip without explaining.</p>

          <div className="mt-8 flex flex-wrap gap-2">
            {availableRounds.map((round, index) => (
              <button key={round.title} onClick={() => chooseRound(index)} className={`rounded-full border px-4 py-2 text-xs ${level === index ? "border-fuchsia-200/50 bg-fuchsia-200/10 text-fuchsia-100" : "border-white/10 text-white/45"}`}>
                {round.title}
              </button>
            ))}
          </div>

          <section className="mt-7 overflow-hidden rounded-[30px] border border-fuchsia-100/15 bg-[radial-gradient(ellipse_at_75%_0%,rgba(181,93,151,.2),transparent_45%),linear-gradient(135deg,#261728,#17101e)] p-7 md:p-10">
            <p className="text-[9px] tracking-[.3em] text-fuchsia-200/60">{currentRound.level}</p>
            <h2 className="mt-3 font-serif text-4xl">{currentRound.title}</h2>
            <p className="mt-3 text-sm text-white/55">{currentRound.copy}</p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {currentRound.choices.map((item, index) => (
                <button key={item} onClick={() => { setChoice(index); setReveal(false); }} className={`min-h-24 rounded-2xl border p-5 text-left text-sm leading-6 ${choice === index ? "border-rose-200/50 bg-rose-200/10 text-rose-50" : "border-white/10 bg-black/10 text-white/70"}`}>
                  <span className="mb-2 block text-[9px] tracking-widest text-fuchsia-200/60">PROMPT 0{index + 1}</span>
                  {item}
                </button>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-white/60">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                We both want to continue this round
              </label>
              <button disabled={choice === null || !consent} onClick={() => setReveal(true)} className="rounded-full bg-[#e9c3a0] px-5 py-3 text-xs font-bold text-[#21151c] disabled:opacity-30">Reveal tonight&apos;s prompt</button>
              <button onClick={skip} className="rounded-full border border-white/20 px-5 py-3 text-xs text-white/65">Skip</button>
            </div>

            {reveal && (
              <div className="mt-6 rounded-2xl border border-rose-200/20 bg-rose-200/[.07] p-5">
                <p className="text-[9px] tracking-widest text-rose-100/60">YOUR REAL-LIFE MOMENT</p>
                <p className="mt-2 text-sm leading-7 text-white/80">{currentRound.prompt}</p>
              </div>
            )}
          </section>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[.03] p-5 text-xs leading-6 text-white/40">
            Privacy first: no forced camera, no screenshots, no recording, no score for intimacy. A yes to one prompt is not a yes to another. If either person changes their mind, stop immediately.
          </div>
        </div>
      </div>
    </main>
  );
}

export default function VelvetPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#140d18]" />}>
      <VelvetInner />
    </Suspense>
  );
}
