"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../utils/supabase/client";

export type SharedClue = {
  id: string;
  title: string;
  detail: string;
  byUser?: string;
  createdAt?: string;
};

export type SharedGameState = {
  room_id: string;
  chapter_index: number;
  clues: SharedClue[];
  shared_state: {
    inspected: string[];
    resolved: string[];
    score: number;
    flags: Record<string, boolean>;
    result: null | { title: string; reaction: string; chapterIndex: number; byUser?: string };
    discussion: string;
  };
  updated_at: string;
};

const EMPTY_SHARED: SharedGameState["shared_state"] = {
  inspected: [],
  resolved: [],
  score: 0,
  flags: {},
  result: null,
  discussion: "",
};

type ActionType =
  | "inspect_object"
  | "resolve_object"
  | "solve_keypad"
  | "advance_chapter"
  | "dismiss_result"
  | "save_discussion"
  | "reset_game"
  | "activate_coop_switch";

type ActionPayload = Record<string, unknown>;
type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalise(raw: unknown): SharedGameState | null {
  if (!isRecord(raw) || typeof raw.room_id !== "string") return null;
  const shared = isRecord(raw.shared_state) ? raw.shared_state : {};
  const clues = Array.isArray(raw.clues) ? raw.clues as SharedClue[] : [];
  const result = isRecord(shared.result)
    ? {
        title: typeof shared.result.title === "string" ? shared.result.title : "Investigation updated",
        reaction: typeof shared.result.reaction === "string" ? shared.result.reaction : "",
        chapterIndex: typeof shared.result.chapterIndex === "number" ? shared.result.chapterIndex : 0,
        ...(typeof shared.result.byUser === "string" ? { byUser: shared.result.byUser } : {}),
      }
    : null;

  return {
    room_id: raw.room_id,
    chapter_index: Number.isInteger(raw.chapter_index) ? raw.chapter_index as number : 0,
    clues,
    shared_state: {
      ...EMPTY_SHARED,
      inspected: Array.isArray(shared.inspected) ? shared.inspected.filter((item): item is string => typeof item === "string") : [],
      resolved: Array.isArray(shared.resolved) ? shared.resolved.filter((item): item is string => typeof item === "string") : [],
      score: typeof shared.score === "number" && Number.isFinite(shared.score) ? shared.score : 0,
      flags: isRecord(shared.flags)
        ? Object.fromEntries(Object.entries(shared.flags).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"))
        : {},
      result,
      discussion: typeof shared.discussion === "string" ? shared.discussion : "",
    },
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : new Date(0).toISOString(),
  };
}

export function useSharedGameState(roomId: string | null, userId: string | null) {
  const [supabase] = useState(() => createClient());
  const [state, setState] = useState<SharedGameState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestSequence = useRef(0);

  const applySnapshot = useCallback((raw: unknown) => {
    const incoming = normalise(raw);
    if (!incoming) return;
    setState((current) => {
      if (!current || current.room_id !== incoming.room_id) return incoming;
      const currentTime = Date.parse(current.updated_at) || 0;
      const incomingTime = Date.parse(incoming.updated_at) || 0;
      return incomingTime >= currentTime ? incoming : current;
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!roomId || !userId) return;
    const { data, error: queryError } = await supabase
      .from("game_state")
      .select("room_id,chapter_index,clues,shared_state,updated_at")
      .eq("room_id", roomId)
      .maybeSingle();
    if (queryError) throw queryError;
    if (!data) throw new Error("The shared investigation has not been created for this room.");
    applySnapshot(data);
  }, [roomId, userId, supabase, applySnapshot]);

  useEffect(() => {
    if (!roomId || !userId) return;

    let active = true;
    setLoading(true);
    setError("");

    // Load the authoritative room state over REST immediately. Gameplay must not
    // depend on the private Realtime channel successfully subscribing first.
    void refresh()
      .then(() => {
        if (active) {
          setLoading(false);
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setError(e instanceof Error ? e.message : "Could not load shared game state.");
          setLoading(false);
        }
      });

    const channel = supabase.channel(`game-state:${roomId}`, {
      config: { private: true, broadcast: { self: false, ack: true } },
    });

    channel.on("broadcast", { event: "game_state_updated" }, ({ payload }) => {
      if (active) applySnapshot(payload);
    });

    void (async () => {
      try {
        await supabase.realtime.setAuth();
      } catch (authError) {
        console.warn("Could not refresh shared-state Realtime auth; REST state loading remains available:", authError);
      }
      if (!active) return;

      channel.subscribe(async (status, err) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          // Reconcile once more after subscribing so changes made during startup
          // are not missed.
          try {
            await refresh();
            if (active) setError("");
          } catch (e) {
            if (active && !state) {
              setError(e instanceof Error ? e.message : "Could not refresh shared game state.");
            }
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          // Live sync may be temporarily unavailable, but it must not block
          // entry into a room whose initial REST snapshot loaded successfully.
          console.warn(err?.message || `Shared state channel ${status.toLowerCase()}.`);
        }
      });
    })();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [roomId, userId, supabase, refresh, applySnapshot]);

  const dispatch = useCallback(async (actionType: ActionType, payload: ActionPayload = {}) => {
    if (!roomId || !userId) throw new Error("Join a game room before changing game state.");
    const actionId = crypto.randomUUID();
    const sequence = ++requestSequence.current;
    const { data, error: rpcError } = await supabase.rpc("apply_game_action", {
      p_room_id: roomId,
      p_action_id: actionId,
      p_action_type: actionType,
      p_payload: payload,
    });
    if (rpcError) {
      setError(rpcError.message);
      throw rpcError;
    }
    applySnapshot(data);
    if (sequence === requestSequence.current) setError("");
    return normalise(data);
  }, [roomId, userId, supabase, applySnapshot]);

  const currentState = state?.room_id === roomId ? state : null;
  return {
    state: currentState,
    loading: Boolean(roomId && (!currentState || loading)),
    error: roomId ? error : "",
    dispatch,
    refresh,
  };
}
