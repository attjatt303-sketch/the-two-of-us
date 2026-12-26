export type WorldId =
  | "central-hub" | "love-island" | "bollywood-boulevard" | "hero-academy"
  | "knowledge-quarter" | "cinema-city" | "velvet-lounge" | "mystery-district"
  | "arcade-central" | "dream-home" | "couple-lab";

export type WorldBiome = "coastal" | "urban" | "campus" | "cinematic" | "interior" | "mystery" | "arcade" | "residential" | "studio";
export type WorldLoadMode = "persistent-hub" | "instanced-destination";
export type WorldSpawn = { position: readonly [number, number, number]; heading: number };
export type WorldBounds = { width: number; depth: number };

export type WorldDefinition = {
  id: WorldId;
  name: string;
  description: string;
  biome: WorldBiome;
  loadMode: WorldLoadMode;
  bounds: WorldBounds;
  defaultSpawn: WorldSpawn;
  /** Asset bundle key resolved locally, never an upstream URL. */
  assetBundle: string;
  systems: readonly string[];
  qualityProfile: "hub" | "scenic" | "interior" | "cinematic";
};

export type PlayerTransform = {
  playerId: string;
  position: readonly [number, number, number];
  heading: number;
  velocity?: readonly [number, number, number];
  animation?: "idle" | "walk" | "run" | "interact" | "emote";
  updatedAt: number;
};

export type WorldRuntimeOptions = {
  world: WorldDefinition;
  initialPlayer: PlayerTransform;
  quality: "low" | "balanced" | "high" | "ultra";
  onPlayerTransform?: (transform: PlayerTransform) => void;
  onWorldReady?: (worldId: WorldId) => void;
  onWorldError?: (error: Error) => void;
};

export type WorldRuntimeHandle = {
  dispose: () => void;
  setQuality: (quality: WorldRuntimeOptions["quality"]) => void;
  setRemotePlayers: (players: readonly PlayerTransform[]) => void;
  setControlsEnabled: (enabled: boolean) => void;
  teleport: (spawn: WorldSpawn) => void;
};
