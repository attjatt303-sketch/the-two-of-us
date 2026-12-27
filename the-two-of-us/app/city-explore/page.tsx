"use client";

import "../../lib/polyfills/progress-event";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Sparkles, Stars, Text, useAnimations, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useSearchParams } from "next/navigation";
import { createClient } from "../../utils/supabase/client";
import { useRoomMultiplayer } from "../../hooks/useRoomMultiplayer";
import { useWorldPerformance } from "../../hooks/useWorldPerformance";

const places=[
 {id:"love",name:"Love Island",x:-42,z:-42,c:"#ef9bb8",href:"/district?district=romance"},
 {id:"bollywood",name:"Bollywood Boulevard",x:0,z:-58,c:"#e8b35d",href:"/district?district=bollywood"},
 {id:"heroes",name:"Hero Academy",x:48,z:-42,c:"#78bfff",href:"/district?district=marvel"},
 {id:"knowledge",name:"Knowledge Quarter",x:58,z:0,c:"#83d5ac",href:"/district?district=knowledge"},
 {id:"cinema",name:"Cinema City",x:48,z:46,c:"#bba0fa",href:"/district?district=movies"},
 {id:"velvet",name:"Velvet Lounge",x:0,z:60,c:"#e88fbe",href:"/district?district=spicy"},
 {id:"home",name:"Our Dream Home",x:-42,z:48,c:"#d7bb8c",href:"/dream-home"},
 {id:"mystery",name:"Mystery District",x:-60,z:0,c:"#d2bd91",href:"/district?district=mystery"},
 {id:"arcade",name:"Arcade Central",x:-48,z:42,c:"#77d0df",href:"/district?district=competitive"},
 {id:"couplequiz",name:"Couple Lab",x:-58,z:-38,c:"#eeadc3",href:"/couples-quiz"}
];
const male="https://models.codelove.in/models/male-adult-01.glb",female="https://models.codelove.in/models/female-adult-01.glb";
const cityAssets=[
 {url:"https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/comercial/loja_esquina.glb",position:[-25,0,-24] as [number,number,number],scale:4.5,rotation:0},
 {url:"https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/residencial/predio_alto.glb",position:[25,0,-24] as [number,number,number],scale:4,rotation:0},
 {url:"https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/publicos/hospital.glb",position:[25,0,24] as [number,number,number],scale:4,rotation:Math.PI/2},
 {url:"https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/parques/parque.glb",position:[-25,0,24] as [number,number,number],scale:4,rotation:0},
 {url:"https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/mobiliario/poste_luz.glb",position:[-12,0,-12] as [number,number,number],scale:3,rotation:0},
 {url:"https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/mobiliario/semaforo.glb",position:[12,0,12] as [number,number,number],scale:3,rotation:0}
];
function CityAsset({url,position,scale,rotation}:{url:string;position:[number,number,number];scale:number;rotation:number}){const {scene}=useGLTF(url);const model=useMemo(()=>cloneSkinned(scene),[scene]);return <primitive object={model} position={position} scale={scale} rotation={[0,rotation,0]}/>;}

function Avatar({body,moving,running=false}:{body:"man"|"woman";moving:boolean;running?:boolean}){
 const isFemale=body==="woman";
 const {scene}=useGLTF(isFemale?female:male);
 const idleAsset=useGLTF(isFemale?"https://models.codelove.in/animations/f_idle_neutral_01.glb":"https://models.codelove.in/animations/m_idle_neutral_01.glb");
 const walkAsset=useGLTF(isFemale?"https://models.codelove.in/animations/f_walk_neutral_01.glb":"https://models.codelove.in/animations/m_walk_neutral_01.glb");
 const runAsset=useGLTF(isFemale?"https://models.codelove.in/animations/f_run_neutral_01.glb":"https://models.codelove.in/animations/m_run_neutral_01.glb");
 const rig=useMemo(()=>cloneSkinned(scene),[scene]);
 const clips=useMemo(()=>{const idle=idleAsset.animations[0]?.clone(),walk=walkAsset.animations[0]?.clone(),run=runAsset.animations[0]?.clone();if(idle)idle.name="Idle";if(walk)walk.name="Walk";if(run)run.name="Run";return [idle,walk,run].filter((clip):clip is THREE.AnimationClip=>Boolean(clip));},[idleAsset.animations,walkAsset.animations,runAsset.animations]);
 const {actions}=useAnimations(clips,rig);
 const idle=clips.find(clip=>clip.name==="Idle"),walk=clips.find(clip=>clip.name==="Walk"),run=clips.find(clip=>clip.name==="Run");
 const chosen=running?(run??walk):(moving?(walk??run):idle);
 const action=chosen?actions[chosen.name]:undefined;
 const previous=useRef<THREE.AnimationAction|null>(null);
 useEffect(()=>{
  const old=previous.current;
  if(old&&old!==action)old.fadeOut(.2);
  if(action){action.reset();action.enabled=true;action.setEffectiveWeight(1);action.setEffectiveTimeScale(1);action.setLoop(THREE.LoopRepeat,Infinity);action.clampWhenFinished=false;action.fadeIn(.2).play();previous.current=action;}
  else previous.current=null;
  return()=>{if(action)action.fadeOut(.12);};
 },[action]);
 return <primitive object={rig} scale={1.15}/>;
}

