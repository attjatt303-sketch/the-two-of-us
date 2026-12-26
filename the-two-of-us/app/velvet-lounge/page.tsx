"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type LoungeVideo = {
  id: string;
  title: string;
  file: string;
  description?: string;
  duration?: string;
  category?: string;
};

const MANIFEST_URL = "/velvet-lounge/videos/manifest.json";

export default function VelvetLoungePage() {
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [videos, setVideos] = useState<LoungeVideo[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let live = true;
    fetch(MANIFEST_URL, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("The video library manifest could not be loaded.");
        return response.json() as Promise<LoungeVideo[]>;
      })
      .then((items) => {
        if (!live) return;
        const valid = Array.isArray(items) ? items.filter((item) =>
          item && typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.file === "string" &&
          /^[-a-zA-Z0-9_./]+\.mp4$/i.test(item.file) &&
          !item.file.startsWith("/") && !item.file.includes("..")
        ) : [];
        setVideos(valid);
        setSelectedId(valid[0]?.id ?? null);
      })
      .catch((reason: unknown) => {
        if (live) setError(reason instanceof Error ? reason.message : "Unable to load the video library.");
      })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  const selected = useMemo(() => videos.find((video) => video.id === selectedId) ?? null, [videos, selectedId]);
  const videoSrc = selected ? `/velvet-lounge/videos/${selected.file.split("/").map(encodeURIComponent).join("/")}` : "";

  function chooseVideo(id: string) {
    setSelectedId(id);
    window.setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.load();
      }
    }, 0);
  }

  return (
    <main style={styles.page}>
      <div style={styles.glow} />
      <header style={styles.header}>
        <a href="/explore" style={styles.back}>← THE PLAZA</a>
        <div style={styles.brand}>THE TWO OF US <span> / </span> AFTER HOURS</div>
        <div style={styles.private}>PRIVATE LOUNGE</div>
      </header>

      {!ageConfirmed ? (
        <section style={styles.gate}>
          <div style={styles.eyebrow}>A PRIVATE SPACE FOR ADULTS</div>
          <div style={{ fontSize: 46, margin: "18px 0 8px" }}>✦</div>
          <h1 style={styles.heading}>Welcome to the Velvet Lounge</h1>
          <p style={styles.copy}>This area may contain sexually explicit, adult-only video content. You must be at least 18 years old and legally permitted to view this material where you live.</p>
          <p style={styles.fine}>Only view content that all people depicted are adults and that you have the right to store and share. Respect privacy and consent.</p>
          <button style={styles.primary} onClick={() => setAgeConfirmed(true)}>I am 18 or older · Enter</button>
          <a href="/explore" style={styles.exit}>I’m under 18 · Leave lounge</a>
        </section>
      ) : (
        <section style={styles.content}>
          <div style={styles.intro}>
            <div>
              <div style={styles.eyebrow}>YOUR PRIVATE AFTER-HOURS SPACE</div>
              <h1 style={styles.heading}>Velvet Lounge</h1>
              <p style={styles.copy}>A private media room for the two of you.</p>
            </div>
            <button style={styles.secondary} onClick={() => setAgeConfirmed(false)}>Exit lounge</button>
          </div>

          <div style={styles.layout}>
            <section style={styles.playerCard}>
              {selected ? (
                <>
                  <div style={styles.screen}>
                    <video
                      ref={videoRef}
                      key={selected.id}
                      src={videoSrc}
                      controls
                      playsInline
                      preload="metadata"
                      controlsList="nodownload"
                      disablePictureInPicture={false}
                      style={styles.video}
                    >
                      Your browser does not support HTML5 video.
                    </video>
                  </div>
                  <div style={{ padding: "18px 20px 20px" }}>
                    <div style={styles.eyebrow}>{selected.category || "LOUNGE LIBRARY"}</div>
                    <h2 style={styles.videoTitle}>{selected.title}</h2>
                    {selected.description && <p style={styles.copy}>{selected.description}</p>}
                  </div>
                </>
              ) : (
                <div style={styles.empty}>
                  <div style={{ fontSize: 34 }}>♡</div>
                  <h2 style={styles.videoTitle}>{loading ? "Preparing your lounge…" : "Your lounge is ready"}</h2>
                  <p style={styles.copy}>{loading ? "Loading the video library." : error || "No videos have been added yet. Add MP4 files and register them in the manifest to see them here."}</p>
                </div>
              )}
            </section>

            <aside style={styles.library}>
              <div style={styles.libraryHeader}>
                <div><div style={styles.eyebrow}>CURATED FOR TWO</div><h2 style={styles.libraryTitle}>Your collection</h2></div>
                <span style={styles.count}>{videos.length} VIDEOS</span>
              </div>
              {loading && <p style={styles.copy}>Loading library…</p>}
              {!loading && error && <p style={styles.error}>{error}</p>}
              {!loading && !error && videos.length === 0 && <p style={styles.copy}>Your collection is empty for now. Upload your MP4s into the videos folder and add their details to manifest.json.</p>}
              <div style={{ display: "grid", gap: 8 }}>
                {videos.map((item, index) => (
                  <button key={item.id} onClick={() => chooseVideo(item.id)} style={{ ...styles.videoRow, ...(item.id === selectedId ? styles.videoRowActive : {}) }}>
                    <span style={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                    <span style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                      <strong style={styles.rowTitle}>{item.title}</strong>
                      <small style={styles.rowMeta}>{item.category || "VIDEO"}{item.duration ? ` · ${item.duration}` : ""}</small>
                    </span>
                    <span style={{ color: "#e9b6d1" }}>▶</span>
                  </button>
                ))}
              </div>
              <p style={styles.footnote}>Videos are streamed by the browser from the platform’s static media directory. Playback is local to each device.</p>
            </aside>
          </div>
        </section>
      )}
      <footer style={styles.footer}>18+ ONLY · PRIVATE MEDIA · PLAY RESPONSIBLY</footer>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100dvh", position: "relative", overflow: "hidden", color: "#f8eaf1", background: "radial-gradient(ellipse at 75% 0%,#51283f 0%,#21121f 38%,#0d0b12 78%)", fontFamily: "Georgia, 'Times New Roman', serif" },
  glow: { position: "absolute", width: 440, height: 440, borderRadius: "50%", background: "#b45a8b18", filter: "blur(90px)", top: 160, left: -180, pointerEvents: "none" },
  header: { position: "relative", zIndex: 1, height: 68, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "0 clamp(16px,4vw,52px)", borderBottom: "1px solid #ffffff16", fontFamily: "system-ui,sans-serif" },
  back: { color: "#ead7e1", textDecoration: "none", fontSize: 11, letterSpacing: ".1em", fontWeight: 700 },
  brand: { fontSize: 11, letterSpacing: ".18em", fontWeight: 800, color: "#f4dce8" },
  private: { color: "#d7a9c0", fontSize: 10, letterSpacing: ".14em" },
  gate: { position: "relative", zIndex: 1, width: "min(540px,calc(100% - 32px))", margin: "9vh auto 7vh", padding: "clamp(26px,5vw,54px)", textAlign: "center", border: "1px solid #e5a9c433", borderRadius: 26, background: "#1c101bd9", boxShadow: "0 25px 100px #0008", backdropFilter: "blur(18px)" },
  eyebrow: { color: "#dca6c1", fontFamily: "system-ui,sans-serif", fontSize: 10, fontWeight: 800, letterSpacing: ".19em" },
  heading: { fontSize: "clamp(34px,5vw,52px)", lineHeight: 1.05, fontWeight: 500, margin: "12px 0" },
  copy: { color: "#cbb9c5", fontFamily: "system-ui,sans-serif", fontSize: 13, lineHeight: 1.7 },
  fine: { color: "#9f8998", fontFamily: "system-ui,sans-serif", fontSize: 11, lineHeight: 1.65, margin: "18px 0 24px" },
  primary: { width: "100%", border: 0, borderRadius: 999, padding: "15px 18px", color: "#281421", background: "linear-gradient(110deg,#f2c7dc,#c77da5)", fontFamily: "system-ui,sans-serif", fontWeight: 800, cursor: "pointer" },
  exit: { display: "block", marginTop: 16, color: "#c5a9ba", fontFamily: "system-ui,sans-serif", fontSize: 12, textDecoration: "none" },
  content: { position: "relative", zIndex: 1, width: "min(1440px,calc(100% - 40px))", margin: "48px auto 70px" },
  intro: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 26 },
  secondary: { border: "1px solid #e7b9d344", borderRadius: 999, padding: "10px 16px", background: "#ffffff0c", color: "#f2dce8", fontFamily: "system-ui,sans-serif", fontSize: 11, cursor: "pointer" },
  layout: { display: "grid", gridTemplateColumns: "minmax(0,1.7fr) minmax(280px,.8fr)", gap: 18, alignItems: "start" },
  playerCard: { minWidth: 0, overflow: "hidden", border: "1px solid #e5a9c42b", borderRadius: 20, background: "#160f19d9", boxShadow: "0 20px 70px #0005" },
  screen: { width: "100%", aspectRatio: "16 / 9", background: "#050407" },
  video: { width: "100%", height: "100%", display: "block", objectFit: "contain", background: "#050407" },
  videoTitle: { fontSize: 24, fontWeight: 500, margin: "8px 0" },
  empty: { minHeight: 360, padding: 30, display: "grid", alignContent: "center", justifyItems: "center", textAlign: "center" },
  library: { minWidth: 0, padding: 18, border: "1px solid #e5a9c42b", borderRadius: 20, background: "#160f19d9" },
  libraryHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 16 },
  libraryTitle: { fontSize: 23, fontWeight: 500, margin: "5px 0 0" },
  count: { color: "#c99ab2", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".1em" },
  videoRow: { display: "flex", alignItems: "center", gap: 12, width: "100%", padding: 12, border: "1px solid #ffffff12", borderRadius: 12, background: "#ffffff08", color: "#f8eaf1", cursor: "pointer" },
  videoRowActive: { borderColor: "#d58caf99", background: "#b75f8830" },
  number: { color: "#d59ab6", fontFamily: "system-ui,sans-serif", fontSize: 11 },
  rowTitle: { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14, fontWeight: 500 },
  rowMeta: { display: "block", marginTop: 5, color: "#a88d9d", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".1em" },
  footnote: { color: "#927b8b", fontFamily: "system-ui,sans-serif", fontSize: 10, lineHeight: 1.6, margin: "17px 2px 0" },
  error: { color: "#f0a3a3", fontFamily: "system-ui,sans-serif", fontSize: 12 },
  footer: { position: "relative", zIndex: 1, textAlign: "center", padding: "0 16px 22px", color: "#806b7a", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".18em" }
};
