"use client";

import "../../lib/polyfills/progress-event";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sky, Text, useAnimations, useGLTF } from "@react-three/drei";
import { Fragment, Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useSearchParams } from "next/navigation";
import { createClient } from "../../utils/supabase/client";
import { useRoomMultiplayer } from "../../hooks/useRoomMultiplayer";
import { useWorldPerformance } from "../../hooks/useWorldPerformance";

const places=[
 {id:"love",name:"Love Island",x:-88,z:0,c:"#ef9bb8",href:"/district?district=romance"},
 {id:"bollywood",name:"Bollywood Boulevard",x:-71,z:-52,c:"#e8b35d",href:"/district?district=bollywood"},
 {id:"heroes",name:"Hero Academy",x:-27,z:-84,c:"#78bfff",href:"/district?district=marvel"},
 {id:"knowledge",name:"Knowledge Quarter",x:27,z:-84,c:"#83d5ac",href:"/district?district=knowledge"},
 {id:"cinema",name:"Cinema City",x:71,z:-52,c:"#bba0fa",href:"/district?district=movies"},
 {id:"velvet",name:"Velvet Lounge",x:88,z:0,c:"#e88fbe",href:"/district?district=spicy"},
 {id:"home",name:"Our Dream Home",x:71,z:52,c:"#d7bb8c",href:"/dream-home"},
 {id:"mystery",name:"Mystery District",x:27,z:84,c:"#d2bd91",href:"/district?district=mystery"},
 {id:"arcade",name:"Arcade Central",x:-27,z:84,c:"#77d0df",href:"/district?district=competitive"},
 {id:"couplequiz",name:"Couple Lab",x:-71,z:52,c:"#eeadc3",href:"/couples-quiz"}
];
const destinationPlaces=places.filter(p=>p.id!=="love");
const male="https://models.codelove.in/models/male-adult-01.glb",female="https://models.codelove.in/models/female-adult-01.glb";
const cityAssets=[
 {id:"love",url:"/models/city-pbr/park.glb",position:[-88,0,0] as [number,number,number],scale:3.6,rotation:0},
 {id:"bollywood",url:"/models/city-pbr/shopping-mall.glb",position:[-71,0,-52] as [number,number,number],scale:3.6,rotation:0},
 {id:"heroes",url:"/models/city-pbr/office-tower.glb",position:[-27,0,-84] as [number,number,number],scale:3.6,rotation:0},
 {id:"knowledge",url:"/models/city-pbr/library.glb",position:[27,0,-84] as [number,number,number],scale:3.6,rotation:0},
 {id:"cinema",url:"/models/city-pbr/restaurant.glb",position:[71,0,-52] as [number,number,number],scale:3.6,rotation:0},
 {id:"home",url:"/models/city-pbr/dream-home.glb",position:[71,0,52] as [number,number,number],scale:3.6,rotation:0},
 {id:"mystery",url:"/models/city-pbr/hospital.glb",position:[27,0,84] as [number,number,number],scale:3.6,rotation:0}
];
const cityProps=[
 ...Array.from({length:10},(_,i)=>({id:"lamp-"+i,url:"/models/city-pbr/street-lamp.glb",position:[-90+i*20,0,i%2?9:-9] as [number,number,number],scale:2.35,rotation:0})),
 ...Array.from({length:8},(_,i)=>({id:"tree-"+i,url:"/models/city-pbr/golden-ipe-tree.glb",position:[-92+(i%4)*60,0,i<4?-88:88] as [number,number,number],scale:2.1,rotation:(i%4)*Math.PI/2})),
 ...Array.from({length:4},(_,i)=>({id:"plaza-bench-"+i,url:"/models/city-pbr/bench.glb",position:[Math.cos(i*Math.PI/2)*8.3,0,Math.sin(i*Math.PI/2)*8.3] as [number,number,number],scale:1.85,rotation:-i*Math.PI/2})),
 {id:"bus-stop-west",url:"/models/city-pbr/bus-stop.glb",position:[-72,0,7.8] as [number,number,number],scale:2.2,rotation:Math.PI/2},
 {id:"bus-stop-east",url:"/models/city-pbr/bus-stop.glb",position:[72,0,-7.8] as [number,number,number],scale:2.2,rotation:-Math.PI/2},
 ...Array.from({length:6},(_,i)=>({id:"parked-car-"+i,url:"/models/city-pbr/parked-car.glb",position:[-88+i*35,0,i%2?8.1:-8.1] as [number,number,number],scale:1.3,rotation:i%2?Math.PI:0}))
];
function CityAsset({url,position,scale,rotation}:{url:string;position:[number,number,number];scale:number;rotation:number}){const {scene}=useGLTF(url);const model=useMemo(()=>cloneSkinned(scene),[scene]);return <primitive object={model} position={position} scale={scale} rotation={[0,rotation,0]}/>;}
function StreamedCityAsset(props:{url:string;position:[number,number,number];scale:number;rotation:number}){
 const {camera}=useThree(),[visible,setVisible]=useState(false),active=useRef(false);
 const anchor=useMemo(()=>new THREE.Vector3(...props.position),[props.position]);
 useFrame(()=>{const distance=camera.position.distanceTo(anchor);if(!active.current&&distance<148){active.current=true;setVisible(true);}else if(active.current&&distance>176){active.current=false;setVisible(false);}});
 return visible?<Suspense fallback={null}><CityAsset {...props}/></Suspense>:null;
}

function Avatar({body,moving,running=false}:{body:"man"|"woman";moving:boolean;running?:boolean}){
 const isFemale=body==="woman";
 const {scene}=useGLTF(isFemale?female:male);
 const idleAsset=useGLTF(isFemale?"https://models.codelove.in/animations/f_idle_neutral_01.glb":"https://models.codelove.in/animations/m_idle_neutral_01.glb");
 const walkAsset=useGLTF(isFemale?"https://models.codelove.in/animations/f_walk_neutral_01.glb":"https://models.codelove.in/animations/m_walk_neutral_01.glb");
 const runAsset=useGLTF(isFemale?"https://models.codelove.in/animations/f_run_neutral_01.glb":"https://models.codelove.in/animations/m_run_neutral_01.glb");
 const rig=useMemo(()=>cloneSkinned(scene),[scene]);
 useEffect(()=>{rig.traverse((node)=>{const mesh=node as THREE.Mesh;if(!mesh.isMesh)return;mesh.castShadow=true;mesh.receiveShadow=true;const tune=(m:THREE.Material)=>{const copy=m.clone() as THREE.MeshStandardMaterial;if("roughness" in copy){copy.roughness=Math.max(.56,copy.roughness??.8);copy.metalness=Math.min(.1,copy.metalness??0);copy.needsUpdate=true;}return copy;};mesh.material=Array.isArray(mesh.material)?mesh.material.map(tune):tune(mesh.material);});},[rig]);
 const clips=useMemo(()=>{const idle=idleAsset.animations[0]?.clone(),walk=walkAsset.animations[0]?.clone(),run=runAsset.animations[0]?.clone();if(idle)idle.name="Idle";if(walk)walk.name="Walk";if(run)run.name="Run";return [idle,walk,run].filter((clip):clip is THREE.AnimationClip=>Boolean(clip));},[idleAsset.animations,walkAsset.animations,runAsset.animations]);
 const {actions}=useAnimations(clips,rig);
 const idle=clips.find(clip=>clip.name==="Idle"),walk=clips.find(clip=>clip.name==="Walk"),run=clips.find(clip=>clip.name==="Run");
 const chosen=running?(run??walk):(moving?(walk??run):idle);
 const action=chosen?actions[chosen.name]:undefined;
 const previous=useRef<THREE.AnimationAction|null>(null);
 // AnimationAction is an imperative Three.js runtime object; mutating it here is required to cross-fade clips.
 /* eslint-disable react-hooks/immutability */
 useEffect(()=>{
  const old=previous.current;
  if(old&&old!==action)old.fadeOut(.2);
  if(action){action.reset();action.enabled=true;action.setEffectiveWeight(1);action.setEffectiveTimeScale(1);action.setLoop(THREE.LoopRepeat,Infinity);action.clampWhenFinished=false;action.fadeIn(.2).play();previous.current=action;}
  else previous.current=null;
  return()=>{if(action)action.fadeOut(.12);};
 },[action]);
 /* eslint-enable react-hooks/immutability */
 return <primitive object={rig} scale={1.15}/>;
}