function CityBuilding({b,i}:{b:{x:number;z:number;w:number;h:number;d:number;color:string};i:number}) {
 const floors=Math.max(2,Math.floor(b.h/3)),cols=Math.max(2,Math.floor(b.w/2));
 const accent=["#dca45f","#cb7180","#5b9b91","#8c83b8"][i%4];
 return <group position={[b.x,0,b.z]}>
  <mesh position={[0,b.h/2,0]} castShadow receiveShadow><boxGeometry args={[b.w,b.h,b.d]}/><meshStandardMaterial color={b.color} roughness={.72} metalness={.08}/></mesh>
  <mesh position={[0,b.h+.16,0]} castShadow><boxGeometry args={[b.w+.5,.32,b.d+.5]}/><meshStandardMaterial color={["#202e3b","#4a4144","#344b48","#3c4657"][i%4]} roughness={.8}/></mesh>
  {Array.from({length:floors*cols},(_,n)=>{const row=Math.floor(n/cols),col=n%cols,x=-b.w/2+.9+col*(b.w-1.8)/Math.max(1,cols-1),y=1.65+row*2.8,lit=(n+i)%6===0;return <group key={n}>
   <mesh position={[x,y,b.d/2+.035]}><boxGeometry args={[.82,1.38,.08]}/><meshStandardMaterial color="#14232e" roughness={.35}/></mesh>
   <mesh position={[x,y,b.d/2+.085]}><boxGeometry args={[.62,1.12,.035]}/><meshStandardMaterial color={lit?"#f1c77f":"#78a9ba"} emissive={lit?"#e9ad60":"#315d70"} emissiveIntensity={lit?.28:.1}/></mesh>
   {row>0&&<mesh position={[x,y-.76,b.d/2+.13]}><boxGeometry args={[.92,.08,.28]}/><meshStandardMaterial color="#59636b" metalness={.25}/></mesh>}
  </group>;})}
  {Array.from({length:Math.max(2,Math.floor(b.d/3))},(_,n)=>{const z=-b.d/2+.9+n*(b.d-1.8)/Math.max(1,Math.floor(b.d/3)-1);return <mesh key={"side"+n} position={[b.w/2+.035,2.1,z]}><boxGeometry args={[.06,1.25,.72]}/><meshStandardMaterial color="#83a9b5" emissive="#315d70" emissiveIntensity={.12}/></mesh>;})}
  {i%3===0?<group position={[0,b.h+.55,0]}><mesh><boxGeometry args={[b.w*.42,.8,b.d*.42]}/><meshStandardMaterial color="#1e2932"/></mesh><mesh position={[0,.48,0]}><cylinderGeometry args={[.38,.38,.85,12]}/><meshStandardMaterial color="#71818a" metalness={.35}/></mesh></group>:i%3===1?<mesh position={[0,b.h+.45,0]}><coneGeometry args={[Math.max(b.w,b.d)*.48,1.1,4]}/><meshStandardMaterial color="#303d49"/></mesh>:<mesh position={[0,b.h+.35,0]}><boxGeometry args={[b.w*.7,.45,b.d*.7]}/><meshStandardMaterial color="#263b42"/></mesh>}
  {i%4===0&&<group position={[0,1.2,b.d/2+.14]}><mesh><boxGeometry args={[b.w*.78,.52,.18]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={.22}/></mesh><Text position={[0,.02,.11]} fontSize={.24} color="#fff6e9" anchorX="center">OPEN</Text></group>}
 </group>;
}
function CivicPlaza(){
 return <group position={[0,-.03,0]}>
  <mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[14,64]}/><meshStandardMaterial color="#b6aa94" roughness={.92}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.025,0]}><ringGeometry args={[10.5,11.2,64]}/><meshStandardMaterial color="#6c817d" roughness={.9}/></mesh>
  <mesh position={[0,.32,0]}><cylinderGeometry args={[3.1,3.6,.55,32]}/><meshStandardMaterial color="#637d80" roughness={.35} metalness={.25}/></mesh>
  <mesh position={[0,.62,0]}><cylinderGeometry args={[2.45,2.7,.12,32]}/><meshStandardMaterial color="#9ac4c4" transparent opacity={.82} roughness={.18}/></mesh>
  <mesh position={[0,1.12,0]}><cylinderGeometry args={[.2,.32,.9,12]}/><meshStandardMaterial color="#d9c49b" metalness={.4}/></mesh>
  <mesh position={[0,1.62,0]}><sphereGeometry args={[.32,16,12]}/><meshStandardMaterial color="#b7e8e4" emissive="#5aa9ad" emissiveIntensity={.65}/></mesh>
  {Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return <group key={i} position={[Math.cos(a)*8.3,0,Math.sin(a)*8.3]} rotation={[0,-a,0]}>
   <mesh position={[0,.38,0]}><boxGeometry args={[2.2,.14,.55]}/><meshStandardMaterial color="#514b45"/></mesh>
   <mesh position={[0,.68,-.2]}><boxGeometry args={[2.2,.55,.12]}/><meshStandardMaterial color="#66594d"/></mesh>
  </group>;})}
  {Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return <group key={"planter"+i} position={[Math.cos(a)*12.2,0,Math.sin(a)*12.2]}><mesh position={[0,.22,0]}><cylinderGeometry args={[.7,.82,.44,8]}/><meshStandardMaterial color="#6d6256"/></mesh><mesh position={[0,1.15,0]}><icosahedronGeometry args={[.9,1]}/><meshStandardMaterial color="#47785a" roughness={1}/></mesh></group>;})}
 </group>;
}
function CityDistrict({p}:{p:(typeof places)[number]}){
 const type=places.findIndex(x=>x.id===p.id)%5;
 return <group position={[p.x,0,p.z]}>
  <mesh position={[0,.12,0]}><boxGeometry args={[15,.24,13]}/><meshStandardMaterial color="#4c5a5c" roughness={.9}/></mesh>
  <mesh position={[0,2.5,0]}><boxGeometry args={[10,5,8]}/><meshStandardMaterial color={["#c8b39a","#8b9c9a","#b1a2a0","#a4a6b4","#c5a36e"][type]} roughness={.8}/></mesh>
  {type===0?<><mesh position={[0,5.4,0]}><coneGeometry args={[6,2,4]}/><meshStandardMaterial color="#755b52"/></mesh><mesh position={[0,1.5,4.08]}><boxGeometry args={[3,2.8,.12]}/><meshStandardMaterial color="#263744"/></mesh></>:type===1?<><mesh position={[0,5.8,0]}><boxGeometry args={[7,.9,6]}/><meshStandardMaterial color="#2c333d"/></mesh><mesh position={[0,3.2,4.08]}><boxGeometry args={[6,.55,.16]}/><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={.6}/></mesh></>:type===2?<><mesh position={[0,5.2,0]}><cylinderGeometry args={[3.7,4.6,1.3,12]}/><meshStandardMaterial color="#334b61"/></mesh><mesh position={[0,3,4.08]}><boxGeometry args={[5,2,.14]}/><meshStandardMaterial color="#1b2837"/></mesh></>:type===3?<><mesh position={[0,5.4,0]}><boxGeometry args={[7,1,6]}/><meshStandardMaterial color="#314d48"/></mesh><mesh position={[0,2,4.1]}><boxGeometry args={[6,2,.16]}/><meshStandardMaterial color="#b6d4bd" emissive="#426d56" emissiveIntensity={.2}/></mesh></>:<><mesh position={[0,5.3,0]}><torusGeometry args={[3.3,.3,10,32]}/><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={1.1}/></mesh><mesh position={[0,2.1,4.1]}><boxGeometry args={[6,2.8,.16]}/><meshStandardMaterial color="#202c3b"/></mesh></>}
  <mesh position={[0,1.8,4.18]}><boxGeometry args={[1.35,2.9,.08]}/><meshStandardMaterial color="#182b35"/></mesh>
  <Text position={[0,7.5,0]} fontSize={1.35} color="#fff8ee" outlineWidth={.055} outlineColor="#111923" anchorX="center">{p.name}</Text>
  <mesh position={[0,.2,7.3]}><boxGeometry args={[3.8,.38,.8]}/><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={.3}/></mesh>
 </group>;
}
function CityTraffic({index}:{index:number}){
 const ref=useRef<THREE.Group>(null),direction=index%2===0?1:-1,lane=index%2===0?-2.1:2.1,z=(Math.floor(index/2)-2)*18+lane;
 useFrame(({clock})=>{if(ref.current){const phase=(clock.elapsedTime*.12*direction+index*.137)%1,t=(phase+1)%1;ref.current.position.set(-112+t*224,0,z);ref.current.rotation.y=direction>0?Math.PI/2:-Math.PI/2;}});
 return <group ref={ref}>
  <mesh position={[0,.62,0]} castShadow><boxGeometry args={[1.15,.82,2.4]}/><meshStandardMaterial color={["#bd755e","#668a9a","#d2b16e","#687d6c"][index%4]} metalness={.25} roughness={.38}/></mesh>
  <mesh position={[0,1.12,0]}><boxGeometry args={[1.02,.48,1.12]}/><meshStandardMaterial color="#243a48" metalness={.45} roughness={.18}/></mesh>
  {[-.38,.38].map(x=><mesh key={x} position={[x,.25,1.19]}><boxGeometry args={[.3,.24,.08]}/><meshStandardMaterial color="#ffe0a5" emissive="#ffc86c" emissiveIntensity={1.5}/></mesh>)}
  {[-.58,.58].map(x=>[-.78,.78].map(z0=><mesh key={x+":"+z0} position={[x,.27,z0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.23,.23,.13,12]}/><meshStandardMaterial color="#17212b"/></mesh>))}
 </group>;
}
function CityNPC({index,origin,shirt,skin,hair,scale=1}:{index:number;origin:[number,number,number];shirt:string;skin:string;hair:string;scale?:number}) {
 const root=useRef<THREE.Group>(null),ll=useRef<THREE.Group>(null),rr=useRef<THREE.Group>(null),la=useRef<THREE.Group>(null),ra=useRef<THREE.Group>(null);
 useFrame(({clock},dt)=>{if(!root.current)return;const t=clock.elapsedTime*.55+index*1.7,r=2.5+(index%4)*.55;root.current.position.x=THREE.MathUtils.damp(root.current.position.x,origin[0]+Math.sin(t*.45)*r,2,dt);root.current.position.z=THREE.MathUtils.damp(root.current.position.z,origin[2]+Math.cos(t*.45)*r,2,dt);root.current.rotation.y=Math.atan2(Math.cos(t*.45),-Math.sin(t*.45));const s=Math.sin(t*2.8)*.34;if(ll.current)ll.current.rotation.x=s;if(rr.current)rr.current.rotation.x=-s;if(la.current)la.current.rotation.x=-s*.65;if(ra.current)ra.current.rotation.x=s*.65;});
 return <group ref={root} position={origin} scale={scale}>
  <mesh position={[0,.82,0]} castShadow><capsuleGeometry args={[.26,.68,4,8]}/><meshStandardMaterial color={shirt}/></mesh>
  <mesh position={[0,1.45,0]}><sphereGeometry args={[.22,12,10]}/><meshStandardMaterial color={skin}/></mesh>
  <mesh position={[0,1.57,-.02]}><sphereGeometry args={[.225,10,8,0,Math.PI*2,0,Math.PI*.48]}/><meshStandardMaterial color={hair}/></mesh>
  <group ref={la} position={[-.3,1.02,0]}><mesh position={[0,-.23,0]}><capsuleGeometry args={[.08,.4,3,6]}/><meshStandardMaterial color={shirt}/></mesh></group>
  <group ref={ra} position={[.3,1.02,0]}><mesh position={[0,-.23,0]}><capsuleGeometry args={[.08,.4,3,6]}/><meshStandardMaterial color={shirt}/></mesh></group>
  <group ref={ll} position={[-.12,.45,0]}><mesh position={[0,-.2,0]}><capsuleGeometry args={[.1,.42,3,6]}/><meshStandardMaterial color="#303642"/></mesh></group>
  <group ref={rr} position={[.12,.45,0]}><mesh position={[0,-.2,0]}><capsuleGeometry args={[.1,.42,3,6]}/><meshStandardMaterial color="#303642"/></mesh></group>
 </group>;
}
function AmbientCrowd() {
 const people=useMemo(()=>{const shirts=["#c76f55","#497c91","#d0a34e","#7d6ca6","#4f886e","#c47d9c","#6d7783","#b7a78e"],skins=["#e7b995","#c9906e","#a96e4e","#71452f","#d9a27e"],hair=["#241c1a","#4c3328","#b98b55","#252a32"];return Array.from({length:24},(_,i)=>{const a=i*2.399,r=13+(i%5)*5;let x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%4===0){x=Math.round(x/18)*18+(x>0?-5:5);z=Math.round(z/18)*18+(z>0?-5:5);}return {p:[x,0,z] as [number,number,number],shirt:shirts[i%shirts.length],skin:skins[i%skins.length],hair:hair[i%hair.length],scale:.86+(i%4)*.07};});},[]);
 return <>{people.map((p,i)=><CityNPC key={i} index={i} origin={p.p} shirt={p.shirt} skin={p.skin} hair={p.hair} scale={p.scale}/>)}</>;
}

