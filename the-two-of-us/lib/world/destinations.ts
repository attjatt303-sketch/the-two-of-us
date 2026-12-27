import type { WorldDefinition, WorldId } from "./types";

/** The Plaza stays resident. Destination environments load only when entered. */
export const WORLD_DESTINATIONS: Record<WorldId, WorldDefinition> = {
  "central-hub": {
    id: "central-hub", name: "The Plaza",
    description: "The shared social heart of The Two of Us.",
    biome: "urban", loadMode: "persistent-hub", bounds: { width: 900, depth: 900 },
    defaultSpawn: { position: [0, 0, 24], heading: 0 }, assetBundle: "hub-core",
    systems: ["character-controller", "multiplayer-presence", "portals", "social-emotes"],
    qualityProfile: "hub",
  },
  "love-island": {
    id: "love-island", name: "Love Island",
    description: "A lush coastal escape for shared adventures and date activities.",
    biome: "coastal", loadMode: "instanced-destination", bounds: { width: 1400, depth: 1400 },
    defaultSpawn: { position: [0, 0, 18], heading: 0 }, assetBundle: "love-island",
    systems: ["swimming", "water-interactions", "date-activities", "collectibles"], qualityProfile: "scenic",
  },
  "bollywood-boulevard": {
    id: "bollywood-boulevard", name: "Bollywood Boulevard",
    description: "A vibrant film-and-music district with stages and themed experiences.",
    biome: "cinematic", loadMode: "instanced-destination", bounds: { width: 1100, depth: 900 },
    defaultSpawn: { position: [0, 0, 20], heading: 0 }, assetBundle: "bollywood-boulevard",
    systems: ["dance-emotes", "music-stages", "film-trivia"], qualityProfile: "cinematic",
  },
  "hero-academy": {
    id: "hero-academy", name: "Hero Academy",
    description: "A training campus for challenges, team trials and hero-inspired games.",
    biome: "campus", loadMode: "instanced-destination", bounds: { width: 1000, depth: 1000 },
    defaultSpawn: { position: [0, 0, 18], heading: 0 }, assetBundle: "hero-academy",
    systems: ["challenge-arenas", "time-trials", "team-score"], qualityProfile: "scenic",
  },
  "knowledge-quarter": {
    id: "knowledge-quarter", name: "Knowledge Quarter",
    description: "A discovery district for world knowledge, learning and quizzes.",
    biome: "urban", loadMode: "instanced-destination", bounds: { width: 900, depth: 900 },
    defaultSpawn: { position: [0, 0, 16], heading: 0 }, assetBundle: "knowledge-quarter",
    systems: ["knowledge-trivia", "exhibits", "daily-challenges"], qualityProfile: "hub",
  },
  "cinema-city": {
    id: "cinema-city", name: "Cinema City",
    description: "A movie-inspired district for screenings, puzzles and film games.",
    biome: "cinematic", loadMode: "instanced-destination", bounds: { width: 1000, depth: 850 },
    defaultSpawn: { position: [0, 0, 18], heading: 0 }, assetBundle: "cinema-city",
    systems: ["screenings", "movie-games", "cinema-quiz"], qualityProfile: "cinematic",
  },
  "velvet-lounge": {
    id: "velvet-lounge", name: "Velvet Lounge",
    description: "A private, opt-in date-night space with clear comfort controls.",
    biome: "interior", loadMode: "instanced-destination", bounds: { width: 220, depth: 220 },
    defaultSpawn: { position: [0, 0, 8], heading: 0 }, assetBundle: "velvet-lounge",
    systems: ["date-night", "consent-controls", "private-room"], qualityProfile: "interior",
  },
  "mystery-district": {
    id: "mystery-district", name: "Mystery District",
    description: "An atmospheric district for cooperative investigations and story episodes.",
    biome: "mystery", loadMode: "instanced-destination", bounds: { width: 1200, depth: 1000 },
    defaultSpawn: { position: [0, 0, 18], heading: 0 }, assetBundle: "mystery-district",
    systems: ["story-runtime", "clue-state", "co-op-deductions"], qualityProfile: "cinematic",
  },
  "arcade-central": {
    id: "arcade-central", name: "Arcade Central",
    description: "A bright entertainment zone for competitive and casual mini-games.",
    biome: "arcade", loadMode: "instanced-destination", bounds: { width: 700, depth: 650 },
    defaultSpawn: { position: [0, 0, 14], heading: 0 }, assetBundle: "arcade-central",
    systems: ["mini-game-launcher", "leaderboards", "party-matchmaking"], qualityProfile: "interior",
  },
  "dream-home": {
    id: "dream-home", name: "Our Dream Home",
    description: "A persistent personal space for building, decorating and memories.",
    biome: "residential", loadMode: "instanced-destination", bounds: { width: 420, depth: 420 },
    defaultSpawn: { position: [0, 0, 10], heading: 0 }, assetBundle: "dream-home",
    systems: ["home-builder", "furniture-placement", "shared-memories"], qualityProfile: "interior",
  },
  "couple-lab": {
    id: "couple-lab", name: "Couple Lab",
    description: "A playful studio for relationship quizzes and shared discoveries.",
    biome: "studio", loadMode: "instanced-destination", bounds: { width: 300, depth: 260 },
    defaultSpawn: { position: [0, 0, 8], heading: 0 }, assetBundle: "couple-lab",
    systems: ["couple-quiz", "shared-results", "conversation-prompts"], qualityProfile: "interior",
  },
};

export const HUB_WORLD = WORLD_DESTINATIONS["central-hub"];
export function getWorldDefinition(worldId: WorldId): WorldDefinition { return WORLD_DESTINATIONS[worldId]; }
export function getDestinationWorlds(): WorldDefinition[] {
  return Object.values(WORLD_DESTINATIONS).filter((world) => world.loadMode === "instanced-destination");
}
