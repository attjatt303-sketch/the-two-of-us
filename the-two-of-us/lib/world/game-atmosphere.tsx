"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const palettes:Record<string,{a:string;b:string;c:string;bg:string}>={
 romance:{a:"#f2a0c0",b:"#f5d5a4",c:"#805d8d",bg:"#28172e"},
 bollywood:{a:"#f0b64f",b:"#d95f42",c:"#f6df9a",bg:"#2c1b16"},
 marvel:{a:"#68c9ff",b:"#e34e59",c:"#b3dcff",bg:"#101d35"},
 knowledge:{a:"#82d8ae",b:"#d5b783",c:"#8cb6a5",bg:"#102b28"},
 movies:{a:"#bba0fa",b:"#e2c8a0",c:"#7c72c7",bg:"#211a38"},
 spicy:{a:"#ee91bf",b:"#b95784",c:"#f4c5d8",bg:"#2a1428"},
 mystery:{a:"#dfc69b",b:"#78b5c2",c:"#d8e1dc",bg:"#1c2428"},
 competitive:{a:"#73dbe9",b:"#e78bc7",c:"#f0c56e",bg:"#102632"},
 dates:{a:"#e9b4a3",b:"#d7c3ef",c:"#f3d9ad",bg:"#281c2b"},
};
function OrbitalScene({kind}:{kind:string}){
 const root=useRef<THREE.Group>(null),inner=useRef<THREE.Group>(null);
 const p=palettes[kind]??palettes.romance;
 useFrame((state,dt)=>{
  if(root.current){root.current.rotation.y+=dt*.075;root.current.rotation.x=Math.sin(state.clock.elapsedTime*.16)*.06;}
  if(inner.current){inner.current.rotation.y-=dt*.18;inner.current.rotation.z+=dt*.09;}
 });
 const geometry=useMemo(()=>{
  if(kind==="movies"||kind==="bollywood")return new THREE.TorusKnotGeometry(1.05,.18,96,10,2,5);
  if(kind==="knowledge")return new THREE.OctahedronGeometry(1.12,1);
  if(kind==="mystery")return new THREE.DodecahedronGeometry(1.12,1);
  if(kind==="competitive")return new THREE.IcosahedronGeometry(1.1,1);
  return new THREE.IcosahedronGeometry(1.12,2);
 },[kind]);
 return <group ref={root}>
  <Float speed={1.1} floatIntensity={.28} rotationIntensity={.08}>
   <mesh geometry={geometry} castShadow={false}>
    <meshPhysicalMaterial color={p.a} metalness={.32} roughness={.24} clearcoat={1} clearcoatRoughness={.18} emissive={p.a} emissiveIntensity={.14}/>
   </mesh>
  </Float>
  <group ref={inner}>
   {[0,1,2].map((n)=><mesh key={n} rotation={[n*.72,n*1.1,n*.45]}>
    <torusGeometry args={[1.72+n*.28,.018,6,96]}/>
    <meshBasicMaterial color={[p.b,p.c,p.a][n]} transparent opacity={.72}/>
   </mesh>)}
   {Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return <mesh key={i} position={[Math.cos(a)*2.2,Math.sin(a*2)*.38,Math.sin(a)*1.55]} scale={.12+(i%3)*.035}><octahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?p.b:p.c} emissive={i%2?p.b:p.c} emissiveIntensity={.55} metalness={.35} roughness={.28}/></mesh>;})}
  </group>
  <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[2.75,.012,4,96]}/><meshBasicMaterial color={p.c} transparent opacity={.4}/></mesh>
 </group>;
}
export function GameAtmosphere({kind,className=""}:{kind:string;className?:string}){
 const p=palettes[kind]??palettes.romance;
 return <div aria-hidden="true" className={className} style={{background:`radial-gradient(ellipse at 72% 18%, ${p.a}24, transparent 46%), linear-gradient(135deg, ${p.bg}, #08111b 78%)`}}>
  <Canvas dpr={[.65,1]} camera={{position:[0,0,7],fov:42}} gl={{alpha:true,antialias:false,powerPreference:"low-power"}}><ambientLight intensity={.85}/><pointLight position={[3,4,5]} color={p.b} intensity={24}/><pointLight position={[-4,-2,1]} color={p.c} intensity={12}/><OrbitalScene kind={kind}/><Sparkles count={38} scale={[8,5,5]} size={1.6} speed={.12} opacity={.45} color={p.c}/></Canvas>
 </div>;
}
