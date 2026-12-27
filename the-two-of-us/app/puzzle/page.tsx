"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshReflectorMaterial, OrbitControls, Sparkles, Text } from "@react-three/drei";
import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import * as THREE from "three";

const chapters=[
{title:"The Observatory",story:"A storm has sealed the observatory. The master console is offline, but two isolated control rooms still receive fragments of the system log.",question:"Which subsystem should you restore first?",answers:["Power relay","Telescope calibration","External antenna"],correct:0,reason:"The maintenance log says the console cannot boot until the relay is stable.",clues:["A maintenance slip says the east relay was disconnected before the storm.","A brass key is stamped 17. Its teeth have three different heights."]},
{title:"The Split Signal",story:"The relay is live. Player A has a physical key; Player B has a voice memo and telescope log. Neither set is enough alone.",question:"The star log reads 2, 5, 8. The note says 'read the gaps'. What is the pattern?",answers:["+2, +3","+3, +3","+5, +8"],correct:1,reason:"The differences are three and three. The clue asks for intervals, not the original positions.",clues:["The voice memo says: 'First light, then silence, then the echo.'","The telescope log lists 2, 5, 8 and circles the spaces between them."]},
{title:"The Four Panels",story:"Four symbols appear on the floor: Sun, Moon, Star, Sun. The recording says 'reverse the echo'.",question:"Which order should be tested on the mirrored console?",answers:["Sun · Moon · Star · Sun","Sun · Star · Moon · Sun","Moon · Sun · Sun · Star"],correct:1,reason:"Reverse the interior echo while keeping the outer bookends fixed: Sun, Star, Moon, Sun.",clues:["A diagram shows the Sun symbols at both ends of the panel row.","A faint arrow points from Moon toward Star."]},
{title:"The Last Transmission",story:"Both rooms reconnect. The numeric lock wants the key digits followed by the repeated gap. The mirrored symbol sequence is the final confirmation.",question:"What four-digit code follows the evidence?",answers:["1733","3317","1717"],correct:0,reason:"The brass key gives 17; the repeated interval gives 33. The combined code is 1733.",clues:["The key is 17.","The interval pattern is 3, 3."]}
];

