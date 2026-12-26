"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerspectiveCamera, useGLTF } from "@react-three/drei";
import * as THREE from "three";

type DriveState = {
  speed: number;
  distance: number;
  gear: string;
  camera: "chase" | "close";
  offRoad: boolean;
};

const TRACK_POINTS: [number, number, number][] = [
  [0, 0, 92], [52, 0, 82], [91, 0, 42], [100, 0, -18],
  [69, 0, -73], [10, 0, -91], [-52, 0, -78], [-96, 0, -34],
  [-91, 0, 35], [-48, 0, 83]
];

const INITIAL: DriveState = {
  speed: 0,
  distance: 0,
  gear: "N",
  camera: "chase",
  offRoad: false
};

function makeTrack() {
  return new THREE.CatmullRomCurve3(
    TRACK_POINTS.map((p) => new THREE.Vector3(...p)),
    true,
    "centripetal",
    0.35
  );
}

function Track() {
  const curve = useMemo(makeTrack, []);
  const road = useMemo(() => {
    const segments = 900;
    const halfWidth = 8.5;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const point = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
      for (const sign of [-1, 1]) {
        const v = point.clone().addScaledVector(side, halfWidth * sign);
        positions.push(v.x, 0.08, v.z);
        uvs.push(sign < 0 ? 0 : 1, t * 95);
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }, [curve]);

  const markings = useMemo(() => Array.from({ length: 180 }, (_, i) => {
    const t = i / 180;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    return {
      position: [p.x, 0.14, p.z] as [number, number, number],
      rotation: Math.atan2(tangent.x, tangent.z),
      visible: i % 2 === 0
    };
  }), [curve]);

  const barriers = useMemo(() => Array.from({ length: 220 }, (_, i) => {
    const t = i / 220;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    const sign = i % 2 === 0 ? 1 : -1;
    const q = p.clone().addScaledVector(side, 11.5 * sign);
    return {
      position: [q.x, 0.7, q.z] as [number, number, number],
      rotation: Math.atan2(tangent.x, tangent.z),
      color: i % 4 < 2 ? "#e9e7df" : "#c94c50"
    };
  }), [curve]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <planeGeometry args={[650, 650]} />
        <meshStandardMaterial color="#3c6847" roughness={1} />
      </mesh>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color="#34383a" roughness={0.94} metalness={0.02} />
      </mesh>
      {markings.filter((m) => m.visible).map((m, i) => (
        <mesh key={"dash-" + i} position={m.position} rotation={[0, m.rotation, 0]}>
          <boxGeometry args={[0.22, 0.035, 2.1]} />
          <meshStandardMaterial color="#e6e1ce" roughness={0.8} />
        </mesh>
      ))}
      {barriers.map((b, i) => (
        <group key={"barrier-" + i} position={b.position} rotation={[0, b.rotation, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.7, 1.1, 0.48]} />
            <meshStandardMaterial color={b.color} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.42, 0]}>
            <boxGeometry args={[2.9, 0.12, 0.7]} />
            <meshStandardMaterial color="#555b5d" metalness={0.45} roughness={0.6} />
          </mesh>
        </group>
      ))}
      <StartLine />
      <Trackside />
    </group>
  );
}

function StartLine() {
  const curve = useMemo(makeTrack, []);
  const p = curve.getPointAt(0);
  const tangent = curve.getTangentAt(0);
  return (
    <group position={[p.x, 0.16, p.z]} rotation={[0, Math.atan2(tangent.x, tangent.z), 0]}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[(i - 5.5) * 1.35, 0, 0]}>
          <boxGeometry args={[1.35, 0.035, 1.8]} />
          <meshStandardMaterial color={i % 2 ? "#f4f0e7" : "#202326"} />
        </mesh>
      ))}
      <group position={[0, 6, -1]}>
        <mesh>
          <boxGeometry args={[17, 0.35, 0.45]} />
          <meshStandardMaterial color="#d7d2c6" metalness={0.45} />
        </mesh>
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 8, -2.8, 0]}>
            <boxGeometry args={[0.28, 5.6, 0.28]} />
            <meshStandardMaterial color="#8e9696" metalness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.8, 0.25]}>
          <boxGeometry args={[8.2, 1.2, 0.08]} />
          <meshStandardMaterial color="#151d24" />
        </mesh>
      </group>
    </group>
  );
}

