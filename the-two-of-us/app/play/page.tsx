"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";

type Player = {
  user_id: string;
  character_slot: number;
};

export default function PlayPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [inviteCode, setInviteCode] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");



  useEffect(() => {
    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(data.user);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!roomId) return;

    let active = true;
    const loadPlayers = async () => {
      const { data, error: playersError } = await supabase
        .from("room_players")
        .select("user_id, character_slot")
        .eq("room_id", roomId)
        .order("character_slot");
      if (!active) return;
      if (playersError) {
        setError(playersError.message);
        return;
      }
      setPlayers(data ?? []);
    };

    const channel = supabase
      .channel(`room-players-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_players",
          filter: `room_id=eq.${roomId}`,
        },
        () => { void loadPlayers(); }
      )
      .subscribe();

    void loadPlayers();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [roomId, supabase]);

  async function submitAuth() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (error) throw error;

        if (data.session) {
          setUser(data.user);
        } else {
          setMessage("Account created. Check your email to verify your account, then sign in.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        setUser(data.user);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function createRoom() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const { data, error } = await supabase.rpc("create_game_room");

      if (error) throw error;

      const room = Array.isArray(data) ? data[0] : data;

      if (!room?.room_id || !room?.invite_code) {
        throw new Error("Room was created, but its details could not be read.");
      }

      setRoomId(room.room_id);
      setRoomCode(room.invite_code);
      setMessage("Your private room is ready. Send the invitation code to your partner.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not create room.");
    } finally {
      setLoading(false);
    }
  }

  async function joinRoom() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const { data, error } = await supabase.rpc("join_game_room", {
        input_code: inviteCode.trim().toUpperCase(),
      });

      if (error) throw error;

      setRoomId(data);
      setRoomCode(inviteCode.trim().toUpperCase());
      setMessage("You joined the private room.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not join room.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setRoomId(null);
    setRoomCode("");
    setPlayers([]);
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(roomCode);
    setMessage("Invitation code copied.");
  }

  const bothPlayersReady = players.length === 2;

  return (
    <main className="min-h-screen bg-[#080d13] px-5 py-12 text-white">
      <div className="mx-auto max-w-3xl">
        <header className="mb-12 flex items-center justify-between">
          <div>
            <p className="text-xs tracking-[.35em] text-amber-200">
              THE TWO OF US
            </p>
            <h1 className="mt-2 font-serif text-3xl">
              The Midnight Files
            </h1>
          </div>
          <div className="rounded-full border border-white/10 px-4 py-2 text-xs text-white/50">
            PRIVATE MULTIPLAYER
          </div>
        </header>

        {!user ? (
          <section className="mx-auto max-w-md rounded-2xl border border-amber-200/15 bg-white/[.04] p-7 shadow-2xl">
            <p className="text-xs tracking-[.25em] text-amber-200">
              YOUR INVESTIGATION BEGINS HERE
            </p>

            <h2 className="mt-4 font-serif text-3xl">
              {mode === "login" ? "Welcome back." : "Create your account."}
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/50">
              Sign in to create a private room or join your partner&apos;s
              investigation.
            </p>

            <div className="mt-7 space-y-4">
              <input
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/30 p-4 text-sm outline-none focus:border-amber-200/60"
              />

              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="Password (at least 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/30 p-4 text-sm outline-none focus:border-amber-200/60"
              />

              <button
                onClick={submitAuth}
                disabled={loading || !email || password.length < 8}
                className="w-full rounded-lg bg-amber-200 py-4 text-sm font-semibold text-black transition hover:bg-amber-100 disabled:opacity-40"
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </div>

            <button
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
                setMessage("");
              }}
              className="mt-6 w-full text-sm text-amber-100/70 hover:text-amber-100"
            >
              {mode === "login"
                ? "New player? Create an account"
                : "Already registered? Sign in"}
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border border-amber-200/15 bg-white/[.04] p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs tracking-[.25em] text-amber-200">
                  PLAYER ACCOUNT
                </p>
                <h2 className="mt-2 font-serif text-2xl">
                  Welcome to the investigation.
                </h2>
                <p className="mt-2 text-sm text-white/45">{user.email}</p>
              </div>

              <button
                onClick={signOut}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white/60 hover:text-white"
              >
                Sign out
              </button>
            </div>

            {!roomId ? (
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                <div className="rounded-xl border border-amber-200/20 bg-amber-200/[.05] p-5">
                  <p className="text-xs tracking-widest text-amber-200">
                    PLAYER 1
                  </p>
                  <h3 className="mt-3 font-serif text-xl">Create a room</h3>
                  <p className="mt-2 text-sm leading-6 text-white/50">
                    Create a private investigation and invite your partner.
                  </p>
                  <button
                    onClick={createRoom}
                    disabled={loading}
                    className="mt-6 w-full rounded-lg bg-amber-200 py-3 text-sm font-semibold text-black disabled:opacity-40"
                  >
                    Create private room
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/20 p-5">
                  <p className="text-xs tracking-widest text-white/50">
                    PLAYER 2
                  </p>
                  <h3 className="mt-3 font-serif text-xl">Join a room</h3>
                  <p className="mt-2 text-sm leading-6 text-white/50">
                    Enter the invitation code shared by your partner.
                  </p>
                  <input
                    value={inviteCode}
                    onChange={(e) =>
                      setInviteCode(e.target.value.toUpperCase().slice(0, 8))
                    }
                    placeholder="8-DIGIT CODE"
                    maxLength={8}
                    className="mt-5 w-full rounded-lg border border-white/10 bg-black/40 p-3 text-center font-mono tracking-[.25em] outline-none focus:border-amber-200/60"
                  />
                  <button
                    onClick={joinRoom}
                    disabled={loading || inviteCode.trim().length !== 8}
                    className="mt-3 w-full rounded-lg border border-amber-200/40 py-3 text-sm text-amber-100 disabled:opacity-40"
                  >
                    Join private room
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-8 rounded-xl border border-amber-200/20 bg-black/25 p-6">
                <p className="text-xs tracking-[.25em] text-amber-200">
                  PRIVATE INVESTIGATION ROOM
                </p>
                <h3 className="mt-3 font-serif text-3xl">{roomCode}</h3>
                <button
                  onClick={copyInvite}
                  className="mt-3 rounded-lg bg-amber-200 px-4 py-2 text-xs font-semibold text-black"
                >
                  Copy invitation code
                </button>

                <div className="mt-7 space-y-3">
                  {[1, 2].map((slot) => {
                    const player = players.find(
                      (p) => p.character_slot === slot
                    );

                    return (
    <main className="relative min-h-screen overflow-hidden bg-[#080a0d] text-[#eee9df]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_18%,rgba(135,100,65,.22),transparent_34%),radial-gradient(ellipse_at_8%_80%,rgba(55,75,85,.2),transparent_38%),linear-gradient(115deg,#080a0d_0%,#11151a_48%,#090b0e_100%)]"/>
        <div className="absolute inset-0 opacity-[.055]" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)",backgroundSize:"72px 72px"}}/>
        <div className="absolute -right-32 top-24 h-[34rem] w-[34rem] rounded-full border border-amber-100/[.07]"/>
        <div className="absolute -right-12 top-44 h-[25rem] w-[25rem] rounded-full border border-amber-100/[.06]"/>
        <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-amber-100/20 to-transparent"/>
      </div>
      <header className="relative z-10 flex items-center justify-between border-b border-white/[.08] px-6 py-5 md:px-12">
        <a href="/play" className="group flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center border border-amber-100/30 text-amber-100"><span className="font-serif text-xl">Ⅱ</span></div>
          <div><p className="text-[10px] tracking-[.34em] text-amber-100/75">THE TWO OF US</p><p className="mt-1 text-[8px] tracking-[.22em] text-white/35">SHARED WORLDS · SHARED STORIES</p></div>
        </a>
        <div className="hidden items-center gap-8 text-[9px] tracking-[.2em] text-white/40 md:flex"><span className="text-amber-100/80">01 / STORY</span><span>02 / TRIVIA</span><span>03 / TOGETHER</span></div>
        <div className="border border-white/10 px-3 py-2 text-[8px] tracking-[.2em] text-white/45">PRIVATE CO-OP EXPERIENCE</div>
      </header>
      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-74px)] max-w-[1440px] items-center gap-12 px-6 py-12 md:px-12 lg:grid-cols-[1.08fr_.92fr] lg:gap-20">
        <section className="max-w-3xl">
          <div className="mb-8 flex items-center gap-3"><span className="h-px w-10 bg-amber-200/70"/><span className="text-[9px] tracking-[.34em] text-amber-100/70">THE FLAGSHIP EXPERIENCE · SEASON ONE</span></div>
          <p className="font-serif text-[clamp(3.6rem,8vw,7.8rem)] leading-[.84] tracking-[-.065em] text-[#f1ece2]">Some stories<br/><span className="italic text-[#c8a77a]">need two</span><br/>to be told.</p>
          <p className="mt-9 max-w-lg text-sm leading-7 text-white/55">A cinematic cooperative mystery. Two investigators. One forgotten station. Every clue brings you closer to a truth someone worked very hard to erase.</p>
          <div className="mt-12 grid max-w-xl grid-cols-3 border-y border-white/10 py-5">
            <div><p className="font-serif text-2xl text-amber-100">02</p><p className="mt-1 text-[8px] tracking-[.18em] text-white/35">INVESTIGATORS</p></div>
            <div className="border-x border-white/10 pl-5"><p className="font-serif text-2xl text-amber-100">12</p><p className="mt-1 text-[8px] tracking-[.18em] text-white/35">CHAPTERS</p></div>
            <div className="pl-5"><p className="font-serif text-2xl text-amber-100">01</p><p className="mt-1 text-[8px] tracking-[.18em] text-white/35">SHARED CASE</p></div>
          </div>
          <div className="mt-9 flex flex-wrap gap-3 text-[9px] tracking-[.14em] text-white/40"><span className="border border-white/10 px-3 py-2">CO-OP MYSTERY</span><span className="border border-white/10 px-3 py-2">NARRATIVE ADVENTURE</span><span className="border border-white/10 px-3 py-2">BUILT FOR TWO</span></div>
        </section>
        <section className="relative mx-auto w-full max-w-[510px]">
          <div className="absolute -inset-5 border border-amber-100/[.08]"/>
          <div className="relative overflow-hidden border border-amber-100/20 bg-[#11151a]/90 shadow-[0_35px_100px_rgba(0,0,0,.55)]">
            <div className="relative h-36 overflow-hidden border-b border-white/10 bg-[linear-gradient(180deg,rgba(13,19,25,.2),rgba(8,10,13,.9)),radial-gradient(ellipse_at_50%_110%,rgba(190,139,79,.34),transparent_55%),linear-gradient(110deg,#202a31,#11161b_55%,#272019)]">
              <div className="absolute bottom-0 left-0 right-0 h-px bg-amber-100/30"/>
              <div className="absolute left-7 top-7 text-[8px] tracking-[.32em] text-amber-100/65">CASE FILE · 001</div>
              <div className="absolute bottom-5 left-7"><p className="font-serif text-3xl text-[#eee7da]">The Midnight Files</p><p className="mt-1 text-[8px] tracking-[.25em] text-white/40">RIVERDALE JUNCTION · PLATFORM 03</p></div>
              <div className="absolute right-7 top-7 h-12 w-12 rounded-full border border-amber-100/25"><div className="absolute inset-2 rounded-full border border-amber-100/15"/><span className="absolute inset-0 flex items-center justify-center font-serif text-sm text-amber-100/80">47</span></div>
            </div>
            {!user ? (
              <div className="p-7 md:p-9">
                <p className="text-[9px] tracking-[.3em] text-amber-100/65">YOUR INVESTIGATION BEGINS HERE</p>
                <h2 className="mt-4 font-serif text-3xl">{mode === "login" ? "Return to the case." : "Create your account."}</h2>
                <p className="mt-3 text-xs leading-6 text-white/45">Sign in to create a private investigation or join the one waiting for you.</p>
                <div className="mt-7 space-y-3">
                  <label className="block"><span className="mb-2 block text-[8px] tracking-[.2em] text-white/40">EMAIL ADDRESS</span><input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} className="w-full border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none transition focus:border-amber-100/50"/></label>
                  <label className="block"><span className="mb-2 block text-[8px] tracking-[.2em] text-white/40">PASSWORD</span><input type="password" autoComplete={mode==="login"?"current-password":"new-password"} placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)} className="w-full border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none transition focus:border-amber-100/50"/></label>
                  <button onClick={submitAuth} disabled={loading||!email||password.length<8} className="mt-2 flex w-full items-center justify-between bg-[#d5b486] px-5 py-4 text-[10px] font-semibold tracking-[.18em] text-[#17130e] transition hover:bg-[#ead1a8] disabled:opacity-40"><span>{loading?"PLEASE WAIT…":mode==="login"?"ENTER YOUR ACCOUNT":"CREATE ACCOUNT"}</span><span className="text-lg">↗</span></button>
                </div>
                <button onClick={()=>{setMode(mode==="login"?"signup":"login");setError("");setMessage("");}} className="mt-5 text-[10px] text-amber-100/60 transition hover:text-amber-100">{mode==="login"?"New here? Create an account":"Already registered? Sign in"}</button>
              </div>
            ) : (
              <div className="p-7 md:p-9">
                <p className="text-[9px] tracking-[.3em] text-amber-100/65">INVESTIGATOR PROFILE</p>
                <h2 className="mt-3 font-serif text-3xl">Welcome back.</h2><p className="mt-2 text-xs text-white/45">{user.email}</p>
                {!roomId ? <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  <div className="border border-amber-100/20 bg-amber-100/[.035] p-5"><p className="text-[8px] tracking-[.22em] text-amber-100/60">START A NEW CASE</p><h3 className="mt-3 font-serif text-xl">Create room</h3><p className="mt-2 min-h-12 text-[11px] leading-5 text-white/40">Open a private session and invite your co-investigator.</p><button onClick={createRoom} disabled={loading} className="mt-5 w-full bg-[#d5b486] py-3 text-[9px] font-semibold tracking-widest text-[#17130e] disabled:opacity-40">{loading?"CREATING…":"CREATE ROOM ↗"}</button></div>
                  <div className="border border-white/10 bg-black/20 p-5"><p className="text-[8px] tracking-[.22em] text-white/40">JOIN AN EXISTING CASE</p><h3 className="mt-3 font-serif text-xl">Join room</h3><p className="mt-2 min-h-12 text-[11px] leading-5 text-white/40">Enter the invitation shared by your partner.</p><input value={inviteCode} onChange={e=>setInviteCode(e.target.value.toUpperCase().slice(0,8))} placeholder="8-CHARACTER CODE" maxLength={8} className="mt-4 w-full border border-white/10 bg-black/40 p-3 text-center font-mono text-xs tracking-[.2em] outline-none focus:border-amber-100/50"/><button onClick={joinRoom} disabled={loading||inviteCode.trim().length!==8} className="mt-2 w-full border border-amber-100/35 py-3 text-[9px] tracking-widest text-amber-100 disabled:opacity-40">JOIN ROOM ↗</button></div>
                </div> : <div className="mt-7 border border-amber-100/20 bg-black/25 p-5"><p className="text-[8px] tracking-[.25em] text-amber-100/60">PRIVATE INVESTIGATION ROOM</p><div className="mt-3 flex items-center justify-between"><h3 className="font-mono text-2xl tracking-[.2em]">{roomCode}</h3><button onClick={copyInvite} className="border border-white/15 px-3 py-2 text-[8px] tracking-widest text-white/65">COPY CODE</button></div><div className="mt-5 space-y-2">{[1,2].map(slot=>{const player=players.find(p=>p.character_slot===slot);return <div key={slot} className="flex items-center justify-between border border-white/[.07] px-3 py-3"><span className="text-xs text-white/65">INVESTIGATOR 0{slot}</span><span className={`text-[8px] tracking-widest ${player?"text-emerald-300":"text-white/30"}`}>{player?"CONNECTED":"AWAITING PLAYER"}</span></div>})}</div>{bothPlayersReady?<button onClick={()=>router.push(`/game?room=${roomId}`)} className="mt-5 w-full bg-[#d5b486] py-4 text-[9px] font-semibold tracking-[.18em] text-[#17130e]">ENTER INVESTIGATION ↗</button>:<p className="mt-5 text-center text-[9px] tracking-widest text-white/35">THE SECOND INVESTIGATOR HAS NOT ARRIVED YET</p>}</div>}
                <button onClick={signOut} className="mt-5 text-[9px] tracking-widest text-white/35 hover:text-white/70">SIGN OUT</button>
              </div>
            )}
            {error&&<p className="mx-7 mb-4 border border-red-300/20 bg-red-300/[.06] p-3 text-xs text-red-200 md:mx-9">{error}</p>}
            {message&&<p className="mx-7 mb-4 border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-xs text-emerald-200 md:mx-9">{message}</p>}
            <div className="flex items-center justify-between border-t border-white/[.08] px-7 py-4 text-[8px] tracking-[.18em] text-white/30 md:px-9"><span>TWO PLAYERS · ONE SHARED STORY</span><span>EST. 11:47 PM</span></div>
          </div>
          <p className="mt-5 text-center text-[8px] tracking-[.24em] text-white/25">YOUR NEXT CHAPTER STARTS TOGETHER</p>
        </section>
      </div>
    </main>
  );
}