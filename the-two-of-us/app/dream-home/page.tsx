"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";
import { Suspense, useMemo, useState } from "react";
import * as THREE from "three";
import { getSurfaceMaps } from "../../lib/world/surface-materials";

const cities = ["Panchkula","Gurugram","Hyderabad","Zirakpur","Mohali"];
const roomTypes = ["Living room","Kitchen","Primary bedroom","Bedroom 2","Bedroom 3","Study","Balcony","Puja room"];
const vastu = [
  ["Main entrance","North / East","Traditional Vastu preference; practical circulation and daylight matter too."],
  ["Kitchen","South-East","Agni zone in traditional Vastu; North-West is a common alternative."],
  ["Primary bedroom","South-West","Traditionally associated with stability and rest."],
  ["Puja / meditation","North-East","A calm, uncluttered corner is the practical priority."],
  ["Study","East / North","Prioritise glare control, daylight and a quiet wall for focus."],
  ["Bathrooms","West / North-West","Keep plumbing, ventilation and waterproofing central to the decision."],
] as const;

function Apartment({rooms,orientation}:{rooms:string[];orientation:string}) {
  const mats = useMemo(()=>{
    const stone=getSurfaceMaps("stone"), plaster=getSurfaceMaps("concrete"), wood=getSurfaceMaps("wood");
    return {
      floor:new THREE.MeshStandardMaterial({color:"#bca58d",map:stone.color,roughnessMap:stone.roughness,bumpMap:stone.bump,bumpScale:.075,roughness:.9}),
      wall:new THREE.MeshStandardMaterial({color:"#e7dfd2",map:plaster.color,roughnessMap:plaster.roughness,bumpMap:plaster.bump,bumpScale:.035,roughness:.96}),
      accent:new THREE.MeshStandardMaterial({color:"#526c70",map:wood.color,roughnessMap:wood.roughness,bumpMap:wood.bump,bumpScale:.045,roughness:.82}),
      glass:new THREE.MeshStandardMaterial({color:"#9fc8d0",transparent:true,opacity:.48,metalness:.2,roughness:.12}),
    };
  },[]);
  return <group rotation={[0,orientation==="North at top"?0:Math.PI/2,0]}>
    <mesh position={[0,-.12,0]} receiveShadow><boxGeometry args={[12,.24,9]}/><primitive object={mats.floor}/></mesh>
    {[[0,0,-4.4,12,.15,.15],[0,0,4.4,12,.15,.15],[-5.9,0,0,.15,.15,9],[5.9,0,0,.15,.15,9]].map((p,i)=><mesh key={i} position={[p[0],1.3,p[2]]}><boxGeometry args={[p[3],2.6,p[5]]}/><primitive object={mats.wall}/></mesh>)}
    {rooms.map((r,i)=>{
      const x=-3.8+(i%3)*3.8,z=-2.8+Math.floor(i/3)*2.8;
      return <group key={r} position={[x,0,z]}>
        <mesh position={[0,.08,0]}><boxGeometry args={[3.35,.16,2.35]}/><meshStandardMaterial color={i%2?"#d2c3b2":"#a9b9ad"}/></mesh>
        <mesh position={[0,.55,0]}><boxGeometry args={[1.1,.85,.65]}/><meshStandardMaterial color={i%2?"#7e6257":"#647d78"}/></mesh>
        <mesh position={[0,1.1,-.9]}><boxGeometry args={[2.5,1.3,.08]}/><primitive object={mats.accent}/></mesh>
        {r==="Living room"&&<group>
          <mesh position={[0,.42,.45]}><boxGeometry args={[1.75,.55,.7]}/><meshStandardMaterial color="#637b78" roughness={.92}/></mesh>
          <mesh position={[0,.82,.08]}><boxGeometry args={[1.75,.42,.18]}/><meshStandardMaterial color="#536c69" roughness={.94}/></mesh>
          {[-.78,.78].map(x=><mesh key={x} position={[x,.62,.45]}><boxGeometry args={[.2,.72,.72]}/><meshStandardMaterial color="#4d625f" roughness={.9}/></mesh>)}
          {[-.42,.42].map(x=><mesh key={x} position={[x,.73,.04]}><boxGeometry args={[.42,.3,.14]}/><meshStandardMaterial color={x<0?"#d4b9a0":"#b88f84"} roughness={.95}/></mesh>)}
          <mesh position={[0,.23,-.68]}><boxGeometry args={[1.35,.12,.72]}/><meshStandardMaterial color="#8d6a4f" roughness={.5}/></mesh>
          {[-.5,.5].map(x=><mesh key={x} position={[x,.1,-.68]}><cylinderGeometry args={[.045,.045,.22,8]}/><meshStandardMaterial color="#9b7959" metalness={.4}/></mesh>)}
        </group>}
        {r==="Kitchen"&&<group>
          <mesh position={[0,.42,.38]}><boxGeometry args={[2.25,.78,.65]}/><meshStandardMaterial color="#8b928b" roughness={.65}/></mesh>
          <mesh position={[0,.84,.38]}><boxGeometry args={[2.34,.1,.72]}/><meshStandardMaterial color="#d7d2c6" roughness={.24} metalness={.08}/></mesh>
          {[-.72,0,.72].map(x=><mesh key={x} position={[x,.42,.72]}><boxGeometry args={[.62,.66,.025]}/><meshStandardMaterial color="#526b69" roughness={.48}/></mesh>)}
          <mesh position={[-1.15,.92,-.55]}><boxGeometry args={[.48,1.8,.55]}/><meshStandardMaterial color="#b7b7ae" metalness={.18} roughness={.3}/></mesh>
          <mesh position={[.35,.91,-.6]}><boxGeometry args={[.9,.06,.45]}/><meshStandardMaterial color="#303b3e" metalness={.5} roughness={.25}/></mesh>
          {[-.3,.3].map(x=><mesh key={x} position={[x,.96,-.6]}><cylinderGeometry args={[.13,.13,.035,16]}/><meshStandardMaterial color="#151b20" metalness={.65}/></mesh>)}
        </group>}
        {(r.includes("bedroom")||r==="Primary bedroom")&&<group>
          <mesh position={[0,.28,.45]}><boxGeometry args={[1.75,.38,1.45]}/><meshStandardMaterial color="#6d5145" roughness={.82}/></mesh>
          <mesh position={[0,.52,.42]}><boxGeometry args={[1.72,.18,1.38]}/><meshStandardMaterial color="#e5ddd0" roughness={.96}/></mesh>
          <mesh position={[0,.78,-.27]}><boxGeometry args={[1.82,.9,.13]}/><meshStandardMaterial color="#755d51" roughness={.8}/></mesh>
          {[-.48,.48].map(x=><mesh key={x} position={[x,.66,-.08]}><boxGeometry args={[.58,.16,.4]}/><meshStandardMaterial color="#f3e9d8" roughness={.95}/></mesh>)}
          {[-1,1].map(x=><group key={x} position={[x*1.05,0,-.25]}><mesh position={[0,.35,0]}><boxGeometry args={[.42,.7,.45]}/><meshStandardMaterial color="#8b7058" roughness={.72}/></mesh><mesh position={[0,.73,0]}><cylinderGeometry args={[.12,.12,.08,12]}/><meshStandardMaterial color="#d9b77c" emissive="#b98948" emissiveIntensity={.3}/></mesh></group>)}
        </group>}
        {r==="Study"&&<group>
          <mesh position={[0,.76,.25]}><boxGeometry args={[1.9,.12,.72]}/><meshStandardMaterial color="#79583f" roughness={.72}/></mesh>
          {[-.78,.78].map(x=><mesh key={x} position={[x,.38,.25]}><boxGeometry args={[.12,.76,.62]}/><meshStandardMaterial color="#614a3a" roughness={.8}/></mesh>)}
          <mesh position={[0,1.12,.02]}><boxGeometry args={[.75,.055,.48]}/><meshStandardMaterial color="#27343a" metalness={.4}/></mesh>
          <mesh position={[.72,1.28,.02]}><cylinderGeometry args={[.045,.045,.32,8]}/><meshStandardMaterial color="#d6b47b" metalness={.65}/></mesh>
          <mesh position={[.72,1.47,.02]}><sphereGeometry args={[.14,10,8]}/><meshStandardMaterial color="#f1c77d" emissive="#d9a34e" emissiveIntensity={1.2}/></mesh>
          {[-.5,-.2,.1].map((x,i)=><mesh key={x} position={[x,.88,-.08]}><boxGeometry args={[.22,.09,.25]}/><meshStandardMaterial color={["#7b594d","#5e7481","#b28d5b"][i]}/></mesh>)}
        </group>}
        {r==="Balcony"&&<group>
          <mesh position={[0,.58,-.95]}><boxGeometry args={[2.45,1.05,.08]}/><meshStandardMaterial color="#6b7f7c" transparent opacity={.55} metalness={.25}/></mesh>
          {[-.95,-.3,.35,1].map(x=><group key={x} position={[x,0,.65]}><mesh position={[0,.22,0]}><boxGeometry args={[.48,.44,.42]}/><meshStandardMaterial color="#a18c75" roughness={.9}/></mesh><mesh position={[0,.65,0]}><icosahedronGeometry args={[.38,1]}/><meshStandardMaterial color="#4d795d" roughness={1}/></mesh></group>)}
        </group>}
        {r==="Puja room"&&<group>
          <mesh position={[0,.55,.35]}><boxGeometry args={[1.7,.9,.55]}/><meshStandardMaterial color="#8b6546" roughness={.72}/></mesh>
          <mesh position={[0,1.1,.35]}><boxGeometry args={[1.9,.12,.7]}/><meshStandardMaterial color="#d4b47a" metalness={.35}/></mesh>
          <mesh position={[0,1.48,.35]}><torusGeometry args={[.3,.065,8,28]}/><meshStandardMaterial color="#d4a34f" metalness={.7}/></mesh>
          <mesh position={[0,1.28,.35]}><sphereGeometry args={[.12,12,10]}/><meshStandardMaterial color="#f3bd64" emissive="#db893e" emissiveIntensity={1.5}/></mesh>
        </group>}

        <Html position={[0,1.75,0]} center distanceFactor={13}><div className="whitespace-nowrap rounded-full border border-white/30 bg-slate-950/85 px-2 py-1 text-[10px] text-white">{r}</div></Html>
      </group>;
    })}
    <mesh position={[0,.9,0]}><boxGeometry args={[.12,1.8,8.7]}/><primitive object={mats.wall}/></mesh>
    <mesh position={[-2.9,1.2,-4.32]}><boxGeometry args={[2.2,1.3,.08]}/><primitive object={mats.glass}/></mesh>
    <Html position={[0,3.1,0]} center><div className="rounded-lg border border-amber-200/30 bg-slate-950/80 px-3 py-1 text-[10px] tracking-widest text-amber-100">YOUR FUTURE HOME · CONCEPT PLAN</div></Html>
  </group>;
}