function Room({chapter}:{chapter:number}){
 const orb=useRef<THREE.Mesh>(null),gear=useRef<THREE.Group>(null);
 const [selected,setSelected]=useState("Signal core");
 useFrame((state,dt)=>{if(orb.current){orb.current.rotation.y+=dt*.18;orb.current.position.y=1.7+Math.sin(state.clock.elapsedTime)*.16;}if(gear.current)gear.current.rotation.y-=dt*.12;});
 const inspect=(label:string)=>()=>setSelected(label);
 const clickable={onPointerOver:()=>{document.body.style.cursor="pointer";},onPointerOut:()=>{document.body.style.cursor="auto";}};
 return <group>
  <color attach="background" args={["#07111d"]}/><fog attach="fog" args={["#07111d",11,29]}/>
  <ambientLight intensity={.34}/><hemisphereLight args={["#b9d2e5","#1b202b",.85]}/>
  <directionalLight position={[-7,11,6]} intensity={1.65} color="#e7e0d0" castShadow shadow-mapSize={[1024,1024]}/>
  <pointLight position={[0,5,0]} intensity={24} color="#d5b27a" distance={15}/>
  <pointLight position={[-5,2,-3]} intensity={13} color="#76a9cf" distance={12}/>
  <spotLight position={[4,8,3]} target-position={[0,0,0]} angle={.58} penumbra={.8} intensity={38} color="#f0d3a2" distance={20}/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.02,0]} receiveShadow><planeGeometry args={[12,12]}/><MeshReflectorMaterial blur={[180,70]} resolution={256} mixBlur={.9} mixStrength={.24} roughness={.72} depthScale={.18} minDepthThreshold={.82} maxDepthThreshold={1.25} color="#172635" metalness={.32}/></mesh>
  <mesh position={[0,-.2,0]}><cylinderGeometry args={[5.1,5.3,.38,48]}/><meshStandardMaterial color="#1b2b39" metalness={.5} roughness={.62}/></mesh>
  <mesh position={[0,1,-4.8]}><boxGeometry args={[10,4.4,.35]}/><meshStandardMaterial color="#1a2c3b" roughness={.88}/></mesh>
  <mesh position={[0,3.3,-4.55]}><boxGeometry args={[10.2,.2,.4]}/><meshStandardMaterial color="#9a805c" metalness={.55} roughness={.38}/></mesh>
  {Array.from({length:8},(_,i)=><group key={i} position={[Math.cos(i*Math.PI/4)*4.45,1.45,Math.sin(i*Math.PI/4)*3.25]}><mesh position={[0,0,0]}><cylinderGeometry args={[.075,.13,2.9,8]}/><meshStandardMaterial color="#9b8668" metalness={.62} roughness={.38}/></mesh><mesh position={[0,1.48,0]}><sphereGeometry args={[.12,10,8]}/><meshStandardMaterial color="#d6b47c" emissive="#a67b42" emissiveIntensity={.5}/></mesh></group>)}
  <group position={[3.2,.15,-1.9]} rotation={[0,0,-.55]} onClick={inspect("Telescope calibration") } {...clickable}>
   <mesh position={[0,1.3,0]}><cylinderGeometry args={[.28,.42,2.6,16]}/><meshStandardMaterial color="#526879" metalness={.72} roughness={.28}/></mesh>
   <mesh position={[0,2.65,0]}><cylinderGeometry args={[.46,.3,.38,20]}/><meshStandardMaterial color="#c2a16d" metalness={.8} roughness={.22}/></mesh>
   <mesh position={[0,2.88,0]}><circleGeometry args={[.29,24]}/><meshBasicMaterial color="#8bc7dc" toneMapped={false}/></mesh>
   <mesh position={[0,.12,0]}><cylinderGeometry args={[.58,.68,.24,16]}/><meshStandardMaterial color="#2b3944" metalness={.5}/></mesh>
  </group>
  {[-2.8,0,2.8].map((x,i)=><group key={x} position={[x,.12,2.65]} onClick={inspect(["East power relay","Signal decoder","Archive key reader"][i])} {...clickable}>
   <mesh position={[0,.52,0]}><boxGeometry args={[1.25,1.05,.72]}/><meshStandardMaterial color={selected===["East power relay","Signal decoder","Archive key reader"][i]?"#43596a":"#273743"} metalness={.55} roughness={.35}/></mesh>
   <mesh position={[0,1.12,.38]}><boxGeometry args={[.9,.46,.055]}/><meshStandardMaterial color={i===0?"#c68e55":i===1?"#6db8d2":"#b9a06f"} emissive={i===0?"#b9793c":i===1?"#397f9c":"#81673c"} emissiveIntensity={selected===["East power relay","Signal decoder","Archive key reader"][i]?1.8:.45}/></mesh>
   {[-.28,0,.28].map((z,j)=><mesh key={j} position={[-.42+j*.42,.18,.38]}><sphereGeometry args={[.055,8,8]}/><meshStandardMaterial color={j===1?"#7bd3d2":"#d3b77f"} emissive={j===1?"#4dbcc5":"#b18a4d"} emissiveIntensity={.7}/></mesh>)}
  </group>)}
  <group ref={gear} position={[0,1.7,0]}>
   {[0,1,2].map(i=><mesh key={i} rotation={[Math.PI/2,i*Math.PI/3,0]}><torusGeometry args={[1.05+i*.35,.045,8,48]}/><meshStandardMaterial color={i===1?"#7db8d0":"#d0ae79"} metalness={.72} roughness={.25}/></mesh>)}
  </group>
  <mesh ref={orb} position={[0,1.7,0]} onClick={inspect("Signal core")} {...clickable}><icosahedronGeometry args={[.72,2]}/><meshPhysicalMaterial color="#c6a36d" emissive="#79572e" emissiveIntensity={1.15} metalness={.72} roughness={.18} clearcoat={1}/></mesh>
  <mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.18,1.3,48]}/><meshBasicMaterial color="#80c8df" transparent opacity={.6}/></mesh>
  <Sparkles count={70} scale={[10,5,10]} size={1.3} speed={.18} color="#d9c39a" opacity={.45}/>
  <Float speed={1} floatIntensity={.16}><Text position={[0,4.25,-4.45]} fontSize={.27} color="#f1d9a9" anchorX="center">THE OBSERVATORY · {String(chapter+1).padStart(2,"0")}</Text></Float>
  <Text position={[0,.55,4.1]} fontSize={.18} color="#d5c39f" anchorX="center">INSPECTED: {selected.toUpperCase()}</Text>
  <OrbitControls enablePan={false} minDistance={7} maxDistance={14} maxPolarAngle={1.5} target={[0,1.1,0]}/>
 </group>;
}

