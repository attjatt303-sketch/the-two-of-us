"use client";

import "../../lib/polyfills/progress-event";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sky, Text, useAnimations, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useSearchParams } from "next/navigation";
import { createClient } from "../../utils/supabase/client";
import { useRoomMultiplayer } from "../../hooks/useRoomMultiplayer";
import { useWorldPerformance } from "../../hooks/useWorldPerformance";
import { getSurfaceMaps } from "../../lib/world/surface-materials";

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
  {id:"love",url:"/models/city-pbr/park.glb",position:[-42,0,-42] as [number,number,number],scale:4.5,rotation:0},
 {id:"bollywood",url:"/models/city-pbr/shopping-mall.glb",position:[0,0,-58] as [number,number,number],scale:4.5,rotation:0},
 {id:"heroes",url:"/models/city-pbr/office-tower.glb",position:[48,0,-42] as [number,number,number],scale:4.5,rotation:0},
 {id:"knowledge",url:"/models/city-pbr/library.glb",position:[58,0,0] as [number,number,number],scale:4.5,rotation:0},
 {id:"cinema",url:"/models/city-pbr/restaurant.glb",position:[48,0,46] as [number,number,number],scale:4.5,rotation:0},
 {id:"home",url:"/models/city-pbr/dream-home.glb",position:[-42,0,48] as [number,number,number],scale:4.5,rotation:0},
 {id:"mystery",url:"/models/city-pbr/hospital.glb",position:[-60,0,0] as [number,number,number],scale:4.5,rotation:0}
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
 useFrame(()=>{const distance=camera.position.distanceTo(anchor);if(!active.current&&distance<78){active.current=true;setVisible(true);}else if(active.current&&distance>112){active.current=false;setVisible(false);}});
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
 useEffect(()=>{
  const old=previous.current;
  if(old&&old!==action)old.fadeOut(.2);
  if(action){action.reset();action.enabled=true;action.setEffectiveWeight(1);action.setEffectiveTimeScale(1);action.setLoop(THREE.LoopRepeat,Infinity);action.clampWhenFinished=false;action.fadeIn(.2).play();previous.current=action;}
  else previous.current=null;
  return()=>{if(action)action.fadeOut(.12);};
 },[action]);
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
function CityBuilding({b,i}:{b:{x:number;z:number;w:number;h:number;d:number;color:string;name?:string};i:number}) {
 const palettes=["#d2c2aa","#879da4","#aa918b","#9398ad","#b99e79","#718d88"],accents=["#dca45f","#cb7180","#5b9b91","#8c83b8","#78a9bd","#c28e61"];
 const texture=getCityFacadeTexture(),accent=accents[i%accents.length],style=i%6;
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:palettes[i%palettes.length],map:texture,roughness:.76,metalness:.08}),[i,texture]);
 const trim=useMemo(()=>new THREE.MeshStandardMaterial({color:i%2?"#394953":"#5c625f",roughness:.68,metalness:.18}),[i]);
 const glass=useMemo(()=>new THREE.MeshPhysicalMaterial({color:style%2?"#8aaeb9":"#547888",roughness:.22,metalness:.22,clearcoat:.65}),[style]);
 const roof=useMemo(()=>new THREE.MeshStandardMaterial({color:accent,roughness:.62,metalness:.18}),[accent]);
 const floors=Math.max(2,Math.floor(b.h/3.4));
 return <group position={[b.x,0,b.z]}>
  <mesh position={[0,b.h/2,0]} material={material} castShadow receiveShadow><boxGeometry args={[b.w,b.h,b.d]}/></mesh>
  <mesh position={[0,.35,0]} material={trim} castShadow><boxGeometry args={[b.w+.5,.7,b.d+.5]}/></mesh>
  <mesh position={[0,b.h+.13,0]} material={trim}><boxGeometry args={[b.w+.42,.26,b.d+.42]}/></mesh>
  {style===0&&<><mesh position={[0,b.h+.85,0]} material={glass}><boxGeometry args={[b.w*.62,1.4,b.d*.62]}/></mesh><mesh position={[0,b.h+1.6,0]} material={roof}><cylinderGeometry args={[.35,.35,.18,16]}/></mesh></>}
  {style===1&&<><mesh position={[0,b.h+.6,0]} material={roof}><coneGeometry args={[Math.min(b.w,b.d)*.48,1.2,4]}/></mesh><mesh position={[0,b.h+.22,0]} material={trim}><boxGeometry args={[b.w*.82,.2,b.d*.82]}/></mesh></>}
  {style===2&&<><mesh position={[0,b.h+.7,0]} material={trim}><boxGeometry args={[b.w*.45,1.1,b.d*.45]}/></mesh><mesh position={[0,b.h+.3,0]} material={roof}><boxGeometry args={[b.w*.9,.18,b.d*.9]}/></mesh></>}
  {style===3&&<><mesh position={[0,b.h+.4,0]} material={glass}><cylinderGeometry args={[Math.min(b.w,b.d)*.28,Math.min(b.w,b.d)*.3,.8,16]}/></mesh><mesh position={[0,b.h+.9,0]} material={roof}><cylinderGeometry args={[.16,.16,.9,10]}/></mesh></>}
  {style===4&&<><mesh position={[0,b.h+.55,0]} material={trim}><boxGeometry args={[b.w*.72,.85,b.d*.72]}/></mesh><mesh position={[0,b.h+1.02,0]} material={roof}><boxGeometry args={[b.w*.42,.12,b.d*.42]}/></mesh></>}
  {style===5&&<><mesh position={[0,b.h+.48,0]} material={roof}><torusGeometry args={[Math.min(b.w,b.d)*.3,.18,8,28]}/></mesh><mesh position={[0,b.h+.22,0]} material={trim}><boxGeometry args={[b.w*.88,.18,b.d*.88]}/></mesh></>}
  {Array.from({length:floors},(_,floor)=><group key={floor} position={[0,1.25+floor*3.1,b.d/2+.055]}>
   <mesh material={glass}><boxGeometry args={[b.w*.68,1.65,.07]}/></mesh>
   <mesh position={[0,-.94,.04]} material={trim}><boxGeometry args={[b.w*.78,.12,.22]}/></mesh>
   {style===1&&<mesh position={[0,-.28,.14]} material={roof}><boxGeometry args={[b.w*.78,.12,.34]}/></mesh>}
  </group>)}
  {Array.from({length:Math.max(2,Math.floor(b.w/2.2))},(_,j)=><mesh key={"fin"+j} position={[-b.w/2+.5+j*(b.w-1)/Math.max(1,Math.floor(b.w/2.2)-1),b.h/2,b.d/2+.08]} material={trim}><boxGeometry args={[.12,b.h,.16]}/></mesh>)}
  <mesh position={[0,1.35,b.d/2+.16]} material={trim}><boxGeometry args={[Math.min(3.2,b.w*.56),2.2,.18]}/></mesh>
  <mesh position={[0,1.4,b.d/2+.27]} material={glass}><boxGeometry args={[Math.min(2.7,b.w*.46),1.55,.045]}/></mesh>
  {b.name&&<group position={[0,b.h+1.15,b.d/2+.12]}>
   <mesh><boxGeometry args={[Math.min(7,b.w+1.2),.95,.2]}/><meshStandardMaterial color="#111c25" metalness:.28 roughness:.34/></mesh>
   <Text position={[0,-.04,.12]} fontSize={Math.min(.48,Math.max(.25,b.w*.055))} maxWidth={b.w+.4} textAlign="center" color="#f7e5bf" outlineWidth={.025} outlineColor="#101820" anchorX="center">{b.name}</Text>
  </group>}
 </group>;
}:{b:{x:number;z:number;w:number;h:number;d:number;color:string};i:number}) {
 const palettes=["#d2c2aa","#879da4","#aa918b","#9398ad","#b99e79"];
 const accent=["#dca45f","#cb7180","#5b9b91","#8c83b8","#78a9bd"][i%5];
 const texture=getCityFacadeTexture();
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:palettes[i%palettes.length],map:texture,roughness:.78,metalness:.08}),[i,texture]);
 const trim=useMemo(()=>new THREE.MeshStandardMaterial({color:i%2?"#394953":"#5c625f",roughness:.72,metalness:.16}),[i]);
 const roof=useMemo(()=>new THREE.MeshStandardMaterial({color:accent,roughness:.68,metalness:.12}),[accent]);
 const style=i%4;
 return <group position={[b.x,0,b.z]}>
  <mesh position={[0,b.h/2,0]} material={material}><boxGeometry args={[b.w,b.h,b.d]}/></mesh>
  <mesh position={[0,b.h+.13,0]} material={trim}><boxGeometry args={[b.w+.55,.26,b.d+.55]}/></mesh>
  {style===0?<mesh position={[0,b.h+.55,0]} material={trim}><boxGeometry args={[b.w*.48,.62,b.d*.5]}/></mesh>:style===1?<mesh position={[0,b.h+.38,0]} material={roof}><cylinderGeometry args={[Math.min(b.w,b.d)*.31,Math.min(b.w,b.d)*.36,.58,12]}/></mesh>:style===2?<mesh position={[0,b.h+.48,0]} material={trim}><boxGeometry args={[b.w*.72,.5,b.d*.68]}/></mesh>:<mesh position={[0,b.h+.5,0]} material={roof}><torusGeometry args={[Math.min(b.w,b.d)*.24,.13,6,20]}/></mesh>}
  <mesh position={[0,.48,b.d/2+.035]} material={trim}><boxGeometry args={[b.w*.82,.96,.08]}/></mesh>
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
function CityNPC({index,origin,scale=1}:{index:number;origin:[number,number,number];scale?:number}) {
 const root=useRef<THREE.Group>(null),phase=useRef(index*1.7);
 useFrame(({clock},dt)=>{if(!root.current)return;const t=clock.elapsedTime*.22+phase.current,r=2.1+(index%4)*.55;root.current.position.x=THREE.MathUtils.damp(root.current.position.x,origin[0]+Math.sin(t*.65)*r,1.7,dt);root.current.position.z=THREE.MathUtils.damp(root.current.position.z,origin[2]+Math.cos(t*.65)*r,1.7,dt);root.current.rotation.y=Math.atan2(Math.cos(t*.65),-Math.sin(t*.65));});
 return <group ref={root} position={origin} scale={scale}><Avatar body={index%2===0?"man":"woman"} moving/></group>;
}
function AmbientCrowd() {
 const people=useMemo(()=>Array.from({length:6},(_,i)=>{const a=i*2.399,r=17+(i%3)*6;return {p:[Math.cos(a)*r,0,Math.sin(a)*r] as [number,number,number],scale:.92+(i%3)*.05};}),[]);
 return <>{people.map((p,i)=><CityNPC key={i} index={i} origin={p.p} scale={p.scale}/>)}</>;
}:{index:number;origin:[number,number,number];shirt:string;skin:string;hair:string;scale?:number}) {
 const root=useRef<THREE.Group>(null),ll=useRef<THREE.Group>(null),rr=useRef<THREE.Group>(null),la=useRef<THREE.Group>(null),ra=useRef<THREE.Group>(null);
 useFrame(({clock},dt)=>{if(!root.current)return;const t=clock.elapsedTime*.55+index*1.7,r=2.5+(index%4)*.55;root.current.position.x=THREE.MathUtils.damp(root.current.position.x,origin[0]+Math.sin(t*.45)*r,2,dt);root.current.position.z=THREE.MathUtils.damp(root.current.position.z,origin[2]+Math.cos(t*.45)*r,2,dt);root.current.rotation.y=Math.atan2(Math.cos(t*.45),-Math.sin(t*.45));const step=Math.sin(t*2.8)*.34;if(ll.current)ll.current.rotation.x=step;if(rr.current)rr.current.rotation.x=-step;if(la.current)la.current.rotation.x=-step*.65;if(ra.current)ra.current.rotation.x=step*.65;});
 const trouser=["#303642","#344a55","#51483f","#343447"][index%4],shoe="#171e25";
 return <group ref={root} position={origin} scale={scale}>
  <mesh position={[0,.88,0]} castShadow><capsuleGeometry args={[.29,.72,5,10]}/><meshStandardMaterial color={shirt} roughness={.72}/></mesh>
  <mesh position={[0,1.3,.012]}><boxGeometry args={[.48,.28,.3]}/><meshStandardMaterial color={shirt} roughness={.8}/></mesh>
  <mesh position={[0,1.48,0]}><cylinderGeometry args={[.075,.085,.18,10]}/><meshStandardMaterial color={skin}/></mesh>
  <mesh position={[0,1.72,0]} castShadow><sphereGeometry args={[.235,16,12]}/><meshStandardMaterial color={skin} roughness={.8}/></mesh>
  <mesh position={[0,1.84,-.035]}><sphereGeometry args={[.24,14,10,0,Math.PI*2,0,Math.PI*.5]}/><meshStandardMaterial color={hair} roughness={.9}/></mesh>
  <mesh position={[0,1.73,.213]}><boxGeometry args={[.16,.055,.025]}/><meshStandardMaterial color="#282321"/></mesh>
  <mesh position={[0,1.02,.285]}><boxGeometry args={[.055,.56,.025]}/><meshStandardMaterial color={index%3===0?"#d7bd91":"#28323a"} roughness={.7}/></mesh>
  <mesh position={[-.18,1.04,.23]}><boxGeometry args={[.19,.2,.035]}/><meshStandardMaterial color={shirt} roughness={.78}/></mesh>
  <mesh position={[0,1.27,.18]} rotation={[0,0,Math.PI]}><coneGeometry args={[.13,.2,4]}/><meshStandardMaterial color={index%2?"#d5c4a8":"#273744"} roughness={.82}/></mesh>
  {[-.245,.245].map(x=><mesh key={"ear"+x} position={[x,1.72,0]}><sphereGeometry args={[.065,8,7]}/><meshStandardMaterial color={skin} roughness={.86}/></mesh>)}
  {[-.075,.075].map(x=><mesh key={"brow"+x} position={[x,1.795,.218]} rotation={[0,0,x<0?-.12:.12]}><boxGeometry args={[.065,.018,.018]}/><meshStandardMaterial color={hair} roughness={.9}/></mesh>)}
  {[-.075,.075].map(x=><mesh key={x} position={[x,1.75,.218]}><sphereGeometry args={[.018,8,6]}/><meshStandardMaterial color="#17191b"/></mesh>)}
  <mesh position={[0,1.68,.245]}><sphereGeometry args={[.025,8,6]}/><meshStandardMaterial color={skin}/></mesh>
  <group ref={la} position={[-.31,1.15,0]}><mesh position={[0,-.25,0]} castShadow><capsuleGeometry args={[.09,.43,4,8]}/><meshStandardMaterial color={shirt}/></mesh><mesh position={[0,-.51,.01]}><sphereGeometry args={[.085,8,6]}/><meshStandardMaterial color={skin}/></mesh></group>
  <group ref={ra} position={[.31,1.15,0]}><mesh position={[0,-.25,0]} castShadow><capsuleGeometry args={[.09,.43,4,8]}/><meshStandardMaterial color={shirt}/></mesh><mesh position={[0,-.51,.01]}><sphereGeometry args={[.085,8,6]}/><meshStandardMaterial color={skin}/></mesh></group>
  <group ref={ll} position={[-.13,.52,0]}><mesh position={[0,-.24,0]} castShadow><capsuleGeometry args={[.115,.48,4,8]}/><meshStandardMaterial color={trouser}/></mesh><mesh position={[0,-.51,.12]}><boxGeometry args={[.2,.12,.34]}/><meshStandardMaterial color={shoe}/></mesh></group>
  <group ref={rr} position={[.13,.52,0]}><mesh position={[0,-.24,0]} castShadow><capsuleGeometry args={[.115,.48,4,8]}/><meshStandardMaterial color={trouser}/></mesh><mesh position={[0,-.51,.12]}><boxGeometry args={[.2,.12,.34]}/><meshStandardMaterial color={shoe}/></mesh></group>
  {index%5===0&&<mesh position={[.2,1.08,-.17]} rotation={[0,0,-.12]}><boxGeometry args={[.24,.38,.12]}/><meshStandardMaterial color="#7b5643" roughness={.9}/></mesh>}
 </group>;
}
function AmbientCrowd() {
 const people=useMemo(()=>{const shirts=["#c76f55","#497c91","#d0a34e","#7d6ca6","#4f886e","#c47d9c","#6d7783","#b7a78e"],skins=["#e7b995","#c9906e","#a96e4e","#71452f","#d9a27e"],hair=["#241c1a","#4c3328","#b98b55","#252a32"];return Array.from({length:10},(_,i)=>{const a=i*2.399,r=13+(i%5)*5;let x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%4===0){x=Math.round(x/18)*18+(x>0?-5:5);z=Math.round(z/18)*18+(z>0?-5:5);}return {p:[x,0,z] as [number,number,number],shirt:shirts[i%shirts.length],skin:skins[i%skins.length],hair:hair[i%hair.length],scale:.86+(i%4)*.07};});},[]);
 return <>{people.slice(0,6).map((p,i)=><CityNPC key={i} index={i} origin={p.p} shirt={p.shirt} skin={p.skin} hair={p.hair} scale={p.scale}/>)}</>;
}

