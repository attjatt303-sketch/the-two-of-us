"use client";

import * as THREE from "three";

export type SurfaceKind = "concrete" | "stone" | "asphalt" | "wood";

type SurfaceMaps = {
  color: THREE.DataTexture;
  roughness: THREE.DataTexture;
  bump: THREE.DataTexture;
};

const cache = new Map<SurfaceKind, SurfaceMaps>();

function hash(x: number, y: number, seed: number) {
  let n = Math.imul(x + seed * 17, 374761393) + Math.imul(y - seed * 11, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function makeTexture(data: Uint8Array, size: number, color: boolean) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Small deterministic PBR surface maps. No network textures or runtime image downloads. */
export function getSurfaceMaps(kind: SurfaceKind): SurfaceMaps {
  const existing = cache.get(kind);
  if (existing) return existing;

  const size = 256;
  const color = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n1 = hash(x, y, kind === "wood" ? 7 : 3);
      const n2 = hash(Math.floor(x / 5), Math.floor(y / 5), 13);
      const n3 = hash(Math.floor(x / 17), Math.floor(y / 17), 29);
      const grain = kind === "wood"
        ? Math.sin(y * 0.22 + n2 * 2.2) * 13 + Math.sin(y * 0.055 + x * 0.012) * 8
        : 0;
      const tileLine = kind === "stone" && (x % 64 < 2 || y % 64 < 2) ? -42 : 0;
      const aggregate = kind === "asphalt" ? (n1 > 0.91 ? -30 : n1 < 0.08 ? 18 : 0) : 0;
      const mottling = (n1 - 0.5) * 27 + (n2 - 0.5) * 23 + (n3 - 0.5) * 16;
      const value = Math.max(74, Math.min(248, 206 + mottling + grain + tileLine + aggregate));
      const micro = Math.max(0, Math.min(255, 155 + (n1 - 0.5) * 72 + (n2 - 0.5) * 36));
      const height = Math.max(0, Math.min(255, 128 + mottling * 1.25 + grain * 0.7 + tileLine * 0.6));

      color[i] = value;
      color[i + 1] = value;
      color[i + 2] = value;
      color[i + 3] = 255;
      roughness[i] = micro;
      roughness[i + 1] = micro;
      roughness[i + 2] = micro;
      roughness[i + 3] = 255;
      bump[i] = height;
      bump[i + 1] = height;
      bump[i + 2] = height;
      bump[i + 3] = 255;
    }
  }

  const maps = {
    color: makeTexture(color, size, true),
    roughness: makeTexture(roughness, size, false),
    bump: makeTexture(bump, size, false),
  };
  maps.color.repeat.set(kind === "stone" ? 2.5 : 4, kind === "stone" ? 2.5 : 4);
  maps.roughness.repeat.copy(maps.color.repeat);
  maps.bump.repeat.copy(maps.color.repeat);
  cache.set(kind, maps);
  return maps;
}
