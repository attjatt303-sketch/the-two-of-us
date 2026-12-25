"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#080a0d", color: "#eee9df", fontFamily: "Arial, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <section style={{ width: "100%", maxWidth: 560, padding: 36, border: "1px solid rgba(213,180,134,.25)", background: "#11151a" }}>
            <p style={{ color: "#d5b486", fontSize: 10, letterSpacing: 3 }}>THE TWO OF US · SYSTEM RECOVERY</p>
            <h1 style={{ fontFamily: "Georgia, serif", fontSize: 38, fontWeight: 400 }}>The experience needs to restart.</h1>
            <p style={{ color: "rgba(255,255,255,.58)", lineHeight: 1.8 }}>An unexpected application error interrupted this page. Your saved investigation is stored separately.</p>
            <button onClick={reset} style={{ marginTop: 20, padding: "14px 22px", border: 0, background: "#d5b486", color: "#17130e", cursor: "pointer" }}>RELOAD EXPERIENCE</button>
            <a href="/play" style={{ display: "inline-block", marginLeft: 14, color: "#eee9df" }}>RETURN TO LOBBY</a>
          </section>
        </main>
      </body>
    </html>
  );
}
