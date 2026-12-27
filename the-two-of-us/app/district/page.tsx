"use client";
import {Canvas,useFrame,useThree} from "@react-three/fiber";
import {Physics,RigidBody,CapsuleCollider,CuboidCollider,type RapierRigidBody} from "@react-three/rapier";
import {ContactShadows,Float,Sparkles,Stars,Text,useGLTF,useAnimations} from "@react-three/drei";
import * as THREE from "three";
import {clone as cloneSkinned} from "three/examples/jsm/utils/SkeletonUtils.js";
import {Suspense,useEffect,useMemo,useRef,useState} from "react";
import {useSearchParams} from "next/navigation";
import {createClient} from "../../utils/supabase/client";
import {useRoomMultiplayer} from "../../hooks/useRoomMultiplayer";
import {getSurfaceMaps} from "../../lib/world/surface-materials";
type Body="man"|"woman";
const themes:Record<string,{name:string;color:string;accent:string;tag:string;action:string;kind:string}>={
romance:{name:"LOVE ISLAND",color:"#3c243d",accent:"#f4a7c1",tag:"A garden made for two",action:"Begin a love-language challenge",kind:"romance"},
bollywood:{name:"BOLLYWOOD BOULEVARD",color:"#49301c",accent:"#f2b957",tag:"Lights. Camera. Your story.",action:"Enter the dialogue & music challenge",kind:"bollywood"},
marvel:{name:"HERO ACADEMY",color:"#172d4a",accent:"#78c8ff",tag:"Choose your continuity. Know your canon.",action:"Enter the Marvel multiverse archive",kind:"marvel"},
knowledge:{name:"KNOWLEDGE QUARTER",color:"#173b37",accent:"#8bdcb6",tag:"Curiosity has no borders.",action:"Begin the world knowledge expedition",kind:"knowledge"},
movies:{name:"CINEMA CITY",color:"#30254b",accent:"#c7a8ff",tag:"Every frame hides a story.",action:"Enter the cinema detective challenge",kind:"movies"},
spicy:{name:"VELVET LOUNGE",color:"#48263d",accent:"#ed9bc9",tag:"A private, grown-up date-night space",action:"Open the Velvet conversation deck",kind:"spicy"},
mystery:{name:"MYSTERY DISTRICT",color:"#34302a",accent:"#d9c39a",tag:"Two minds. One new case.",action:"Enter The Observatory Protocol",kind:"mystery"},
competitive:{name:"ARCADE CENTRAL",color:"#173745",accent:"#80dbea",tag:"Friendly rivalry starts here.",action:"Enter the arcade challenge",kind:"competitive"}};
function Character({body,moving=false,running=false}:{body:Body;moving?:boolean;running?:boolean}){
 const female=body==="woman";
 const url=female?"https://models.codelove.in/models/female-adult-01.glb":"https://models.codelove.in/models/male-adult-01.glb";
 const idleUrl=female?"https://models.codelove.in/animations/f_idle_neutral_01.glb":"https://models.codelove.in/animations/m_idle_neutral_01.glb";
 const walkUrl=female?"https://models.codelove.in/animations/f_walk_neutral_01.glb":"https://models.codelove.in/animations/m_walk_neutral_01.glb";
 const runUrl=female?"https://models.codelove.in/animations/f_run_neutral_01.glb":"https://models.codelove.in/animations/m_run_neutral_01.glb";
 const {scene}=useGLTF(url),idleAsset=useGLTF(idleUrl),walkAsset=useGLTF(walkUrl),runAsset=useGLTF(runUrl);
 const rig=useMemo(()=>cloneSkinned(scene),[scene]);
 const clips=useMemo(()=>{const a=[idleAsset.animations[0]?.clone(),walkAsset.animations[0]?.clone(),runAsset.animations[0]?.clone()];a.forEach((clip,i)=>{if(clip)clip.name=["Idle","Walk","Run"][i];});return a.filter((clip):clip is THREE.AnimationClip=>Boolean(clip));},[idleAsset.animations,walkAsset.animations,runAsset.animations]);
 const {actions}=useAnimations(clips,rig);
 const name=running?"Run":moving?"Walk":"Idle";
 const action=actions[name]??actions[moving?"Walk":"Idle"]??Object.values(actions)[0];
 const previous=useRef<THREE.AnimationAction|null>(null);
 useEffect(()=>{
  const old=previous.current;
  if(action){if(old&&old!==action)old.crossFadeTo(action,.24,true);action.reset().setEffectiveWeight(1).setEffectiveTimeScale(running?1.08:1).setLoop(THREE.LoopRepeat,Infinity).fadeIn(.18).play();previous.current=action;}
  return()=>{if(action)action.fadeOut(.12);};
 },[action,running]);
 useEffect(()=>{rig.traverse((node)=>{const mesh=node as THREE.Mesh;if(!mesh.isMesh)return;mesh.castShadow=true;mesh.receiveShadow=true;const apply=(m:THREE.Material)=>{const mat=m as THREE.MeshStandardMaterial;if("roughness" in mat){mat.roughness=Math.max(.58,mat.roughness??.8);mat.metalness=Math.min(.12,mat.metalness??0);mat.needsUpdate=true;}};if(Array.isArray(mesh.material))mesh.material.forEach(apply);else apply(mesh.material);});},[rig]);
 return <group><primitive object={rig}/></group>;
}
function Landmark({kind,color}:{kind:string;color:string}){const mat=(c:string)=> <meshStandardMaterial color={c} roughness={.7}/>;return <group>
{kind==="romance"&&<><mesh position={[-5,1,-5]}><cylinderGeometry args={[2.1,2.4,.6,48]}/>{mat("#b9a7a0")}</mesh><mesh position={[-5,1.45,-5]}><cylinderGeometry args={[1.7,1.7,.3,48]}/>{mat("#83a9a0")}</mesh><mesh position={[5,2,-5]}><torusGeometry args={[2,.18,12,48]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4}/></mesh>{[-7,7].map(x=><group key={x} position={[x,0,-2]}><mesh position={[0,2,0]}><cylinderGeometry args={[.3,.45,4,10]}/>{mat("#684d43")}</mesh><mesh position={[0,4.5,0]}><sphereGeometry args={[2,16,16]}/>{mat("#315d4d")}</mesh></group>)}</>}
{kind==="bollywood"&&<><mesh position={[0,2,-7]}><boxGeometry args={[12,4,1]}/>{mat("#38251e")}</mesh><Text position={[0,2.2,-6.43]} fontSize={1.05} color={color} outlineWidth={.025} outlineColor="#160e0b">CINEMA</Text><mesh position={[0,.15,-3]}><boxGeometry args={[13,.25,9]}/>{mat("#7e2538")}</mesh>{[-5,5].map(x=><mesh key={x} position={[x,3,-5]}><boxGeometry args={[.25,6,.25]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.3}/></mesh>)}</>}
{kind==="marvel"&&<><mesh position={[0,4,-8]}><cylinderGeometry args={[2.5,3.5,8,6]}/>{mat("#33475b")}</mesh><mesh position={[0,8.1,-8]}><coneGeometry args={[2,2,6]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5}/></mesh>{[-7,7].map(x=><mesh key={x} position={[x,3,-5]}><boxGeometry args={[3,6,3]}/>{mat("#253c5b")}</mesh>)}</>}
{kind==="knowledge"&&<><mesh position={[0,2,-7]}><boxGeometry args={[12,4,3]}/>{mat("#765c42")}</mesh>{[-4,-2,0,2,4].map(x=><mesh key={x} position={[x,2,-5.35]}><boxGeometry args={[1.2,2.5,.1]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.6}/></mesh>)}<mesh position={[0,5,-7]}><coneGeometry args={[2,2,4]}/>{mat("#b99a6b")}</mesh></>}
{kind==="movies"&&<><mesh position={[0,3,-7]}><boxGeometry args={[13,6,2]}/>{mat("#211b2d")}</mesh><mesh position={[0,3,-5.9]}><boxGeometry args={[8,4,.12]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.8}/></mesh>{[-6,6].map(x=><mesh key={x} position={[x,3,-3]}><boxGeometry args={[.3,7,.3]}/><meshStandardMaterial color="#d7c1a4" emissive={color} emissiveIntensity={.7}/></mesh>)}</>}
{kind==="spicy"&&<><mesh position={[0,2,-7]}><boxGeometry args={[11,4,2]}/>{mat("#321a2b")}</mesh><Text position={[0,2.2,-5.9]} fontSize={.7} color={color}>VELVET</Text>{[-4,4].map(x=><mesh key={x} position={[x,2,-3]}><cylinderGeometry args={[.12,.12,4,12]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.7}/></mesh>)}</>}
{kind==="mystery"&&<><mesh position={[0,2,-8]}><boxGeometry args={[12,4,2]}/>{mat("#3d3931")}</mesh><Text position={[0,2.2,-6.9]} fontSize={.65} color={color}>PLATFORM 03</Text>{[-5,-2,2,5].map(x=><mesh key={x} position={[x,1,-3]}><boxGeometry args={[.15,2,.15]}/>{mat("#82745e")}</mesh>)}</>}
{kind==="competitive"&&<><mesh position={[0,2,-7]}><boxGeometry args={[12,4,2]}/>{mat("#183746")}</mesh>{[-4,0,4].map((x,i)=><mesh key={x} position={[x,2,-5.8]}><boxGeometry args={[2.2,2.2,.15]}/><meshStandardMaterial color={[color,"#ed8bd1","#e7bf6d"][i]} emissive={[color,"#ed8bd1","#e7bf6d"][i]} emissiveIntensity={1}/></mesh>)}</>}
</group>}