function PuzzleInner(){
 const params=useSearchParams(),difficulty=params.get("difficulty")||"standard",mode=params.get("mode")||"classic";
 const activeChapters=mode==="quick"?chapters.slice(0,2):mode==="classic"?chapters.slice(0,3):chapters;
 const [chapter,setChapter]=useState(0);const [role,setRole]=useState<"A"|"B">("A");const [revealed,setRevealed]=useState<string[]>([]);const [answer,setAnswer]=useState<number|null>(null);const [checked,setChecked]=useState(false);const [solved,setSolved]=useState<number[]>([]);const [notes,setNotes]=useState("");
 const c=activeChapters[Math.min(chapter,activeChapters.length-1)];const isSolved=solved.includes(chapter);
 const reveal=(v:string)=>setRevealed(x=>x.includes(v)?x:[...x,v]);
 const clues=c.clues.map((body,i)=>({id:chapter+"-"+i,body,owner:(i===0?"A":"B") as "A"|"B"}));
 return <main className="min-h-screen bg-[#08111b] text-[#f5eee5]"><header className="flex items-center justify-between border-b border-white/10 px-6 py-4"><a href="/world" className="font-serif text-xl">Ⅱ The Two of Us</a><span className="text-[9px] tracking-[.25em] text-amber-100/60">CO-OP PUZZLE · {difficulty.toUpperCase()} · {mode.toUpperCase()}</span></header><div className="mx-auto max-w-[1450px] px-5 py-8"><p className="text-[9px] tracking-[.3em] text-amber-100/65">A NEW STORY, BUILT AROUND TWO PERSPECTIVES</p><h1 className="mt-2 font-serif text-5xl md:text-7xl">The Observatory <i className="text-amber-100">Protocol.</i></h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/50">A cooperative logic mystery. Inspect the room, reveal different evidence as Player A and Player B, compare notes and solve the system one chapter at a time.</p><div className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_.85fr]"><div className="overflow-hidden rounded-3xl border border-white/10"><div className="h-[320px]"><Canvas dpr={[.75,1.2]} shadows camera={{position:[8,7,9],fov:45}} gl={{antialias:true,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.08}}><Room chapter={chapter}/></Canvas></div><div className="flex flex-wrap gap-2 border-t border-white/10 bg-white/[.025] p-3">{activeChapters.map((v,i)=><button key={v.title} onClick={()=>{if(i<=Math.max(0,...solved)+1){setChapter(i);setAnswer(null);setChecked(false)}}} className={`rounded-full border px-3 py-2 text-[10px] ${chapter===i?"border-amber-100/50 bg-amber-100/10 text-amber-100":"border-white/10 text-white/45"}`}>{i+1}. {v.title}</button>)}</div></div><section className="rounded-3xl border border-white/10 bg-white/[.035] p-5"><p className="text-[9px] tracking-[.2em] text-amber-100/60">CHAPTER {chapter+1} / {activeChapters.length}</p><h2 className="mt-2 font-serif text-3xl">{c.title}</h2><p className="mt-3 text-xs leading-6 text-white/55">{c.story}</p><div className="mt-5 flex gap-2"><button onClick={()=>setRole("A")} className={`rounded-lg px-3 py-2 text-[10px] ${role==="A"?"bg-amber-100 text-slate-950":"bg-white/5 text-white/50"}`}>PLAYER A</button><button onClick={()=>setRole("B")} className={`rounded-lg px-3 py-2 text-[10px] ${role==="B"?"bg-amber-100 text-slate-950":"bg-white/5 text-white/50"}`}>PLAYER B</button></div><div className="mt-3 space-y-2">{clues.filter(x=>x.owner===role).map(x=><button key={x.id} onClick={()=>reveal(x.id)} className="w-full rounded-xl border border-white/10 bg-black/15 p-3 text-left text-xs text-white/70">{revealed.includes(x.id)?x.body:"＋ Examine your private evidence"}</button>)}</div><p className="mt-5 text-xs font-medium text-white/80">{c.question}</p><div className="mt-3 space-y-2">{c.answers.map((v,i)=><button key={v} onClick={()=>{setAnswer(i);setChecked(false)}} className={`w-full rounded-xl border p-3 text-left text-xs ${answer===i?"border-amber-100/50 bg-amber-100/10 text-amber-50":"border-white/10 text-white/60"}`}>{String.fromCharCode(65+i)} · {v}</button>)}</div><div className="mt-4 flex gap-2"><button disabled={answer===null} onClick={()=>{setChecked(true);if(answer===c.correct)setSolved(v=>v.includes(chapter)?v:[...v,chapter])}} className="rounded-full bg-[#e9c3a0] px-4 py-3 text-[10px] font-bold text-[#211810] disabled:opacity-30">Check deduction</button>{isSolved&&chapter<activeChapters.length-1&&<button onClick={()=>{setChapter(v=>v+1);setAnswer(null);setChecked(false)}} className="rounded-full border border-white/20 px-4 py-3 text-[10px]">Next chapter →</button>}</div>{checked&&<p className="mt-3 rounded-xl bg-white/[.04] p-3 text-xs leading-5 text-white/65">{answer===c.correct?"Correct. "+c.reason:difficulty==="expert"?"Not quite. Compare both players’ evidence and try another deduction.":"Not quite. "+c.reason}</p>}</section></div><section className="mt-4 rounded-2xl border border-white/10 bg-white/[.025] p-4"><label className="text-[9px] tracking-widest text-white/40">SHARED THEORY BOARD · COMPARE YOUR CLUES</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Write your combined theory here…" className="mt-2 min-h-24 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-white/25"/><p className="mt-2 text-[9px] text-white/30">Prototype status: chapter and evidence selections are currently local to this browser. Real cross-device shared clue state still needs to be wired to the room session.</p></section></div></main>;
}


export default function PuzzlePage(){return <Suspense fallback={<div className="min-h-screen bg-[#08111b]"/>}><PuzzleInner/></Suspense>}