function StreetLamp({x,z}:{x:number;z:number}){return <group position={[x,0,z]}><mesh position={[0,2.45,0]}><cylinderGeometry args={[.07,.11,4.9,7]}/><meshStandardMaterial color="#26313b" metalness={.5}/></mesh><mesh position={[.42,4.85,0]} rotation={[0,0,-.3]}><boxGeometry args={[1,.08,.08]}/><meshStandardMaterial color="#26313b"/></mesh><mesh position={[.82,4.7,0]}><sphereGeometry args={[.17,10,10]}/><meshStandardMaterial color="#ffe0a2" emissive="#ffc56f" emissiveIntensity={2}/></mesh><pointLight position={[.82,4.6,0]} color="#ffd49a" intensity={.35} distance={7}/></group>;}
function CityTree({x,z}:{x:number;z:number}){return <group position={[x,0,z]}><mesh position={[0,1.1,0]}><cylinderGeometry args={[.2,.32,2.2,7]}/><meshStandardMaterial color="#594332"/></mesh><mesh position={[0,2.7,0]}><icosahedronGeometry args={[1.35,1]}/><meshStandardMaterial color="#35664f" roughness={1}/></mesh><mesh position={[.48,3.15,.08]}><icosahedronGeometry args={[.78,1]}/><meshStandardMaterial color="#47785a" roughness={1}/></mesh></group>;}
function CityWorld({room,userId,slot,body,onNear,onEnter}:{room:string|null;userId:string|null;slot:number|null;body:"man"|"woman";onNear:(p:string|null)=>void;onEnter:(id:string)=>void}){
 const keys=useRef<Record<string,boolean>>({}),pos=useRef(new THREE.Vector3(slot===1?-3:slot===2?3:0,0,8)),yaw=useRef(0),avatar=useRef<THREE.Group>(null),remote=useRef<THREE.Group>(null),movingRef=useRef(false),runningRef=useRef(false);const [moving,setMoving]=useState(false),[running,setRunning]=useState(false);const nearRef=useRef<string|null>(null);const {camera}=useThree();const {remotePlayer,connected,sendPosition}=useRoomMultiplayer(room,userId,slot);
 const blocks=useMemo(()=>{const a:{x:number;z:number;w:number;h:number;d:number;color:string}[]=[];for(let x=-6;x<=5;x++)for(let z=-6;z<=5;z++){const px=x*18+9,pz=z*18+9;if(Math.abs(px)<9||Math.abs(pz)<9)continue;if(places.some(p=>Math.hypot(px-p.x,pz-p.z)<14))continue;const h=7+Math.abs((x*19+z*31)*7)%24;a.push({x:px,z:pz,w:7+(Math.abs(x+z)%3)*2,h,d:7+(Math.abs(x-z)%3)*2,color:["#263a4b","#35404b","#3d3b49","#304746"][Math.abs(x*7+z*3)%4]});}return a;},[]);
 useEffect(()=>{const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="e"&&nearRef.current)onEnter(nearRef.current);},up=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false;};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 useFrame((_,dt)=>{const d=Math.min(dt,.04),v=new THREE.Vector3();if(keys.current.a||keys.current.arrowleft)yaw.current+=d*2.2;if(keys.current.d||keys.current.arrowright)yaw.current-=d*2.2;const forward=new THREE.Vector3(Math.sin(yaw.current),0,Math.cos(yaw.current));if(keys.current.w||keys.current.arrowup)v.add(forward);if(keys.current.s||keys.current.arrowdown)v.sub(forward);if(v.lengthSq()>1)v.normalize();const speed=keys.current.shift?4.5:2.2;pos.current.addScaledVector(v,speed*d);pos.current.x=THREE.MathUtils.clamp(pos.current.x,-108,108);pos.current.z=THREE.MathUtils.clamp(pos.current.z,-108,108);const movingNow=v.lengthSq()>.01;if(movingNow!==movingRef.current){movingRef.current=movingNow;setMoving(movingNow);}const runningNow=movingNow&&Boolean(keys.current.shift);if(runningNow!==runningRef.current){runningRef.current=runningNow;setRunning(runningNow);}if(avatar.current){avatar.current.position.copy(pos.current);avatar.current.rotation.y=yaw.current;}const near=places.find(p=>Math.hypot(pos.current.x-p.x,pos.current.z-p.z)<9)?.id??null;if(near!==nearRef.current){nearRef.current=near;onNear(near);}sendPosition([pos.current.x,0,pos.current.z],yaw.current,movingNow,body);camera.position.lerp(new THREE.Vector3(pos.current.x-Math.sin(yaw.current)*9,6,pos.current.z-Math.cos(yaw.current)*9),1-Math.exp(-d*3));camera.lookAt(pos.current.x,1.5,pos.current.z);if(remote.current&&remotePlayer){remote.current.position.lerp(new THREE.Vector3(...remotePlayer.position),1-Math.exp(-d*8));remote.current.rotation.y=remotePlayer.rotation;}});
 return <><color attach="background" args={["#91aab5"]}/><fog attach="fog" args={["#91aab5",105,225]}/><ambientLight intensity={.8}/><hemisphereLight args={["#d9e8f2","#1c2b26",1.1]}/><directionalLight position={[-45,80,30]} intensity={2.2} castShadow/><Stars radius={220} depth={70} count={1000} fade/><Sparkles count={120} scale={[200,16,200]} color="#e9c9a0"/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.5,0]}><planeGeometry args={[240,240]}/><meshStandardMaterial color="#244238"/></mesh>
 {Array.from({length:13},(_,i)=><group key={"x"+i}><mesh position={[-108+i*18,-.22,0]}><boxGeometry args={[8,.1,230]}/><meshStandardMaterial color="#202a32"/></mesh>{Array.from({length:22},(_,j)=><mesh key={j} position={[-108+i*18,-.14,-105+j*10]}><boxGeometry args={[.12,.02,4]}/><meshBasicMaterial color="#d8c99e" transparent opacity={.45}/></mesh>)}</group>)}
 {Array.from({length:13},(_,i)=><mesh key={"z"+i} position={[0,-.22,-108+i*18]}><boxGeometry args={[230,.1,8]}/><meshStandardMaterial color="#202a32"/></mesh>)}
 {blocks.map((b,i)=><CityBuilding key={i} b={b} i={i}/>)}
 {Array.from({length:10},(_,i)=><CityTraffic key={"traffic"+i} index={i}/>)}
 {Array.from({length:12},(_,i)=><StreetLamp key={"lamp"+i} x={-90+i*16.3} z={i%2?9:-9}/>)}{Array.from({length:18},(_,i)=><CityTree key={"tree"+i} x={-92+(i%6)*36} z={i<6?-92:i<12?0:92}/>)}{places.map(p=><CityDistrict key={p.id} p={p}/>)}
 <AmbientCrowd/><group ref={avatar}><Avatar body={body} moving={moving} running={running}/><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.72,.94,40]}/><meshBasicMaterial color="#62e6f1" toneMapped={false}/></mesh><Text position={[0,3.35,0]} fontSize={.34} color="#c8fbff" outlineWidth={.04} outlineColor="#08212a">YOU</Text></group>{remotePlayer&&<group ref={remote}><Avatar body={remotePlayer.character} moving={remotePlayer.moving}/><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.72,.94,40]}/><meshBasicMaterial color="#f3c56e"/></mesh><Text position={[0,3.35,0]} fontSize={.32} color="#ffe2a2" outlineWidth={.04} outlineColor="#2a1d0b">PARTNER</Text></group>}<ContactShadows position={[0,-.48,0]} scale={180} blur={3} opacity={.28}/>
 </>;
}
function CityExploreInner(){const params=useSearchParams(),room=params.get("room");const graphics=useWorldPerformance();const [player,setPlayer]=useState<{id:string|null;slot:number|null;body:"man"|"woman"}|null>(null),[error,setError]=useState(""),[near,setNear]=useState<string|null>(null);useEffect(()=>{let alive=true;async function load(){const s=createClient(),{data:{user}}=await s.auth.getUser();if(!room){if(alive)setPlayer({id:null,slot:null,body:"man"});return;}if(!user){setError("Sign in through the lobby first, then create or join a room.");return;}const {data,error}=await s.from("room_players").select("user_id,character_slot,character_choice").eq("room_id",room).eq("user_id",user.id).maybeSingle();if(error||!data){setError("This account is not a member of this room.");return;}if(alive)setPlayer({id:user.id,slot:data.character_slot,body:data.character_choice==="woman"?"woman":"man"});}void load();return()=>{alive=false;};},[room]);const selected=places.find(p=>p.id===near);const enter=()=>{if(!selected)return;if(selected.id==="home"||selected.id==="couplequiz"){location.href=selected.href+"?room="+room;return;}location.href=selected.href+"&room="+room;};if(error)return <main className="grid min-h-screen place-items-center bg-[#081421] text-white"><div className="text-center"><p>{error}</p><a href="/play" className="mt-4 inline-block text-rose-200">Return to lobby</a></div></main>;if(!player)return <main className="grid min-h-screen place-items-center bg-[#081421] text-white">Loading city…</main>;return <main className="relative h-[100svh] overflow-hidden bg-[#081421] text-white"><header className="absolute inset-x-0 top-0 z-10 flex justify-between p-5 pointer-events-none"><div><a href={"/city?room="+room} className="pointer-events-auto text-[9px] tracking-widest text-white/55">← CITY MAP</a><h1 className="mt-2 font-serif text-3xl">City Explorer</h1><p className="text-xs text-white/45">A living city for two. Explore, meet people and find your next story.</p></div><div className="pointer-events-auto flex flex-col items-end gap-2"><span className="rounded-full border border-white/15 bg-black/45 px-3 py-2 text-[9px]">{player.body.toUpperCase()} · {player.slot?`PLAYER ${player.slot}`:"SOLO EXPLORATION"}</span><button onClick={()=>graphics.setAutomatic(!graphics.automatic)} className="rounded-full border border-white/15 bg-black/45 px-3 py-2 text-[8px] tracking-widest">{graphics.fps||"--"} FPS · {graphics.quality.toUpperCase()} · {graphics.automatic?"AUTO":"MANUAL"}</button></div></header><div className="absolute bottom-5 left-5 z-10 rounded-xl border border-white/10 bg-black/65 p-4 text-[10px] leading-5"><b className="text-cyan-100">YOUR CHARACTER · CYAN MARKER</b><br/>WASD / ARROWS · WALK<br/>SHIFT · RUN · A/D · TURN<br/>{selected?"NEARBY: "+selected.name+" · PRESS E TO ENTER":"EXPLORE THE CITY"}</div><div className="absolute bottom-5 right-5 z-10 flex gap-2"><a href={"/road-trip?room="+room} className="rounded-full bg-[#e9c3a0] px-5 py-3 text-[9px] font-bold tracking-widest text-[#201710]">ROAD TRIP ↗</a><button onClick={enter} disabled={!selected} className="rounded-full border border-white/20 bg-black/60 px-5 py-3 text-[9px] tracking-widest disabled:opacity-30">ENTER DISTRICT</button></div><Canvas shadows={graphics.shadows} dpr={graphics.dpr} camera={{position:[0,7,18],fov:55}}><Suspense fallback={null}><CityWorld room={room!} userId={player.id} slot={player.slot} body={player.body} onNear={setNear} onEnter={id=>{const p=places.find(x=>x.id===id);if(!p)return;if(id==="home"||id==="couplequiz")location.href=p.href+"?room="+room;else location.href=p.href+"&room="+room;}}/></Suspense></Canvas></main>}
export default function CityExplorePage(){return <Suspense fallback={<div className="min-h-screen bg-[#081421]"/>}><CityExploreInner/></Suspense>}
