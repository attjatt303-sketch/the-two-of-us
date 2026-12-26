"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text, Stars, Sparkles } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const districts = [
  {id:"love",name:"Love Island",x:-42,z:-42,c:"#ef9bb8",href:"/district?district=romance",desc:"Waterfront gardens & date walks"},
  {id:"bollywood",name:"Bollywood Boulevard",x:0,z:-58,c:"#e8b35d",href:"/district?district=bollywood",desc:"Theatres, music & nightlife"},
  {id:"heroes",name:"Hero Academy",x:48,z:-42,c:"#78bfff",href:"/district?district=marvel",desc:"Multiverse campus"},
  {id:"knowledge",name:"Knowledge Quarter",x:58,z:0,c:"#83d5ac",href:"/district?district=knowledge",desc:"Museum, library & science"},
  {id:"cinema",name:"Cinema City",x:48,z:46,c:"#bba0fa",href:"/district?district=movies",desc:"Studios & screening halls"},
  {id:"velvet",name:"Velvet Lounge",x:0,z:60,c:"#e88fbe",href:"/district?district=spicy",desc:"Rooftop date-night district"},
  {id:"home",name:"Our Dream Home",x:-42,z:48,c:"#d7bb8c",href:"/dream-home",desc:"Your shared neighbourhood"},
  {id:"mystery",name:"Mystery District",x:-60,z:0,c:"#d2bd91",href:"/district?district=mystery",desc:"Old town & railway quarter"},
  {id:"arcade",name:"Arcade Central",x:-48,z:42,c:"#77d0df",href:"/district?district=competitive",desc:"Neon entertainment strip"},
  {id:"couplequiz",name:"Couple Lab",x:-58,z:-38,c:"#eeadc3",href:"/couples-quiz",desc:"Interactive relationship studio"}
];
function CityScene({selected,onSelect}:{selected:string;onSelect:(id:string)=>void}) {
 const group=useRef<THREE.Group>(null);
 const buildings=useMemo(()=>{const a:any[]=[];for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){if(Math.abs(x)%2===0&&Math.abs(z)%2===0)continue;const px=x*18,pz=z*18;if(Math.abs(px)<10||Math.abs(pz)<10)continue;if(districts.some(d=>Math.hypot(px-d.x,pz-d.z)<13))continue;const h=5+((Math.abs(x*17+z*31)*13)%25);a.push({x:px,z:pz,h,w:7+((x+z+20)%3)*2,c:["#243747","#344250","#3c3b49","#354d4d"][(Math.abs(x*7+z*3))%4]});}return a;},[]);
 return <group ref={group}>
  <color attach="background" args={["#081421"]}/><fog attach="fog" args={["#081421",95,230]}/>
  <ambientLight intensity={.8}/><hemisphereLight args={["#b6d5ed","#17251f",1.1]}/><directionalLight position={[-60,100,45]} intensity={2.1} castShadow/>
  <Stars radius={260} depth={80} count={1200} factor={3} fade/><Sparkles count={180} scale={[180,20,180]} size={2} color="#f2d5a0"/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.4,0]}><planeGeometry args={[240,240]}/><meshStandardMaterial color="#1b3434" roughness={.95}/></mesh>
  {Array.from({length:13},(_,i)=><group key={"roadx"+i}><mesh position={[-108+i*18,-.18,0]}><boxGeometry args={[8,.12,230]}/><meshStandardMaterial color="#202a32" roughness={.9}/></mesh>{Array.from({length:23},(_,j)=><mesh key={j} position={[-108+i*18,-.1,-110+j*10]}><boxGeometry args={[.12,.02,4]}/><meshBasicMaterial color="#d9c99d" transparent opacity={.45}/></mesh>)}</group>)}
  {Array.from({length:13},(_,i)=><mesh key={"roadz"+i} position={[0,-.17,-108+i*18]}><boxGeometry args={[230,.12,8]}/><meshStandardMaterial color="#202a32" roughness={.9}/></mesh>)}
  {buildings.map((b,i)=><group key={i} position={[b.x,0,b.z]}><mesh position={[0,b.h/2,0]} castShadow receiveShadow><boxGeometry args={[b.w,b.h,b.w]}/><meshStandardMaterial color={b.c} roughness={.72} metalness={.12}/></mesh>{Array.from({length:Math.floor(b.h/3)},(_,k)=><mesh key={k} position={[0,2+k*3,b.w/2+.01]}><boxGeometry args={[b.w*.72,.7,.04]}/><meshBasicMaterial color="#e6bd80" transparent opacity={.45}/></mesh>)}</group>)}
  {districts.map(d=><group key={d.id} position={[d.x,0,d.z]} onClick={()=>onSelect(d.id)} onPointerOver={()=>document.body.style.cursor="pointer"} onPointerOut={()=>document.body.style.cursor="auto"}>
    <mesh position={[0,.2,0]}><cylinderGeometry args={[7,8,.4,32]}/><meshStandardMaterial color="#273a42" metalness={.5}/></mesh>
    <mesh position={[0,5,0]}><boxGeometry args={[9,10,7]}/><meshStandardMaterial color={d.c} emissive={d.c} emissiveIntensity={.12} metalness={.25}/></mesh>
    <mesh position={[0,10.4,0]}><torusGeometry args={[3,.2,12,32]}/><meshStandardMaterial color={d.c} emissive={d.c} emissiveIntensity={1.5}/></mesh>
    <Text position={[0,13,0]} fontSize={2.1} color="#fff4e8" outlineWidth={.08} outlineColor="#101923" anchorX="center">{d.name}</Text>
  </group>)}
  <OrbitControls makeDefault enablePan minDistance={30} maxDistance={185} maxPolarAngle={Math.PI/2.08}/>
 </group>;
}
export default function CityPage(){
 const [selected,setSelected]=useState("love");
 const district=districts.find(d=>d.id===selected)!;
 const room=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("room"):null;
 const enterDistrict=()=>{if(district.href.startsWith("/district")){window.location.href=room?district.href+"&room="+encodeURIComponent(room):"/play";}else window.location.href=room?district.href+"?room="+encodeURIComponent(room):district.href;};
 return <main className="relative h-[100svh] overflow-hidden bg-[#081421] text-white">
  <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5"><div><a href="/world" className="pointer-events-auto text-[9px] tracking-[.25em] text-white/55">← THE TWO OF US</a><h1 className="mt-2 font-serif text-3xl md:text-4xl">The City</h1><p className="mt-1 text-xs text-white/50">A whole city to get lost in. Ten neighbourhoods, connected by open roads.</p></div><button onClick={()=>{if(room)window.location.href="/city-explore?room="+encodeURIComponent(room);else window.location.href="/play";}} className="pointer-events-auto mr-2 rounded-full border border-white/20 bg-black/35 px-5 py-3 text-[9px] tracking-widest text-white">WALK THE CITY</button><button onClick={()=>{if(room)window.location.href="/road-trip?room="+encodeURIComponent(room);else window.location.href="/play";}} className="pointer-events-auto rounded-full bg-[#e9c3a0] px-5 py-3 text-[9px] font-bold tracking-widest text-[#201710]">START A ROAD TRIP ↗</button></div>
  <Canvas shadows dpr={[1,1.5]} camera={{position:[100,125,150],fov:48}}><Suspense fallback={null}><CityScene selected={selected} onSelect={setSelected}/></Suspense></Canvas>
  <div className="absolute bottom-5 left-5 z-10 w-[min(390px,calc(100vw-40px))] rounded-2xl border border-white/15 bg-[#081421]/90 p-5 backdrop-blur-xl"><p className="text-[8px] tracking-[.25em] text-white/40">NEIGHBOURHOOD SELECTED</p><h2 className="mt-2 font-serif text-2xl">{district.name}</h2><p className="mt-1 text-xs text-white/50">{district.desc}</p><div className="mt-4 flex gap-2"><button onClick={enterDistrict} className="rounded-full bg-white px-4 py-2.5 text-[9px] font-bold tracking-widest text-[#111923]">ENTER DISTRICT ↗</button><button onClick={()=>{if(room)window.location.href="/road-trip?room="+encodeURIComponent(room);else window.location.href="/play";}} className="rounded-full border border-white/20 px-4 py-2.5 text-[9px] tracking-widest">DRIVE THERE</button></div></div>
  <div className="absolute bottom-5 right-5 z-10 hidden rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-[9px] tracking-widest text-white/55 md:block">DRAG TO ORBIT · SCROLL TO ZOOM · CLICK A DISTRICT</div>
 </main>;
}