"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../utils/supabase/client";

export type PlayerPosition = {
  userId: string;
  slot: number;
  position: [number, number, number];
  rotation: number;
  moving: boolean;
  character: "man" | "woman";
  updatedAt: number;
};

type PresenceEntry = { player?: unknown };
type MultiplayerSnapshot = {
  roomId: string | null;
  connected: boolean;
  remotePlayer: PlayerPosition | null;
};

type UseRoomMultiplayerResult = {
  connected: boolean;
  remotePlayer: PlayerPosition | null;
  sendPosition: (
    position: [number, number, number],
    rotation: number,
    moving: boolean,
    character: "man" | "woman"
  ) => void;
};

function isPlayerPosition(value: unknown): value is PlayerPosition {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  const position = candidate.position;
  return typeof candidate.userId === "string" &&
    typeof candidate.slot === "number" &&
    Array.isArray(position) &&
    position.length === 3 &&
    position.every((n) => typeof n === "number" && Number.isFinite(n)) &&
    typeof candidate.rotation === "number" &&
    Number.isFinite(candidate.rotation) &&
    typeof candidate.moving === "boolean" &&
    (candidate.character === "man" || candidate.character === "woman");
}

export function useRoomMultiplayer(
  roomId: string | null,
  userId: string | null,
  slot: number | null
): UseRoomMultiplayerResult {
  const [supabase] = useState(() => createClient());
  const [snapshot, setSnapshot] = useState<MultiplayerSnapshot>({
    roomId: null,
    connected: false,
    remotePlayer: null,
  });
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const latestRef = useRef<PlayerPosition | null>(null);
  const lastBroadcastAt = useRef(0);
  const lastPresenceAt = useRef(0);

  useEffect(() => {
    if (!roomId || !userId || slot == null) return;

    let active = true;
    const channel = supabase.channel(`game-room:${roomId}`, {
      config: {
        private: true,
        broadcast: { self: false, ack: false },
        presence: { key: userId },
      },
    });
    channelRef.current = channel;

    const applyRemote = (candidate: unknown) => {
      if (!active || !isPlayerPosition(candidate) || candidate.userId === userId) return;
      setSnapshot((current) => ({
        roomId,
        connected: current.roomId === roomId && current.connected,
        remotePlayer: candidate,
      }));
    };

    channel
      .on("broadcast", { event: "player_state" }, ({ payload }) => applyRemote(payload))
      .on("broadcast", { event: "player_hello" }, ({ payload }) => {
        const message = payload as { userId?: string } | null;
        if (message?.userId !== userId && latestRef.current?.userId === userId) {
          void channel.send({
            type: "broadcast",
            event: "player_state",
            payload: latestRef.current,
          });
        }
      })
      .on("presence", { event: "sync" }, () => {
        const presence = channel.presenceState<PresenceEntry>();
        for (const entries of Object.values(presence)) {
          for (const entry of entries) applyRemote(entry.player);
        }
      })
      .on("presence", { event: "join" }, ({ newPresences }) => {
        for (const entry of newPresences as PresenceEntry[]) applyRemote(entry.player);
      })
      .on("presence", { event: "leave" }, ({ key }) => {
        setSnapshot((current) => ({
          ...current,
          remotePlayer: current.roomId === roomId && current.remotePlayer?.userId === key
            ? null
            : current.remotePlayer,
        }));
      });

    void (async () => {
      try {
        await supabase.realtime.setAuth();
      } catch (authError) {
        console.error("Could not refresh Realtime auth:", authError);
      }
      if (!active) return;

      channel.subscribe(async (status, error) => {
        if (!active) return;
        const connected = status === "SUBSCRIBED";
        setSnapshot((current) => ({
          roomId,
          connected,
          remotePlayer: current.roomId === roomId ? current.remotePlayer : null,
        }));

        if (connected) {
          const existing = latestRef.current?.userId === userId ? latestRef.current : null;
          const initial: PlayerPosition = existing ?? {
            userId,
            slot,
            position: [slot === 1 ? -1.2 : 1.2, 0, 5],
            rotation: 0,
            moving: false,
            character: "man",
            updatedAt: Date.now(),
          };
          latestRef.current = initial;
          const tracked = await channel.track({ player: initial });
          if (tracked !== "ok") console.warn("Realtime presence track returned:", tracked);
          const hello = await channel.send({
            type: "broadcast",
            event: "player_hello",
            payload: { userId },
          });
          if (hello !== "ok") console.warn("Realtime player hello returned:", hello);
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Game channel subscription failed:", error?.message || status);
        }
      });
    })();

    return () => {
      active = false;
      if (channelRef.current === channel) channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [roomId, userId, slot, supabase]);

  const sendPosition = useCallback((
    position: [number, number, number],
    rotation: number,
    moving: boolean,
    character: "man" | "woman"
  ) => {
    if (!roomId || !userId || slot == null) return;
    const now = Date.now();
    const next: PlayerPosition = { userId, slot, position, rotation, moving, character, updatedAt: now };
    latestRef.current = next;
    const channel = channelRef.current;
    if (!channel || !snapshot.connected || snapshot.roomId !== roomId) return;

    // 15 Hz is sufficient for smooth remote interpolation without flooding Realtime.
    if (now - lastBroadcastAt.current >= 66) {
      lastBroadcastAt.current = now;
      void channel.send({
        type: "broadcast",
        event: "player_state",
        payload: next,
      }).then((status) => {
        if (status !== "ok") console.warn("Player position broadcast returned:", status);
      });

      if (now - lastPresenceAt.current >= 1000) {
        lastPresenceAt.current = now;
        void channel.track({ player: next }).then((status) => {
          if (status !== "ok") console.warn("Player presence update returned:", status);
        });
      }
    }
  }, [roomId, userId, slot, snapshot.connected, snapshot.roomId]);

  return {
    connected: snapshot.roomId === roomId && snapshot.connected,
    remotePlayer: snapshot.roomId === roomId ? snapshot.remotePlayer : null,
    sendPosition,
  };
}
