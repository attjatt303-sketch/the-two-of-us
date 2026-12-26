"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerspectiveCamera, useGLTF } from "@react-three/drei";
import * as THREE from "three";

type CameraMode = "chase" | "close" | "wide";
type DriveState = { speed:number; distance:number; gear:string; camera:CameraMode; offRoad:boolean; stage:number; finished:boolean };

const POINTS:[number,number,number][] = [
 [0,0,0],[24,2,-115],[72,5,-245],[34,10,-390],[-68,16,-525],[-135,22,-680],
 [-88,28,-840],[18,34,-990],[132,42,-1145],[165,48,-1305],[92,55,-1455],
 [-24,62,-1605],[-112,70,-1765],[-68,78,-1925],[45,86,-2070],[125,92,-2220],[72,96,-2370]
];
const STAGES=[
 {name:"Lago di Sera",detail:"Alpine lake",sky:"#9bbbc8"},
 {name:"Bosco Verde",detail:"Pine forest",sky:"#9bb3bd"},
 {name:"San Luca",detail:"Hillside village",sky:"#b1bdc0"},
 {name:"Val di Rocca",detail:"Upper valley",sky:"#a9bbc4"},
 {name:"Passo delle Aquile",detail:"High mountain pass",sky:"#a8c0cd"},
 {name:"Costa d’Oro",detail:"Coastal descent",sky:"#d8b9a2"}
];
const INITIAL:DriveState={speed:0,distance:0,gear:"N",camera:"chase",offRoad:false,stage:0,finished:false};
function makeRoute(){return new THREE.CatmullRomCurve3(POINTS.map(p=>new THREE.Vector3(...p)),false,"centripetal",0.35);}
function getPoint(curve:THREE.CatmullRomCurve3,km:number){return curve.getPointAt(THREE.MathUtils.clamp(km/24,0,1));}