let cityFacadeTexture: THREE.DataTexture | null = null;
function getCityFacadeTexture() {
 if(cityFacadeTexture)return cityFacadeTexture;
 const size=256,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,cellX=x%32,cellY=y%32,row=Math.floor(y/32),col=Math.floor(x/32);
  const frame=cellX<3||cellX>28||cellY<3||cellY>28;
  const glass=cellX>=6&&cellX<=25&&cellY>=6&&cellY<=25;
  const lit=((row*7+col*11)%9===0);
  const grain=((x*13+y*7)%11)-5;
  let r=frame?74:glass?(lit?194:47):139;
  let g=frame?83:glass?(lit?157:79):137;
  let b=frame?88:glass?(lit?111:103):130;
  if(!frame&&!glass){r+=grain;g+=grain;b+=grain;}
  data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;
 }
 cityFacadeTexture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 cityFacadeTexture.colorSpace=THREE.SRGBColorSpace;
 cityFacadeTexture.wrapS=THREE.RepeatWrapping;cityFacadeTexture.wrapT=THREE.RepeatWrapping;
 cityFacadeTexture.generateMipmaps=true;cityFacadeTexture.minFilter=THREE.LinearMipmapLinearFilter;
 cityFacadeTexture.magFilter=THREE.LinearFilter;cityFacadeTexture.anisotropy=4;cityFacadeTexture.needsUpdate=true;
 return cityFacadeTexture;
}
const CITY_BUILDING_PALETTES=["#d2c2aa","#879da4","#aa918b","#9398ad","#b99e79","#718d88"];
function CityBuilding({b,i}:{b:{x:number;z:number;w:number;h:number;d:number;color:string;name?:string};i:number}) {
 const accents=["#dca45f","#cb7180","#5b9b91","#8c83b8","#78a9bd","#c28e61"];
 const texture=getCityFacadeTexture(),accent=accents[i%accents.length],style=i%6,floors=Math.max(2,Math.floor(b.h/3.4)),finCount=Math.max(2,Math.floor(b.w/2.2));
 const windowGeometry=useMemo(()=>new THREE.BoxGeometry(b.w*.68,1.65,.07),[b.w]),finGeometry=useMemo(()=>new THREE.BoxGeometry(.12,b.h,.16),[b.h]);
 const windowRef=useRef<THREE.InstancedMesh>(null),finRef=useRef<THREE.InstancedMesh>(null);
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:CITY_BUILDING_PALETTES[i%CITY_BUILDING_PALETTES.length],map:texture,roughness:.76,metalness:.08}),[i,texture]);
 const trim=useMemo(()=>new THREE.MeshStandardMaterial({color:i%2?"#394953":"#5c625f",roughness:.68,metalness:.18}),[i]);
 const glass=useMemo(()=>new THREE.MeshPhysicalMaterial({color:style%2?"#8aaeb9":"#547888",roughness:.22,metalness:.22,clearcoat:.65}),[style]);
 const roof=useMemo(()=>new THREE.MeshStandardMaterial({color:accent,roughness:.62,metalness:.18}),[accent]);
 useEffect(()=>{
  if(windowRef.current){const dummy=new THREE.Object3D();for(let floor=0;floor<floors;floor++){dummy.position.set(0,1.25+floor*3.1,b.d/2+.055);dummy.updateMatrix();windowRef.current.setMatrixAt(floor,dummy.matrix);}windowRef.current.instanceMatrix.needsUpdate=true;}
  if(finRef.current){const dummy=new THREE.Object3D();for(let j=0;j<finCount;j++){dummy.position.set(-b.w/2+.5+j*(b.w-1)/Math.max(1,finCount-1),b.h/2,b.d/2+.08);dummy.updateMatrix();finRef.current.setMatrixAt(j,dummy.matrix);}finRef.current.instanceMatrix.needsUpdate=true;}
 },[b.d,b.h,b.w,floors,finCount]);
 return <group position={[b.x,0,b.z]}>
  <mesh position={[0,b.h/2,0]} material={material} castShadow receiveShadow><boxGeometry args={[b.w,b.h,b.d]}/></mesh>
  <mesh position={[0,.35,0]} material={trim} castShadow><boxGeometry args={[b.w+.5,.7,b.d+.5]}/></mesh>
  <mesh position={[0,b.h+.13,0]} material={trim}><boxGeometry args={[b.w+.42,.26,b.d+.42]}/></mesh>
  {style===0&&<><mesh position={[0,b.h+.85,0]} material={glass}><boxGeometry args={[b.w*.62,1.4,b.d*.62]}/></mesh><mesh position={[0,b.h+1.6,0]} material={roof}><cylinderGeometry args={[.35,.35,.18,16]}/></mesh></>}
  {style===1&&<mesh position={[0,b.h+.6,0]} material={roof}><coneGeometry args={[Math.min(b.w,b.d)*.48,1.2,4]}/></mesh>}
  {style===2&&<mesh position={[0,b.h+.7,0]} material={trim}><boxGeometry args={[b.w*.45,1.1,b.d*.45]}/></mesh>}
  {style===3&&<mesh position={[0,b.h+.4,0]} material={glass}><cylinderGeometry args={[Math.min(b.w,b.d)*.28,Math.min(b.w,b.d)*.3,.8,16]}/></mesh>}
  {style===4&&<mesh position={[0,b.h+.55,0]} material={trim}><boxGeometry args={[b.w*.72,.85,b.d*.72]}/></mesh>}
  {style===5&&<mesh position={[0,b.h+.48,0]} material={roof}><torusGeometry args={[Math.min(b.w,b.d)*.3,.18,8,28]}/></mesh>}
  <instancedMesh ref={windowRef} args={[windowGeometry,glass,floors]}/>
  <instancedMesh ref={finRef} args={[finGeometry,trim,finCount]}/>
  <mesh position={[0,1.35,b.d/2+.16]} material={trim}><boxGeometry args={[Math.min(3.2,b.w*.56),2.2,.18]}/></mesh>
  <mesh position={[0,1.4,b.d/2+.27]} material={glass}><boxGeometry args={[Math.min(2.7,b.w*.46),1.55,.045]}/></mesh>
  {b.name&&<group position={[0,b.h+1.15,b.d/2+.12]}>
   <mesh><boxGeometry args={[Math.min(7,b.w+1.2),.95,.2]}/><meshStandardMaterial color="#111c25" metalness={.28} roughness={.34}/></mesh>
   <Text position={[0,-.04,.12]} fontSize={Math.min(.48,Math.max(.25,b.w*.055))} maxWidth={b.w+.4} textAlign="center" color="#f7e5bf" outlineWidth={.025} outlineColor="#101820" anchorX="center">{b.name}</Text>
  </group>}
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
function CityTraffic({index,playerPosition,trafficPositions}:{index:number;playerPosition:MutableRefObject<THREE.Vector3>;trafficPositions:MutableRefObject<[number,number][]>}){
 const ref=useRef<THREE.Group>(null),direction=index%2===0?1:-1,lane=index%2===0?-2.1:2.1,z=(Math.floor(index/2)-2)*18+lane;
 const speed=useRef(0),position=useRef(-100+index*48),initialized=useRef(false);
 /* eslint-disable react-hooks/immutability */
 useFrame((_,dt)=>{
  if(!ref.current)return;
  const d=Math.min(dt,.04),player=playerPosition.current,dx=(player.x-position.current)*direction,lateral=Math.abs(player.z-z);
  const sameLane=dx>0&&dx<13&&lateral<3.6;
  const targetSpeed=sameLane?(dx<4.2?0:dx<8?1.1:2.8):5.8;
  speed.current=THREE.MathUtils.damp(speed.current,targetSpeed,sameLane?3.8:1.25,d);
  if(!initialized.current){ref.current.position.set(position.current,0,z);initialized.current=true;}
  position.current+=direction*speed.current*d;
  if(position.current>116)position.current=-116;
  if(position.current< -116)position.current=116;
  ref.current.position.set(position.current,0,z);
  ref.current.rotation.y=direction>0?Math.PI/2:-Math.PI/2;
  trafficPositions.current[index]=[position.current,z];
 });
 /* eslint-enable react-hooks/immutability */
 return <group ref={ref}>
  <mesh position={[0,.62,0]} castShadow><boxGeometry args={[1.15,.82,2.4]}/><meshStandardMaterial color={["#bd755e","#668a9a","#d2b16e","#687d6c"][index%4]} metalness={.25} roughness={.38}/></mesh>
  <mesh position={[0,1.12,0]}><boxGeometry args={[1.02,.48,1.12]}/><meshStandardMaterial color="#243a48" metalness={.45} roughness={.18}/></mesh>
  {[-.38,.38].map(x=><mesh key={x} position={[x,.25,1.19]}><boxGeometry args={[.3,.24,.08]}/><meshStandardMaterial color="#ffe0a5" emissive="#ffc86c" emissiveIntensity={1.5}/></mesh>)}
  {[-.58,.58].map(x=>[-.78,.78].map(z0=><mesh key={x+":"+z0} position={[x,.27,z0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.23,.23,.13,12]}/><meshStandardMaterial color="#17212b"/></mesh>))}
 </group>;
}
const NPC_PALETTES=["#a64f3f","#315f78","#b18a37","#65518d","#4f7558","#a45e83"];
function CityNPC({index,origin,scale=1,positions}:{index:number;origin:[number,number,number];scale?:number;positions:MutableRefObject<[number,number][]>}) {
 const root=useRef<THREE.Group>(null),phase=useRef(index*1.7),outfit=NPC_PALETTES[index%NPC_PALETTES.length];
 const skin=["#b77d5c","#d6a47f","#8d5c43","#c58e6d","#e0b08d","#9b684e"][index%6],hair=["#28211f","#5a3828","#17191c","#8a6544","#332c2b","#201b18"][index%6];
 useFrame(({clock},dt)=>{if(!root.current)return;const t=clock.elapsedTime*.22+phase.current,r=2.1+(index%4)*.55,x=origin[0]+Math.sin(t*.65)*r,z=origin[2]+Math.cos(t*.65)*r;root.current.position.x=THREE.MathUtils.damp(root.current.position.x,x,1.7,dt);root.current.position.z=THREE.MathUtils.damp(root.current.position.z,z,1.7,dt);root.current.rotation.y=Math.atan2(Math.cos(t*.65),-Math.sin(t*.65));positions.current[index]=[root.current.position.x,root.current.position.z];});
 const dress=index===1||index===4,wide=index===2||index===5;
 return <group ref={root} position={origin} scale={scale}>
  <mesh position={[0,1.22,0]} castShadow><capsuleGeometry args={[wide?.34:.27,.68,4,8]}/><meshStandardMaterial color={outfit} roughness={.9}/></mesh>
  <mesh position={[0,1.68,0]} castShadow><sphereGeometry args={[.235,12,10]}/><meshStandardMaterial color={skin} roughness={.92}/></mesh>
  <mesh position={[0,1.84,-.025]} castShadow><sphereGeometry args={[.24,12,8,0,Math.PI*2,0,Math.PI*.62]}/><meshStandardMaterial color={hair} roughness={1}/></mesh>
  {index%3===0&&<mesh position={[0,1.96,0]}><cylinderGeometry args={[.26,.28,.08,12]}/><meshStandardMaterial color="#c8a15e"/></mesh>}
  {index%3===1&&<mesh position={[0,1.68,.205]}><boxGeometry args={[.13,.045,.025]}/><meshStandardMaterial color="#292d35" metalness={.4}/></mesh>}
  {[-1,1].map(side=><group key={"arm"+side} position={[side*.36,.98,0]}><mesh position={[0,-.18,0]} castShadow><capsuleGeometry args={[.075,.38,3,6]}/><meshStandardMaterial color={skin}/></mesh></group>)}
  {[-1,1].map(side=><group key={"leg"+side} position={[side*(wide?.17:.13),.78,0]}><mesh position={[0,-.31,0]} castShadow><capsuleGeometry args={[wide?.105:.085,.52,3,6]}/><meshStandardMaterial color={dress?"#303b4a":index%2?"#38485a":"#554638"}/></mesh><mesh position={[0,-.66,.035]} castShadow><boxGeometry args={[.19,.13,.34]}/><meshStandardMaterial color="#d1c7b5"/></mesh></group>)}
  {dress&&<mesh position={[0,.86,0]}><cylinderGeometry args={[.31,.38,.42,10]}/><meshStandardMaterial color={outfit}/></mesh>}
  {index===2&&<mesh position={[0,1.42,-.2]}><boxGeometry args={[.42,.38,.14]}/><meshStandardMaterial color="#252a30"/></mesh>}
  {index===5&&<mesh position={[0,1.18,-.2]}><boxGeometry args={[.34,.55,.12]}/><meshStandardMaterial color="#d5b36f"/></mesh>}
 </group>;
}
function AmbientCrowd({positions}:{positions:MutableRefObject<[number,number][]>}) {
 const people=useMemo(()=>Array.from({length:6},(_,i)=>{const a=i*2.399,r=17+(i%3)*6;return {p:[Math.cos(a)*r,0,Math.sin(a)*r] as [number,number,number],scale:.92+(i%3)*.05};}),[]);
 return <>{people.map((p,i)=><CityNPC key={i} index={i} origin={p.p} scale={p.scale} positions={positions}/>)}</>;
}
function CityVegetation(){
 const trunks=useRef<THREE.InstancedMesh>(null),crowns=useRef<THREE.InstancedMesh>(null),grass=useRef<THREE.InstancedMesh>(null),shrubs=useRef<THREE.InstancedMesh>(null),beds=useRef<THREE.InstancedMesh>(null);
 const trees=useMemo(()=>{const out:{x:number;z:number;scale:number}[]=[];for(let i=0;i<18;i++){const v=-96+i*11;out.push({x:v,z:-96,scale:.85+(i%4)*.1},{x:v,z:96,scale:.9+(i%3)*.12});const q=-84+i*10;out.push({x:-96,z:q,scale:.9+(i%4)*.08},{x:96,z:q,scale:.85+(i%3)*.1});}for(let i=0;i<10;i++){const a=i*Math.PI/5;out.push({x:-42+Math.cos(a)*13,z:-42+Math.sin(a)*13,scale:1.05},{x:-42+Math.cos(a)*13,z:48+Math.sin(a)*13,scale:.92});}return out;},[]);
 const grassPatches=useMemo(()=>Array.from({length:96},(_,i)=>{const park=i<48?0:1,index=i%48,angle=index*2.399,radius=8.5+(index%5)*1.35,cx=-42,cz=park===0?-42:48;return {x:cx+Math.cos(angle)*radius,z:cz+Math.sin(angle)*radius,scale:.7+(index%5)*.12};}),[]);
 useEffect(()=>{
  if(!trunks.current||!crowns.current||!grass.current||!shrubs.current||!beds.current)return;
  const dummy=new THREE.Object3D();
  trees.forEach((tree,i)=>{
   dummy.position.set(tree.x,1.05*tree.scale,tree.z);dummy.scale.set(tree.scale,tree.scale,tree.scale);dummy.rotation.set(0,(i%7)*.3,0);dummy.updateMatrix();trunks.current!.setMatrixAt(i,dummy.matrix);
   for(let cluster=0;cluster<3;cluster++){dummy.position.set(tree.x+(cluster-1)*.58*tree.scale,2.45*tree.scale+(cluster===1?.55:0),tree.z+(cluster===0?-.42:cluster===2?.42:0));dummy.scale.set(tree.scale*.82,tree.scale*(cluster===1?1.02:.86),tree.scale*.82);dummy.updateMatrix();crowns.current!.setMatrixAt(i*3+cluster,dummy.matrix);}dummy.position.set(tree.x,.08,tree.z);dummy.scale.set(tree.scale*1.55,.12,tree.scale*1.55);dummy.updateMatrix();beds.current!.setMatrixAt(i,dummy.matrix);
  });
  grassPatches.forEach((patch,i)=>{for(let blade=0;blade<5;blade++){const angle=blade*Math.PI*2/5;dummy.position.set(patch.x+Math.cos(angle)*.36,.2,patch.z+Math.sin(angle)*.36);dummy.scale.set(patch.scale*(.65+(blade%2)*.22),patch.scale*(.8+(blade%3)*.18),patch.scale*(.65+(blade%2)*.22));dummy.rotation.set(.08*Math.cos(angle),angle,.08*Math.sin(angle));dummy.updateMatrix();grass.current!.setMatrixAt(i*5+blade,dummy.matrix);}dummy.position.set(patch.x+1.1,.35,patch.z+.7);dummy.scale.setScalar(patch.scale*.8);dummy.updateMatrix();shrubs.current!.setMatrixAt(i,dummy.matrix);});
  trunks.current.instanceMatrix.needsUpdate=true;crowns.current.instanceMatrix.needsUpdate=true;grass.current.instanceMatrix.needsUpdate=true;shrubs.current.instanceMatrix.needsUpdate=true;beds.current.instanceMatrix.needsUpdate=true;
 },[trees,grassPatches]);
 return <group>
  <instancedMesh ref={trunks} args={[new THREE.CylinderGeometry(.17,.28,2.1,8),new THREE.MeshStandardMaterial({color:"#70513a",roughness:1}),trees.length]} castShadow/>
  <instancedMesh ref={crowns} args={[new THREE.SphereGeometry(1,10,8),new THREE.MeshStandardMaterial({color:"#477b4b",roughness:1}),trees.length*3]} castShadow/>
  <instancedMesh ref={grass} args={[new THREE.ConeGeometry(.12,.7,5),new THREE.MeshStandardMaterial({color:"#68934f",roughness:1}),grassPatches.length*5]} castShadow/>
  <instancedMesh ref={shrubs} args={[new THREE.DodecahedronGeometry(.65,0),new THREE.MeshStandardMaterial({color:"#527c48",roughness:1}),grassPatches.length]} castShadow/><instancedMesh ref={beds} args={[new THREE.CylinderGeometry(1,1,.16,12),new THREE.MeshStandardMaterial({color:"#75614a",roughness:1}),trees.length]}/>
 </group>;
}
function StreetGrid(){
 const geometry=useMemo(()=>{
  const shape=new THREE.Shape();
  shape.moveTo(-112.05,-112.05);shape.lineTo(112.05,-112.05);shape.lineTo(112.05,112.05);shape.lineTo(-112.05,112.05);shape.closePath();
  for(let x=-99;x<=99;x+=18)for(let z=-99;z<=99;z+=18){
   const hole=new THREE.Path();
   hole.moveTo(x-4.92,z-4.92);hole.lineTo(x-4.92,z+4.92);hole.lineTo(x+4.92,z+4.92);hole.lineTo(x+4.92,z-4.92);hole.closePath();
   shape.holes.push(hole);
  }
  const geo=new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI/2);
  return geo;
 },[]);
 const blocks=useMemo(()=>Array.from({length:13},(_,ix)=>Array.from({length:13},(_,iz)=>({x:-99+ix*18,z:-99+iz*18}))).flat(),[]);
 const dashRef=useRef<THREE.InstancedMesh>(null),padRef=useRef<THREE.InstancedMesh>(null);
 const dashes=useMemo(()=>{
  const matrices:THREE.Matrix4[]=[];const dummy=new THREE.Object3D();
  for(let road=-108;road<=108;road+=18){
   for(let t=-102;t<=102;t+=12){
    dummy.position.set(road,-.418,t);dummy.rotation.set(0,0,0);dummy.updateMatrix();matrices.push(dummy.matrix.clone());
    dummy.position.set(t,-.418,road);dummy.rotation.set(0,Math.PI/2,0);dummy.updateMatrix();matrices.push(dummy.matrix.clone());
   }
  }
  return matrices;
 },[]);
 useEffect(()=>{if(dashRef.current){dashes.forEach((matrix,i)=>dashRef.current!.setMatrixAt(i,matrix));dashRef.current.instanceMatrix.needsUpdate=true;}if(padRef.current){const dummy=new THREE.Object3D();blocks.forEach((block,i)=>{dummy.position.set(block.x,-.425,block.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();padRef.current!.setMatrixAt(i,dummy.matrix);});padRef.current.instanceMatrix.needsUpdate=true;}},[dashes,blocks]);
 return <group>
  <mesh geometry={geometry} position={[0,-.44,0]}>
   <meshStandardMaterial color="#303a42" roughness={.94}/>
  </mesh>
  <instancedMesh ref={padRef} args={[new THREE.PlaneGeometry(9.82,9.82),new THREE.MeshStandardMaterial({color:"#aaa99f",roughness:.92}),blocks.length]}/>
  <instancedMesh ref={dashRef} args={[new THREE.BoxGeometry(.14,.018,2.6),new THREE.MeshStandardMaterial({color:"#d9cba9",roughness:.82}),dashes.length]} receiveShadow={false}/>
 </group>;
}
function Skyline(){return null;}
function StreetWayfinding(){
 const boardX=0,boardZ=8;
 const arrowFor=(p:(typeof places)[number])=>{
  const dx=p.x-boardX,dz=p.z-boardZ;
  if(Math.abs(dx)<12)return dz>=0?"↑":"↓";
  if(Math.abs(dz)<12)return dx>=0?"→":"←";
  if(dx>0&&dz>0)return "↘";
  if(dx>0&&dz<0)return "↗";
  if(dx<0&&dz>0)return "↙";
  return "↖";
 };
 const boards=["love","knowledge","velvet"].map((id,i)=>{const p=places.find(item=>item.id===id)!;return {y:3.55-i*.77,text:p.name.toUpperCase()+"  "+arrowFor(p),x:(i-1)*.15,c:p.c};});
 return <group position={[0,0,8]}>
  <mesh position={[0,1.85,0]}><cylinderGeometry args={[.11,.16,3.7,10]}/><meshStandardMaterial color="#35434a" metalness={.55} roughness={.42}/></mesh>
  {boards.map((b,i)=><group key={b.text} position={[b.x,b.y,.12]}>
   <mesh><boxGeometry args={[i===1?5.3:4.8,.56,.16]}/><meshStandardMaterial color="#13222b" metalness={.24} roughness={.38}/></mesh>
   <mesh position={[0,0,.095]}><boxGeometry args={[i===1?5.08:4.58,.43,.025]}/><meshStandardMaterial color={b.c} emissive={b.c} emissiveIntensity={.1}/></mesh>
   <Text position={[0,-.045,.12]} fontSize={.22} maxWidth={4.95} color="#101a21" anchorX="center" outlineWidth={.012} outlineColor="#ffffff">{b.text}</Text>
   <Text position={[0,-.045,-.12]} rotation={[0,Math.PI,0]} fontSize={.22} maxWidth={4.95} color="#101a21" anchorX="center" outlineWidth={.012} outlineColor="#ffffff">{b.text}</Text>
  </group>)}
  <mesh position={[0,.16,0]}><cylinderGeometry args={[.48,.58,.28,12]}/><meshStandardMaterial color="#776d5d" roughness={.8}/></mesh>
 </group>;
}
function DestinationSignage({p}:{p:(typeof places)[number]}){
 const purpose:Record<string,string>={love:"PARK · ROMANTIC EXPERIENCES",bollywood:"STAGE · MUSIC & PERFORMANCE",heroes:"HERO ACADEMY · MARVEL GAMES",knowledge:"LIBRARY · QUIZZES & LEARNING",cinema:"CINEMA · MOVIE GAMES",velvet:"LOUNGE · AFTER-DARK GAMES",home:"RESIDENCE · BUILD YOUR DREAM HOME",mystery:"INVESTIGATION · MYSTERY STORIES",arcade:"ARCADE · COMPETITIVE GAMES",couplequiz:"COUPLE LAB · TWO-PLAYER CHALLENGES"};
 return <group position={[p.x,0,p.z+9.2]}>
  <mesh position={[0,3.35,0]} castShadow><boxGeometry args={[9.2,2.45,.3]}/><meshStandardMaterial color="#101c25" metalness={.18} roughness={.55}/></mesh>
  <mesh position={[0,3.35,.18]}><boxGeometry args={[8.9,2.15,.035]}/><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={.12} roughness={.82}/></mesh>
  <Text position={[0,3.72,.22]} fontSize={.62} maxWidth={8.5} textAlign="center" color="#13212a" anchorX="center" outlineWidth={.018} outlineColor="#fff">{p.name.toUpperCase()}</Text>
  <Text position={[0,3.05,.22]} fontSize={.25} maxWidth={8.4} textAlign="center" color="#1a2931" anchorX="center">{purpose[p.id]??"CITY DESTINATION"}</Text>
  <Text position={[0,3.72,-.22]} rotation={[0,Math.PI,0]} fontSize={.62} maxWidth={8.5} textAlign="center" color="#13212a" anchorX="center" outlineWidth={.018} outlineColor="#fff">{p.name.toUpperCase()}</Text>
  <Text position={[0,3.05,-.22]} rotation={[0,Math.PI,0]} fontSize={.25} maxWidth={8.4} textAlign="center" color="#1a2931" anchorX="center">{purpose[p.id]??"CITY DESTINATION"}</Text>
  {[-3.85,3.85].map(x=><mesh key={x} position={[x,1.55,0]}><cylinderGeometry args={[.1,.14,3.1,8]}/><meshStandardMaterial color="#53636a" metalness={.55}/></mesh>)}
 </group>;
}
function CityBoulevards(){
 return <group>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.405,0]}><planeGeometry args={[13,224]}/><meshStandardMaterial color="#252e35" roughness={.96}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.404,0]}><planeGeometry args={[224,13]}/><meshStandardMaterial color="#252e35" roughness={.96}/></mesh>
  {[-5.5,5.5].map(x=><mesh key={"curb-v"+x} position={[x,-.34,0]}><boxGeometry args={[.22,.2,224]}/><meshStandardMaterial color="#b5ab98" roughness={.9}/></mesh>)}
  {[-5.5,5.5].map(z=><mesh key={"curb-h"+z} position={[0,-.34,z]}><boxGeometry args={[224,.2,.22]}/><meshStandardMaterial color="#b5ab98" roughness={.9}/></mesh>)}
  {Array.from({length:18},(_,i)=><mesh key={"lane-v"+i} position={[0,-.385,-102+i*12]}><boxGeometry args={[.12,.025,4.4]}/><meshStandardMaterial color="#e6d8b8" roughness={.8}/></mesh>)}
  {Array.from({length:18},(_,i)=><mesh key={"lane-h"+i} position={[-102+i*12,-.385,0]}><boxGeometry args={[4.4,.025,.12]}/><meshStandardMaterial color="#e6d8b8" roughness={.8}/></mesh>)}
 </group>;
}
function VelvetLoungeModel(){
 const gold="#d6b17b",rose="#d86fa7",dark="#211622";
 return <group position={[88,0,0]}>
  <mesh position={[0,.22,0]} receiveShadow><boxGeometry args={[16,.44,13]}/><meshStandardMaterial color="#3b3038" roughness={.8}/></mesh>
  <mesh position={[0,4.2,0]} castShadow receiveShadow><boxGeometry args={[12,7.5,8.5]}/><meshStandardMaterial color={dark} roughness={.62} metalness={.12}/></mesh>
  <mesh position={[0,8.05,0]} castShadow><boxGeometry args={[13,.35,9.3]}/><meshStandardMaterial color={gold} metalness={.45} roughness={.38}/></mesh>
  <mesh position={[0,8.55,-.2]} castShadow><boxGeometry args={[10,.7,7.2]}/><meshStandardMaterial color="#3a2438" roughness={.5}/></mesh>
  {[-5.7,5.7].map(x=><group key={x} position={[x,4.1,4.34]}><mesh><boxGeometry args={[.32,7.4,.34]}/><meshStandardMaterial color={gold} metalness={.55} roughness={.32}/></mesh><mesh position={[0,3.65,0]}><boxGeometry args={[.65,.18,.5]}/><meshStandardMaterial color={rose} emissive={rose} emissiveIntensity={1.4}/></mesh></group>)}
  {[-3.9,3.9].map(x=><group key={x} position={[x,4.5,4.38]}><mesh><boxGeometry args={[2.25,3.5,.18]}/><meshStandardMaterial color="#6a365b" emissive="#4b1d49" emissiveIntensity={.25} roughness={.3}/></mesh><mesh position={[0,0,.12]}><boxGeometry args={[1.85,3.05,.06]}/><meshStandardMaterial color="#18212b" metalness={.25} roughness={.22}/></mesh><mesh position={[0,0,.17]}><boxGeometry args={[.06,3.1,.06]}/><meshStandardMaterial color={gold} metalness={.6}/></mesh></group>)}
  <mesh position={[0,2.25,4.48]}><boxGeometry args={[2.9,4.4,.28]}/><meshStandardMaterial color="#100e18" metalness={.25} roughness={.28}/></mesh>
  <mesh position={[0,2.3,4.66]}><boxGeometry args={[2.35,3.95,.08]}/><meshStandardMaterial color="#4b2448" emissive="#6f2d66" emissiveIntensity={.42} roughness={.24}/></mesh>
  <mesh position={[0,4.3,4.78]} rotation={[0,0,0]}><torusGeometry args={[1.75,.14,12,48]}/><meshStandardMaterial color={rose} emissive={rose} emissiveIntensity={1.8} metalness={.25}/></mesh>
  <mesh position={[0,7.15,4.48]}><boxGeometry args={[8.6,1.15,.28]}/><meshStandardMaterial color="#120e18" metalness={.35} roughness={.32}/></mesh>
  <Text position={[0,7.22,4.67]} fontSize={.72} color="#ffe6f1" outlineWidth={.035} outlineColor="#381c32" anchorX="center">VELVET LOUNGE</Text>
  <Text position={[0,6.55,4.66]} fontSize={.22} letterSpacing={.2} color={gold} anchorX="center">PRIVATE DATE NIGHT · AFTER HOURS</Text>
  {[-4.7,4.7].map(x=><group key={x} position={[x,1.7,5.2]}><mesh position={[0,.8,0]}><cylinderGeometry args={[.09,.12,1.6,10]}/><meshStandardMaterial color={gold} metalness={.55}/></mesh><mesh position={[0,1.65,0]}><sphereGeometry args={[.24,12,10]}/><meshStandardMaterial color={rose} emissive={rose} emissiveIntensity={2}/></mesh><pointLight position={[0,1.7,.2]} color={rose} intensity={.55} distance={7}/></group>)}
  <mesh position={[0,.05,7.3]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[2.5,3.2,48]}/><meshBasicMaterial color={rose} transparent opacity={.65} toneMapped={false}/></mesh>
 </group>;
}
function DistrictPathway({p}:{p:(typeof places)[number]}){
 const angle=Math.atan2(p.x,p.z),start=14.5,end=72.5,length=end-start,mid=(start+end)/2;
 const purpose:Record<string,string>={love:"ROMANTIC EXPERIENCES",bollywood:"MUSIC · DANCE · PERFORMANCE",heroes:"MARVEL HEROES · TRIVIA",knowledge:"WORLD KNOWLEDGE · QUIZZES",cinema:"MOVIES · BOLLYWOOD · FILM GAMES",velvet:"AFTER DARK · COUPLES GAMES",home:"DESIGN · BUILD · DECORATE",mystery:"CO-OP MYSTERY · INVESTIGATIONS",arcade:"ARCADE · COMPETITIVE GAMES",couplequiz:"COUPLE CHALLENGES · DATE NIGHT"};
 return <group rotation={[0,angle,0]}>
  <group position={[0,0,mid]}>
   <mesh position={[0,-.31,0]} receiveShadow><boxGeometry args={[6.2,.24,length]}/><meshStandardMaterial color="#111c25" roughness={.94}/></mesh>
   <mesh position={[0,-.175,0]}><boxGeometry args={[5.5,.08,length-.2]}/><meshStandardMaterial color="#71818a" roughness={.88}/></mesh>
   <mesh position={[-2.78,-.12,0]}><boxGeometry args={[.12,.12,length]}/><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={.3}/></mesh>
   <mesh position={[2.78,-.12,0]}><boxGeometry args={[.12,.12,length]}/><meshStandardMaterial color={p.c} emissive={p.c} emissiveIntensity={.3}/></mesh>
   {Array.from({length:9},(_,i)=><mesh key={i} position={[0,-.125,-length/2+4+i*5.8]}><boxGeometry args={[.18,.025,2.1]}/><meshStandardMaterial color="#e7e2d4" roughness={.8}/></mesh>)}
  </group>
  <group position={[0,0,mid-7]}>
   {[-3.25,3.25].map(x=><mesh key={x} position={[x,1.65,0]}><cylinderGeometry args={[.12,.16,3.3,8]}/><meshStandardMaterial color="#293943" metalness={.45}/></mesh>)}
   <mesh position={[0,3.25,0]}><boxGeometry args={[7.2,1.55,.22]}/><meshStandardMaterial color="#101c25" metalness={.25} roughness={.45}/></mesh>
   <mesh position={[0,3.25,.14]}><boxGeometry args={[6.95,1.3,.035]}/><meshStandardMaterial color={p.c} roughness={.8}/></mesh>
   <Text position={[0,3.52,.18]} fontSize={.48} maxWidth={6.5} textAlign="center" anchorX="center" color="#111c25">{p.name.toUpperCase()}</Text>
   <Text position={[0,3.08,.18]} fontSize={.22} maxWidth={6.5} textAlign="center" anchorX="center" color="#172630">{purpose[p.id]}</Text>
   <Text position={[0,3.52,-.18]} rotation={[0,Math.PI,0]} fontSize={.48} maxWidth={6.5} textAlign="center" anchorX="center" color="#111c25">{p.name.toUpperCase()}</Text>
   <Text position={[0,3.08,-.18]} rotation={[0,Math.PI,0]} fontSize={.22} maxWidth={6.5} textAlign="center" anchorX="center" color="#172630">{purpose[p.id]}</Text>
  </group>
  <mesh position={[0,.02,end-1]}><boxGeometry args={[5.8,.045,1.3]}/><meshBasicMaterial color={p.c} toneMapped={false}/></mesh>
 </group>;
}
function CentralPlaza(){
 return <group>
  <mesh position={[0,-.28,0]}><cylinderGeometry args={[15,.15,0.32,64]}/><meshStandardMaterial color="#35434b" roughness={.88}/></mesh>
  <mesh position={[0,-.105,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[11.8,12.2,64]}/><meshBasicMaterial color="#d5c8ae"/></mesh>
  <mesh position={[0,-.08,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[8.8,9.0,64]}/><meshBasicMaterial color="#7e9aa0"/></mesh>
  <mesh position={[0,.05,0]}><cylinderGeometry args={[2.2,2.4,.25,32]}/><meshStandardMaterial color="#657e87" metalness={.3} roughness={.35}/></mesh>
  <mesh position={[0,.32,0]}><cylinderGeometry args={[1.15,1.3,.35,32]}/><meshStandardMaterial color="#a8c4c6" metalness={.5} roughness={.22}/></mesh>
  <mesh position={[0,.53,0]}><sphereGeometry args={[.22,16,12]}/><meshStandardMaterial color="#d7edf1" emissive="#9acbd8" emissiveIntensity={.4}/></mesh>
  <Text position={[0,2.2,0]} fontSize={.72} color="#f5f0e6" outlineWidth={.035} outlineColor="#18252d" anchorX="center">THE COMMONS</Text>
 </group>;
}
function DistrictPlatform({p}:{p:(typeof places)[number]}){
 return <group position={[p.x,0,p.z]}>
  <mesh position={[0,-.22,0]} receiveShadow><cylinderGeometry args={[14,14,.42,48]}/><meshStandardMaterial color="#202b34" roughness={.9}/></mesh>
  <mesh position={[0,.015,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[13.15,13.45,48]}/><meshBasicMaterial color={p.c} toneMapped={false}/></mesh>
 </group>;
}
function DistrictBeacon({p,active}:{p:(typeof places)[number];active:boolean}){
 return <group position={[p.x,0,p.z]}>
  <mesh position={[0,.045,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[2.5,3.1,40]}/><meshBasicMaterial color={p.c} transparent opacity={active?.95:.42} toneMapped={false}/></mesh>
  {active&&<mesh position={[0,.06,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[3.25,3.34,40]}/><meshBasicMaterial color={p.c} transparent opacity={.75} toneMapped={false}/></mesh>}
 </group>;
}
function CityWorld({room,userId,slot,body,onNear,onEnter,onTelemetry,navigationTarget}:{room:string|null;userId:string|null;slot:number|null;body:"man"|"woman";onNear:(p:string|null)=>void;onEnter:(id:string)=>void;onTelemetry:(position:[number,number,number],yaw:number)=>void;navigationTarget:string|null}){
 const onEnterRef=useRef(onEnter);const keys=useRef<Record<string,boolean>>({}),pos=useRef(new THREE.Vector3(slot===1?-2:slot===2?2:0,0,0)),yaw=useRef(0),avatar=useRef<THREE.Group>(null),remote=useRef<THREE.Group>(null),movingRef=useRef(false),runningRef=useRef(false);const [moving,setMoving]=useState(false),[running,setRunning]=useState(false);const nearRef=useRef<string|null>(null);const {camera,gl}=useThree();const cameraYaw=useRef(0),cameraPitch=useRef(.16);const telemetryAt=useRef(0);const {remotePlayer,sendPosition}=useRoomMultiplayer(room,userId,slot);
 useEffect(()=>{onEnterRef.current=onEnter;},[onEnter]);
 const blocks=useMemo(()=>[] as {x:number;z:number;w:number;h:number;d:number;color:string;name?:string}[],[]);
 const buildingBounds=useMemo(()=>[...blocks.map(b=>new THREE.Box3(new THREE.Vector3(b.x-b.w/2,0,b.z-b.d/2),new THREE.Vector3(b.x+b.w/2,b.h,b.z+b.d/2))),...destinationPlaces.map(p=>new THREE.Box3(new THREE.Vector3(p.x-5.2,0,p.z-4.35),new THREE.Vector3(p.x+5.2,11,p.z+4.35)))],[blocks]);
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="e"&&nearRef.current)onEnterRef.current(nearRef.current);};
  const up=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false;};
  const element=gl.domElement;let dragging=false,lastX=0,lastY=0;
  const pointerDown=(e:PointerEvent)=>{if(e.button!==2)return;dragging=true;lastX=e.clientX;lastY=e.clientY;element.setPointerCapture?.(e.pointerId);};
  const pointerMove=(e:PointerEvent)=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;cameraYaw.current-=dx*.006;cameraPitch.current=THREE.MathUtils.clamp(cameraPitch.current+dy*.004,-.42,.68);};
  const pointerUp=()=>{dragging=false;};
  const context=(e:Event)=>e.preventDefault();
  window.addEventListener("keydown",down);window.addEventListener("keyup",up);
  element.addEventListener("pointerdown",pointerDown);window.addEventListener("pointermove",pointerMove);window.addEventListener("pointerup",pointerUp);element.addEventListener("contextmenu",context);
  return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);element.removeEventListener("pointerdown",pointerDown);window.removeEventListener("pointermove",pointerMove);window.removeEventListener("pointerup",pointerUp);element.removeEventListener("contextmenu",context);};
 },[gl]);
 useFrame(({clock},dt)=>{
  const d=Math.min(dt,.04);
  if(keys.current.a||keys.current.arrowleft)yaw.current+=d*1.8;
  if(keys.current.d||keys.current.arrowright)yaw.current-=d*1.8;
  const currentYaw=yaw.current+cameraYaw.current,moveForward=new THREE.Vector3(Math.sin(currentYaw),0,Math.cos(currentYaw)),v=new THREE.Vector3();
  if(keys.current.w||keys.current.arrowup)v.add(moveForward);if(keys.current.s||keys.current.arrowdown)v.sub(moveForward);
  
  if(v.lengthSq()>1)v.normalize();
  const speed=keys.current.shift?4.5:2.2,next=pos.current.clone().addScaledVector(v,speed*d);
  next.x=THREE.MathUtils.clamp(next.x,-108,108);next.z=THREE.MathUtils.clamp(next.z,-108,108);
  const radius=.72;
  const blocked=(x:number,z:number)=>buildingBounds.some((box,index)=>{const inside=x>box.min.x-radius&&x<box.max.x+radius&&z>box.min.z-radius&&z<box.max.z+radius;if(!inside)return false;if(index>=blocks.length){const p=destinationPlaces[index-blocks.length];return !(p&&Math.abs(x-p.x)<1.25&&z>p.z+3.15);}return true;});
  if(!blocked(next.x,pos.current.z))pos.current.x=next.x;
  if(!blocked(pos.current.x,next.z))pos.current.z=next.z;
  const movingNow=v.lengthSq()>.01;
  if(movingNow!==movingRef.current){movingRef.current=movingNow;setMoving(movingNow);}
  const runningNow=movingNow&&Boolean(keys.current.shift);if(runningNow!==runningRef.current){runningRef.current=runningNow;setRunning(runningNow);}
  if(avatar.current){avatar.current.position.copy(pos.current);if(movingNow)avatar.current.rotation.y=Math.atan2(v.x,v.z);else avatar.current.rotation.y=currentYaw;}
  const near=places.find(p=>Math.hypot(pos.current.x-p.x,pos.current.z-p.z)<13)?.id??null;if(near!==nearRef.current){nearRef.current=near;onNear(near);}
  sendPosition([pos.current.x,0,pos.current.z],avatar.current?.rotation.y??currentYaw,movingNow,body);
  if(clock.elapsedTime-telemetryAt.current>.5){telemetryAt.current=clock.elapsedTime;onTelemetry([pos.current.x,0,pos.current.z],currentYaw);}
  const lookAt=new THREE.Vector3(pos.current.x,1.45,pos.current.z),cameraTarget=new THREE.Vector3(pos.current.x-Math.sin(currentYaw)*9,4.7+cameraPitch.current*6,pos.current.z-Math.cos(currentYaw)*9);
  const rayDirection=cameraTarget.clone().sub(lookAt).normalize(),ray=new THREE.Ray(lookAt,rayDirection);let nearest=lookAt.distanceTo(cameraTarget);
  for(const box of buildingBounds){const hit=ray.intersectBox(box,new THREE.Vector3());if(hit){const distance=lookAt.distanceTo(hit);if(distance<nearest&&distance>.8)nearest=distance;}}
  if(nearest<lookAt.distanceTo(cameraTarget))cameraTarget.copy(lookAt).addScaledVector(rayDirection,Math.max(.9,nearest-.65));
  camera.position.lerp(cameraTarget,1-Math.exp(-d*5));camera.lookAt(lookAt);
  if(remote.current&&remotePlayer){remote.current.position.lerp(new THREE.Vector3(...remotePlayer.position),1-Math.exp(-d*8));remote.current.rotation.y=remotePlayer.rotation;}
 });
 return <><color attach="background" args={["#a9c2cb"]}/><fog attach="fog" args={["#a9c2cb",118,245]}/><Sky distance={450000} sunPosition={[95,28,80]} inclination={.49} azimuth={.22} turbidity={7.5} rayleigh={2.4} mieCoefficient={.004} mieDirectionalG={.82}/><ambientLight intensity={.42}/><hemisphereLight args={["#dcebf4","#263a31",1.05]}/><directionalLight position={[-45,90,35]} intensity={2.65} color="#fff0d8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-90} shadow-camera-right={90} shadow-camera-top={90} shadow-camera-bottom={-90} shadow-bias={-0.00012}/><directionalLight position={[65,32,-70]} intensity={.48} color="#9ec7e4"/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.5,0]}><planeGeometry args={[280,280]}/><meshStandardMaterial color="#29343b" roughness={0.94}/></mesh>
 <CentralPlaza/>{places.map(p=><Fragment key={p.id}><DistrictPathway p={p}/><DistrictPlatform p={p}/><DistrictBeacon p={p} active={navigationTarget===p.id}/><DestinationSignage p={p}/></Fragment>)}
 
 {places.filter(p=>!cityAssets.some(a=>a.id===p.id)&&p.id!=="velvet").map(p=><CityDistrict key={p.id} p={p}/>)}<VelvetLoungeModel/>{cityAssets.map(asset=><StreamedCityAsset key={asset.id} url={asset.url} position={asset.position} scale={asset.scale} rotation={asset.rotation}/>)}
 <group ref={avatar}><Avatar body={body} moving={moving} running={running}/><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.72,.94,40]}/><meshBasicMaterial color="#62e6f1" toneMapped={false}/></mesh><Text position={[0,3.35,0]} rotation={[0,Math.PI,0]} fontSize={.34} color="#c8fbff" outlineWidth={.04} outlineColor="#08212a">YOU</Text></group>{remotePlayer&&<group ref={remote}><Avatar body={remotePlayer.character} moving={remotePlayer.moving}/><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.72,.94,40]}/><meshBasicMaterial color="#f3c56e"/></mesh><Text position={[0,3.35,0]} rotation={[0,Math.PI,0]} fontSize={.32} color="#ffe2a2" outlineWidth={.04} outlineColor="#2a1d0b">PARTNER</Text></group>}
 </>;
}
function CityExploreInner(){const params=useSearchParams(),room=params.get("room");const graphics=useWorldPerformance();const [player,setPlayer]=useState<{id:string|null;slot:number|null;body:"man"|"woman"}|null>(null),[error,setError]=useState(""),[near,setNear]=useState<string|null>(null);const [showDistricts,setShowDistricts]=useState(false);const [navigationTarget,setNavigationTarget]=useState<string|null>(null);const [telemetry,setTelemetry]=useState<{x:number;z:number;yaw:number}>({x:0,z:0,yaw:0});useEffect(()=>{let alive=true;async function load(){const s=createClient(),{data:{user}}=await s.auth.getUser();if(!room){if(alive)setPlayer({id:null,slot:null,body:"man"});return;}if(!user){setError("Sign in through the lobby first, then create or join a room.");return;}const {data,error}=await s.from("room_players").select("user_id,character_slot,character_choice").eq("room_id",room).eq("user_id",user.id).maybeSingle();if(error||!data){setError("This account is not a member of this room.");return;}if(alive)setPlayer({id:user.id,slot:data.character_slot,body:data.character_choice==="woman"?"woman":"man"});}void load();return()=>{alive=false;};},[room]);const selected=places.find(p=>p.id===near);const target=places.find(p=>p.id===navigationTarget);const targetDistance=target?Math.round(Math.hypot(target.x-telemetry.x,target.z-telemetry.z)):null;const mapMarkers=places.map(p=>{const dx=p.x-telemetry.x,dz=p.z-telemetry.z,rx=dx*Math.cos(telemetry.yaw)-dz*Math.sin(telemetry.yaw),forward=dx*Math.sin(telemetry.yaw)+dz*Math.cos(telemetry.yaw),length=Math.hypot(rx,forward),scale=length>0?Math.min(1,76/(length*.55)):1;return {p,x:100+rx*.55*scale,y:100-forward*.55*scale,distance:Math.round(length)};});if(error)return <main className="grid min-h-screen place-items-center bg-[#081421] text-white"><div className="text-center"><p>{error}</p><a href="/play" className="mt-4 inline-block text-rose-200">Return to lobby</a></div></main>;if(!player)return <main className="grid min-h-screen place-items-center bg-[#081421] text-white">Loading city…</main>;return <main className="relative h-[100svh] overflow-hidden bg-[#081421] text-white">
 <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4">
  <div className="pointer-events-auto flex items-center gap-3"><a href={"/city?room="+room} aria-label="Back to city map" className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/35 text-lg text-white/80 backdrop-blur">‹</a><div><div className="text-[9px] font-semibold tracking-[.28em] text-white/65">THE TWO OF US</div><div className="text-sm font-medium tracking-wide text-white">CITY DISTRICT</div></div></div>
  <div className="pointer-events-auto flex items-center gap-2"><span className="rounded-full border border-white/15 bg-black/35 px-3 py-2 text-[9px] tracking-wider text-white/75 backdrop-blur">{player.body.toUpperCase()} · P{player.slot??1}</span><button onClick={()=>graphics.setAutomatic(!graphics.automatic)} className="rounded-full border border-white/15 bg-black/35 px-3 py-2 text-[9px] tracking-wider text-white/75 backdrop-blur">{graphics.fps||"--"} FPS</button><button onClick={()=>setShowDistricts(true)} className="rounded-full border border-white/20 bg-black/45 px-3 py-2 text-[9px] tracking-wider text-white/90 backdrop-blur">DESTINATIONS</button></div>
 </div>
 <div className="pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/15 bg-[#071018]/55 px-5 py-2 text-[9px] tracking-widest text-white/75 backdrop-blur"><span className="text-white">WASD</span> MOVE <span className="mx-2 text-white/30">·</span> <span className="text-white">SHIFT</span> RUN <span className="mx-2 text-white/30">·</span> <span className="text-white">RIGHT DRAG</span> LOOK</div>
 {selected&&<div className="pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 rounded-lg border border-white/15 bg-[#071018]/70 px-4 py-2 text-center backdrop-blur"><div className="text-[10px] font-semibold tracking-wider text-white">{selected.name.toUpperCase()}</div><div className="mt-1 text-[8px] tracking-widest text-white/60">PRESS E TO ENTER</div></div>}
 <div className="absolute bottom-5 right-5 z-10"><a href={"/drive/strada?room="+room} className="rounded-full border border-white/15 bg-black/45 px-4 py-2 text-[9px] tracking-widest text-white/85 backdrop-blur">ROAD TRIP</a></div>
 {showDistricts&&<div className="absolute inset-0 z-30 grid place-items-center bg-[#050b11]/75 p-5 backdrop-blur-sm"><section className="w-full max-w-xl rounded-xl border border-white/15 bg-[#101923]/95 p-5 shadow-2xl"><div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] tracking-[.25em] text-white/50">CITY WAYPOINTS</p><h2 className="mt-1 text-xl font-medium text-white">Choose destination</h2></div><button onClick={()=>setShowDistricts(false)} className="rounded-full border border-white/15 px-3 py-2 text-xs text-white/80">CLOSE ✕</button></div><div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">{places.map(p=><button key={p.id} onClick={()=>{setNavigationTarget(p.id);setShowDistricts(false);}} className={"rounded-lg border px-3 py-3 text-left transition "+(navigationTarget===p.id?"border-white/40 bg-white/10":"border-white/10 bg-black/20 hover:bg-white/[.06]")}><span className="block text-xs text-white">{p.name}</span><span className="mt-1 block text-[8px] tracking-widest text-white/45">SET WAYPOINT →</span></button>)}</div></section></div>}
 <Canvas shadows={false} dpr={graphics.dpr} gl={{antialias:false,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.12}} camera={{position:[0,7,18],fov:49}}><Suspense fallback={null}><CityWorld room={room!} userId={player.id} slot={player.slot} body={player.body} onNear={setNear} onTelemetry={(position,yaw)=>setTelemetry({x:position[0],z:position[2],yaw})} navigationTarget={navigationTarget} onEnter={id=>{try{sessionStorage.setItem("two-of-us-city-position",JSON.stringify({x:telemetry.x,z:telemetry.z}));}catch{}const p=places.find(x=>x.id===id);if(!p)return;const query=new URLSearchParams();if(room)query.set("room",room);const separator=p.href.includes("?")?"&":"?";location.href=p.href+(query.size?separator+query.toString():"");}}/></Suspense></Canvas>
 </main>}
export default function CityExplorePage(){return <Suspense fallback={<div className="min-h-screen bg-[#081421]"/>}><CityExploreInner/></Suspense>}