function StreetLamp({x,z}:{x:number;z:number}){return <group position={[x,0,z]}><mesh position={[0,2.45,0]}><cylinderGeometry args={[.07,.11,4.9,7]}/><meshStandardMaterial color="#26313b" metalness={.5}/></mesh><mesh position={[.42,4.85,0]} rotation={[0,0,-.3]}><boxGeometry args={[1,.08,.08]}/><meshStandardMaterial color="#26313b"/></mesh><mesh position={[.82,4.7,0]}><sphereGeometry args={[.17,10,10]}/><meshStandardMaterial color="#ffe0a2" emissive="#ffc56f" emissiveIntensity={2}/></mesh><pointLight position={[.82,4.6,0]} color="#ffd49a" intensity={.35} distance={7}/></group>;}
function CityTree({x,z}:{x:number;z:number}){return <group position={[x,0,z]}>
 <mesh position={[0,1.45,0]} castShadow><cylinderGeometry args={[.18,.34,2.9,9]}/><meshStandardMaterial color="#60462f" roughness={1}/></mesh>
 {Array.from({length:7},(_,i)=>{const a=i*2.399,r=.25+(i%3)*.26;return <group key={i} position={[Math.cos(a)*r,2.2+(i%3)*.56,Math.sin(a)*r]}><mesh castShadow><icosahedronGeometry args={[1.05-(i%3)*.12,2]}/><meshStandardMaterial color={["#2f654c","#3e7958","#527f5b"][i%3]} roughness={1}/></mesh></group>;})}
 <mesh position={[0,.12,0]}><cylinderGeometry args={[.82,.9,.22,10]}/><meshStandardMaterial color="#72685a" roughness={.9}/></mesh>
 </group>;}

