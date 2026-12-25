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
                      <div
                        key={slot}
                        className="flex items-center justify-between rounded-lg border border-white/10 p-4"
                      >
                        <div>
                          <p className="text-sm">
                            {slot === 1 ? "Player 1" : "Player 2"}
                          </p>
                          <p className="mt-1 text-xs text-white/40">
                            {player ? "Connected" : "Waiting for partner"}
                          </p>
                        </div>
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            player ? "bg-emerald-400" : "bg-white/20"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                {bothPlayersReady ? (
                  <button
                    onClick={() => router.push(`/game?room=${roomId}`)}
                    className="mt-6 w-full rounded-lg bg-amber-200 py-4 text-sm font-semibold text-black"
                  >
                    Enter the investigation →
                  </button>
                ) : (
                  <p className="mt-6 text-center text-sm text-white/45">
                    Waiting for the other investigator to join...
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {error && (
          <p className="mt-5 rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">
            {error}
          </p>
        )}

        {message && (
          <p className="mt-5 rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-200">
            {message}
          </p>
        )}

        <p className="mt-10 text-center text-xs text-white/25">
          TWO PLAYERS. ONE INVESTIGATION. ONE SHARED STORY.
        </p>
      </div>
    </main>
  );
}