"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HUB_WORLD } from "../lib/world/destinations";
import { getGraphicsProfile, recommendQuality, type GraphicsQuality } from "../lib/world/quality";

type WorldPerformanceState = {
  quality: GraphicsQuality;
  automatic: boolean;
  fps: number;
  dpr: [number, number];
  shadows: boolean;
  setQuality: (quality: GraphicsQuality) => void;
  setAutomatic: (enabled: boolean) => void;
};

export function useWorldPerformance(): WorldPerformanceState {
  const [quality, setQualityState] = useState<GraphicsQuality>("low");
  const [automatic, setAutomatic] = useState(true);
  const [fps, setFps] = useState(0);
  const frameCount = useRef(0);
  const sampleStart = useRef(0);
  const lastAdjustment = useRef(0);
  const qualityRef = useRef(quality);

  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);

  // Start in the low-cost profile. Automatic mode can raise quality only after
  // sustained headroom is measured, avoiding a slideshow on integrated GPUs.

  useEffect(() => {
    if (!automatic) return;
    let frame = 0;
    let active = true;
    const tick = (now: number) => {
      if (!active) return;
      if (!sampleStart.current) sampleStart.current = now;
      frameCount.current += 1;
      const elapsed = now - sampleStart.current;
      if (elapsed >= 2200) {
        const measured = Math.round((frameCount.current * 1000) / elapsed);
        setFps(measured);
        frameCount.current = 0;
        sampleStart.current = now;
        if (now - lastAdjustment.current >= 12000) {
          const next = recommendQuality(qualityRef.current, measured);
          if (next !== qualityRef.current) {
            qualityRef.current = next;
            setQualityState(next);
            lastAdjustment.current = now;
          }
        }
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      sampleStart.current = 0;
      frameCount.current = 0;
    };
  }, [automatic]);

  const setQuality = useCallback((next: GraphicsQuality) => {
    qualityRef.current = next;
    setQualityState(next);
    setAutomatic(false);
  }, []);

  const profile = useMemo(() => getGraphicsProfile(quality, HUB_WORLD), [quality]);

  return {
    quality,
    automatic,
    fps,
    dpr: [0.75, profile.pixelRatioCap],
    shadows: profile.shadows,
    setQuality,
    setAutomatic,
  };
}