export default function DreamHomePage(){
  const [city,setCity]=useState("Panchkula");
  const [bhk,setBhk]=useState("3 BHK");
  const [orientation,setOrientation]=useState("North at top");
  const [rooms,setRooms]=useState(["Living room","Kitchen","Primary bedroom","Bedroom 2","Balcony"]);
  const [selected,setSelected]=useState("Main entrance");
  const [style,setStyle]=useState("Warm contemporary");
  const addRoom=(r:string)=>setRooms(v=>v.includes(r)?v.filter(x=>x!==r):[...v,r]);
  return <main className="min-h-screen bg-[#09131b] text-[#f4eee4]">
    <header className="flex items-center justify-between border-b border-white/10 px-6 py-5"><a href="/world" className="font-serif text-xl">Ⅱ The Two of Us</a><a href="/world" className="text-xs tracking-widest text-white/55">BACK TO WORLD ↗</a></header>
    <section className="mx-auto max-w-[1500px] px-5 py-10 md:px-9">
      <p className="text-[10px] tracking-[.3em] text-amber-200/70">YOUR SHARED FUTURE · HOME STUDIO</p>
      <h1 className="mt-3 font-serif text-5xl md:text-7xl">Build a place<br/><i className="text-amber-200">that feels like us.</i></h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-white/55">Explore a concept apartment, choose a city, shape the rooms and review traditional Vastu suggestions alongside practical design considerations. This is a creative planner, not an architectural drawing or Vastu certification.</p>
      <div className="mt-9 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,.7fr)]">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111f29]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4"><div><p className="text-[9px] tracking-widest text-white/40">LIVE 3D FLOOR PLAN</p><p className="mt-1 font-serif text-xl">{city} · {bhk}</p></div><span className="rounded-full border border-emerald-200/20 px-3 py-1 text-[9px] text-emerald-100">CONCEPT MODE</span></div>
          <div className="h-[480px]"><Canvas shadows dpr={[.85,1.35]} camera={{position:[12,11,13],fov:42}} gl={{antialias:true,alpha:false,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.08}}><color attach="background" args={["#101e28"]}/><ambientLight intensity={.48}/><hemisphereLight args={["#e8eff4","#766454",.95]}/><directionalLight position={[7,12,5]} intensity={2.25} color="#ffe6c6" castShadow shadow-mapSize={[1536,1536]}/><directionalLight position={[-8,5,-6]} intensity={.48} color="#9ec9d8"/><Suspense fallback={null}><Apartment rooms={rooms} orientation={orientation}/></Suspense><ContactShadows position={[0,-.28,0]} scale={24} opacity={.28} blur={2.4}/><OrbitControls makeDefault enableDamping maxPolarAngle={Math.PI/2.05}/><gridHelper args={[30,30,"#29404a","#1a2c35"]} position={[0,-.28,0]}/></Canvas></div>
          <div className="flex flex-wrap gap-2 border-t border-white/10 p-4">{["North at top","East at top"].map(v=><button key={v} onClick={()=>setOrientation(v)} className={`rounded-full px-3 py-2 text-[10px] ${orientation===v?"bg-amber-100 text-slate-950":"border border-white/15 text-white/65"}`}>{v}</button>)}<span className="ml-auto self-center text-[10px] text-white/35">Drag to orbit · Scroll to zoom</span></div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-3xl border border-white/10 bg-white/[.035] p-5"><p className="text-[9px] tracking-[.25em] text-amber-200/70">01 · WHERE?</p><h2 className="mt-2 font-serif text-2xl">Choose your city</h2><div className="mt-4 grid grid-cols-2 gap-2">{cities.map(c=><button key={c} onClick={()=>setCity(c)} className={`rounded-xl border p-3 text-left text-xs ${city===c?"border-amber-200/50 bg-amber-100/10 text-amber-100":"border-white/10 text-white/60"}`}>{c}</button>)}</div><p className="mt-3 text-[10px] leading-5 text-white/35">Later property packs can add locality-level layouts, typical flat sizes, balcony directions and parking/storage needs.</p></div>
          <div className="rounded-3xl border border-white/10 bg-white/[.035] p-5"><p className="text-[9px] tracking-[.25em] text-amber-200/70">02 · THE LAYOUT</p><h2 className="mt-2 font-serif text-2xl">Your apartment</h2><div className="mt-4 flex gap-2">{["2 BHK","3 BHK","4 BHK"].map(v=><button key={v} onClick={()=>setBhk(v)} className={`flex-1 rounded-xl border p-2 text-xs ${bhk===v?"border-amber-200/50 bg-amber-100/10 text-amber-100":"border-white/10 text-white/55"}`}>{v}</button>)}</div><div className="mt-4 grid grid-cols-2 gap-2">{roomTypes.map(r=><button key={r} onClick={()=>addRoom(r)} className={`rounded-lg border px-3 py-2 text-left text-[10px] ${rooms.includes(r)?"border-emerald-200/40 bg-emerald-200/10 text-emerald-100":"border-white/10 text-white/55"}`}>{rooms.includes(r)?"✓ ":"＋ "}{r}</button>)}</div><label className="mt-4 block text-[10px] text-white/45">Interior direction</label><select value={style} onChange={e=>setStyle(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1822] p-3 text-xs text-white"><option>Warm contemporary</option><option>Modern Indian</option><option>Japandi</option><option>Minimal luxury</option><option>Classic</option></select></div>
          <div className="rounded-3xl border border-amber-200/20 bg-amber-100/[.045] p-5"><p className="text-[9px] tracking-[.25em] text-amber-200/70">03 · VASTU COMPANION</p><h2 className="mt-2 font-serif text-2xl">Traditional guidance</h2><div className="mt-4 space-y-2">{vastu.map(([name,dir,desc])=><button key={name} onClick={()=>setSelected(name)} className={`w-full rounded-xl border p-3 text-left ${selected===name?"border-amber-200/40 bg-amber-100/10":"border-white/10"}`}><span className="flex justify-between text-xs text-white/85"><b>{name}</b><span className="text-amber-100">{dir}</span></span>{selected===name&&<p className="mt-2 text-[10px] leading-5 text-white/55">{desc}</p>}</button>)}</div><p className="mt-3 text-[10px] leading-5 text-white/35">Vastu is a traditional belief system, not a substitute for structural safety, ventilation, fire egress, accessibility, building bylaws or professional advice.</p></div>
          <button onClick={()=>{const data={city,bhk,orientation,rooms,style,selectedVastu:selected};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="our-dream-home.json";a.click();URL.revokeObjectURL(url);}} className="w-full rounded-full bg-[#e9c3a0] px-5 py-4 text-[10px] font-bold tracking-[.18em] text-[#201710]">SAVE OUR CONCEPT PLAN ↓</button>
        </aside>
      </div>
    </section>
  </main>;
}