function Trackside() {
  const props = useMemo(() => Array.from({ length: 84 }, (_, i) => {
    const angle = (i / 84) * Math.PI * 2;
    const radius = 145 + (i % 5) * 9;
    return {
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      scale: 0.7 + (i % 4) * 0.17,
      tree: i % 3 !== 0
    };
  }), []);
  return (
    <group>
      {props.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} scale={p.scale}>
          {p.tree ? (
            <>
              <mesh position={[0, 3, 0]} castShadow>
                <cylinderGeometry args={[0.35, 0.55, 6, 7]} />
                <meshStandardMaterial color="#5a4736" />
              </mesh>
              <mesh position={[0, 7, 0]} castShadow>
                <coneGeometry args={[3.5, 8, 8]} />
                <meshStandardMaterial color={i % 2 ? "#315e42" : "#3e704a"} roughness={1} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, 1.4, 0]} castShadow>
              <boxGeometry args={[4, 2.8, 4]} />
              <meshStandardMaterial color={i % 2 ? "#9d9a8d" : "#b5b1a2"} roughness={1} />
            </mesh>
          )}
        </group>
      ))}
      <mesh position={[0, -0.4, 0]}>
        <cylinderGeometry args={[235, 235, 0.25, 96, 1, true]} />
        <meshStandardMaterial color="#527a50" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Vehicle({ position, rotation }: {
  position: [number, number, number];
  rotation: number;
}) {
  const { scene } = useGLTF("/assets/vehicles/supercar.glb");
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(clone);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const largest = Math.max(size.x, size.z);
    const scale = largest > 0 ? 4.7 / largest : 1;
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  return (
    <group position={position} rotation={[0, rotation + Math.PI, 0]}>
      <primitive object={model} />
    </group>
  );
}

function DrivingScene({ onUpdate, resetSignal }: {
  onUpdate: (state: DriveState) => void;
  resetSignal: number;
}) {
  const car = useRef<THREE.Group>(null);
  const camera = useRef<THREE.PerspectiveCamera>(null);
  const keys = useRef<Record<string, boolean>>({});
  const speed = useRef(0);
  const progress = useRef(0);
  const lateral = useRef(0);
  const steering = useRef(0);
  const cameraMode = useRef<"chase" | "close">("chase");
  const uiClock = useRef(0);
  const callback = useRef(onUpdate);
  const curve = useMemo(makeTrack, []);

  useEffect(() => { callback.current = onUpdate; }, [onUpdate]);
  useEffect(() => {
    speed.current = 0;
    progress.current = 0;
    lateral.current = 0;
    steering.current = 0;
  }, [resetSignal]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
      if (key === "c" && !event.repeat) cameraMode.current = cameraMode.current === "chase" ? "close" : "chase";
      keys.current[key] = true;
    };
    const up = (event: KeyboardEvent) => { keys.current[event.key.toLowerCase()] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.04);
    const throttle = keys.current.w || keys.current.arrowup;
    const brake = keys.current.s || keys.current.arrowdown;
    const handbrake = keys.current[" "];
    const steerInput = (keys.current.a || keys.current.arrowleft ? 1 : 0) -
      (keys.current.d || keys.current.arrowright ? 1 : 0);

    const target = throttle ? 58 : 0;
    if (throttle) speed.current = Math.min(210, speed.current + 34 * dt);
    else speed.current = Math.max(0, speed.current - (brake ? 88 : 8) * dt);
    if (brake && speed.current < 2) speed.current = Math.max(-35, speed.current - 30 * dt);
    if (speed.current < 0 && !brake) speed.current = Math.min(0, speed.current + 18 * dt);
    if (handbrake) speed.current = Math.max(0, speed.current - 58 * dt);

    steering.current = THREE.MathUtils.damp(steering.current, steerInput, 5.5, dt);
    const steeringAuthority = THREE.MathUtils.clamp(Math.abs(speed.current) / 35, 0.12, 1.35);
    lateral.current = THREE.MathUtils.damp(
      lateral.current,
      THREE.MathUtils.clamp(lateral.current + steering.current * steeringAuthority * dt * 8, -6.4, 6.4),
      handbrake ? 1.8 : 3.2,
      dt
    );

    const metresPerSecond = speed.current / 3.6;
    progress.current = (progress.current + metresPerSecond * dt / 610) % 1;
    if (progress.current < 0) progress.current += 1;

    const point = curve.getPointAt(progress.current);
    const tangent = curve.getTangentAt(progress.current).normalize();
    const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
    point.addScaledVector(side, lateral.current);
    const offRoad = Math.abs(lateral.current) > 5.6;
    const grip = offRoad ? 0.38 : 1;
    if (offRoad && speed.current > 72) speed.current = THREE.MathUtils.damp(speed.current, 72, 1.8, dt);

    const heading = Math.atan2(tangent.x, tangent.z) + steering.current * 0.075 * steeringAuthority;
    if (car.current) {
      car.current.position.set(point.x, 0.12 + Math.sin(performance.now() * 0.009) * Math.min(speed.current / 900, 0.035), point.z);
      car.current.rotation.y = heading;
    }

    if (camera.current) {
      const close = cameraMode.current === "close";
      const behind = point.clone().add(new THREE.Vector3(
        -Math.sin(heading) * (close ? 8.5 : 14),
        close ? 4.2 : 6.8,
        -Math.cos(heading) * (close ? 8.5 : 14)
      ));
      camera.current.position.lerp(behind, 1 - Math.exp(-dt * (close ? 4.5 : 2.7)));
      camera.current.lookAt(point.x + Math.sin(heading) * 4, point.y + (close ? 1.3 : 1.1), point.z + Math.cos(heading) * 4);
      camera.current.fov = THREE.MathUtils.damp(camera.current.fov, 56 + Math.min(Math.abs(speed.current), 180) * 0.045, 2, dt);
      camera.current.updateProjectionMatrix();
    }

    uiClock.current += dt;
    if (uiClock.current > 0.1) {
      uiClock.current = 0;
      callback.current({
        speed: Math.round(Math.abs(speed.current)),
        distance: Math.max(0, progress.current * 1.82),
        gear: speed.current < -0.5 ? "R" : speed.current < 1 ? "N" : speed.current < 55 ? "1" : speed.current < 105 ? "2" : speed.current < 155 ? "3" : "4",
        camera: cameraMode.current,
        offRoad
      });
    }
  });

  return (
    <>
      <color attach="background" args={["#9bb7c4"]} />
      <fog attach="fog" args={["#9bb7c4", 190, 470]} />
      <hemisphereLight args={["#e4f0f3", "#536b4f", 1.6]} />
      <ambientLight intensity={0.32} />
      <directionalLight position={[-90, 130, 65]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-far={360} />
      <Track />
      <group ref={car}>
        <Suspense fallback={
          <mesh position={[0, 0.8, 0]} castShadow>
            <boxGeometry args={[2, 1, 4.5]} />
            <meshStandardMaterial color="#a94f5e" metalness={0.65} roughness={0.28} />
          </mesh>
        }>
          <Vehicle position={[0, 0, 0]} rotation={0} />
        </Suspense>
      </group>
      <PerspectiveCamera ref={camera} makeDefault position={[0, 7, 15]} fov={56} />
    </>
  );
}