function RoadWorld(){
 const curve=useMemo(makeRoute,[]);
 const road=useMemo(()=>{
  const n=1800,pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let i=0;i<=n;i++){const t=i/n,p=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(tan.z,0,-tan.x).normalize();
   for(const sign of [-1,1]){const q=p.clone().addScaledVector(side,8.2*sign);pos.push(q.x,q.y+.04,q.z);uv.push(sign<0?0:1,t*240);}}
  for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
 },[curve]);
 const dashes=useMemo(()=>Array.from({length:480},(_,i)=>{const t=i/480,p=curve.getPointAt(t),v=curve.getTangentAt(t);return {p,a:Math.atan2(v.x,v.z),show:i%2===0};}),[curve]);
 const trees=useMemo(()=>Array.from({length:520},(_,i)=>{const t=((i*.61803398875)%1)*.98+.01,p=curve.getPointAt(t),v=curve.getTangentAt(t),s=new THREE.Vector3(v.z,0,-v.x).normalize(),side=i%2?1:-1,q=p.clone().addScaledVector(s,24+(i%12)*5);return {p:q,scale:.7+(i%5)*.14,rock:i%11===0};}),[curve]);
 const houses=useMemo(()=>Array.from({length:22},(_,i)=>{const t=.32+i/22*.12,p=curve.getPointAt(t),v=curve.getTangentAt(t),s=new THREE.Vector3(v.z,0,-v.x).normalize(),q=p.clone().addScaledVector(s,i%2?28:-28);return {p:q,a:Math.atan2(v.x,v.z),h:5+(i%4)};}),[curve]);
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-3,-1180]} receiveShadow><planeGeometry args={[1100,2900]}/><meshStandardMaterial color="#657b5d" roughness={1}/></mesh>
  <mesh geometry={road} receiveShadow><meshStandardMaterial color="#343a3d" roughness={.94}/></mesh>
  {dashes.filter(d=>d.show).map((d,i)=><mesh key={i} position={[d.p.x,d.p.y+.12,d.p.z]} rotation={[0,d.a,0]}><boxGeometry args={[.2,.035,2.3]}/><meshStandardMaterial color="#e6e0cd"/></mesh>)}
  {trees.map((t,i)=><group key={"tree"+i} position={[t.p.x,t.p.y,t.p.z]} scale={t.scale}>
   {t.rock?<mesh position={[0,1,0]}><dodecahedronGeometry args={[3,0]}/><meshStandardMaterial color="#777d79"/></mesh>:<><mesh position={[0,3.3,0]} castShadow><cylinderGeometry args={[.24,.42,6.6,7]}/><meshStandardMaterial color="#5b4738"/></mesh><mesh position={[0,7.2,0]} castShadow><coneGeometry args={[3.8,8.8,9]}/><meshStandardMaterial color={i%2?"#315a40":"#416b49"}/></mesh><mesh position={[0,10.4,0]}><coneGeometry args={[2.7,7,9]}/><meshStandardMaterial color="#527a55"/></mesh></>}
  </group>)}
  {houses.map((h,i)=><group key={"house"+i} position={[h.p.x,h.p.y,h.p.z]} rotation={[0,h.a,0]}>
   <mesh position={[0,h.h/2,0]} castShadow><boxGeometry args={[11,h.h,9]}/><meshStandardMaterial color={i%2?"#c6b59c":"#d2c5ad"}/></mesh>
   <mesh position={[0,h.h+1.2,0]}><coneGeometry args={[8,3.1,4]}/><meshStandardMaterial color={i%2?"#874f43":"#66564d"}/></mesh>
  </group>)}
  <Landmarks curve={curve}/>
 </group>;
}
function Landmarks({curve}:{curve:THREE.CatmullRomCurve3}){
 const lake=curve.getPointAt(.04),bridge=curve.getPointAt(.56),coast=curve.getPointAt(.91);
 return <group>
  <mesh position={[lake.x-100,-1.5,lake.z+20]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[180,250]}/><meshStandardMaterial color="#4e8290" roughness={0.22}/></mesh>
  <group position={[bridge.x+35,bridge.y+8,bridge.z]}><mesh><boxGeometry args={[58,2.5,7]}/><meshStandardMaterial color="#b8b7ad"/></mesh>{[-25,25].map(x=><mesh key={x} position={[x,-5,0]}><boxGeometry args={[2,12,2]}/><meshStandardMaterial color="#888e8b"/></mesh>)}</group>
  <group position={[coast.x+72,coast.y,coast.z]}><mesh position={[0,12,0]}><cylinderGeometry args={[2.4,3.4,24,10]}/><meshStandardMaterial color="#e6dfd0"/></mesh><mesh position={[0,25,0]}><coneGeometry args={[3.6,4,10]}/><meshStandardMaterial color="#a84f48"/></mesh><mesh position={[0,18,0]}><cylinderGeometry args={[2.55,2.55,1.2,10]}/><meshStandardMaterial color="#34434a" emissive="#f4c88e" emissiveIntensity={1.2}/></mesh></group>
 </group>;
}
function Vehicle(){
 const {scene}=useGLTF("/assets/vehicles/supercar.glb");
 const model=useMemo(()=>{const c=scene.clone(true);c.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(c),s=b.getSize(new THREE.Vector3()),m=b.getCenter(new THREE.Vector3()),scale=4.8/Math.max(s.x,s.z);c.scale.setScalar(scale);c.position.set(-m.x*scale,-b.min.y*scale,-m.z*scale);c.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return c;},[scene]);
 return <primitive object={model}/>;
}
function DrivingScene({onUpdate,resetSignal}:{onUpdate:(s:DriveState)=>void;resetSignal:number}){
 const car=useRef<THREE.Group>(null),camera=useRef<THREE.PerspectiveCamera>(null),keys=useRef<Record<string,boolean>>({});
 const speed=useRef(0),distance=useRef(0),lateral=useRef(0),steer=useRef(0),mode=useRef<CameraMode>("chase"),tick=useRef(0),cb=useRef(onUpdate),curve=useMemo(makeRoute,[]);
 useEffect(()=>{cb.current=onUpdate;},[onUpdate]);
 useEffect(()=>{speed.current=0;distance.current=0;lateral.current=0;steer.current=0;},[resetSignal]);
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();if(k==="c"&&!e.repeat)mode.current=mode.current==="chase"?"close":mode.current==="close"?"wide":"chase";if(k==="r"&&!e.repeat){distance.current=0;speed.current=0;lateral.current=0;}keys.current[k]=true;};
  const up=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false;},blur=()=>{keys.current={};};
  window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",blur);
  return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",blur);};
 },[]);
 useFrame((_,raw)=>{const dt=Math.min(raw,.04),throttle=keys.current.w||keys.current.arrowup,brake=keys.current.s||keys.current.arrowdown,hand=keys.current[" "],input=(keys.current.a||keys.current.arrowleft?1:0)-(keys.current.d||keys.current.arrowright?1:0);
  if(throttle)speed.current=Math.min(210,speed.current+34*dt);else speed.current=Math.max(0,speed.current-(brake?92:7.5)*dt);
  if(brake&&speed.current<2)speed.current=Math.max(-32,speed.current-28*dt);if(speed.current<0&&!brake)speed.current=Math.min(0,speed.current+18*dt);if(hand)speed.current=Math.max(0,speed.current-56*dt);
  steer.current=THREE.MathUtils.damp(steer.current,input,5.2,dt);const authority=THREE.MathUtils.clamp(Math.abs(speed.current)/38,.12,1.2);
  lateral.current=THREE.MathUtils.damp(lateral.current,THREE.MathUtils.clamp(lateral.current+steer.current*authority*dt*7.5,-9,9),hand?1.6:2.8,dt);
  distance.current=THREE.MathUtils.clamp(distance.current+(speed.current/3.6)*dt/1000,0,24);
  const t=distance.current/24,p=getPoint(curve,distance.current),tan=curve.getTangentAt(t).normalize(),side=new THREE.Vector3(tan.z,0,-tan.x).normalize();p.addScaledVector(side,lateral.current);
  const off=Math.abs(lateral.current)>5.8,finished=distance.current>=24;if(off&&speed.current>65)speed.current=THREE.MathUtils.damp(speed.current,65,1.6,dt);if(finished)speed.current=Math.max(0,speed.current-42*dt);
  const heading=Math.atan2(tan.x,tan.z)+steer.current*.065*authority;
  if(car.current){car.current.position.set(p.x,p.y+.16+Math.sin(performance.now()*.009)*Math.min(speed.current/1100,.035),p.z);car.current.rotation.y=heading;car.current.rotation.z=-steer.current*Math.min(Math.abs(speed.current)/900,.06);}
  if(camera.current){const back=mode.current==="close"?8.5:mode.current==="wide"?23:15,height=mode.current==="close"?4.3:mode.current==="wide"?11:7,behind=p.clone().add(new THREE.Vector3(-Math.sin(heading)*back,height,-Math.cos(heading)*back));camera.current.position.lerp(behind,1-Math.exp(-dt*2.7));camera.current.lookAt(p.x+Math.sin(heading)*7,p.y+1.2,p.z+Math.cos(heading)*7);camera.current.fov=THREE.MathUtils.damp(camera.current.fov,56+Math.min(Math.abs(speed.current),180)*.045,2,dt);camera.current.updateProjectionMatrix();}
  tick.current+=dt;if(tick.current>.1){tick.current=0;cb.current({speed:Math.round(Math.abs(speed.current)),distance:distance.current,gear:speed.current<-.5?"R":speed.current<1?"N":speed.current<55?"1":speed.current<105?"2":speed.current<155?"3":"4",camera:mode.current,offRoad:off,stage:Math.min(5,Math.floor(distance.current/4)),finished});}
 });
 return <><color attach="background" args={["#9bbbc8"]}/><fog attach="fog" args={["#a9bdc3",260,900]}/><hemisphereLight args={["#e3eff3","#56674d",1.65]}/><ambientLight intensity={.36}/><directionalLight position={[-100,150,70]} intensity={2.2} castShadow shadow-mapSize={[2048,2048]} shadow-camera-far={700}/><RoadWorld/><group ref={car}><Suspense fallback={<mesh position={[0,.9,0]}><boxGeometry args={[2.1,1,4.8]}/><meshStandardMaterial color="#a94f5e"/></mesh>}><Vehicle/></Suspense></group><PerspectiveCamera ref={camera} makeDefault position={[0,7,15]} fov={56}/></>;
}
function MiniMap({distance}:{distance:number}){
 const points=POINTS.map(([x,,z])=>`${12+((x+150)/340)*76},${10+((100-z)/2500)*180}`).join(" ");
 const p=getPoint(makeRoute(),distance),mx=12+((p.x+150)/340)*76,my=10+((100-p.z)/2500)*180;
 return <div className="rounded-2xl border border-white/15 bg-[#07111c]/80 p-3 shadow-xl backdrop-blur-xl"><p className="mb-2 text-[8px] tracking-[0.22em] text-white/45">ROUTE OVERVIEW</p><svg viewBox="0 0 100 200" className="h-32 w-20"><polyline points={points} fill="none" stroke="#8da9a2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="10" r="3" fill="#e7d3a2"/><circle cx="88" cy="190" r="3" fill="#e7d3a2"/><circle cx={mx} cy={my} r="4.2" fill="#ffb6a4" stroke="#fff" strokeWidth="1.5"/></svg><p className="mt-1 text-center font-mono text-[10px] text-white/70">{distance.toFixed(1)} / 24 km</p></div>;
}
function HoldButton({label,onPress,onRelease}:{label:string;onPress:()=>void;onRelease:()=>void}){
 return <button type="button" onPointerDown={e=>{e.preventDefault();onPress();}} onPointerUp={onRelease} onPointerLeave={onRelease} onPointerCancel={onRelease} className="select-none rounded-xl border border-white/15 bg-slate-950/80 px-4 py-3 text-sm font-semibold text-white shadow-lg backdrop-blur active:scale-95">{label}</button>;
}
export default function DriveTestPage(){
 const [state,setState]=useState<DriveState>(INITIAL),[reset,setReset]=useState(0),[help,setHelp]=useState(true),[touch,setTouch]=useState(false);
 const key=(k:string,down:boolean)=>window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{key:k,bubbles:true}));
 useEffect(()=>{const m=window.matchMedia("(pointer: coarse)"),fn=()=>setTouch(m.matches);fn();m.addEventListener("change",fn);return()=>m.removeEventListener("change",fn);},[]);
 const stage=STAGES[state.stage];
 return <main className="fixed inset-0 overflow-hidden bg-[#09131d] text-white">
  <div className="absolute inset-0"><Canvas shadows dpr={[1,1.6]} gl={{antialias:true,powerPreference:"high-performance"}}><DrivingScene onUpdate={setState} resetSignal={reset}/></Canvas></div>
  <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 bg-gradient-to-b from-[#08111c]/90 to-transparent p-4 md:p-7"><div><a href="/explore" className="pointer-events-auto text-[10px] font-semibold tracking-[.24em] text-white/65">← THE PLAZA</a><p className="mt-3 text-[9px] tracking-[.32em] text-rose-200/75">THE TWO OF US · SCENIC DRIVE</p><h1 className="mt-1 font-serif text-2xl md:text-4xl">Mountain to Coast</h1><p className="mt-1 text-xs text-white/60">{stage.name} · {stage.detail}</p></div><div className="pointer-events-auto flex gap-2"><button onClick={()=>setHelp(v=>!v)} className="rounded-full border border-white/15 bg-black/35 px-4 py-2 text-xs">Controls</button><button onClick={()=>setReset(v=>v+1)} className="rounded-full border border-white/15 bg-black/35 px-4 py-2 text-xs">Restart journey</button></div></header>
  <div className="absolute right-4 top-28 z-10 hidden md:block md:right-7"><MiniMap distance={state.distance}/></div>
  <section className="pointer-events-none absolute bottom-4 left-4 z-10 flex items-end gap-2 md:bottom-7 md:left-7"><div className="rounded-2xl border border-white/15 bg-[#07111c]/85 px-4 py-3 md:px-5 md:py-4"><p className="text-[8px] tracking-[.24em] text-white/45">VEHICLE SPEED</p><div className="mt-1 flex items-baseline gap-2"><span className="font-mono text-4xl font-semibold tabular-nums md:text-5xl">{state.speed}</span><span className="text-xs text-white/55">KM/H</span></div></div><div className="rounded-2xl border border-white/15 bg-[#07111c]/85 px-4 py-3"><p className="text-[8px] tracking-[.2em] text-white/45">GEAR</p><p className="mt-1 font-mono text-3xl">{state.gear}</p></div><div className="hidden rounded-2xl border border-white/15 bg-[#07111c]/85 px-4 py-3 sm:block"><p className="text-[8px] tracking-[.2em] text-white/45">JOURNEY</p><p className="mt-1 font-mono text-2xl">{state.distance.toFixed(1)} <span className="text-xs text-white/50">/ 24 KM</span></p></div></section>
  <div className="pointer-events-none absolute bottom-5 right-5 z-10 flex flex-col items-end gap-2"><span className={"rounded-full border px-3 py-1.5 text-[9px] tracking-[.18em] "+(state.offRoad?"border-amber-300/40 bg-amber-950/70 text-amber-200":"border-emerald-300/25 bg-emerald-950/55 text-emerald-200")}>{state.offRoad?"OFF ROAD · REDUCED GRIP":"ROAD SURFACE · GOOD GRIP"}</span><span className="rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[9px] tracking-[.16em] text-white/70">CAMERA · {state.camera.toUpperCase()} · PRESS C</span></div>
  {help&&<aside className="absolute right-4 top-28 z-10 w-60 rounded-2xl border border-white/15 bg-[#07111c]/85 p-4 shadow-2xl backdrop-blur-xl md:right-7 md:top-32"><div className="flex items-center justify-between"><p className="text-[9px] tracking-[.24em] text-rose-200/80">DRIVER BRIEFING</p><button onClick={()=>setHelp(false)} className="text-white/50">×</button></div><div className="mt-3 space-y-2 text-xs text-white/75"><p><b>W / ↑</b> Accelerate</p><p><b>S / ↓</b> Brake · reverse</p><p><b>A D / ← →</b> Steering</p><p><b>Space</b> Handbrake</p><p><b>C</b> Cycle cameras</p><p><b>R</b> Recover to start</p></div><p className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-white/45">Continuous 24 km point-to-point road. The route does not loop.</p></aside>}
  {touch&&<div className="absolute bottom-24 right-4 z-10 flex items-center gap-2"><div className="grid grid-cols-3 gap-1"><span/><HoldButton label="▲" onPress={()=>key("w",true)} onRelease={()=>key("w",false)}/><span/><HoldButton label="◀" onPress={()=>key("a",true)} onRelease={()=>key("a",false)}/><HoldButton label="▼" onPress={()=>key("s",true)} onRelease={()=>key("s",false)}/><HoldButton label="▶" onPress={()=>key("d",true)} onRelease={()=>key("d",false)}/></div><HoldButton label="BRAKE" onPress={()=>key(" ",true)} onRelease={()=>key(" ",false)}/></div>}
  {state.finished&&<div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/20 bg-[#07111c]/90 p-8 text-center shadow-2xl"><p className="text-[9px] tracking-[.28em] text-rose-200">JOURNEY COMPLETE</p><h2 className="mt-2 font-serif text-3xl">Punta Stella</h2><p className="mt-2 text-sm text-white/60">You made it from the alpine lake to the coast.</p><button onClick={()=>setReset(v=>v+1)} className="mt-5 rounded-full bg-rose-100 px-5 py-2.5 text-sm font-semibold text-slate-900">Drive again</button></div>}
  <div className="pointer-events-none absolute bottom-1 left-1/2 z-10 -translate-x-1/2 text-[8px] tracking-[.18em] text-white/35">DEVELOPMENT BUILD · SCENIC ROAD VERTICAL SLICE</div>
 </main>;
}
useGLTF.preload("/assets/vehicles/supercar.glb");