function CityVegetation(){
 const trunks=useRef<THREE.InstancedMesh>(null),crowns=useRef<THREE.InstancedMesh>(null);
 const trees=useMemo(()=>{const out:{x:number;z:number;scale:number}[]=[];for(let i=0;i<18;i++){const v=-96+i*11;out.push({x:v,z:-96,scale:.85+(i%4)*.1},{x:v,z:96,scale:.9+(i%3)*.12});const q=-84+i*10;out.push({x:-96,z:q,scale:.9+(i%4)*.08},{x:96,z:q,scale:.85+(i%3)*.1});}for(let i=0;i<10;i++){const a=i*Math.PI/5;out.push({x:-42+Math.cos(a)*13,z:-42+Math.sin(a)*13,scale:1.05},{x:-42+Math.cos(a)*13,z:48+Math.sin(a)*13,scale:.92});}return out;},[]);
 useEffect(()=>{if(!trunks.current||!crowns.current)return;const dummy=new THREE.Object3D();trees.forEach((tree,i)=>{dummy.position.set(tree.x,1.1*tree.scale,tree.z);dummy.scale.setScalar(tree.scale);dummy.rotation.set(0,(i%7)*.3,0);dummy.updateMatrix();trunks.current!.setMatrixAt(i,dummy.matrix);dummy.position.y=2.65*tree.scale;dummy.scale.set(tree.scale*1.18,tree.scale*1.32,tree.scale*1.18);dummy.updateMatrix();crowns.current!.setMatrixAt(i,dummy.matrix);});trunks.current.instanceMatrix.needsUpdate=true;crowns.current.instanceMatrix.needsUpdate=true;},[trees]);
 return <group><instancedMesh ref={trunks} args={[new THREE.CylinderGeometry(.14,.25,2.2,7),new THREE.MeshStandardMaterial({color:"#624832",roughness:1}),trees.length]} castShadow/><instancedMesh ref={crowns} args={[new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:"#477b5a",roughness:1}),trees.length]} castShadow/></group>;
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
  <mesh geometry={geometry} position={[0,-.44,0]} receiveShadow>
   <meshStandardMaterial color="#303a42" roughness={.94}/>
  </mesh>
  <instancedMesh ref={padRef} args={[new THREE.PlaneGeometry(9.82,9.82),new THREE.MeshStandardMaterial({color:"#aaa99f",roughness:.92}),blocks.length]} receiveShadow/>
  <instancedMesh ref={dashRef} args={[new THREE.BoxGeometry(.14,.018,2.6),new THREE.MeshStandardMaterial({color:"#d9cba9",roughness:.82}),dashes.length]} receiveShadow={false}/>
 </group>;
}
function Skyline(){const towers=useMemo(()=>Array.from({length:44},(_,i)=>{const a=i*Math.PI*2/44,r=138+(i%4)*5;return {x:Math.cos(a)*r,z:Math.sin(a)*r,h:18+(i*17)%36,w:7+(i%3)*3};}),[]);return <group>{towers.map((b,i)=><group key={i} position={[b.x,b.h/2-1,b.z]}><mesh><boxGeometry args={[b.w,b.h,b.w]}/><meshStandardMaterial color={["#56616a","#6b777a","#495967"][i%3]} roughness={.95}/></mesh><mesh position={[0,b.h/2+.2,0]}><boxGeometry args={[b.w*.7,.4,b.w*.7]}/><meshStandardMaterial color="#374650"/></mesh></group>)}</group>;}
function VelvetLoungeModel(){
 const gold="#d6b17b",rose="#d86fa7",dark="#211622";
 return <group position={[0,0,60]}>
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
function DistrictBeacon({p,active}:{p:(typeof places)[number];active:boolean}){
 return <group position={[p.x,0,p.z]}>
  <mesh position={[0,.045,0]} rotation={[-Math.PI/2,0,0]}>
   <ringGeometry args={[2.5,3.1,40]}/>
   <meshBasicMaterial color={p.c} transparent opacity={active ? .95 : .58} toneMapped={false}/>
  </mesh>
  <mesh position={[0,5.5,0]}>
   <cylinderGeometry args={[.045,.22,10.5,8,1,true]}/>
   <meshBasicMaterial color={p.c} transparent opacity={active ? .22 : .12} depthWrite={false} toneMapped={false}/>
  </mesh>
  <mesh position={[0,10.9,0]}>
   <octahedronGeometry args={[.72,0]}/>
   <meshBasicMaterial color={p.c} toneMapped={false}/>
  </mesh>
  <Text position={[0,12.2,0]} fontSize={1.05} color="#fff8ee" outlineWidth={.075} outlineColor="#101820" anchorX="center" maxWidth={14}>
   {p.id==="velvet"?"VELVET LOUNGE · SPICY":p.name.toUpperCase()}
  </Text>
  <Text position={[0,11.05,0]} fontSize={.55} color={p.c} outlineWidth={.035} outlineColor="#101820" anchorX="center">
   {active ? "WAYPOINT" : "DESTINATION"}
  </Text>
 </group>;
}
function CityWorld({room,userId,slot,body,onNear,onEnter,onTelemetry,navigationTarget}:{room:string|null;userId:string|null;slot:number|null;body:"man"|"woman";onNear:(p:string|null)=>void;onEnter:(id:string)=>void;onTelemetry:(position:[number,number,number],yaw:number)=>void;navigationTarget:string|null}){
 const groundMaps=useMemo(()=>getSurfaceMaps("concrete"),[]);const keys=useRef<Record<string,boolean>>({}),pos=useRef(new THREE.Vector3(slot===1?-2:slot===2?2:0,0,0)),yaw=useRef(0),avatar=useRef<THREE.Group>(null),remote=useRef<THREE.Group>(null),movingRef=useRef(false),runningRef=useRef(false);const [moving,setMoving]=useState(false),[running,setRunning]=useState(false);const nearRef=useRef<string|null>(null);const {camera}=useThree();const telemetryAt=useRef(0);const {remotePlayer,connected,sendPosition}=useRoomMultiplayer(room,userId,slot);
 const blocks=useMemo(()=>{const a:{x:number;z:number;w:number;h:number;d:number;color:string}[]=[];for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const px=x*18+9,pz=z*18+9;if(Math.abs(px)<9||Math.abs(pz)<9)continue;if(places.some(p=>Math.hypot(px-p.x,pz-p.z)<14))continue;const seed=Math.abs((x*19+z*31)*7),h=9+(seed%5)*4,w=7+(Math.abs(x+z*2)%3)*2,d=7+(Math.abs(x-z*3)%3)*2;const names=["NORTH GATE","RIVER HOUSE","THE ATRIUM","PARKSIDE","CIVIC HOTEL","WEST COURT","EAST EXCHANGE","GARDEN LOFTS"];a.push({x:px,z:pz,w,h,d,color:["#263a4b","#35404b","#3d3b49","#304746"][Math.abs(x*7+z*3)%4],name:(Math.abs(x*11+z*17)%4===0?names[(Math.abs(x*3+z*5))%names.length]:undefined)});}return a;},[]);
 useEffect(()=>{const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==="e"&&nearRef.current)onEnter(nearRef.current);},up=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false;};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 useFrame(({clock},dt)=>{const d=Math.min(dt,.04),v=new THREE.Vector3();if(keys.current.a||keys.current.arrowleft)yaw.current+=d*2.2;if(keys.current.d||keys.current.arrowright)yaw.current-=d*2.2;const forward=new THREE.Vector3(Math.sin(yaw.current),0,Math.cos(yaw.current));if(keys.current.w||keys.current.arrowup)v.add(forward);if(keys.current.s||keys.current.arrowdown)v.sub(forward);if(v.lengthSq()>1)v.normalize();const speed=keys.current.shift?4.5:2.2;pos.current.addScaledVector(v,speed*d);pos.current.x=THREE.MathUtils.clamp(pos.current.x,-108,108);pos.current.z=THREE.MathUtils.clamp(pos.current.z,-108,108);const movingNow=v.lengthSq()>.01;if(movingNow!==movingRef.current){movingRef.current=movingNow;setMoving(movingNow);}const runningNow=movingNow&&Boolean(keys.current.shift);if(runningNow!==runningRef.current){runningRef.current=runningNow;setRunning(runningNow);}if(avatar.current){avatar.current.position.copy(pos.current);avatar.current.rotation.y=yaw.current;}const near=places.find(p=>Math.hypot(pos.current.x-p.x,pos.current.z-p.z)<9)?.id??null;if(near!==nearRef.current){nearRef.current=near;onNear(near);}sendPosition([pos.current.x,0,pos.current.z],yaw.current,movingNow,body);if(clock.elapsedTime-telemetryAt.current>.25){telemetryAt.current=clock.elapsedTime;onTelemetry([pos.current.x,0,pos.current.z],yaw.current);}camera.position.lerp(new THREE.Vector3(pos.current.x-Math.sin(yaw.current)*9,6,pos.current.z-Math.cos(yaw.current)*9),1-Math.exp(-d*3));camera.lookAt(pos.current.x,1.5,pos.current.z);if(remote.current&&remotePlayer){remote.current.position.lerp(new THREE.Vector3(...remotePlayer.position),1-Math.exp(-d*8));remote.current.rotation.y=remotePlayer.rotation;}});
 return <><color attach="background" args={["#a9c2cb"]}/><fog attach="fog" args={["#a9c2cb",118,245]}/><Sky distance={450000} sunPosition={[95,28,80]} inclination={.49} azimuth={.22} turbidity={7.5} rayleigh={2.4} mieCoefficient={.004} mieDirectionalG={.82}/><ambientLight intensity={.42}/><hemisphereLight args={["#dcebf4","#263a31",1.05]}/><directionalLight position={[-45,90,35]} intensity={2.65} color="#fff0d8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-90} shadow-camera-right={90} shadow-camera-top={90} shadow-camera-bottom={-90} shadow-bias={-0.00012}/><directionalLight position={[65,32,-70]} intensity={.48} color="#9ec7e4"/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.5,0]} receiveShadow><planeGeometry args={[280,280]}/><meshStandardMaterial color="#344d3f" map={groundMaps.color} roughnessMap={groundMaps.roughness} bumpMap={groundMaps.bump} bumpScale={0.12} roughness={0.96}/></mesh>
 <StreetGrid/><CityVegetation/>{places.map(p=><DistrictBeacon key={p.id} p={p} active={navigationTarget===p.id}/>)}
  {blocks.map((b,i)=><CityBuilding key={i} b={b} i={i}/>)}
 {Array.from({length:4},(_,i)=><CityTraffic key={"traffic"+i} index={i}/>)}
 {places.filter(p=>!cityAssets.some(a=>a.id===p.id)&&p.id!=="velvet").map(p=><CityDistrict key={p.id} p={p}/>)}<VelvetLoungeModel/>{cityAssets.map(asset=><StreamedCityAsset key={asset.id} url={asset.url} position={asset.position} scale={asset.scale} rotation={asset.rotation}/>)}{cityProps.map(asset=><StreamedCityAsset key={asset.id} url={asset.url} position={asset.position} scale={asset.scale} rotation={asset.rotation}/>) }
 <Skyline/><AmbientCrowd/><group ref={avatar}><Avatar body={body} moving={moving} running={running}/><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.72,.94,40]}/><meshBasicMaterial color="#62e6f1" toneMapped={false}/></mesh><Text position={[0,3.35,0]} rotation={[0,Math.PI,0]} fontSize={.34} color="#c8fbff" outlineWidth={.04} outlineColor="#08212a">YOU</Text></group>{remotePlayer&&<group ref={remote}><Avatar body={remotePlayer.character} moving={remotePlayer.moving}/><mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.72,.94,40]}/><meshBasicMaterial color="#f3c56e"/></mesh><Text position={[0,3.35,0]} rotation={[0,Math.PI,0]} fontSize={.32} color="#ffe2a2" outlineWidth={.04} outlineColor="#2a1d0b">PARTNER</Text></group>}
 </>;
}
function CityExploreInner(){const params=useSearchParams(),room=params.get("room");const graphics=useWorldPerformance();const [player,setPlayer]=useState<{id:string|null;slot:number|null;body:"man"|"woman"}|null>(null),[error,setError]=useState(""),[near,setNear]=useState<string|null>(null);const [showDistricts,setShowDistricts]=useState(false);const [navigationTarget,setNavigationTarget]=useState<string|null>(null);const [telemetry,setTelemetry]=useState<{x:number;z:number;yaw:number}>({x:0,z:0,yaw:0});useEffect(()=>{let alive=true;async function load(){const s=createClient(),{data:{user}}=await s.auth.getUser();if(!room){if(alive)setPlayer({id:null,slot:null,body:"man"});return;}if(!user){setError("Sign in through the lobby first, then create or join a room.");return;}const {data,error}=await s.from("room_players").select("user_id,character_slot,character_choice").eq("room_id",room).eq("user_id",user.id).maybeSingle();if(error||!data){setError("This account is not a member of this room.");return;}if(alive)setPlayer({id:user.id,slot:data.character_slot,body:data.character_choice==="woman"?"woman":"man"});}void load();return()=>{alive=false;};},[room]);const selected=places.find(p=>p.id===near);const target=places.find(p=>p.id===navigationTarget);const targetDistance=target?Math.round(Math.hypot(target.x-telemetry.x,target.z-telemetry.z)):null;const mapMarkers=places.map(p=>{const dx=p.x-telemetry.x,dz=p.z-telemetry.z,rx=dx*Math.cos(telemetry.yaw)-dz*Math.sin(telemetry.yaw),forward=dx*Math.sin(telemetry.yaw)+dz*Math.cos(telemetry.yaw),length=Math.hypot(rx,forward),scale=length>0?Math.min(1,76/(length*.55)):1;return {p,x:100+rx*.55*scale,y:100-forward*.55*scale,distance:Math.round(length)};});if(error)return <main className="grid min-h-screen place-items-center bg-[#081421] text-white"><div className="text-center"><p>{error}</p><a href="/play" className="mt-4 inline-block text-rose-200">Return to lobby</a></div></main>;if(!player)return <main className="grid min-h-screen place-items-center bg-[#081421] text-white">Loading city…</main>;return <main className="relative h-[100svh] overflow-hidden bg-[#081421] text-white"><header className="absolute inset-x-0 top-0 z-10 flex justify-between p-5 pointer-events-none"><div><a href={"/city?room="+room} className="pointer-events-auto text-[9px] tracking-widest text-white/55">← CITY MAP</a><h1 className="mt-2 font-serif text-3xl">City Explorer</h1><p className="text-xs text-white/45">A living city for two. Explore, meet people and find your next story.</p></div><div className="pointer-events-auto flex flex-col items-end gap-2"><span className="rounded-full border border-white/15 bg-black/45 px-3 py-2 text-[9px]">{player.body.toUpperCase()} · {player.slot?`PLAYER ${player.slot}`:"SOLO EXPLORATION"}</span><button onClick={()=>graphics.setAutomatic(!graphics.automatic)} className="rounded-full border border-white/15 bg-black/45 px-3 py-2 text-[8px] tracking-widest">{graphics.fps||"--"} FPS · {graphics.quality.toUpperCase()} · {graphics.automatic?"AUTO":"MANUAL"}</button></div></header><div className="absolute right-5 top-[112px] z-20 w-[208px] rounded-2xl border border-white/20 bg-[#08131c]/85 p-3 shadow-2xl backdrop-blur-md"><div className="mb-2 flex items-center justify-between"><span className="text-[9px] font-semibold tracking-[.2em] text-cyan-100">CITY MAP</span><span className="text-[8px] text-white/45">YOU ARE HERE</span></div><svg viewBox="0 0 200 200" className="h-auto w-full overflow-visible"><defs><clipPath id="city-map-clip"><circle cx="100" cy="100" r="94"/></clipPath></defs><circle cx="100" cy="100" r="96" fill="#13232d" stroke="#78909b" strokeOpacity=".45"/><g clipPath="url(#city-map-clip)" stroke="#6c7e86" strokeOpacity=".28" strokeWidth="5">{Array.from({length:13},(_,i)=><line key={"v"+i} x1={-15+i*18} y1="0" x2={-15+i*18} y2="200"/>)}{Array.from({length:13},(_,i)=><line key={"h"+i} x1="0" y1={-15+i*18} x2="200" y2={-15+i*18}/>)}</g>{target&&(()=>{const m=mapMarkers.find(v=>v.p.id===target.id);return m?<line x1="100" y1="100" x2={m.x} y2={m.y} stroke="#f1c77c" strokeWidth="2.5" strokeDasharray="4 3"/>:null})()}{mapMarkers.map(m=><g key={m.p.id}><circle cx={m.x} cy={m.y} r={navigationTarget===m.p.id?6:4} fill={m.p.c} stroke="#07131c" strokeWidth="1.5"/>{navigationTarget===m.p.id&&<text x={m.x} y={Math.max(10,m.y-9)} textAnchor="middle" fontSize="7" fill="#ffe3ad">{m.p.id==="velvet"?"VELVET / SPICY":m.p.name.toUpperCase()}</text>}</g>)}<circle cx="100" cy="100" r="8" fill="#61e7f1" stroke="#eaffff" strokeWidth="2"/><path d="M100 87 L94 102 L100 99 L106 102 Z" fill="#06212a" stroke="#eaffff" strokeWidth=".8"/></svg><div className="mt-2 flex justify-between text-[8px] text-white/50"><span>↑ YOUR FACING DIRECTION</span><span>{Math.round(telemetry.x)},{Math.round(telemetry.z)}</span></div>{target&&<div className="mt-2 rounded-lg bg-amber-100/10 px-2 py-1.5 text-[9px] text-amber-100">{target.id==="velvet"?"✦ SPICY / VELVET LOUNGE":target.name} · {targetDistance} units</div>}</div><div className="absolute bottom-5 left-5 z-10 max-w-[270px] rounded-xl border border-white/10 bg-black/75 p-4 text-[10px] leading-5 backdrop-blur"><b className="text-cyan-100">CITY NAVIGATION</b><br/>WASD / ARROWS · WALK<br/>SHIFT · RUN · A/D · TURN<br/>{selected?"NEARBY: "+selected.name+" · PRESS E":"Follow the map to your waypoint"}{target&&<div className="mt-2 border-t border-white/10 pt-2 text-amber-100">DESTINATION: {target.name}<br/>{targetDistance} world units away · Approach and press E<button onClick={()=>setNavigationTarget(null)} className="ml-2 text-white/60 underline">Clear</button></div>}</div><div className="absolute bottom-5 right-5 z-10 flex gap-2"><a href={"/drive/strada?room="+room} className="rounded-full bg-[#e9c3a0] px-5 py-3 text-[9px] font-bold tracking-widest text-[#201710]">ROAD TRIP ↗</a><button onClick={()=>setShowDistricts(true)} className="rounded-full border border-white/20 bg-black/70 px-5 py-3 text-[9px] tracking-widest">CHOOSE DISTRICT ↗</button></div><>{showDistricts&&<div className="absolute inset-0 z-30 grid place-items-center bg-[#050b11]/80 p-5 backdrop-blur-md"><section className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#101d27] p-5 shadow-2xl"><div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] tracking-[.25em] text-cyan-100/60">CITY DESTINATIONS</p><h2 className="mt-1 font-serif text-2xl">Choose where to go</h2></div><button onClick={()=>setShowDistricts(false)} className="rounded-full border border-white/15 px-3 py-2 text-xs">CLOSE ✕</button></div><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{places.map(p=><button key={p.id} onClick={()=>{setNavigationTarget(p.id);setShowDistricts(false);}} className={"rounded-xl border p-3 text-left transition "+(navigationTarget===p.id?"border-amber-100/60 bg-amber-100/10":"border-white/10 bg-white/[.04] hover:border-cyan-100/40 hover:bg-white/[.08]")}><span className="block text-sm">{p.id==="velvet"?"✦ Velvet Lounge · Spicy District":p.name}</span><span className="mt-1 block text-[9px] tracking-widest text-white/40">SET WAYPOINT · SHOW ON MAP →</span></button>)}</div></section></div>}</><Canvas shadows={false} dpr={graphics.dpr} gl={{antialias:false,powerPreference:"high-performance",toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.12}} camera={{position:[0,7,18],fov:49}}><Suspense fallback={null}><CityWorld room={room!} userId={player.id} slot={player.slot} body={player.body} onNear={setNear} onTelemetry={(position,yaw)=>setTelemetry({x:position[0],z:position[2],yaw})} navigationTarget={navigationTarget} onEnter={id=>{const p=places.find(x=>x.id===id);if(!p)return;const query=new URLSearchParams();if(room)query.set("room",room);const separator=p.href.includes("?")?"&":"?";location.href=p.href+(query.size?separator+query.toString():"");}}/></Suspense></Canvas></main>}
export default function CityExplorePage(){return <Suspense fallback={<div className="min-h-screen bg-[#081421]"/>}><CityExploreInner/></Suspense>}