function DistrictDressing({kind,color}:{kind:string;color:string}){
 const pulse=useRef<THREE.Group>(null);
 useFrame(({clock})=>{if(pulse.current){const t=clock.elapsedTime;pulse.current.rotation.y=t*.12;pulse.current.scale.setScalar(1+Math.sin(t*1.8)*.018);}});
 const warm="#d6b47b",dark="#18232c",wood="#5b4035";
 return <group>
  {kind==="romance"&&<group>
   {[-6,6].map(x=><group key={x} position={[x,0,-1]}><mesh position={[0,2.3,0]}><cylinderGeometry args={[.16,.2,4.6,10]}/><meshStandardMaterial color={wood} roughness={.88}/></mesh><mesh position={[0,4.5,0]}><torusGeometry args={[1.35,.12,8,32]}/><meshStandardMaterial color={warm} metalness={.55} roughness={.35}/></mesh><mesh position={[0,3.7,0]}><torusGeometry args={[1.2,.055,6,32]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.8}/></mesh></group>)}
   {[-8,8].map(x=><group key={x} position={[x,0,3]}><mesh position={[0,.35,0]}><cylinderGeometry args={[1.1,1.2,.7,12]}/><meshStandardMaterial color="#b7a18c" roughness={.9}/></mesh><mesh position={[0,1.05,0]}><icosahedronGeometry args={[.8,1]}/><meshStandardMaterial color="#547b61" roughness={1}/></mesh>{[0,1,2,3].map(i=><mesh key={i} position={[Math.cos(i*Math.PI/2)*.5,1.35,Math.sin(i*Math.PI/2)*.5]}><sphereGeometry args={[.16,8,8]}/><meshStandardMaterial color={i%2?"#f4b3c7":"#f5d9a0"}/></mesh>)}</group>)}
  </group>}
  {kind==="bollywood"&&<group>
   <mesh position={[0,.18,-3]}><boxGeometry args={[16,.3,7]}/><meshStandardMaterial color="#5b2431" roughness={.7}/></mesh>
   {[-7,7].map(x=><group key={x} position={[x,0,-4]}><mesh position={[0,3.2,0]}><cylinderGeometry args={[.16,.22,6.4,10]}/><meshStandardMaterial color={warm} metalness={.65} roughness={.28}/></mesh><mesh position={[0,6.55,0]}><torusGeometry args={[.72,.09,8,32]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.8}/></mesh><mesh position={[0,5.9,0]}><sphereGeometry args={[.28,12,10]}/><meshStandardMaterial color="#fff1cb" emissive="#ffcf76" emissiveIntensity={2}/></mesh></group>)}
   <mesh position={[0,4,-8]}><boxGeometry args={[13,.18,.22]}/><meshStandardMaterial color={warm} metalness={.7}/></mesh>
  </group>}
  {kind==="marvel"&&<group>
   <mesh position={[0,.08,-4]}><cylinderGeometry args={[6,6.4,.2,8]}/><meshStandardMaterial color="#243d58" metalness={.65} roughness={.32}/></mesh>
   <mesh position={[0,.2,-4]}><torusGeometry args={[5.3,.08,8,64]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5}/></mesh>
   {Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return <group key={i} position={[Math.cos(a)*7,0,-4+Math.sin(a)*5]}><mesh position={[0,2,0]}><boxGeometry args={[.55,4,.55]}/><meshStandardMaterial color="#304b68" metalness={.6} roughness={.3}/></mesh><mesh position={[0,4.1,0]}><octahedronGeometry args={[.42,1]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2}/></mesh></group>;})}
  </group>}
  {kind==="knowledge"&&<group>
   {[-6,0,6].map(x=><group key={x} position={[x,0,-5]}><mesh position={[0,2,0]}><boxGeometry args={[2.4,4,.55]}/><meshStandardMaterial color={wood} roughness={.9}/></mesh>{Array.from({length:5},(_,i)=><mesh key={i} position={[0,.55+i*.67,.31]}><boxGeometry args={[1.9,.07,.05]}/><meshStandardMaterial color={i%2?color:warm} emissive={i%2?color:"#000000"} emissiveIntensity={.15}/></mesh>)}{Array.from({length:8},(_,i)=><mesh key={"book"+i} position={[-.82+(i%4)*.53, .9+Math.floor(i/4)*1.35,.18]}><boxGeometry args={[.36,.62,.24]}/><meshStandardMaterial color={["#6c8173","#8c5b4f","#b99b68","#536b87"][i%4]} roughness={.8}/></mesh>)}</group>)}
   <mesh position={[0,1.25,1]}><boxGeometry args={[5.2,.18,2]}/><meshStandardMaterial color={wood}/></mesh>
   {[-2,2].map(x=><mesh key={x} position={[x,.62,1]}><boxGeometry args={[.14,1.25,.14]}/><meshStandardMaterial color={warm} metalness={.35}/></mesh>)}
  </group>}
  {kind==="movies"&&<group>
   <mesh position={[0,3.2,-8]}><boxGeometry args={[12,7,.22]}/><meshStandardMaterial color="#171523" emissive="#35265d" emissiveIntensity={.25}/></mesh>
   {[-5,5].map(x=><group key={x} position={[x,3,-5]}><mesh><torusGeometry args={[1.1,.22,10,40]}/><meshStandardMaterial color={warm} metalness={.72} roughness={.25}/></mesh><mesh><cylinderGeometry args={[.38,.38,.25,20]}/><meshStandardMaterial color={dark} metalness={.45}/></mesh>{[0,1,2,3].map(i=><mesh key={i} position={[Math.cos(i*Math.PI/2)*.68,Math.sin(i*Math.PI/2)*.68,.05]}><sphereGeometry args={[.12,8,8]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.5}/></mesh>)}</group>)}
   {[-3,0,3].map(x=><mesh key={x} position={[x,.35,-2]}><boxGeometry args={[1.8,.7,1.1]}/><meshStandardMaterial color="#392d4a" roughness={.7}/></mesh>)}
  </group>}
  {kind==="spicy"&&<group>
   <mesh position={[0,.25,-2]}><boxGeometry args={[10,.45,4]}/><meshStandardMaterial color="#44243b" roughness={.92}/></mesh>
   <mesh position={[0,1.2,-3.6]}><boxGeometry args={[9,1.6,.35]}/><meshStandardMaterial color="#61324f" roughness={.9}/></mesh>
   {[-3.8,3.8].map(x=><group key={x} position={[x,0,-3]}><mesh position={[0,2.8,0]}><cylinderGeometry args={[.08,.12,5.6,8]}/><meshStandardMaterial color={warm} metalness={.6}/></mesh><mesh position={[0,5.65,0]}><sphereGeometry args={[.3,12,10]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2}/></mesh></group>)}
   {[-5,5].map(x=><mesh key={x} position={[x,.48,2]}><cylinderGeometry args={[.65,.72,.9,12]}/><meshStandardMaterial color="#4b3041" roughness={.7}/></mesh>)}
  </group>}
  {kind==="mystery"&&<group>
   <mesh position={[0,2.3,-7]}><boxGeometry args={[13,4.6,.25]}/><meshStandardMaterial color="#252a2d" roughness={.92}/></mesh>
   {Array.from({length:6},(_,i)=><group key={i} position={[-5+i*2,2.3,-6.8]}><mesh><boxGeometry args={[1.45,1.55,.08]}/><meshStandardMaterial color={i%2?"#a58d69":"#c0b49b"} roughness={.95}/></mesh><mesh position={[0,0,.06]}><boxGeometry args={[1.15,.035,.025]}/><meshStandardMaterial color="#624a3c"/></mesh><mesh position={[0,.3,.09]}><boxGeometry args={[.75,.035,.025]}/><meshStandardMaterial color="#624a3c"/></mesh></group>)}
   <mesh position={[0,.8,-1]}><boxGeometry args={[5,.12,2.1]}/><meshStandardMaterial color="#54463a" roughness={.9}/></mesh>
   {[-2,2].map(x=><mesh key={x} position={[x,.4,-1]}><boxGeometry args={[.12,.8,.12]}/><meshStandardMaterial color="#777065" metalness={.35}/></mesh>)}
  </group>}
  {kind==="competitive"&&<group>
   {[-4,0,4].map((x,i)=><group key={x} position={[x,0,-5]}><mesh position={[0,1.8,0]}><boxGeometry args={[2.4,3.6,1.15]}/><meshStandardMaterial color={dark} metalness={.55} roughness={.28}/></mesh><mesh position={[0,2.15,.6]}><boxGeometry args={[1.8,1.55,.08]}/><meshStandardMaterial color={[color,"#ed8bd1","#e7bf6d"][i]} emissive={[color,"#ed8bd1","#e7bf6d"][i]} emissiveIntensity={1.8}/></mesh><mesh position={[0,.65,.62]}><boxGeometry args={[1.2,.55,.08]}/><meshStandardMaterial color="#30404b" metalness={.5}/></mesh></group>)}
   <mesh position={[0,4.5,-8]}><boxGeometry args={[8,.18,.3]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4}/></mesh>
  </group>}
  <group ref={pulse} position={[0,0,-11]}>
   <mesh position={[0,.12,0]}><torusGeometry args={[2.5,.06,8,48]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2}/></mesh>
   <mesh position={[0,1.5,0]}><torusGeometry args={[1.8,.045,8,48]}/><meshStandardMaterial color={warm} metalness={.55} roughness={.3}/></mesh>
  </group>
 </group>;
}
function AnimatedPortal({color,onPlay}:{color:string;onPlay:()=>void}){
 const ring=useRef<THREE.Mesh>(null);
 useFrame(({clock})=>{if(ring.current){ring.current.rotation.z=clock.elapsedTime*.28;const s=1+Math.sin(clock.elapsedTime*2.2)*.045;ring.current.scale.setScalar(s);}});
 return <Float speed={1.1} floatIntensity={.18} rotationIntensity={.08}>
  <mesh ref={ring} position={[0,3,12]} onClick={onPlay} onPointerOver={()=>document.body.style.cursor="pointer"} onPointerOut={()=>document.body.style.cursor="auto"}>
   <torusGeometry args={[1.2,.12,14,48]}/>
   <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={2.2} metalness={.55} roughness={.18} clearcoat={1}/>
  </mesh>
 </Float>;
}
\nconst districtModels:Record<string,string>={
 romance:"/models/city-pbr/park.glb",
 bollywood:"/models/city-pbr/shopping-mall.glb",
 marvel:"/models/city-pbr/office-tower.glb",
 knowledge:"/models/city-pbr/library.glb",
 movies:"/models/city-pbr/restaurant.glb",
 spicy:"/models/city-pbr/hotel.glb",
 mystery:"/models/city-pbr/hospital.glb",
 competitive:"/models/city-pbr/office-tower.glb"
};
function DistrictModel({kind}:{kind:string}){
 const {scene}=useGLTF(districtModels[kind]??districtModels.romance);
 const model=useMemo(()=>cloneSkinned(scene),[scene]);
 return <group position={[14,0,-9]}><primitive object={model} scale={1.15} rotation={[0,-Math.PI/2,0]}/></group>;
}
function Scene({room,userId,slot,body,theme,onPlay,onNearChange}:{room:string;userId:string;slot:number;body:Body;theme:typeof themes[string];onPlay:()=>void;onNearChange:(value:boolean)=>void}){const rb=useRef<RapierRigidBody>(null),visual=useRef<THREE.Group>(null),remote=useRef<THREE.Group>(null),keys=useRef<Record<string,boolean>>({}),yaw=useRef(0);const {camera,gl}=useThree();const floorMaps=useMemo(()=>getSurfaceMaps(theme.kind==="romance"?"stone":theme.kind==="knowledge"?"wood":theme.kind==="bollywood"?"stone":"concrete"),[theme.kind]);const {remotePlayer,connected,sendPosition}=useRoomMultiplayer(room,userId,slot);const nearRef=useRef(false);const movingRef=useRef(false),runningRef=useRef(false);const [moving,setMoving]=useState(false),[running,setRunning]=useState(false);const portal=useMemo(()=>new THREE.Vector3(0,0,12),[]);
useEffect(()=>{const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="e"&&nearRef.current)onPlay();},up=(e:KeyboardEvent)=>keys.current[e.key.toLowerCase()]=false;window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[onPlay]);
useEffect(()=>{let x=0;const el=gl.domElement,down=(e:PointerEvent)=>x=e.clientX,move=(e:PointerEvent)=>{if(e.buttons===2||e.buttons===1){yaw.current-=(e.clientX-x)*.006;x=e.clientX;}};el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);return()=>{el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);};},[gl]);
useFrame((_,dt)=>{if(!rb.current)return;const d=Math.min(dt,.04);let x=0,z=0;if(keys.current.a||keys.current.arrowleft)x--;if(keys.current.d||keys.current.arrowright)x++;if(keys.current.w||keys.current.arrowup)z++;if(keys.current.s||keys.current.arrowdown)z--;if(keys.current.q)yaw.current+=d;if(keys.current.e)yaw.current-=d;const f=new THREE.Vector3(Math.sin(yaw.current),0,Math.cos(yaw.current)),r=new THREE.Vector3(f.z,0,-f.x),v=f.multiplyScalar(z).add(r.multiplyScalar(x));if(v.lengthSq()>1)v.normalize();const isMoving=v.lengthSq()>.01;if(movingRef.current!==isMoving){movingRef.current=isMoving;setMoving(isMoving);}const isRunning=isMoving&&Boolean(keys.current.shift);if(runningRef.current!==isRunning){runningRef.current=isRunning;setRunning(isRunning);}const vel=rb.current.linvel();rb.current.setLinvel({x:THREE.MathUtils.damp(vel.x,v.x*4,12,d),y:vel.y,z:THREE.MathUtils.damp(vel.z,v.z*4,12,d)},true);const p=rb.current.translation();if(visual.current&&v.lengthSq()>.01)visual.current.rotation.y=Math.atan2(v.x,v.z);sendPosition([p.x,p.y,p.z],visual.current?.rotation.y??0,v.lengthSq()>.01,body);camera.position.lerp(new THREE.Vector3(p.x-Math.sin(yaw.current)*7,p.y+4.2,p.z-Math.cos(yaw.current)*7),1-Math.exp(-d*4));camera.lookAt(p.x,p.y+1,p.z);const dist=Math.hypot(p.x-portal.x,p.z-portal.z);const isNear=dist<4.5;if(nearRef.current!==isNear){nearRef.current=isNear;onNearChange(isNear);}if(remote.current&&remotePlayer){remote.current.position.lerp(new THREE.Vector3(...remotePlayer.position),1-Math.exp(-d*10));remote.current.rotation.y=remotePlayer.rotation;}});
return <><color attach="background" args={[theme.color]}/><fog attach="fog" args={[theme.color,26,70]}/><hemisphereLight args={["#d8d8e5","#1a242b",1.2]}/><directionalLight position={[-12,20,10]} intensity={2.25} color="#fff0dc" castShadow shadow-mapSize={[1536,1536]}/><directionalLight position={[10,8,-14]} intensity={0.42} color="#9bc8ed"/><pointLight position={[0,7,-5]} color={theme.accent} intensity={34} distance={28}/><spotLight position={[-8,12,7]} target-position={[0,0,0]} color="#ffe0c0" angle={0.72} penumbra={0.85} intensity={85} distance={42}/><spotLight position={[9,9,-10]} target-position={[0,1,-4]} color={theme.accent} angle={0.8} penumbra={0.9} intensity={48} distance={34}/><Stars radius={70} depth={45} count={1300} factor={2} fade/><Sparkles count={140} scale={[35,8,35]} size={2} speed={.25} color={theme.accent}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.56,0]}><planeGeometry args={[80,80]}/><meshStandardMaterial color={theme.kind==="mystery"?"#36332d":"#293d3a"} map={floorMaps.color} roughnessMap={floorMaps.roughness} bumpMap={floorMaps.bump} bumpScale={0.1} roughness={0.92}/></mesh><Landmark kind={theme.kind} color={theme.accent}/><DistrictDressing kind={theme.kind} color={theme.accent}/><DistrictModel kind={theme.kind}/><AnimatedPortal color={theme.accent} onPlay={onPlay}/><Text position={[0,6,-7]} fontSize={.65} color="#fff4e8" outlineWidth={.025} outlineColor="#15151b">{theme.name}</Text><Text position={[0,5.2,-7]} fontSize={.22} color={theme.accent}>{theme.tag}</Text><Physics gravity={[0,-9.81,0]}><RigidBody type="fixed" colliders={false}><CuboidCollider args={[40,.25,40]} position={[0,-.8,0]}/></RigidBody><RigidBody ref={rb} position={[slot===1?-1:1,.95,7]} colliders={false} enabledRotations={[false,false,false]} linearDamping={2}><CapsuleCollider args={[.55,.3]}/><group ref={visual} position={[0,-.8,0]}><Character body={body} moving={moving} running={running}/></group></RigidBody></Physics>{remotePlayer&&<group ref={remote} position={remotePlayer.position}><Character body={remotePlayer.character}/></group>}<ContactShadows position={[0,-.55,0]} scale={35} blur={2.5} opacity={.4}/></>}
function DistrictInner(){const p=useSearchParams(),room=p.get("room"),id=p.get("district")||"romance",theme=themes[id]||themes.romance;const [player,setPlayer]=useState<{id:string;slot:number;body:Body}|null>(null),[error,setError]=useState("");const [near,setNear]=useState(false);const play=()=>{location.href=id==="mystery"?"/puzzle?room="+room:id==="spicy"?"/velvet?room="+room:"/arcade?room="+room+"&category="+theme.kind;};useEffect(()=>{let active=true;async function load(){if(!room){setError("Open a private room first.");return;}const s=createClient(),{data:{user}}=await s.auth.getUser();if(!user){setError("Sign in through the lobby first.");return;}const {data,error}=await s.from("room_players").select("user_id,character_slot,character_choice").eq("room_id",room).eq("user_id",user.id).maybeSingle();if(error||!data){setError("This account is not a member of this room.");return;}if(active)setPlayer({id:user.id,slot:data.character_slot,body:data.character_choice==="woman"?"woman":"man"});}void load();return()=>{active=false;};},[room]);if(error)return <main className="min-h-screen grid place-items-center bg-[#081421] text-white"><div className="text-center"><p>{error}</p><a href="/play" className="mt-4 inline-block text-rose-200">Return to lobby</a></div></main>;if(!player)return <main className="min-h-screen grid place-items-center bg-[#081421] text-white">Entering district…</main>;return <main className="h-[100svh] bg-[#081421] text-white"><header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5 pointer-events-none"><div><a href={"/explore?room="+room} className="pointer-events-auto text-[9px] tracking-[.25em] text-white/60">← ISLAND HUB</a><h1 className="mt-2 font-serif text-3xl">{theme.name}</h1><p className="text-xs text-white/55">{theme.tag}</p></div><span className="rounded-full border border-white/15 bg-black/40 px-3 py-2 text-[9px]">{player.body.toUpperCase()} · PLAYER {player.slot}</span></header><div className="absolute bottom-5 left-5 z-10 rounded-xl border border-white/10 bg-black/55 p-3 text-[10px] leading-5">WASD / ARROWS · MOVE<br/>SHIFT · RUN · Q/E · TURN CAMERA<br/>{near?"PORTAL READY · PRESS E TO INTERACT":"EXPLORE THE DISTRICT AND FIND THE GLOWING PORTAL"}</div><div className="absolute bottom-5 right-5 z-10 rounded-xl border border-white/10 bg-black/55 px-4 py-3 text-[10px] text-white/65">{near?theme.action:"Walk around to discover activities."}</div><Canvas shadows dpr={[0.85,1.35]} camera={{position:[0,5,14],fov:55}} gl={{antialias:true,alpha:false,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.08}}><Suspense fallback={null}><Scene room={room!} userId={player.id} slot={player.slot} body={player.body} theme={theme} onPlay={play} onNearChange={setNear}/></Suspense></Canvas></main>}
export default function DistrictPage(){return <Suspense fallback={<div className="min-h-screen bg-[#081421]"/>}><DistrictInner/></Suspense>}
