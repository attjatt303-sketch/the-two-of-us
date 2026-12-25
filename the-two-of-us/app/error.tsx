"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("The Two of Us route error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080a0d] px-6 py-12 text-[#eee9df]">
      <section className="w-full max-w-xl border border-amber-100/20 bg-[#11151a] p-8 shadow-2xl md:p-10">
        <p className="font-mono text-[9px] tracking-[.3em] text-amber-100/65">THE TWO OF US · RECOVERY</p>
        <h1 className="mt-5 font-serif text-4xl">The page hit an unexpected error.</h1>
        <p className="mt-4 text-sm leading-7 text-white/55">Your investigation data is stored separately. Try loading this page again, or return to the lobby and reopen your room.</p>
        {error.digest && <p className="mt-4 font-mono text-[9px] text-white/25">ERROR REFERENCE · {error.digest}</p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button onClick={reset} className="flex-1 bg-[#d5b486] px-5 py-4 text-[10px] font-semibold tracking-[.18em] text-[#17130e]">TRY AGAIN</button>
          <a href="/play" className="flex-1 border border-white/15 px-5 py-4 text-center text-[10px] tracking-[.18em] text-white/70">RETURN TO LOBBY</a>
        </div>
      </section>
    </main>
  );
}
