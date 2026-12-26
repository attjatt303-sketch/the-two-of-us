"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Physics, RigidBody, CapsuleCollider, CuboidCollider, type RapierRigidBody } from "@react-three/rapier";
import { ContactShadows, Environment, Float, PerspectiveCamera, Sparkles, Stars, Text, useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "../../utils/supabase/client";
import { useRoomMultiplayer } from "../../hooks/useRoomMultiplayer";
import { useWorldPerformance } from "../../hooks/useWorldPerformance";

type Body = "man" | "woman";
const models = { man: "https://models.codelove.in/models/male-adult-01.glb", woman: "https://models.codelove.in/models/female-adult-01.glb" };
const places = [
 {id:"romance",name:"Love Island",tag:"COASTAL ESCAPE",line:"Sunset dates & shared adventures",color:"#f0a9bb",x:-17,z:-8,mark:"♡"},
 {id:"bollywood",name:"Bollywood Boulevard",tag:"FILM & MUSIC",line:"Lights, camera, memories",color:"#e7b66e",x:0,z:-20,mark:"♫"},
 {id:"marvel",name:"Hero Academy",tag:"TEAM TRIALS",line:"Train, compete, conquer",color:"#91c8ef",x:17,z:-8,mark:"✧"},
 {id:"knowledge",name:"Knowledge Quarter",tag:"DISCOVERY",line:"Explore everything together",color:"#9dd8b9",x:19,z:8,mark:"⌘"},
 {id:"movies",name:"Cinema City",tag:"MOVIE NIGHTS",line:"Stories worth sharing",color:"#bba4ef",x:9,z:20,mark:"▶"},
 {id:"spicy",name:"Velvet Lounge",tag:"DATE NIGHT",line:"Your private after-hours space",color:"#e5a2ca",x:-9,z:20,mark:"✦"},
 {id:"mystery",name:"Mystery District",tag:"CO-OP STORIES",line:"Every clue brings you closer",color:"#d7c49d",x:-19,z:8,mark:"⌕"},
 {id:"competitive",name:"Arcade Central",tag:"PLAY TOGETHER",line:"Friendly rivalry starts here",color:"#8ed4dd",x:-10,z:-19,mark:"✣"},
 {id:"home",name:"Our Dream Home",tag:"YOUR PLACE",line:"Build a life, one room at a time",color:"#d9bd91",x:-20,z:-17,mark:"⌂"},
 {id:"couplequiz",name:"Couple Lab",tag:"GET TO KNOW US",line:"Little discoveries, big smiles",color:"#edb0c8",x:20,z:18,mark:"∞"}
] as const;
const animationUrls = {
 man: { idle:"https://models.codelove.in/animations/m_idle_neutral_01.glb", walk:"https://models.codelove.in/animations/m_walk_neutral_01.glb", run:"https://models.codelove.in/animations/m_run_neutral_01.glb" },
 woman: { idle:"https://models.codelove.in/animations/f_idle_neutral_01.glb", walk:"https://models.codelove.in/animations/f_walk_neutral_01.glb", run:"https://models.codelove.in/animations/f_run_neutral_01.glb" }
};
function Avatar({body,moving=false,running=false,rotation=0}:{body:Body;moving?:boolean;running?:boolean;rotation?:number}) {
 const {scene}=useGLTF(models[body]);
 const idle=useGLTF(animationUrls[body].idle), walk=useGLTF(animationUrls[body].walk), run=useGLTF(animationUrls[body].run);
 const rig=useMemo(()=>cloneSkinned(scene),[scene]);
 const clips=useMemo(()=>{const source=[idle.animations[0],walk.animations[0],run.animations[0]];return source.flatMap((clip,index)=>clip?[{clip,index}]:[]).map(({clip,index})=>{const copy=clip.clone();copy.name=["idle","walk","run"][index];return copy;});},[idle.animations,walk.animations,run.animations]);
 const {actions}=useAnimations(clips,rig);
 const active=running?"run":moving?"walk":"idle";
 useEffect(()=>{
   const action=actions[active];
   if(!action)return;
   Object.values(actions).forEach((candidate)=>{if(candidate&&candidate!==action)candidate.fadeOut(.12);});
   action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(.14).play();
   return()=>{action.fadeOut(.1);};
 },[actions,active]);
 return <group rotation={[0,rotation,0]}><primitive object={rig} position={[0,-.92,0]} scale={.58}/></group>;
}
useGLTF.preload(models.man);useGLTF.preload(models.woman);

function Tree({p,s=1,v=0}:{p:[number,number,number];s?:number;v?:number}) {
 const colors=["#28594b","#356b58","#477b62","#244d45"];
 return <group position={p} scale={s}><mesh position={[0,1.4,0]} castShadow><cylinderGeometry args={[.15,.23,2.8,10]}/><meshStandardMaterial color="#695044"/></mesh>{[[0,2.9,0,1.2],[.68,2.65,.1,.7],[-.65,2.72,-.12,.73],[.08,3.65,0,.67]].map((a,i)=><mesh key={i} position={[a[0],a[1],a[2]]} scale={a[3]} castShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color={colors[(v+i)%4]} roughness={.95}/></mesh>)}</group>;
}
function DistrictBuilding({p}:{p:typeof places[number]}) {
 const yaw=Math.atan2(-p.x,-p.z);
 const styles=[0,1,2,3,4];
 const style=places.findIndex(v=>v.id===p.id);
 const wall=["#e7d8c0","#d7c7b0","#b8c9c4","#d8b7a9","#c8c5d8","#d7c7a0","#b9c8d2","#d8c2b1","#c2c8b5","#d9b9c8"][style];
 const roof=["#344f53","#7c493d","#425e70","#8c6746","#4b485e","#496b61","#6c4d60","#43515b","#78583d","#4c625a"][style];
 return <group position={[p.x,0,p.z]} rotation={[0,yaw,0]}>
  <mesh position={[0,.18,0]} receiveShadow><boxGeometry args={[8.8,.36,7.6]}/><meshStandardMaterial color="#a99882" roughness={.85}/></mesh>
  <mesh position={[0,.38,0]}><boxGeometry args={[8.25,.12,7.05]}/><meshStandardMaterial color="#d7c7a9" roughness={.8}/></mesh>
  <mesh position={[0,2.25,0]} castShadow receiveShadow><boxGeometry args={[7.5,3.8,6.3]}/><meshStandardMaterial color={wall} roughness={.82}/></mesh>
  {style===0||style===5?<mesh position={[0,4.5,0]} castShadow><coneGeometry args={[5.2,2.2,4]}/><meshStandardMaterial color={roof} roughness={.72}/></mesh>:style===1||style===6?<mesh position={[0,4.55,0]} castShadow><coneGeometry args={[5.1,2.35,4]}/><meshStandardMaterial color={roof} roughness={.7}/></mesh>:style===2||style===7?<mesh position={[0,4.35,0]} castShadow><boxGeometry args={[8.1,.5,6.9]}/><meshStandardMaterial color={roof} roughness={.65}/></mesh>:style===3||style===8?<mesh position={[0,4.45,0]} castShadow><coneGeometry args={[5.3,2.1,6]}/><meshStandardMaterial color={roof} roughness={.7}/></mesh>:<mesh position={[0,4.25,0]} castShadow><boxGeometry args={[8,.4,6.8]}/><meshStandardMaterial color={roof} roughness={.65}/></mesh>}
  <mesh position={[0,1.45,3.17]}><boxGeometry args={[1.55,2.5,.18]}/><meshStandardMaterial color="#34444a" roughness={.5}/></mesh>
  <mesh position={[0,1.45,3.28]}><boxGeometry args={[1.2,2.15,.08]}/><meshStandardMaterial color="#9c8065" roughness={.7}/></mesh>
  {[-2.35,2.35].map((x,i)=><group key={i} position={[x,2.45,3.22]}><mesh><boxGeometry args={[1.35,1.55,.14]}/><meshStandardMaterial color="#344f58" metalness={.35} roughness={.25}/></mesh><mesh position={[0,0,.09]}><boxGeometry args={[1.1,1.3,.025]}/><meshStandardMaterial color="#8bb5b5" emissive="#315d62" emissiveIntensity={.22}/></mesh><mesh position={[0,0,0]}><boxGeometry args={[.08,1.7,.2]}/><meshStandardMaterial color="#e4d4b8"/></mesh><mesh position={[0,0,0]}><boxGeometry args={[1.5,.08,.2]}/><meshStandardMaterial color="#e4d4b8"/></mesh></group>)}
  {[-3.2,3.2].map(x=><group key={x} position={[x,1.8,3.5]}><mesh><cylinderGeometry args={[.13,.16,3.4,12]}/><meshStandardMaterial color="#e4d4b8" roughness={.55}/></mesh><mesh position={[0,1.8,0]}><cylinderGeometry args={[.3,.3,.18,12]}/><meshStandardMaterial color="#d5bd94"/></mesh></group>)}
  <mesh position={[0,4.0,3.26]}><boxGeometry args={[6.7,.92,.28]}/><meshStandardMaterial color="#172c35" metalness={.25} roughness={.4}/></mesh>
  <mesh position={[0,4.48,3.42]}><boxGeometry args={[6.75,.055,.3]}/><meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={.8}/></mesh>
  <Text position={[0,4.08,3.42]} fontSize={.32} maxWidth={6.2} textAlign="center" color="#f7eee1" anchorX="center" anchorY="middle" outlineWidth={.012} outlineColor="#14252d">{p.name.toUpperCase()}</Text>
  <Text position={[0,3.72,3.42]} fontSize={.11} letterSpacing={.16} color={p.color} anchorX="center">{p.tag}</Text>
  <mesh position={[0,2.95,3.22]}><boxGeometry args={[7.7,.12,.22]}/><meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={.35}/></mesh>
  {style===0&&<><mesh position={[0,3.95,3.8]}><boxGeometry args={[6.2,.16,1.5]}/><meshStandardMaterial color="#d8b58d"/></mesh>{[-2.7,2.7].map(x=><mesh key={x} position={[x,3.1,3.65]}><cylinderGeometry args={[.1,.13,1.9,10]}/><meshStandardMaterial color="#e8d7b8"/></mesh>)}</>}
  {style===1&&<><mesh position={[0,4.75,3.2]}><boxGeometry args={[5.9,.18,.55]}/><meshStandardMaterial color="#c7a2a0" emissive="#7c493d" emissiveIntensity={.25}/></mesh>{[-2.6,-1.3,0,1.3,2.6].map(x=><mesh key={x} position={[x,4.95,3.52]}><sphereGeometry args={[.09,10,8]}/><meshStandardMaterial color="#ffcf83" emissive="#ffb44e" emissiveIntensity={1.5}/></mesh>)}</>}
  {style===2&&<><mesh position={[0,3.55,3.2]}><boxGeometry args={[6.9,.18,.28]}/><meshStandardMaterial color="#9dbac9"/></mesh>{[-2.7,0,2.7].map(x=><mesh key={x} position={[x,2.55,3.23]}><boxGeometry args={[.12,2.1,.2]}/><meshStandardMaterial color="#d8e0dd"/></mesh>)}</>}
  {style===3&&<><mesh position={[0,4.85,0]}><boxGeometry args={[7.6,.25,6.5]}/><meshStandardMaterial color="#8c6746"/></mesh>{[-2.7,2.7].map(x=><mesh key={x} position={[x,3.25,3.22]}><boxGeometry args={[.22,2.7,.22]}/><meshStandardMaterial color="#8c6746"/></mesh>)}</>}
  {style===4&&<><mesh position={[0,3.7,3.45]}><boxGeometry args={[6.5,.28,.7]}/><meshStandardMaterial color="#5b4d75"/></mesh><mesh position={[0,3.95,3.65]}><boxGeometry args={[5.9,.06,.1]}/><meshStandardMaterial color="#d8c8ff" emissive="#b9a2ee" emissiveIntensity={1.2}/></mesh></>}
  {style===5&&<><mesh position={[0,3.1,3.5]}><boxGeometry args={[7.1,.2,1.2]}/><meshStandardMaterial color="#496b61"/></mesh>{[-2.4,-1.2,0,1.2,2.4].map(x=><mesh key={x} position={[x,3.4,3.8]}><boxGeometry args={[.07,.65,.07]}/><meshStandardMaterial color="#f1dfc1"/></mesh>)}</>}
  {style===6&&<><mesh position={[0,3.2,3.3]}><boxGeometry args={[7.1,.12,.35]}/><meshStandardMaterial color="#6c4d60"/></mesh><mesh position={[0,4.95,0]}><boxGeometry args={[8.2,.16,7]}/><meshStandardMaterial color="#b78f9e"/></mesh></>}
  {style===7&&<><mesh position={[0,3.4,3.5]}><boxGeometry args={[6.8,.16,.9]}/><meshStandardMaterial color="#43515b"/></mesh>{[-2.7,2.7].map(x=><mesh key={x} position={[x,3.7,3.9]}><boxGeometry args={[.1,.7,.1]}/><meshStandardMaterial color="#d7e4e5"/></mesh>)}</>}
  {style===8&&<><mesh position={[0,4.95,0]}><coneGeometry args={[5.6,1.3,4]}/><meshStandardMaterial color="#78583d"/></mesh><mesh position={[0,3.15,3.35]}><boxGeometry args={[6.4,.12,.6]}/><meshStandardMaterial color="#caa87d"/></mesh></>}
  {style===9&&<><mesh position={[0,3.6,3.35]}><boxGeometry args={[7.2,.16,.8]}/><meshStandardMaterial color="#b97d9b"/></mesh>{[-2.8,2.8].map(x=><mesh key={x} position={[x,3.95,3.6]}><sphereGeometry args={[.18,12,10]}/><meshStandardMaterial color="#ffe1ee" emissive="#e8a5c4" emissiveIntensity={.8}/></mesh>)}</>}
  <mesh position={[0,.38,4.9]}><boxGeometry args={[5.2,.12,.55]}/><meshStandardMaterial color="#c5b28f"/></mesh>
  <pointLight position={[0,3.4,4.2]} color={p.color} intensity={1.5} distance={12}/>
  <mesh position={[0,.4,4.4]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[1.1,32]}/><meshBasicMaterial color={p.color} transparent opacity={.2}/></mesh>
 </group>;
}
function RoadNetwork(){
 const spokes=places.map((p)=>{const length=Math.hypot(p.x,p.z)-7.5,angle=Math.atan2(p.x,p.z);return {length,angle,x:p.x*.5,z:p.z*.5};});
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.485,0]}><ringGeometry args={[12.2,15.3,128]}/><meshStandardMaterial color="#26333a" roughness={.92}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.478,0]}><ringGeometry args={[12.05,12.25,128]}/><meshStandardMaterial color="#e3d2ad"/></mesh>
  {Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;return <mesh key={i} position={[Math.cos(a)*13.75,-.455,Math.sin(a)*13.75]} rotation={[-Math.PI/2,0,-a]}><planeGeometry args={[.12,1.05]}/><meshStandardMaterial color="#d8c9a9"/></mesh>;})
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.477,0]}><ringGeometry args={[15.25,15.45,128]}/><meshStandardMaterial color="#e3d2ad"/></mesh>
  {spokes.map((road,i)=><group key={i} position={[road.x,-.49,road.z]} rotation={[0,road.angle,0]}>
    <mesh><boxGeometry args={[5.8,.035,road.length]}/><meshStandardMaterial color="#303b43" roughness={.95}/></mesh>
    <mesh position={[-2.65,.025,0]}><boxGeometry args={[.12,.025,road.length]}/><meshStandardMaterial color="#d8c9a9"/></mesh>
    <mesh position={[2.65,.025,0]}><boxGeometry args={[.12,.025,road.length]}/><meshStandardMaterial color="#d8c9a9"/></mesh>
    {Array.from({length:Math.max(2,Math.floor(road.length/3))},(_,j)=><mesh key={j} position={[0,.03,-road.length/2+j*3+1]}><boxGeometry args={[.12,.025,1.25]}/><meshStandardMaterial color="#d6c7a7"/></mesh>)}
    <mesh position={[-3.45,.02,0]}><boxGeometry args={[1,.06,road.length]}/><meshStandardMaterial color="#b9ad91"/></mesh>
    <mesh position={[3.45,.02,0]}><boxGeometry args={[1,.06,road.length]}/><meshStandardMaterial color="#b9ad91"/></mesh>
  </group>)}
 </group>;
}
function TrafficCar({index}:{index:number}){
 const root=useRef<THREE.Group>(null),wheels=useRef<THREE.Group[]>([]);
 const colors=["#b64f4f","#d4a94f","#4e8492","#d8d4c8","#5c687e","#4f8065"];
 const radius=index%2===0?13.7:14.65,speed=(index%2===0?0.17:-0.13)*(index%3===0?1.25:1);
 useFrame(({clock})=>{if(!root.current)return;const a=clock.elapsedTime*speed+index*Math.PI/3;root.current.position.set(Math.cos(a)*radius,.02,Math.sin(a)*radius);root.current.rotation.y=-a+Math.PI/2;wheels.current.forEach(w=>{if(w)w.rotation.x=clock.elapsedTime*3;});});
 return <group ref={root}>
  <mesh position={[0,.55,0]} castShadow><boxGeometry args={[1.25,.62,2.35]}/><meshStandardMaterial color={colors[index%colors.length]} metalness={.18} roughness={.48}/></mesh>
  <mesh position={[0,1.02,-.12]} castShadow><boxGeometry args={[1.08,.55,1.15]}/><meshStandardMaterial color="#8fb0b5" metalness={.55} roughness={.2}/></mesh>
  <mesh position={[0,.35,1.13]}><boxGeometry args={[.95,.16,.04]}/><meshStandardMaterial color="#f6d9a0" emissive="#e9b96f" emissiveIntensity={1.2}/></mesh>
  <mesh position={[0,.35,-1.13]}><boxGeometry args={[.95,.16,.04]}/><meshStandardMaterial color="#a83f3f" emissive="#7a2020" emissiveIntensity={.8}/></mesh>
  {[-.58,.58].flatMap(x=>[-.72,.72].map(z=><group key={x+"-"+z} ref={el=>{if(el)wheels.current.push(el);}} position={[x,.28,z]}><mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.25,.25,.13,12]}/><meshStandardMaterial color="#161c20" roughness={.9}/></mesh></group>))}
  <pointLight position={[0,.5,1.45]} color="#ffe2b0" intensity={.35} distance={4}/>
 </group>;
}
function Traffic(){return <group>{Array.from({length:6},(_,i)=><TrafficCar key={i} index={i}/> )}</group>;}
function Pedestrian({index}:{index:number}){
 const root=useRef<THREE.Group>(null),leftLeg=useRef<THREE.Group>(null),rightLeg=useRef<THREE.Group>(null),leftArm=useRef<THREE.Group>(null),rightArm=useRef<THREE.Group>(null);
 const palette=["#b86e5d","#547c91","#c29b57","#758c70","#9677a4","#d08b9d"];
 const radius=10.75+(index%4)*.28,phase=index*2.17,speed=.12+(index%3)*.025;
 useFrame(({clock})=>{const t=clock.elapsedTime*speed+phase,a=t; if(root.current){root.current.position.set(Math.cos(a)*radius,.0,Math.sin(a)*radius);root.current.rotation.y=-a+Math.PI/2;}const swing=Math.sin(clock.elapsedTime*4+phase)*.48;if(leftLeg.current)leftLeg.current.rotation.x=swing;if(rightLeg.current)rightLeg.current.rotation.x=-swing;if(leftArm.current)leftArm.current.rotation.x=-swing*.65;if(rightArm.current)rightArm.current.rotation.x=swing*.65;});
 return <group ref={root}>
  <mesh position={[0,1.42,0]} castShadow><capsuleGeometry args={[.27,.65,4,8]}/><meshStandardMaterial color={palette[index%palette.length]} roughness={.85}/></mesh>
  <mesh position={[0,2.02,0]} castShadow><sphereGeometry args={[.23,12,10]}/><meshStandardMaterial color="#b98366" roughness={.9}/></mesh>
  <mesh position={[0,2.18,-.025]}><sphereGeometry args={[.235,12,8,0,Math.PI*2,0,Math.PI*.48]}/><meshStandardMaterial color={["#28242a","#3b2923","#4b332b"][index%3]}/></mesh>
  <group ref={leftArm} position={[-.34,1.72,0]}><mesh position={[0,-.28,0]}><capsuleGeometry args={[.09,.42,3,7]}/><meshStandardMaterial color={palette[index%palette.length]}/></mesh></group>
  <group ref={rightArm} position={[.34,1.72,0]}><mesh position={[0,-.28,0]}><capsuleGeometry args={[.09,.42,3,7]}/><meshStandardMaterial color={palette[index%palette.length]}/></mesh></group>
  <group ref={leftLeg} position={[-.15,1.05,0]}><mesh position={[0,-.34,0]}><capsuleGeometry args={[.11,.52,3,7]}/><meshStandardMaterial color="#35404a"/></mesh></group>
  <group ref={rightLeg} position={[.15,1.05,0]}><mesh position={[0,-.34,0]}><capsuleGeometry args={[.11,.52,3,7]}/><meshStandardMaterial color="#35404a"/></mesh></group>
 </group>;
}
function AmbientLife(){return <group><Traffic/>{Array.from({length:12},(_,i)=><Pedestrian key={i} index={i}/>)}</group>;}
function PlazaScene({room,userId,slot,body,onEnter,onNear}:{room:string;userId:string;slot:number;body:Body;onEnter:(id:string)=>void;onNear:(id:string|null)=>void}) {
 const rb=useRef<RapierRigidBody>(null),avatar=useRef<THREE.Group>(null),remote=useRef<THREE.Group>(null),keys=useRef<Record<string,boolean>>({}),yaw=useRef(0),near=useRef<string|null>(null);
 const {camera,gl}=useThree(),{remotePlayer,sendPosition}=useRoomMultiplayer(room,userId,slot);
 const [moving,setMoving]=useState(false),[running,setRunning]=useState(false);
 useEffect(()=>{const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(e.key.toLowerCase()))e.preventDefault();};const up=(e:KeyboardEvent)=>keys.current[e.key.toLowerCase()]=false;const blur=()=>keys.current={};window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",blur);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",blur);};},[]);
 useEffect(()=>{let x=0;const el=gl.domElement;const down=(e:PointerEvent)=>x=e.clientX;const move=(e:PointerEvent)=>{if(e.buttons===1||e.buttons===2){yaw.current-=(e.clientX-x)*.005;x=e.clientX;}};const menu=(e:MouseEvent)=>e.preventDefault();el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);el.addEventListener("contextmenu",menu);return()=>{el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);el.removeEventListener("contextmenu",menu);};},[gl]);
 useFrame((_,dt)=>{if(!rb.current)return;const d=Math.min(dt,.04);let x=0,z=0;if(keys.current.a||keys.current.arrowleft)x--;if(keys.current.d||keys.current.arrowright)x++;if(keys.current.w||keys.current.arrowup)z++;if(keys.current.s||keys.current.arrowdown)z--;if(keys.current.q)yaw.current+=d;if(keys.current.r)yaw.current-=d;const f=new THREE.Vector3(Math.sin(yaw.current),0,Math.cos(yaw.current)),r=new THREE.Vector3(f.z,0,-f.x),v=f.multiplyScalar(z).add(r.multiplyScalar(x));if(v.lengthSq()>1)v.normalize();const walk=v.lengthSq()>.01,run=walk&&!!keys.current.shift;setMoving(m=>m===walk?m:walk);setRunning(m=>m===run?m:run);const vel=rb.current.linvel(),speed=run?6:3.8;rb.current.setLinvel({x:THREE.MathUtils.damp(vel.x,v.x*speed,11,d),y:vel.y,z:THREE.MathUtils.damp(vel.z,v.z*speed,11,d)},true);const p=rb.current.translation();const found=places.find(g=>Math.hypot(p.x-g.x,p.z-g.z)<7.8)?.id??null;if(found!==near.current){near.current=found;onNear(found);}if(keys.current.e){keys.current.e=false;if(found)onEnter(found);}if(avatar.current&&walk)avatar.current.rotation.y=Math.atan2(v.x,v.z);sendPosition([p.x,p.y,p.z],avatar.current?.rotation.y??0,walk,body);camera.position.lerp(new THREE.Vector3(p.x-Math.sin(yaw.current)*8,p.y+5,p.z-Math.cos(yaw.current)*8),1-Math.exp(-d*3.2));camera.lookAt(p.x,p.y+1.1,p.z);if(remote.current&&remotePlayer){remote.current.position.lerp(new THREE.Vector3(...remotePlayer.position),1-Math.exp(-d*9));remote.current.rotation.y=remotePlayer.rotation;}});
 const trees=useMemo(()=>Array.from({length:36},(_,i)=>{const a=i*2.399,r=29+(i%5)*2.4;return {p:[Math.cos(a)*r,0,Math.sin(a)*r] as [number,number,number],s:.8+(i%4)*.12,v:i%4};}),[]);
 return <>
  <color attach="background" args={["#a3c0b5"]}/><fog attach="fog" args={["#a3c0b5",58,118]}/>
  <hemisphereLight args={["#edf3e9","#314c42",1.5]}/><ambientLight intensity={.38}/><directionalLight position={[-24,32,14]} intensity={2.1} castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42}/>
  <Environment preset="sunset"/><Stars radius={140} depth={55} count={800} factor={2} fade/>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.62,0]} receiveShadow><planeGeometry args={[180,180]}/><meshStandardMaterial color="#456f61" roughness={.96}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.56,0]}><circleGeometry args={[27,96]}/><meshStandardMaterial color="#c9b99f"/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.52,0]}><circleGeometry args={[23,96]}/><meshStandardMaterial color="#6e9b88"/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.49,0]}><circleGeometry args={[9.8,96]}/><meshStandardMaterial color="#315c57" roughness={.24} metalness={.14}/></mesh>
  <mesh position={[0,.2,0]}><cylinderGeometry args={[2.6,3,.45,64]}/><meshStandardMaterial color="#c8a77c" metalness={.2}/></mesh>
  <Float speed={.7} floatIntensity={.2}><mesh position={[0,2.6,0]}><octahedronGeometry args={[.7,1]}/><meshStandardMaterial color="#f4d8a6" emissive="#c18d50" emissiveIntensity={1}/></mesh></Float><pointLight position={[0,3,0]} color="#f2d5a6" intensity={7} distance={22}/>
  {trees.map((t,i)=><Tree key={i} {...t}/>)}
  {Array.from({length:8},(_,i)=><group key={i} position={[Math.cos(i*Math.PI/4)*25.5,0,Math.sin(i*Math.PI/4)*25.5]}><mesh position={[0,.14,0]}><cylinderGeometry args={[2.2,2.35,.28,32]}/><meshStandardMaterial color="#294b40"/></mesh>{Array.from({length:5},(_,j)=><mesh key={j} position={[Math.cos(j*1.25)*1.3,.5,Math.sin(j*1.25)*1.3]}><sphereGeometry args={[.16,10,8]}/><meshStandardMaterial color={["#e6a9bb","#e8c98f","#b9a8e8"][j%3]} emissive="#604052" emissiveIntensity={.2}/></mesh>)}</group>)}
  {Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return <group key={i} position={[Math.cos(a)*13.5,0,Math.sin(a)*13.5]}><mesh position={[0,2.2,0]}><cylinderGeometry args={[.06,.09,4.4,10]}/><meshStandardMaterial color="#293a3b" metalness={.7}/></mesh><mesh position={[0,4.45,0]}><sphereGeometry args={[.23,16,12]}/><meshStandardMaterial color="#ffe3b5" emissive="#ffcb88" emissiveIntensity={2}/></mesh><pointLight position={[0,4.2,0]} color="#ffd7a0" intensity={1} distance={7}/></group>;})}
  <RoadNetwork/>\n  {places.map(p=><DistrictBuilding key={p.id} p={p}/>)}\n  <AmbientLife/>
  <Physics gravity={[0,-9.81,0]}><RigidBody type="fixed" colliders={false}><CuboidCollider args={[90,.25,90]} position={[0,-.82,0]}/></RigidBody><RigidBody ref={rb} position={[slot===1?-1.2:1.2,.9,5]} colliders={false} enabledRotations={[false,false,false]} linearDamping={2.3}><CapsuleCollider args={[.62,.28]}/><group ref={avatar}><Avatar body={body} moving={moving} running={running}/></group></RigidBody></Physics>
  {remotePlayer&&<group ref={remote} position={remotePlayer.position}><Avatar body={remotePlayer.character} moving={remotePlayer.moving} rotation={remotePlayer.rotation}/></group>}
  <ContactShadows position={[0,-.52,0]} opacity={.3} scale={42} blur={2.6}/><Sparkles count={75} scale={[52,8,52]} position={[0,2,0]} size={1.5} speed={.15} color="#fff0d5"/>
  <PerspectiveCamera makeDefault position={[0,6,14]} fov={54}/>
 </>;
}
function Inner(){
 const performance=useWorldPerformance(),params=useSearchParams(),room=params.get("room");
 const [player,setPlayer]=useState<{id:string;slot:number;body:Body}|null>(null),[error,setError]=useState(""),[near,setNear]=useState<string|null>(null),[menu,setMenu]=useState(false),[map,setMap]=useState(false);
 useEffect(()=>{let alive=true;async function load(){if(!room){setError("Create or join a private room first.");return;}const s=createClient(),{data:{user}}=await s.auth.getUser();if(!user){setError("Sign in through the lobby first.");return;}const {data,error}=await s.from("room_players").select("user_id,character_slot,character_choice").eq("room_id",room).eq("user_id",user.id).maybeSingle();if(error||!data){setError("This account is not a member of this room.");return;}if(alive)setPlayer({id:user.id,slot:data.character_slot,body:data.character_choice==="woman"?"woman":"man"});}void load();return()=>{alive=false;};},[room]);
 const enter=(id:string)=>{if(id==="home"){location.href="/dream-home?room="+room;return;}if(id==="couplequiz"){location.href="/couples-quiz?room="+room;return;}location.href="/district?room="+room+"&district="+id;};
 if(error)return <main className="grid min-h-screen place-items-center bg-[#07151b] text-white"><div className="max-w-md px-6 text-center"><h1 className="font-serif text-3xl">The Plaza is waiting.</h1><p className="mt-3 text-sm text-white/55">{error}</p><a className="mt-6 inline-flex rounded-full border border-white/20 px-5 py-2 text-xs tracking-widest text-rose-100" href="/play">RETURN TO LOBBY</a></div></main>;
 if(!player)return <main className="grid min-h-screen place-items-center bg-[#07151b] text-white"><div className="text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border border-white/15 border-t-rose-200"/><p className="mt-4 text-xs tracking-[.25em] text-white/50">PREPARING YOUR WORLD</p></div></main>;
 const active=places.find(p=>p.id===near);
 return <main className="relative h-[100svh] overflow-hidden bg-[#07151b] text-white">
  <Canvas shadows={performance.shadows} dpr={performance.dpr} camera={{position:[0,6,14],fov:54}} gl={{antialias:true,powerPreference:"high-performance"}}><Suspense fallback={null}><PlazaScene room={room!} userId={player.id} slot={player.slot} body={player.body} onEnter={enter} onNear={setNear}/></Suspense></Canvas>
  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06141b]/60 via-transparent to-[#06141b]/45"/>
  <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between px-6 py-5 md:px-10 md:py-7"><div><p className="text-[9px] font-semibold tracking-[.34em] text-rose-100/80">THE TWO OF US <span className="mx-2 text-white/25">/</span> SHARED WORLD</p><h1 className="mt-2 font-serif text-3xl md:text-4xl">The Plaza<span className="text-rose-200">.</span></h1><p className="mt-1 text-[11px] tracking-wide text-white/55">A little world, made for the two of you.</p></div><button onClick={()=>setMenu(v=>!v)} className="pointer-events-auto rounded-full border border-white/20 bg-[#0a1c23]/75 px-4 py-2.5 text-[10px] tracking-[.18em] backdrop-blur-xl hover:bg-white/10">{menu?"CLOSE":"WORLD MENU"} <span className="ml-2 text-rose-200">☰</span></button></header>
  <div className="absolute bottom-6 left-6 z-10 flex items-end gap-3 md:bottom-8 md:left-10"><div className="rounded-2xl border border-white/15 bg-[#091b22]/75 px-4 py-3 shadow-2xl backdrop-blur-xl"><p className="text-[8px] font-semibold tracking-[.22em] text-rose-100/70">MOVEMENT</p><p className="mt-1 text-[10px] text-white/80">W A S D <span className="mx-1 text-white/30">·</span> Move</p><p className="mt-1 text-[10px] text-white/55">SHIFT Run <span className="mx-1 text-white/30">·</span> E Interact</p></div>{active&&<div className="max-w-[min(360px,55vw)] rounded-2xl border border-rose-100/25 bg-[#101d27]/90 px-5 py-3 shadow-2xl backdrop-blur-xl"><p className="text-[8px] tracking-[.25em] text-rose-100/75">DESTINATION NEARBY</p><p className="mt-1 font-serif text-xl">{active.name}</p><p className="mt-1 text-[10px] text-white/55">Press E to step inside</p></div>}</div>
  <div className="absolute bottom-6 right-6 z-10 flex gap-2 md:bottom-8 md:right-10"><button onClick={()=>setMap(v=>!v)} className="rounded-full border border-white/20 bg-[#091b22]/80 px-4 py-3 text-[9px] tracking-[.18em] backdrop-blur-xl">{map?"HIDE DISTRICTS":"DISTRICTS"} <span className="ml-2 text-rose-200">✧</span></button><button onClick={()=>setMenu(v=>!v)} className="rounded-full border border-white/20 bg-[#091b22]/80 px-4 py-3 text-[9px] tracking-[.18em] backdrop-blur-xl">SETTINGS</button></div>
  {map&&<section className="absolute bottom-24 right-6 z-20 w-[min(340px,calc(100vw-48px))] rounded-3xl border border-white/15 bg-[#091b22]/95 p-5 shadow-2xl backdrop-blur-2xl md:right-10"><div className="flex items-center justify-between"><div><p className="text-[8px] tracking-[.25em] text-rose-100/70">EXPLORE TOGETHER</p><h2 className="mt-1 font-serif text-2xl">Choose a district</h2></div><button onClick={()=>setMap(false)} className="text-white/50">✕</button></div><div className="mt-4 grid grid-cols-2 gap-2">{places.map(p=><button key={p.id} onClick={()=>enter(p.id)} className="rounded-xl border border-white/10 bg-white/[.035] p-3 text-left hover:border-white/30"><span className="text-lg" style={{color:p.color}}>{p.mark}</span><span className="mt-2 block text-[10px] font-medium">{p.name}</span><span className="mt-1 block text-[8px] tracking-wider text-white/40">{p.tag}</span></button>)}</div></section>}
  {menu&&<section className="absolute right-6 top-24 z-20 w-[min(290px,calc(100vw-48px))] rounded-3xl border border-white/15 bg-[#091b22]/95 p-5 shadow-2xl backdrop-blur-2xl md:right-10"><div className="flex items-center justify-between"><div><p className="text-[8px] tracking-[.25em] text-rose-100/70">WORLD SETTINGS</p><h2 className="mt-1 font-serif text-2xl">Graphics</h2></div><span className="text-[10px] tabular-nums text-emerald-100">{performance.fps||"—"} FPS</span></div><div className="mt-4 grid grid-cols-3 gap-2">{(["low","balanced","high"] as const).map(level=><button key={level} onClick={()=>performance.setQuality(level)} className={"rounded-xl border px-2 py-2 text-[9px] capitalize "+(performance.quality===level?"border-rose-200/60 bg-rose-200/15 text-white":"border-white/10 text-white/55")}>{level}</button>)}</div><button onClick={()=>performance.setAutomatic(!performance.automatic)} className="mt-3 w-full rounded-xl border border-white/15 py-2.5 text-[9px] tracking-[.16em] text-white/70">{performance.automatic?"AUTO QUALITY · ON":"ENABLE AUTO QUALITY"}</button><p className="mt-4 text-[9px] leading-5 text-white/35">Quality adapts render resolution and shadows to keep the world responsive.</p></section>}
  <div className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 text-[8px] tracking-[.25em] text-white/35">A WORLD BUILT FOR TWO</div>
 </main>;
}
export default function ExplorePage(){return <Suspense fallback={<div className="min-h-screen bg-[#07151b]"/>}><Inner/></Suspense>;}
