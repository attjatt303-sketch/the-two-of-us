"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../../utils/supabase/client";

type Seat = 1 | 2;
type Playlist = { url: string; videoId: string | null; playlistId: string | null };
type Message =
  | { kind: "driver"; driver: Seat; requestedBy: Seat | null; at: number }
  | { kind: "request"; from: Seat; at: number }
  | { kind: "response"; accepted: boolean; driver: Seat; at: number }
  | { kind: "playlist"; playlist: Playlist; at: number };

function parsePlaylist(raw: string): Playlist | null {
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (!["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"].includes(host)) return null;
    const playlistId = u.searchParams.get("list");
    const videoId = host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v");
    return playlistId || videoId ? { url: raw.trim(), playlistId, videoId } : null;
  } catch { return null; }
}

function youtubeEmbed(p: Playlist) {
  const q = new URLSearchParams({ playsinline: "1", controls: "1", rel: "0" });
  if (p.playlistId) q.set("list", p.playlistId);
  if (p.videoId) q.set("v", p.videoId);
  return `https://www.youtube-nocookie.com/embed/${p.videoId || "videoseries"}?${q}`;
}

export default function DriveExperience({ standalone = false }: { standalone?: boolean }) {
  const [src, setSrc] = useState("/drive/strada/index.html");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [driver, setDriver] = useState<Seat>(1);
  const [request, setRequest] = useState<Seat | null>(null);
  const [connected, setConnected] = useState(false);
  const [url, setUrl] = useState("");
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [notice, setNotice] = useState("Connecting to shared drive…");
  const [musicOpen, setMusicOpen] = useState(true);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  const send = useCallback((payload: Message) => {
    void channelRef.current?.send({ type: "broadcast", event: "drive_control", payload });
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const room = p.get("room");
    setRoomId(room);
    const target = new URL("/drive/strada/index.html", location.origin);
    if (room) target.searchParams.set("room", room);
    setSrc(target.pathname + target.search);
  }, []);

  useEffect(() => {
    if (!roomId) {
      setNotice("Open this drive from a multiplayer room to enable shared controls.");
      return;
    }
    let active = true;
    const supabase = createClient();
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!active) return;
      if (!auth.user) { setNotice("Sign in to join a shared drive."); return; }
      const { data: member, error } = await supabase.from("room_players").select("slot")
        .eq("room_id", roomId).eq("user_id", auth.user.id).maybeSingle();
      if (!active) return;
      if (error || !member || ![1, 2].includes(member.slot)) {
        setNotice("Your account is not a member of this driving room."); return;
      }
      const mine = member.slot as Seat;
      setSeat(mine);
      const channel = supabase.channel(`game-room:${roomId}`, {
        config: { private: true, broadcast: { self: false, ack: false } },
      });
      channelRef.current = channel;
      channel.on("broadcast", { event: "drive_control" }, ({ payload }) => {
        if (!active || !payload || typeof payload !== "object") return;
        const m = payload as Message;
        if (m.kind === "driver") { setDriver(m.driver); setRequest(m.requestedBy); }
        if (m.kind === "request") setRequest(m.from);
        if (m.kind === "response") {
          setDriver(m.driver); setRequest(null);
          setNotice(m.accepted ? `Player ${m.driver} is now selected to drive.` : "Driver change declined.");
        }
        if (m.kind === "playlist") { setPlaylist(m.playlist); setUrl(m.playlist.url); setMusicOpen(true); }
      });
      channel.subscribe((status) => {
        if (!active) return;
        setConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") {
          setNotice("Connected to your shared drive.");
          if (mine === 1) send({ kind: "driver", driver: 1, requestedBy: null, at: Date.now() });
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setNotice("Realtime connection failed. Check room membership and channel permissions.");
        }
      });
    })();
    return () => {
      active = false;
      const channel = channelRef.current;
      channelRef.current = null;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [roomId, send]);

  function requestDriver() {
    if (!seat || seat === driver || !connected) return;
    setRequest(seat);
    send({ kind: "request", from: seat, at: Date.now() });
    setNotice("Request sent to the current driver.");
  }
  function decide(accepted: boolean) {
    if (!seat || seat !== driver || !request || request === driver) return;
    const next = accepted ? request : driver;
    setDriver(next); setRequest(null);
    send({ kind: "response", accepted, driver: next, at: Date.now() });
  }
  function sharePlaylist() {
    const parsed = parsePlaylist(url);
    if (!parsed) { setNotice("Paste a valid YouTube video or playlist URL."); return; }
    setPlaylist(parsed);
    send({ kind: "playlist", playlist: parsed, at: Date.now() });
    setNotice("Playlist shared. Each player may need to press Play on their own device.");
  }

  return (
    <main style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh", overflow: "hidden", background: "#080d12", color: "white", fontFamily: "system-ui,sans-serif" }}>
      <iframe key={src} src={src} title="The Two of Us — Strada driving experience" allow="autoplay; fullscreen; gamepad" allowFullScreen referrerPolicy="same-origin" style={{ display: "block", width: "100%", height: "100%", border: 0, background: "#080d12" }} />
      <aside style={{ position: "fixed", zIndex: 30, top: 16, right: 16, width: "min(350px,calc(100vw - 32px))", maxHeight: "calc(100dvh - 32px)", overflowY: "auto", padding: 14, borderRadius: 18, border: "1px solid #ffffff28", background: "#081018eF", boxShadow: "0 18px 60px #0008", backdropFilter: "blur(16px)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, letterSpacing: ".12em", fontWeight: 800 }}>
          <span>THE TWO OF US · ROAD TRIP</span><span style={{ color: connected ? "#8ee0b0" : "#f4c879" }}>{connected ? "● CONNECTED" : "○ OFFLINE"}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
          {([1, 2] as Seat[]).map((n) => <div key={n} style={{ padding: 11, borderRadius: 12, background: driver === n ? "#267c5b55" : "#ffffff10", border: driver === n ? "1px solid #75e1ac88" : "1px solid transparent" }}>
            <small style={{ color: "#b8c9d6" }}>PLAYER {n}{seat === n ? " · YOU" : ""}</small><strong style={{ display: "block", marginTop: 4 }}>{driver === n ? "Driving" : "Passenger"}</strong>
          </div>)}
        </div>
        {seat && seat !== driver && <button disabled={!connected || request !== null} onClick={requestDriver} style={btn}>{request === seat ? "Request sent…" : "Request to drive"}</button>}
        {seat === driver && request && request !== driver && <div style={{ marginTop: 10, padding: 10, borderRadius: 12, background: "#ffffff12" }}>
          <div style={{ fontSize: 13, marginBottom: 9 }}>Player {request} wants to drive.</div>
          <div style={{ display: "flex", gap: 8 }}><button onClick={() => decide(true)} style={{ ...btn, flex: 1, marginTop: 0 }}>Approve</button><button onClick={() => decide(false)} style={{ ...btn, flex: 1, marginTop: 0, background: "#ffffff20", color: "white" }}>Decline</button></div>
        </div>}
        <div style={{ borderTop: "1px solid #ffffff20", marginTop: 13, paddingTop: 12 }}>
          <button onClick={() => setMusicOpen(v => !v)} style={{ ...btn, marginTop: 0, background: "#ffffff16", color: "white", display: "flex", justifyContent: "space-between" }}><span>♫ Shared YouTube playlist</span><span>{musicOpen ? "−" : "+"}</span></button>
          {musicOpen && <>
            <div style={{ display: "flex", gap: 7, marginTop: 9 }}>
              <input value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste YouTube playlist URL" aria-label="YouTube playlist URL" style={{ minWidth: 0, flex: 1, padding: 10, borderRadius: 9, border: "1px solid #ffffff30", background: "#ffffff12", color: "white", fontSize: 12 }} />
              <button onClick={sharePlaylist} style={{ ...btn, width: "auto", marginTop: 0 }}>Share</button>
            </div>
            {playlist && <div style={{ marginTop: 10, aspectRatio: "16 / 9", overflow: "hidden", borderRadius: 10, background: "black" }}><iframe title="Shared YouTube playlist" src={youtubeEmbed(playlist)} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{ width: "100%", height: "100%", border: 0 }} /></div>}
            <p style={{ color: "#b8c9d6", fontSize: 11, lineHeight: 1.45 }}>Playlist selection syncs between players. Playback may need to be started separately on each device because of browser and YouTube restrictions.</p>
          </>}
        </div>
        <p role="status" aria-live="polite" style={{ color: "#b8c9d6", fontSize: 11, lineHeight: 1.45, margin: "11px 2px 0" }}>{notice}</p>
      </aside>
      {!standalone && <a href="/explore" aria-label="Return to The Plaza" style={{ position: "fixed", zIndex: 20, top: 16, left: 16, padding: "10px 14px", border: "1px solid #ffffff33", borderRadius: 999, background: "#080d12bb", color: "white", font: "600 12px/1 system-ui,sans-serif", letterSpacing: ".08em", textDecoration: "none" }}>← THE PLAZA</a>}
    </main>
  );
}

const btn: React.CSSProperties = { width: "100%", marginTop: 10, border: 0, borderRadius: 10, padding: "11px 12px", background: "linear-gradient(110deg,#b7e4cf,#75c8b2)", color: "#10231e", fontWeight: 800, fontSize: 12, cursor: "pointer" };
