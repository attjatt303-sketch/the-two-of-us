"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "../../utils/supabase/client";

type MediaItem = { name: string; size: number; updatedAt: string | null };
type SharedState = {
  object_name: string | null;
  current_time_seconds: number;
  is_playing: boolean;
  updated_at?: string;
};
type SyncMessage =
  | { type: "select"; name: string; at: number }
  | { type: "play" | "pause"; name: string; time: number; at: number }
  | { type: "seek"; name: string; time: number; at: number };

const BUCKET = "couple-video-library";
const CHANNEL_EVENT = "lounge_sync";
const MAX_SIGNED_URL_SECONDS = 60 * 60 * 4;

function displayTitle(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}
function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function VelvetLoungePage() {
  const [roomId, setRoomId] = useState<string | null>(null);
  useEffect(() => { setRoomId(new URLSearchParams(window.location.search).get("room")); }, []);
  const supabase = useMemo(() => createClient(), []);
  const videoRef = useRef<HTMLVideoElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const applyingRemoteRef = useRef(false);
  const lastBroadcastRef = useRef(0);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [member, setMember] = useState(false);
  const [connected, setConnected] = useState(false);
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [urlLoading, setUrlLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("Preparing your private media room…");
  const [sharedState, setSharedState] = useState<SharedState>({
    object_name: null, current_time_seconds: 0, is_playing: false,
  });

  const selected = videos.find((item) => item.name === selectedName) ?? null;

  const publish = useCallback((message: SyncMessage) => {
    void channelRef.current?.send({
      type: "broadcast",
      event: CHANNEL_EVENT,
      payload: message,
    });
  }, []);

  const persist = useCallback(async (next: SharedState) => {
    if (!roomId || !userId) return;
    const { error: saveError } = await supabase.from("room_media_state").upsert({
      room_id: roomId,
      object_name: next.object_name,
      current_time_seconds: next.current_time_seconds,
      is_playing: next.is_playing,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    }, { onConflict: "room_id" });
    if (saveError) setNotice("Playback works, but the shared resume point could not be saved.");
  }, [roomId, userId, supabase]);

  useEffect(() => {
    let live = true;
    async function initialise() {
      setLoading(true);
      setError("");
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (!live) return;
      if (authError || !authData.user) {
        setError("Sign in before opening your private video library.");
        setLoading(false);
        return;
      }
      setUserId(authData.user.id);
      if (!roomId) {
        setError("Open the Velvet Lounge from your shared world so playback can be synced between both players.");
        setLoading(false);
        return;
      }
      const { data: player, error: playerError } = await supabase
        .from("room_players")
        .select("character_slot")
        .eq("room_id", roomId)
        .eq("user_id", authData.user.id)
        .maybeSingle();
      if (!live) return;
      if (playerError || !player || ![1, 2].includes(player.character_slot)) {
        setError("This account is not a member of the selected shared room.");
        setLoading(false);
        return;
      }
      setMember(true);

      const { data: objects, error: listError } = await supabase.storage
        .from(BUCKET)
        .list("", { limit: 100, sortBy: { column: "name", order: "asc" } });
      if (!live) return;
      if (listError) {
        setError(listError.message || "Could not read the private video library.");
        setLoading(false);
        return;
      }
      const items = (objects ?? [])
        .filter((object) => object.name && /\.(mp4|m4v|webm|mov)$/i.test(object.name))
        .map((object) => ({
          name: object.name,
          size: object.metadata?.size ?? 0,
          updatedAt: object.updated_at ?? null,
        }));
      setVideos(items);

      const { data: saved } = await supabase.from("room_media_state")
        .select("object_name,current_time_seconds,is_playing,updated_at")
        .eq("room_id", roomId).maybeSingle();
      if (!live) return;
      const savedState = saved as SharedState | null;
      if (savedState?.object_name && items.some((item) => item.name === savedState.object_name)) {
        setSharedState(savedState);
        setSelectedName(savedState.object_name);
      } else if (items[0]) {
        setSelectedName(items[0].name);
      }
      setNotice(`${items.length} videos ready · shared room connected`);
      setLoading(false);
    }
    void initialise();
    return () => { live = false; };
  }, [roomId, supabase]);

  useEffect(() => {
    if (!roomId || !member) return;
    let live = true;
    const channel = supabase.channel(`game-room:${roomId}`, {
      config: { private: true, broadcast: { self: false, ack: false } },
    });
    channelRef.current = channel;
    channel.on("broadcast", { event: CHANNEL_EVENT }, ({ payload }) => {
      if (!live || !payload || typeof payload !== "object") return;
      const message = payload as SyncMessage;
      if (message.type === "select") {
        setSelectedName(message.name);
        setSharedState({ object_name: message.name, current_time_seconds: 0, is_playing: false });
      } else {
        setSelectedName(message.name);
        const video = videoRef.current;
        if (!video || selectedName !== message.name) return;
        applyingRemoteRef.current = true;
        const drift = Math.abs(video.currentTime - message.time);
        if (drift > 1.25) video.currentTime = message.time;
        if (message.type === "play") void video.play().catch(() => setNotice("Press Play once on this device to allow synced playback."));
        if (message.type === "pause") video.pause();
        if (message.type === "seek") video.currentTime = message.time;
        window.setTimeout(() => { applyingRemoteRef.current = false; }, 250);
        setSharedState((current) => ({
          ...current, object_name: message.name,
          current_time_seconds: message.time, is_playing: message.type === "play",
        }));
      }
    });
    channel.subscribe((status) => {
      if (!live) return;
      setConnected(status === "SUBSCRIBED");
      if (status === "SUBSCRIBED") setNotice("Both players can control the shared lounge.");
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setNotice("Realtime disconnected. Video playback remains available locally.");
    });
    return () => {
      live = false;
      if (channelRef.current === channel) channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [roomId, member, selectedName, supabase]);

  useEffect(() => {
    let live = true;
    if (!selectedName || !member) { setVideoUrl(""); return; }
    setVideoUrl("");
    setUrlLoading(true);
    void supabase.storage.from(BUCKET).createSignedUrl(selectedName, MAX_SIGNED_URL_SECONDS)
      .then(({ data, error: signedError }) => {
        if (!live) return;
        if (signedError || !data?.signedUrl) {
          setError(signedError?.message || "Could not create a secure playback link.");
          setVideoUrl("");
        } else {
          setError("");
          setVideoUrl(data.signedUrl);
        }
      })
      .finally(() => { if (live) setUrlLoading(false); });
    return () => { live = false; };
  }, [selectedName, member, supabase]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !selectedName || !videoUrl) return;
    const initial = sharedState.object_name === selectedName ? sharedState.current_time_seconds : 0;
    if (initial > 0 && Number.isFinite(initial)) video.currentTime = initial;
    if (sharedState.is_playing) {
      void video.play().catch(() => setNotice("Press Play on this device to resume the shared video."));
    }
  }, [videoUrl, selectedName, sharedState.object_name, sharedState.current_time_seconds, sharedState.is_playing]);

  const chooseVideo = useCallback(async (name: string) => {
    setSelectedName(name);
    const next: SharedState = { object_name: name, current_time_seconds: 0, is_playing: false };
    setSharedState(next);
    publish({ type: "select", name, at: Date.now() });
    await persist(next);
  }, [publish, persist]);

  const onPlay = () => {
    const video = videoRef.current;
    if (!video || !selectedName || applyingRemoteRef.current) return;
    const time = video.currentTime;
    const next = { object_name: selectedName, current_time_seconds: time, is_playing: true };
    setSharedState(next);
    publish({ type: "play", name: selectedName, time, at: Date.now() });
    void persist(next);
  };
  const onPause = () => {
    const video = videoRef.current;
    if (!video || !selectedName || applyingRemoteRef.current || video.ended) return;
    const time = video.currentTime;
    const next = { object_name: selectedName, current_time_seconds: time, is_playing: false };
    setSharedState(next);
    publish({ type: "pause", name: selectedName, time, at: Date.now() });
    void persist(next);
  };
  const onSeeked = () => {
    const video = videoRef.current;
    if (!video || !selectedName || applyingRemoteRef.current) return;
    const time = video.currentTime;
    const next = { object_name: selectedName, current_time_seconds: time, is_playing: !video.paused };
    setSharedState(next);
    publish({ type: "seek", name: selectedName, time, at: Date.now() });
    void persist(next);
  };
  const onTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !selectedName || applyingRemoteRef.current) return;
    const now = Date.now();
    if (now - lastBroadcastRef.current < 5000) return;
    lastBroadcastRef.current = now;
    const next = { object_name: selectedName, current_time_seconds: video.currentTime, is_playing: !video.paused };
    setSharedState(next);
    publish({ type: video.paused ? "pause" : "play", name: selectedName, time: video.currentTime, at: now });
  };

  return (
    <main style={styles.page}>
      <div style={styles.ambient} />
      <header style={styles.header}>
        <a href={roomId ? `/explore?room=${encodeURIComponent(roomId)}` : "/explore"} style={styles.back}>← THE PLAZA</a>
        <div style={styles.brand}>THE TWO OF US <span>/</span> AFTER HOURS</div>
        <div style={{ ...styles.connection, color: connected ? "#9de0c1" : "#d6b6c5" }}>{connected ? "● SYNCED" : "○ CONNECTING"}</div>
      </header>

      {!ageConfirmed ? (
        <section style={styles.gate}>
          <div style={styles.eyebrow}>A PRIVATE SPACE FOR ADULTS</div>
          <div style={styles.symbol}>✦</div>
          <h1 style={styles.heading}>Welcome to the Velvet Lounge</h1>
          <p style={styles.copy}>This private room may contain sexually explicit, adult-only video content. You must be at least 18 years old and legally permitted to view it where you live.</p>
          <p style={styles.fine}>Only view content featuring consenting adults that you have the right to store and share. Respect privacy and consent.</p>
          <button style={styles.primary} onClick={() => setAgeConfirmed(true)}>I am 18 or older · Enter</button>
          <a href="/explore" style={styles.exit}>Leave lounge</a>
        </section>
      ) : (
        <section style={styles.content}>
          <div style={styles.intro}>
            <div><div style={styles.eyebrow}>YOUR PRIVATE SHARED MEDIA ROOM</div><h1 style={styles.heading}>Velvet Lounge<span style={{ color: "#d995b8" }}>.</span></h1><p style={styles.copy}>Choose a video. Both screens follow the same selection and playback position.</p></div>
            <div style={styles.roomPill}>{member ? `ROOM · ${roomId?.slice(0, 8).toUpperCase()}` : "VERIFYING ROOM"}</div>
          </div>

          {error && <div role="alert" style={styles.error}>{error}</div>}
          <div style={styles.layout}>
            <section style={styles.playerCard}>
              <div style={styles.playerTop}><span>NOW PLAYING</span><span>{selected ? formatSize(selected.size) : "PRIVATE LIBRARY"}</span></div>
              <div style={styles.screen}>
                {videoUrl ? <video ref={videoRef} key={selectedName} src={videoUrl} controls playsInline preload="metadata" controlsList="nodownload" onPlay={onPlay} onPause={onPause} onSeeked={onSeeked} onTimeUpdate={onTimeUpdate} style={styles.video}>Your browser does not support HTML5 video.</video> : <div style={styles.empty}>{loading || urlLoading ? "Preparing secure playback…" : selected ? "Preparing video…" : "Your collection will appear here."}</div>}
              </div>
              <div style={styles.playerInfo}>
                <div style={styles.eyebrow}>{connected ? "SHARED PLAYBACK ACTIVE" : "LOCAL PLAYBACK"}</div>
                <h2 style={styles.videoTitle}>{selected ? displayTitle(selected.name) : "Your collection"}</h2>
                <p style={styles.copy}>{selected ? `${formatSize(selected.size)} · MP4 / browser-streamed` : "No playable videos were found in the private bucket."}</p>
                <div style={styles.syncRow}><span>Shared position</span><strong>{formatTime(sharedState.current_time_seconds)}</strong><span>{sharedState.is_playing ? "PLAYING" : "PAUSED"}</span></div>
              </div>
            </section>

            <aside style={styles.library}>
              <div style={styles.libraryHeader}><div><div style={styles.eyebrow}>PRIVATE COLLECTION</div><h2 style={styles.libraryTitle}>Your videos</h2></div><span style={styles.count}>{videos.length} FILES</span></div>
              {loading && <p style={styles.copy}>Loading your library…</p>}
              {!loading && videos.length === 0 && !error && <p style={styles.copy}>No videos found. Upload MP4, M4V, WebM or MOV files into the private Supabase bucket.</p>}
              <div style={styles.list}>
                {videos.map((item, index) => (
                  <button key={item.name} onClick={() => void chooseVideo(item.name)} style={{ ...styles.videoRow, ...(item.name === selectedName ? styles.videoRowActive : {}) }}>
                    <span style={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                    <span style={styles.rowText}><strong>{displayTitle(item.name)}</strong><small>{formatSize(item.size)}{item.updatedAt ? ` · ${new Date(item.updatedAt).toLocaleDateString()}` : ""}</small></span>
                    <span style={styles.playIcon}>{item.name === selectedName ? "●" : "▶"}</span>
                  </button>
                ))}
              </div>
              <p style={styles.footnote}>Private signed playback links expire after four hours. Selection, play, pause and seeking are shared with the other player in this room. Each device may need one initial Play gesture due to browser autoplay rules.</p>
            </aside>
          </div>
          <p role="status" aria-live="polite" style={styles.notice}>{notice}</p>
        </section>
      )}
      <footer style={styles.footer}>18+ ONLY · PRIVATE MEDIA · PLAY RESPONSIBLY</footer>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: "100dvh", position: "relative", overflow: "hidden", color: "#f8eaf1", background: "radial-gradient(ellipse at 76% 0%,#51283f 0%,#21121f 38%,#0d0b12 78%)", fontFamily: "Georgia, 'Times New Roman', serif" },
  ambient: { position: "absolute", width: 480, height: 480, borderRadius: "50%", background: "#b45a8b18", filter: "blur(100px)", top: 180, left: -180, pointerEvents: "none" },
  header: { position: "relative", zIndex: 1, height: 68, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "0 clamp(16px,4vw,52px)", borderBottom: "1px solid #ffffff16", fontFamily: "system-ui,sans-serif" },
  back: { color: "#ead7e1", textDecoration: "none", fontSize: 11, letterSpacing: ".1em", fontWeight: 700 },
  brand: { fontSize: 11, letterSpacing: ".18em", fontWeight: 800, color: "#f4dce8" },
  connection: { fontSize: 10, letterSpacing: ".12em", fontFamily: "system-ui,sans-serif" },
  gate: { position: "relative", zIndex: 1, width: "min(540px,calc(100% - 32px))", margin: "9vh auto 7vh", padding: "clamp(26px,5vw,54px)", textAlign: "center", border: "1px solid #e5a9c433", borderRadius: 26, background: "#1c101bd9", boxShadow: "0 25px 100px #0008", backdropFilter: "blur(18px)" },
  eyebrow: { color: "#dca6c1", fontFamily: "system-ui,sans-serif", fontSize: 10, fontWeight: 800, letterSpacing: ".19em" },
  symbol: { fontSize: 46, margin: "18px 0 8px" },
  heading: { fontSize: "clamp(34px,5vw,52px)", lineHeight: 1.05, fontWeight: 500, margin: "12px 0" },
  copy: { color: "#cbb9c5", fontFamily: "system-ui,sans-serif", fontSize: 13, lineHeight: 1.7 },
  fine: { color: "#9f8998", fontFamily: "system-ui,sans-serif", fontSize: 11, lineHeight: 1.65, margin: "18px 0 24px" },
  primary: { width: "100%", border: 0, borderRadius: 999, padding: "15px 18px", color: "#281421", background: "linear-gradient(110deg,#f2c7dc,#c77da5)", fontFamily: "system-ui,sans-serif", fontWeight: 800, cursor: "pointer" },
  exit: { display: "block", marginTop: 16, color: "#c5a9ba", fontFamily: "system-ui,sans-serif", fontSize: 12, textDecoration: "none" },
  content: { position: "relative", zIndex: 1, width: "min(1480px,calc(100% - 40px))", margin: "44px auto 66px" },
  intro: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 26, flexWrap: "wrap" },
  roomPill: { border: "1px solid #e7b9d344", borderRadius: 999, padding: "10px 14px", color: "#d9b5c8", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".16em" },
  layout: { display: "grid", gridTemplateColumns: "minmax(0,1.6fr) minmax(300px,.8fr)", gap: 18, alignItems: "start" },
  playerCard: { overflow: "hidden", border: "1px solid #e7b9d32b", borderRadius: 22, background: "#170f19d9", boxShadow: "0 25px 80px #0006" },
  playerTop: { display: "flex", justifyContent: "space-between", padding: "14px 18px", color: "#bfa3b4", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".16em" },
  screen: { aspectRatio: "16 / 9", display: "grid", placeItems: "center", background: "#050407" },
  video: { width: "100%", height: "100%", maxHeight: "70vh", background: "#050407" },
  empty: { color: "#9f8998", fontFamily: "system-ui,sans-serif", fontSize: 13, padding: 30, textAlign: "center" },
  playerInfo: { padding: "18px 22px 22px" },
  videoTitle: { margin: "8px 0", fontSize: "clamp(22px,3vw,34px)", fontWeight: 500, overflowWrap: "anywhere" },
  syncRow: { display: "flex", alignItems: "center", gap: 12, marginTop: 16, borderTop: "1px solid #ffffff16", paddingTop: 13, color: "#aa94a2", fontFamily: "system-ui,sans-serif", fontSize: 10 },
  library: { border: "1px solid #e7b9d32b", borderRadius: 22, padding: 18, background: "#170f19d9", boxShadow: "0 25px 80px #0005", maxHeight: "78vh", overflow: "auto" },
  libraryHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16 },
  libraryTitle: { marginTop: 6, fontSize: 26, fontWeight: 500 },
  count: { color: "#d5a7bf", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".12em" },
  list: { display: "grid", gap: 7 },
  videoRow: { display: "flex", alignItems: "center", gap: 11, width: "100%", padding: "12px 10px", border: "1px solid #ffffff12", borderRadius: 12, background: "#ffffff06", color: "#f5eaf0", cursor: "pointer", textAlign: "left" },
  videoRowActive: { borderColor: "#d995b888", background: "#d995b818" },
  number: { color: "#a98c9e", fontFamily: "ui-monospace,monospace", fontSize: 10 },
  rowText: { minWidth: 0, flex: 1, display: "grid", gap: 4, fontFamily: "system-ui,sans-serif", overflowWrap: "anywhere" },
  playIcon: { color: "#e6a8c6", fontSize: 12 },
  footnote: { marginTop: 15, color: "#927c8c", fontFamily: "system-ui,sans-serif", fontSize: 10, lineHeight: 1.65 },
  error: { marginBottom: 16, padding: 13, border: "1px solid #f0a3a344", borderRadius: 12, background: "#6b283022", color: "#ffc1c1", fontFamily: "system-ui,sans-serif", fontSize: 12 },
  notice: { marginTop: 14, color: "#aa94a2", fontFamily: "system-ui,sans-serif", fontSize: 10 },
  footer: { position: "relative", zIndex: 1, textAlign: "center", padding: "0 16px 22px", color: "#806b7a", fontFamily: "system-ui,sans-serif", fontSize: 9, letterSpacing: ".18em" },
  exitBtn: {},
};

