"use client";

import { useEffect, useState } from "react";

type DriveExperienceProps = {
  standalone?: boolean;
};

export default function DriveExperience({ standalone = false }: DriveExperienceProps) {
  const [src, setSrc] = useState("/drive/strada/index.html");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");
    const target = new URL("/drive/strada/index.html", window.location.origin);
    if (room) target.searchParams.set("room", room);
    setSrc(target.pathname + target.search);
  }, []);

  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100dvh",
        overflow: "hidden",
        background: "#080d12",
      }}
    >
      <iframe
        key={src}
        src={src}
        title="The Two of Us — Strada driving experience"
        allow="autoplay; fullscreen; gamepad"
        allowFullScreen
        referrerPolicy="same-origin"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          border: 0,
          background: "#080d12",
        }}
      />
      {!standalone && (
        <a
          href="/explore"
          aria-label="Return to The Plaza"
          style={{
            position: "fixed",
            zIndex: 20,
            top: 16,
            left: 16,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 14px",
            border: "1px solid rgba(255,255,255,.2)",
            borderRadius: 999,
            background: "rgba(8,13,18,.72)",
            color: "#fff",
            font: "600 12px/1 system-ui, sans-serif",
            letterSpacing: ".08em",
            textDecoration: "none",
            backdropFilter: "blur(12px)",
          }}
        >
          ← THE PLAZA
        </a>
      )}
    </main>
  );
}
