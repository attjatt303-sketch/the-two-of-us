import type { WorldDefinition } from "./types";

export type GraphicsQuality = "low" | "balanced" | "high" | "ultra";
export type GraphicsProfile = {
  pixelRatioCap: number;
  shadowMapSize: 512 | 1024 | 2048;
  shadows: boolean;
  vegetationDensity: number;
  viewDistance: number;
  waterQuality: "flat" | "simple" | "advanced";
  postProcessing: "off" | "light" | "full";
  ambientOcclusion: boolean;
  maxDynamicLights: number;
};

const PROFILES: Record<GraphicsQuality, GraphicsProfile> = {
  low: { pixelRatioCap: 0.85, shadowMapSize: 512, shadows: false, vegetationDensity: 0.25, viewDistance: 180, waterQuality: "flat", postProcessing: "off", ambientOcclusion: false, maxDynamicLights: 2 },
  balanced: { pixelRatioCap: 1, shadowMapSize: 1024, shadows: true, vegetationDensity: 0.5, viewDistance: 320, waterQuality: "simple", postProcessing: "light", ambientOcclusion: false, maxDynamicLights: 4 },
  high: { pixelRatioCap: 1.35, shadowMapSize: 2048, shadows: true, vegetationDensity: 0.78, viewDistance: 520, waterQuality: "advanced", postProcessing: "light", ambientOcclusion: true, maxDynamicLights: 6 },
  ultra: { pixelRatioCap: 1.75, shadowMapSize: 2048, shadows: true, vegetationDensity: 1, viewDistance: 760, waterQuality: "advanced", postProcessing: "full", ambientOcclusion: true, maxDynamicLights: 10 },
};

const PROFILE_CEILING: Record<WorldDefinition["qualityProfile"], GraphicsQuality> = {
  hub: "high", scenic: "high", interior: "ultra", cinematic: "high",
};
const ORDER: GraphicsQuality[] = ["low", "balanced", "high", "ultra"];

export function getGraphicsProfile(quality: GraphicsQuality, world: WorldDefinition): GraphicsProfile {
  const ceiling = PROFILE_CEILING[world.qualityProfile];
  return PROFILES[ORDER[Math.min(ORDER.indexOf(quality), ORDER.indexOf(ceiling))]];
}

/** Call on a sampling interval, not every frame. Runtime integration should add a cooldown. */
export function recommendQuality(current: GraphicsQuality, averageFps: number): GraphicsQuality {
  const index = ORDER.indexOf(current);
  if (averageFps < 24 && index > 0) return ORDER[index - 1];
  if (averageFps < 34 && index > 1) return ORDER[index - 1];
  if (averageFps > 57 && index < ORDER.length - 1) return ORDER[index + 1];
  return current;
}