function HoldButton({ label, onPress, onRelease }: {
  label: string;
  onPress: () => void;
  onRelease: () => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(event) => { event.preventDefault(); onPress(); }}
      onPointerUp={onRelease}
      onPointerLeave={onRelease}
      onContextMenu={(event) => event.preventDefault()}
      className="select-none rounded-xl border border-white/15 bg-slate-950/75 px-5 py-4 text-sm font-semibold text-white shadow-lg backdrop-blur active:scale-95 active:bg-rose-500/70"
    >
      {label}
    </button>
  );
}

export default function DriveTestPage() {
  const [state, setState] = useState<DriveState>(INITIAL);
  const [resetSignal, setResetSignal] = useState(0);
  const [showHelp, setShowHelp] = useState(true);
  const [mobileKeys, setMobileKeys] = useState<string[]>([]);

  function setKey(key: string, pressed: boolean) {
    setMobileKeys((current) => pressed
      ? current.includes(key) ? current : [...current, key]
      : current.filter((item) => item !== key));
  }

  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase())) {
        setMobileKeys((current) => current.includes(event.key.toLowerCase()) ? current : [...current, event.key.toLowerCase()]);
      }
    };
    const onUp = (event: KeyboardEvent) => setMobileKeys((current) => current.filter((k) => k !== event.key.toLowerCase()));
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); };
  }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#09131d] text-white">
      <div className="absolute inset-0">
        <Canvas shadows dpr={[1, 1.65]} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <DrivingScene onUpdate={setState} resetSignal={resetSignal} />
        </Canvas>
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 bg-gradient-to-b from-[#08111c]/90 to-transparent p-4 md:p-7">
        <div>
          <a href="/explore" className="pointer-events-auto text-[10px] font-semibold tracking-[0.24em] text-white/65 hover:text-white">← THE PLAZA</a>
          <p className="mt-3 text-[9px] tracking-[0.32em] text-rose-200/75">VEHICLE LAB · PROTOTYPE 01</p>
          <h1 className="mt-1 font-serif text-2xl tracking-wide md:text-4xl">The Open Road</h1>
          <p className="mt-1 text-xs text-white/55">Closed-circuit handling test · Grand Tourer</p>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <button onClick={() => setShowHelp((v) => !v)} className="rounded-full border border-white/15 bg-black/35 px-4 py-2 text-xs backdrop-blur">Controls</button>
          <button onClick={() => setResetSignal((v) => v + 1)} className="rounded-full border border-white/15 bg-black/35 px-4 py-2 text-xs backdrop-blur">Reset drive</button>
        </div>
      </header>

      <section className="pointer-events-none absolute bottom-4 left-4 z-10 flex items-end gap-3 md:bottom-7 md:left-7">
        <div className="rounded-2xl border border-white/15 bg-[#07111c]/80 px-5 py-4 shadow-2xl backdrop-blur-xl">
          <p className="text-[8px] tracking-[0.24em] text-white/45">VEHICLE SPEED</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-4xl font-semibold tabular-nums md:text-5xl">{state.speed}</span>
            <span className="text-xs text-white/55">KM/H</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/15 bg-[#07111c]/80 px-4 py-4 backdrop-blur-xl">
          <p className="text-[8px] tracking-[0.2em] text-white/45">GEAR</p>
          <p className="mt-1 font-mono text-3xl">{state.gear}</p>
        </div>
        <div className="hidden rounded-2xl border border-white/15 bg-[#07111c]/80 px-4 py-4 backdrop-blur-xl sm:block">
          <p className="text-[8px] tracking-[0.2em] text-white/45">LAP DISTANCE</p>
          <p className="mt-1 font-mono text-2xl tabular-nums">{state.distance.toFixed(2)} <span className="text-xs text-white/50">KM</span></p>
        </div>
      </section>

      <div className="pointer-events-none absolute bottom-5 right-5 z-10 flex flex-col items-end gap-2 md:bottom-7 md:right-7">
        <span className={"rounded-full border px-3 py-1.5 text-[9px] tracking-[0.18em] backdrop-blur " + (state.offRoad ? "border-amber-300/40 bg-amber-950/70 text-amber-200" : "border-emerald-300/25 bg-emerald-950/55 text-emerald-200")}>
          {state.offRoad ? "OFF TRACK · REDUCED GRIP" : "TRACK GRIP · OPTIMAL"}
        </span>
        <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[9px] tracking-[0.16em] text-white/70 backdrop-blur">
          CAMERA · {state.camera.toUpperCase()} · PRESS C
        </span>
      </div>

      {showHelp && (
        <aside className="absolute right-4 top-28 z-10 w-60 rounded-2xl border border-white/15 bg-[#07111c]/85 p-4 shadow-2xl backdrop-blur-xl md:right-7 md:top-32">
          <div className="flex items-center justify-between">
            <p className="text-[9px] tracking-[0.24em] text-rose-200/80">DRIVER BRIEFING</p>
            <button onClick={() => setShowHelp(false)} className="text-white/50 hover:text-white">×</button>
          </div>
          <div className="mt-3 space-y-2 text-xs text-white/75">
            <p><b className="text-white">W / ↑</b> Accelerate</p>
            <p><b className="text-white">S / ↓</b> Brake · reverse at low speed</p>
            <p><b className="text-white">A D / ← →</b> Steering</p>
            <p><b className="text-white">Space</b> Handbrake</p>
            <p><b className="text-white">C</b> Change chase camera</p>
          </div>
          <p className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-white/45">This is the handling and asset test track. The car model is loaded locally from your vehicle assets folder.</p>
        </aside>
      )}

      <div className="absolute bottom-24 right-4 z-10 flex items-center gap-2 md:hidden">
        <div className="grid grid-cols-3 gap-1">
          <span />
          <HoldButton label="▲" onPress={() => setKey("w", true)} onRelease={() => setKey("w", false)} />
          <span />
          <HoldButton label="◀" onPress={() => setKey("a", true)} onRelease={() => setKey("a", false)} />
          <HoldButton label="▼" onPress={() => setKey("s", true)} onRelease={() => setKey("s", false)} />
          <HoldButton label="▶" onPress={() => setKey("d", true)} onRelease={() => setKey("d", false)} />
        </div>
        <HoldButton label="BRAKE" onPress={() => setKey(" ", true)} onRelease={() => setKey(" ", false)} />
      </div>

      <div className="pointer-events-none absolute bottom-1 left-1/2 z-10 -translate-x-1/2 text-[8px] tracking-[0.18em] text-white/35">
        DEVELOPMENT BUILD · NOT CONNECTED TO THE PLAZA WORLD
      </div>
    </main>
  );
}

useGLTF.preload("/assets/vehicles/supercar.glb");
