"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Physics, RigidBody, CapsuleCollider, CuboidCollider } from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import { Text, useGLTF, useAnimations, ContactShadows, Sparkles, MeshReflectorMaterial } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createClient } from "../../utils/supabase/client";
import { useRoomMultiplayer } from "../../hooks/useRoomMultiplayer";
import { useSharedGameState } from "../../hooks/useSharedGameState";

type Clue = { id?: string; title: string; detail: string; byUser?: string; createdAt?: string };
type Choice = { title: string; description: string; reaction: string; clue?: Clue; points: number };
type Chapter = { title: string; location: string; time: string; intro: string[]; objective: string; objects: { id: string; label: string; position: [number, number, number]; detail: string; clue?: Clue }[]; choices: Choice[]; discussion: string };

const chapters: Chapter[] = [
 { title:"The Station That Forgot", location:"Platform 3 · Riverdale Junction", time:"11:47 PM", intro:["Two separate envelopes arrived at your homes. Inside each was an old railway ticket bearing your name: Riverdale Junction — Platform 3. The date printed on both tickets is tonight.","You arrive together. Rain needles the empty platform. The station clock is frozen at 11:47, the ticket office glows behind dusty glass, and your phones have no signal.","Both phones ring at exactly the same moment. An unknown caller has been waiting for you."], objective:"Find out who brought you here.", objects:[{id:"clock",label:"Frozen station clock",position:[-5,3.7,-4],detail:"The hands are locked at 11:47. A brass plate on the reverse bears the initials E.M. and the date 14 September 2006.",clue:{title:"Clock plate — E.M., 14 September 2006",detail:"A brass plate hidden behind the frozen clock."}},{id:"counter",label:"Ticket counter",position:[-8,1.5,1],detail:"A passenger ledger lies open beneath a dusty lamp. Entry 47 lists two tickets and no return journey.",clue:{title:"Passenger register — Entry 47",detail:"Two tickets were issued. No return was recorded."}},{id:"platform",label:"Platform 3",position:[5,1.2,-1],detail:"Fresh footprints cross the wet platform and disappear beside a locked railway office.",clue:{title:"Fresh footprints",detail:"Someone has recently crossed the supposedly abandoned platform."}}], choices:[{title:"Inspect the clock",description:"The frozen time feels deliberate.",reaction:"Behind the clock you find a brass plate engraved E.M. and 14 September 2006.",clue:{title:"Clock plate — E.M., 14 September 2006",detail:"A brass plate hidden behind the frozen clock."},points:2},{title:"Search the ticket counter",description:"Find the passenger register.",reaction:"Passenger 47 is circled repeatedly: two tickets, no return recorded.",clue:{title:"Passenger register — Entry 47",detail:"Two tickets were issued. No return was recorded."},points:2},{title:"Follow the footprints",description:"See where they lead.",reaction:"The footprints end at a locked railway office. Someone was here moments ago.",clue:{title:"Fresh footprints",detail:"Someone has recently crossed the supposedly abandoned platform."},points:1}],discussion:"Did someone deliberately bring you here, or have you stepped into something already in motion?" },
 { title:"Two Tickets, One Secret",location:"Old Ticket Office",time:"11:53 PM",intro:["The ticket office smells of wet paper and cold metal. A desk lamp flickers despite the dead power lines.","Two tickets lie beneath a glass paperweight. Both carry today's date, but the destination has been scratched away.","On the reverse, someone wrote: The journey was never about reaching the destination."],objective:"Find the passengers' identities.",objects:[{id:"ledger",label:"Passenger register",position:[-5,1.5,1],detail:"Two names appear together: Elias Mehra and Mira Sen. Their final recorded journey was together.",clue:{title:"Passenger identities",detail:"Elias Mehra and Mira Sen travelled together."}},{id:"tickets",label:"Two old tickets",position:[0,1.3,-1],detail:"Under the desk lamp, a faint inscription appears: Archive Room. Ask for the second copy.",clue:{title:"Ticket inscription",detail:"A hidden message points to the Archive Room."}},{id:"drawer",label:"Desk drawer",position:[5,1.2,1],detail:"A photograph shows two people beside a train. One face has been carefully removed.",clue:{title:"Altered photograph",detail:"Someone removed a face without destroying the photograph."}}],choices:[{title:"Read the passenger register",description:"Identify who travelled that night.",reaction:"The register identifies Elias Mehra and Mira Sen. Their final recorded journey was together.",clue:{title:"Passenger identities",detail:"Elias Mehra and Mira Sen travelled together."},points:3},{title:"Examine the tickets",description:"Look for hidden markings.",reaction:"A faint inscription appears: Archive Room. Ask for the second copy.",clue:{title:"Ticket inscription",detail:"A hidden message points to the Archive Room."},points:2},{title:"Search the drawer",description:"Look for what staff left behind.",reaction:"You find a photograph with one person's face carefully removed.",clue:{title:"Altered photograph",detail:"Someone removed a face without destroying the photograph."},points:2}],discussion:"Why erase one face from a photograph instead of destroying the whole picture?"},
 {title:"The Train That Never Left",location:"Platform 3 · Carriage 47",time:"12:06 AM",intro:["A low metallic groan rolls through the station. The train doors unlock with a pneumatic sigh.","Inside, every seat is furred with dust except two facing each other. A leather briefcase rests between them.","A recorder crackles: If you are hearing this, you have found the first half of the truth."],objective:"Search the abandoned carriage.",objects:[{id:"case",label:"Leather briefcase",position:[-3,1,-2],detail:"Inside: a torn photograph, a station map and a note. The second copy is not where you think it is.",clue:{title:"Briefcase contents",detail:"A torn photograph, station map and cryptic note."}},{id:"recorder",label:"Voice recorder",position:[1,1,-2],detail:"A man's voice says: Mira knew. Elias tried to stop it. The archive holds the original record.",clue:{title:"Audio recording",detail:"Mira knew; Elias tried to stop it."}},{id:"seat",label:"Under the seat",position:[5,1,-2],detail:"A small brass key is taped beneath the seat. Number 47 is engraved on its bow.",clue:{title:"Brass key — 47",detail:"A key hidden beneath the carriage seat."}}],choices:[{title:"Inspect the briefcase",description:"Search its contents.",reaction:"A torn photograph, station map and note reveal that the second copy is hidden elsewhere.",clue:{title:"Briefcase contents",detail:"A torn photograph, station map and cryptic note."},points:3},{title:"Listen to the recording",description:"Hear the message in full.",reaction:"Mira knew. Elias tried to stop it. The archive holds the original record.",clue:{title:"Audio recording",detail:"Mira knew; Elias tried to stop it."},points:3},{title:"Search beneath the seats",description:"Look for something hidden.",reaction:"You find a brass key engraved with the number 47.",clue:{title:"Brass key — 47",detail:"A key hidden beneath the carriage seat."},points:2}],discussion:"Who do you suspect more at this point, Elias or Mira? What evidence supports it?"},
 {title:"The Four Digits",location:"Restricted Archive",time:"12:19 AM",intro:["A narrow stair descends to a reinforced archive door. A keypad glows in the dark.","Above it, someone engraved: The time the station stopped is the key to everything.","The clock outside still reads 11:47."],objective:"Unlock the archive using the station's frozen time.",objects:[{id:"keypad",label:"Archive keypad",position:[0,1.5,-17],detail:"Four digits. The clue is the frozen station clock: 11:47."},{id:"etching",label:"Engraved message",position:[-4,1.4,-16],detail:"The time the station stopped is the key to everything."},{id:"panel",label:"Maintenance panel",position:[4,1.4,-16],detail:"A maintenance label confirms the keypad uses a four-digit time code."}],choices:[],discussion:"Explain how you arrived at the code before entering it."},
 {title:"The Missing File",location:"Archive Room",time:"12:27 AM",intro:["The archive door gives way. Metal cabinets vanish into darkness. A folder marked CASE 47 sits on a desk.","Inside: newspaper clippings, an accident report and two conflicting witness statements.","The official report says Elias and Mira died in a railway accident. But the accident happened three days after their recorded disappearance."],objective:"Find the document that breaks the official story.",objects:[{id:"report",label:"Accident report",position:[-5,1.4,-20],detail:"The train involved in the accident was never scheduled to run that evening.",clue:{title:"Accident report",detail:"The train was never scheduled to run."}},{id:"letter",label:"Mira's letter",position:[0,1.4,-21],detail:"Elias believes he can save everyone. He doesn't know someone has already changed the records.",clue:{title:"Mira's letter",detail:"Mira suspected the records had been altered."}},{id:"statement",label:"Witness statement",position:[5,1.4,-20],detail:"A witness says both passengers boarded a different train. A third person waited at Platform 3.",clue:{title:"Witness statement",detail:"A third person was waiting at Platform 3."}}],choices:[{title:"Inspect the accident report",description:"Check the official timeline.",reaction:"The train involved in the accident was never scheduled to run that evening.",clue:{title:"Accident report",detail:"The train was never scheduled to run."},points:3},{title:"Read Mira's letter",description:"Understand what she knew.",reaction:"Mira suspected someone had already changed the records.",clue:{title:"Mira's letter",detail:"Mira suspected the records had been altered."},points:3},{title:"Find the witness statement",description:"Identify who was at the station.",reaction:"A witness places a third person on Platform 3.",clue:{title:"Witness statement",detail:"A third person was waiting at Platform 3."},points:2}],discussion:"Could the official report itself be part of the cover-up?"},
 {title:"The Third Person",location:"Signal Control Room",time:"12:41 AM",intro:["The archive map leads to an old signal room. Its door hangs open by a few centimetres.","Schedules, photographs and handwritten notes cover the walls. One photograph shows Elias and Mira with a third person.","On the back: The person who never boarded."],objective:"Identify the third person.",objects:[{id:"photo",label:"Group photograph",position:[14,1.8,7],detail:"A reflection reveals the initials A.R. on a badge worn by the third person.",clue:{title:"Third person — A.R.",detail:"The photograph reveals initials on a badge."}},{id:"logs",label:"Signal logs",position:[18,1.5,5],detail:"The train was redirected manually. Authorisation came from a station master who had officially retired before the incident.",clue:{title:"Signal logs",detail:"The train was redirected by a supposedly retired station master."}},{id:"tape",label:"Control-room recording",position:[22,1.4,7],detail:"The records are false. The passengers were never supposed to be on that train.",clue:{title:"Control-room recording",detail:"The passengers were deliberately redirected."}}],choices:[{title:"Examine the photograph",description:"Look for identifying details.",reaction:"A reflection reveals the initials A.R. on a badge.",clue:{title:"Third person — A.R.",detail:"The photograph reveals initials on a badge."},points:3},{title:"Inspect the signal logs",description:"Reconstruct the train's route.",reaction:"A retired station master authorised the manual redirection.",clue:{title:"Signal logs",detail:"The train was redirected by a supposedly retired station master."},points:3},{title:"Play the recording",description:"Listen for another voice.",reaction:"The passengers were never supposed to be on that train.",clue:{title:"Control-room recording",detail:"The passengers were deliberately redirected."},points:2}],discussion:"Is the third person the villain, or the person who tried to save them?"},
 {title:"The Final Confession",location:"Station Master's Office",time:"12:58 AM",intro:["The last door opens into the station master's office. A tape recorder waits on the desk.","My name is Arjun Rao. I was the station master. I changed the records because Elias and Mira were trying to expose a network using the railway to move stolen identities.","They didn't die in the accident. I helped them escape. But someone found out, and I had to hide the truth."],objective:"Decide what to do with the confession.",objects:[{id:"tape",label:"Arjun's confession",position:[-12,1.4,-9.5],detail:"The tape contains Arjun Rao's full confession. He altered records to protect Elias and Mira.",clue:{title:"Station master's confession",detail:"Arjun Rao admits altering the records."}},{id:"drawer",label:"Locked drawer",position:[-16,1.3,-9.5],detail:"Inside are original railway seals and a list of names linked to the identity network.",clue:{title:"Original railway seals",detail:"Evidence of deliberate record alteration."}},{id:"envelope",label:"Sealed envelope",position:[-8,1.3,-9.5],detail:"A recent address is written inside, with a message: We are still here.",clue:{title:"Recent address",detail:"Elias and Mira may still be alive."}}],choices:[{title:"Preserve the evidence",description:"Document everything carefully.",reaction:"You preserve the recording, reports and every piece of evidence.",clue:{title:"Station master's confession",detail:"Arjun Rao admits altering the records."},points:3},{title:"Contact the authorities",description:"Prepare an official disclosure.",reaction:"You prepare a complete evidence package for the authorities.",clue:{title:"Official disclosure",detail:"The evidence is ready for formal investigation."},points:2},{title:"Search for Elias and Mira",description:"Find out if they survived.",reaction:"A hidden envelope reveals a recent address and the words: We are still here.",clue:{title:"Recent address",detail:"Elias and Mira may still be alive."},points:3}],discussion:"Would you find the people first, or expose the full truth?"},
 {title:"The Last Departure",location:"Platform 3",time:"1:17 AM",intro:["The train doors open one final time. On the seat where the briefcase rested, there is a final envelope.","Inside is a photograph of the station from twenty years ago. Two people stand on Platform 3. Their faces are visible.","Thank you for remembering us. The truth was never lost. It was waiting for someone to look."],objective:"Close the case together.",objects:[{id:"envelope",label:"Final envelope",position:[-3,1.2,-2],detail:"A final message thanks you for remembering Elias and Mira."},{id:"photograph",label:"Twenty-year-old photograph",position:[1,1.4,-2],detail:"For the first time, both missing passengers' faces are visible."},{id:"train",label:"Last departure",position:[5,1.4,-2],detail:"The train waits with its doors open. The station lights begin to go out."}],choices:[{title:"Reveal the entire truth",description:"Expose the cover-up.",reaction:"The evidence becomes public and the official story is challenged.",points:3},{title:"Find Elias and Mira first",description:"Let them tell their story.",reaction:"You follow the address. The case becomes a story of two people given a second chance.",points:3},{title:"Keep the evidence safe",description:"Protect the records until the right moment.",reaction:"You secure the originals and leave with a plan to uncover every remaining secret.",points:2}],discussion:"Did you solve the mystery, or uncover the beginning of something bigger?"},
 {title:"Beyond the Fence",location:"Outer Railway Yard",time:"1:29 AM",intro:["The station map has a blank edge where the railway yard should be. A narrow service gate stands open beyond the platform lamps.","Rainwater has washed away most footprints, but two parallel trails lead towards a row of sealed freight containers.","One container bears the same brass mark as the plate behind the station clock."],objective:"Trace the brass mark into the railway yard.",objects:[{id:"yard-mark",label:"Brass container mark",position:[16,1.5,-7],detail:"The mark is not a railway company seal. It is a private inventory symbol used on the night Elias and Mira vanished.",clue:{title:"Private inventory mark",detail:"A private symbol links the yard containers to the disappearance."}},{id:"yard-ledger",label:"Weatherproof ledger",position:[20,1.4,-2],detail:"A damp ledger lists container 47 as transferred to the maintenance shed, although no transfer was authorised.",clue:{title:"Unauthorised container transfer",detail:"Container 47 was moved without an official authorisation."}},{id:"yard-track",label:"Fresh rail switch marks",position:[14,.5,3],detail:"The switch has been operated recently. The track points away from the public line and towards the signal tower.",clue:{title:"Hidden siding",detail:"A concealed siding leads towards the signal tower."}}],choices:[{title:"Decode the container mark",description:"Compare it with the clock plate.",reaction:"The mark identifies a private storage network operating inside the station.",clue:{title:"Private inventory mark",detail:"A private symbol links the yard containers to the disappearance."},points:3},{title:"Read the transfer ledger",description:"Follow container 47.",reaction:"The ledger shows an unauthorised transfer to the maintenance shed.",clue:{title:"Unauthorised container transfer",detail:"Container 47 was moved without an official authorisation."},points:3},{title:"Follow the siding",description:"Trace the track towards the tower.",reaction:"The switch marks lead to a concealed siding and a second route out of the station.",clue:{title:"Hidden siding",detail:"A concealed siding leads towards the signal tower."},points:2}],discussion:"Was the yard used to hide evidence, or to move people without appearing on the passenger records?"},
 {title:"The Maintenance Shed",location:"Maintenance Shed · West Yard",time:"1:41 AM",intro:["The shed door is secured with an old railway padlock. A line of pale dust on the floor shows that something heavy was dragged out recently.","Inside, tools hang in careful rows. A workbench holds a dismantled signal relay and a photograph folded into quarters.","The photograph shows Arjun Rao beside a woman neither of you recognises."],objective:"Discover what was removed from the shed.",objects:[{id:"shed-lock",label:"Broken padlock",position:[-14,1.3,-8],detail:"The lock was opened with a key, not forced. Fine brass filings remain inside the mechanism.",clue:{title:"Padlock opened with a key",detail:"The shed was accessed quietly using a matching key."}},{id:"relay",label:"Dismantled signal relay",position:[-14,1.4,-5],detail:"The relay has been modified to record manual signal overrides. A tiny maker's mark matches the signal tower equipment.",clue:{title:"Modified signal relay",detail:"A relay was altered to conceal manual signal overrides."}},{id:"folded-photo",label:"Folded photograph",position:[-22,1.5,-3],detail:"The woman in the photograph wears an employee badge. The name is partly hidden, but the surname reads Sen.",clue:{title:"Employee photograph — Sen",detail:"A woman named Sen worked inside the station network."}}],choices:[{title:"Study the lock",description:"Work out how someone entered.",reaction:"The shed was opened with a copied key. Someone had legitimate-looking access.",clue:{title:"Padlock opened with a key",detail:"The shed was accessed quietly using a matching key."},points:2},{title:"Reconstruct the relay",description:"Understand the signal modification.",reaction:"The relay could hide manual overrides from the central log.",clue:{title:"Modified signal relay",detail:"A relay was altered to conceal manual signal overrides."},points:3},{title:"Identify the woman",description:"Read the employee badge.",reaction:"The surname Sen connects the photograph to Mira, but the badge belongs to another employee.",clue:{title:"Employee photograph — Sen",detail:"A woman named Sen worked inside the station network."},points:3}],discussion:"Could Mira have had an ally inside the railway, someone who helped alter the records?"},
 {title:"The Signal Tower",location:"Signal Tower · Upper Control Deck",time:"1:56 AM",intro:["The tower overlooks the whole junction. From its upper deck, the tracks form a pattern that is invisible from the platform.","A route diagram has been pinned over the original control panel. One line is marked with two small circles: two passengers, one unlisted stop.","The tower clock is running. It is seven minutes ahead of the station clock."],objective:"Reconstruct the route that never appeared in the timetable.",objects:[{id:"tower-map",label:"Unlisted route diagram",position:[18,2,8],detail:"A hidden branch line connects the station to an old riverside platform. It does not appear on public maps.",clue:{title:"Unlisted riverside route",detail:"A hidden branch line leads to an old riverside platform."}},{id:"tower-clock",label:"Seven-minute clock",position:[21,3,6],detail:"The tower clock was deliberately kept seven minutes ahead to create a false sequence in the paper logs.",clue:{title:"Seven-minute discrepancy",detail:"The control tower clock was used to distort the official timeline."}},{id:"override",label:"Manual override key",position:[16,1.5,11],detail:"The key bears the initials A.R. and fits the relay recovered from the maintenance shed.",clue:{title:"A.R. override key",detail:"Arjun Rao's initials appear on the manual signal override key."}}],choices:[{title:"Trace the hidden route",description:"Follow the line beyond the junction.",reaction:"The line ends at an abandoned riverside platform outside the official railway boundary.",clue:{title:"Unlisted riverside route",detail:"A hidden branch line leads to an old riverside platform."},points:3},{title:"Compare the clocks",description:"Reconstruct the false timeline.",reaction:"The seven-minute difference was used to make the train movement appear impossible.",clue:{title:"Seven-minute discrepancy",detail:"The control tower clock was used to distort the official timeline."},points:3},{title:"Test the override key",description:"Connect the key to the relay.",reaction:"The key and relay match. Arjun had the means to redirect the train without leaving a normal record.",clue:{title:"A.R. override key",detail:"Arjun Rao's initials appear on the manual signal override key."},points:2}],discussion:"Does proving how the train was redirected change your view of Arjun's confession?"},
 {title:"The Riverside Platform",location:"Abandoned Riverside Platform",time:"2:13 AM",intro:["The hidden route ends at a platform swallowed by reeds and river mist. A single lamp is still burning.","A sealed envelope waits beneath the bench. It contains two recent letters, both addressed to the investigators who found the station clock.","The final page is signed by Elias and Mira. They knew someone would eventually follow the evidence."],objective:"Decide what the truth should mean for the people who survived.",objects:[{id:"riverside-letters",label:"Two recent letters",position:[0,1.4,16],detail:"Elias and Mira explain that they escaped the identity network, but stayed hidden because the evidence could expose innocent people too.",clue:{title:"Letters from Elias and Mira",detail:"The missing passengers survived and chose to remain hidden."}},{id:"riverside-photo",label:"Recent photograph",position:[-4,1.5,17],detail:"The photograph shows Elias and Mira together beside the river, taken only a few weeks ago.",clue:{title:"Proof of survival",detail:"A recent photograph confirms both passengers are alive."}},{id:"riverside-recorder",label:"Final recording",position:[4,1.4,17],detail:"Mira asks that the original records be preserved, the identity network exposed, and their present location kept private until they are ready.",clue:{title:"Mira's final request",detail:"Expose the network without revealing the survivors' location."}}],choices:[{title:"Expose the network, protect the survivors",description:"Reveal the crimes while keeping Elias and Mira safe.",reaction:"You prepare a careful evidence package. The network can be investigated without exposing the people it tried to erase.",clue:{title:"Protected disclosure",detail:"The evidence is prepared without revealing the survivors' location."},points:4},{title:"Contact Elias and Mira first",description:"Let them decide how the truth is told.",reaction:"You send a message through the channel in the letters. For the first time, the people at the centre of the case can choose what happens next.",clue:{title:"Survivors contacted",detail:"Elias and Mira have been given control over their story."},points:4},{title:"Publish every record immediately",description:"Make the full evidence public.",reaction:"The truth reaches the public, but the survivors' privacy is put at risk. The case is solved, though not without a cost.",clue:{title:"Full public disclosure",detail:"The complete record is released publicly."},points:2}],discussion:"You found the truth. Do you also have the right to decide how someone else's story is told?"}
];

function Rain(){
 const ref=useRef<THREE.Points>(null);
 const positions=useMemo(()=>{const a=new Float32Array(420*3);for(let i=0;i<420;i++){a[i*3]=((i*37)%300)/10-15;a[i*3+1]=((i*53)%120)/10+1;a[i*3+2]=((i*29)%240)/10-12;}return a;},[]);
 useFrame((_,dt)=>{const p=ref.current?.geometry.attributes.position as THREE.BufferAttribute|undefined;if(!p)return;for(let i=0;i<p.count;i++){const y=p.getY(i)-dt*8.5;p.setY(i,y<.15?12:y);}p.needsUpdate=true;});
 return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color="#d3e4f5" size={.045} transparent opacity={.58} sizeAttenuation/></points>
}
function ModelAsset({file,position=[0,0,0],rotation=[0,0,0],scale=1,collider=false}:{file:string;position?:[number,number,number];rotation?:[number,number,number];scale?:number|[number,number,number];collider?:boolean}){
 const {scene}=useGLTF(`/models/${file}`);
 const instance=useMemo(()=>scene.clone(true),[scene]);
 const model=<primitive object={instance} position={position} rotation={rotation} scale={scale}/>;
 return collider?<RigidBody type="fixed" colliders="trimesh">{model}</RigidBody>:model;
}

class AvatarErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
 state = { failed: false };
 static getDerivedStateFromError() { return { failed: true }; }
 componentDidCatch(error: Error) { console.error("[Midnight Files] Character model failed; using the built-in fallback.", error); }
 render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function ProceduralInvestigator({ character, moving }: { character: "man" | "woman"; moving: React.RefObject<boolean> | boolean }) {
 const root = useRef<THREE.Group>(null);
 useFrame((state) => {
  if (!root.current) return;
  const isMoving = typeof moving === "boolean" ? moving : Boolean(moving.current);
  root.current.position.y = isMoving ? Math.abs(Math.sin(state.clock.elapsedTime * 9)) * .045 : Math.sin(state.clock.elapsedTime * 1.6) * .012;
 });
 const coat = character === "woman" ? "#806b78" : "#455b69";
 const accent = character === "woman" ? "#d2b58e" : "#b68d5e";
 return <group ref={root}>
  <mesh position={[0,1.05,0]} castShadow><capsuleGeometry args={[.29,.72,6,12]}/><meshStandardMaterial color={coat} roughness={.78}/></mesh>
  <mesh position={[0,1.76,0]} castShadow><sphereGeometry args={[.235,18,16]}/><meshStandardMaterial color="#b98568" roughness={.82}/></mesh>
  <mesh position={[0,1.96,-.015]} castShadow><sphereGeometry args={[.24,16,10]}/><meshStandardMaterial color={character==="woman"?"#29212a":"#282321"} roughness={.9}/></mesh>
  <mesh position={[-.37,1.04,0]} rotation={[0,0,-.12]} castShadow><capsuleGeometry args={[.09,.55,4,8]}/><meshStandardMaterial color={coat}/></mesh>
  <mesh position={[.37,1.04,0]} rotation={[0,0,.12]} castShadow><capsuleGeometry args={[.09,.55,4,8]}/><meshStandardMaterial color={coat}/></mesh>
  <mesh position={[-.14,.38,0]} castShadow><capsuleGeometry args={[.115,.48,4,8]}/><meshStandardMaterial color="#20272d"/></mesh>
  <mesh position={[.14,.38,0]} castShadow><capsuleGeometry args={[.115,.48,4,8]}/><meshStandardMaterial color="#20272d"/></mesh>
  <mesh position={[0,1.25,.294]}><boxGeometry args={[.13,.18,.018]}/><meshStandardMaterial color={accent} metalness={.35}/></mesh>
 </group>;
}

function InvestigatorAvatar({character,moving}:{character:"man"|"woman";moving:React.RefObject<boolean> | boolean}){
 const root=useRef<THREE.Group>(null);
 const activeAction=useRef<THREE.AnimationAction|null>(null);
 // Anatomical, proportioned humanoid base bodies; shared 65-bone rig with embedded Idle/Walk/Run/Wave clips.
 const modelUrl=character==="woman"
  ?"https://characters.vinish.dev/h1-base-bodies/woman-average.glb"
  :"https://characters.vinish.dev/h1-base-bodies/man-average.glb";
 const {scene,animations}=useGLTF(modelUrl);
 const rig=useMemo(()=>cloneSkinned(scene),[scene]);
 // Filter every animation against this exact loaded skeleton. This prevents Three.js
 // PropertyBinding warnings and broken actions when an imported clip references absent finger bones.
 const compatibleAnimations=useMemo(()=>{
  return animations.map(clip=>{
   const tracks=clip.tracks.filter(track=>{
    try{
     const parsed=THREE.PropertyBinding.parseTrackName(track.name);
     return Boolean(THREE.PropertyBinding.findNode(rig,parsed.nodeName));
    }catch{return false;}
   });
   if(process.env.NODE_ENV!=="production"&&tracks.length!==clip.tracks.length){
    console.warn(`[Midnight Files] filtered incompatible animation tracks in ${clip.name}`);
   }
   const safeClip=new THREE.AnimationClip(clip.name,clip.duration,tracks,clip.blendMode);
   safeClip.userData={...clip.userData};
   return safeClip;
  }).filter(clip=>clip.tracks.length>0);
 },[animations,rig]);
 const {actions}=useAnimations(compatibleAnimations,root);
 useEffect(()=>{
  const idle=actions["Idle"]??actions["idle"];
  if(idle){idle.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(.25).play();activeAction.current=idle;}
  return()=>{activeAction.current?.fadeOut(.15);activeAction.current=null;};
 },[actions]);
 useFrame(()=>{
  const isMoving=typeof moving==="boolean"?moving:Boolean(moving.current);
  const next=isMoving?(actions["Walk"]??actions["walk"]??actions["Run"]):(actions["Idle"]??actions["idle"]);
  if(next&&activeAction.current!==next){
   next.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(.22).play();
   activeAction.current?.fadeOut(.22);
   activeAction.current=next;
  }
 });
 return <group ref={root}>
  <primitive object={rig} />
 </group>;
}
function Station(){
 const concreteMaps=useMemo(()=>{
  const size=256, data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=(y*size+x)*4;
   const n=128+Math.floor((Math.random()-.5)*58)+Math.floor(Math.sin(x*.17+y*.11)*8);
   data[i]=n;data[i+1]=n;data[i+2]=n;data[i+3]=255;
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(10,8);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;
  const rough=tex.clone();rough.colorSpace=THREE.NoColorSpace;rough.needsUpdate=true;
  return {color:tex,rough};
 },[]);
 return <group>
  {/* Large continuous platform and track bed */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.22,0]} receiveShadow>
   <planeGeometry args={[60,50]}/>
   <meshPhysicalMaterial color="#353a3f" map={concreteMaps.color} roughnessMap={concreteMaps.rough} bumpMap={concreteMaps.rough} bumpScale={.055} roughness={.42} metalness={.12} clearcoat={.58} clearcoatRoughness={.24}/>
  </mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.205,0]} receiveShadow>
   <planeGeometry args={[60,50]}/>
   <meshBasicMaterial color="#34414d" transparent opacity={.12}/>
  </mesh>
  <ModelAsset file="island-platform.glb" position={[0,-2.9,1]} scale={1.55}/>

  <ModelAsset file="platform-canopy.glb" position={[0,-.15,1]} scale={1.45}/>
  <ModelAsset file="station-footbridge.glb" position={[0,.05,-7]} scale={.8}/>
  <ModelAsset file="ticket-office.glb" position={[-10,0,-5]} scale={1.15}/>
  <ModelAsset file="waiting-shelter.glb" position={[8,0,1]} scale={1.2}/>
  <ModelAsset file="departure-board.glb" position={[-5,0,-1]} scale={1.15}/>
  <ModelAsset file="ticket-machine.glb" position={[-7,0,3]} scale={1.1}/>
  <ModelAsset file="ticket-barrier.glb" position={[-9,0,5]} scale={1.1}/>
  <ModelAsset file="station-bench.glb" position={[4,0,2]} rotation={[0,-Math.PI/2,0]} scale={1.2}/>
  <ModelAsset file="station-bench.glb" position={[6,0,2]} rotation={[0,-Math.PI/2,0]} scale={1.2}/>
  <ModelAsset file="platform-lamp.glb" position={[-7,0,1]} scale={1.1}/>
  <ModelAsset file="platform-lamp.glb" position={[7,0,1]} scale={1.1}/>
  <ModelAsset file="platform-lamp.glb" position={[0,0,-5]} scale={1.1}/>
  <ModelAsset file="railway-water-tower.glb" position={[13,0,-8]} scale={1.1}/>
  <ModelAsset file="vintage-passenger-railcar.glb" position={[0,.2,-3]} rotation={[0,Math.PI/2,0]} scale={5.2}/>
  {/* Tracks and sleepers give the scene depth around the imported railcar */}
  {[-2.8,2.8].map(x=><mesh key={x} position={[x,-.02,-3]}><boxGeometry args={[.16,.16,29]}/><meshStandardMaterial color="#62676b" metalness={.82} roughness={.3}/></mesh>)}
  {Array.from({length:28},(_,i)=><mesh key={i} position={[0,-.12,-16+i*1.0]}><boxGeometry args={[6.2,.18,.23]}/><meshStandardMaterial color="#493a30" roughness={.95}/></mesh>)}
  {/* Rain-polished platform: shallow mirror pools catch the canopy and signal lamps. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[-4,-.185,3.8]} receiveShadow>
   <planeGeometry args={[10,2.8]}/>
   <MeshReflectorMaterial resolution={512} blur={[420,110]} mixBlur={1} mirror={.58} mixStrength={1.15} depthScale={.8} minDepthThreshold={.35} maxDepthThreshold={1.35} color="#263640" metalness={.48} roughness={.19}/>
  </mesh>
  {([
   [-10,-.178,-1.5,2.2,1.1],[-1.5,-.178,5.2,3.4,1.25],[7,-.178,-1.1,2.8,1.3],[11,-.178,5.5,3.2,1.1]
  ] as [number,number,number,number,number][]).map(([x,y,z,w,d],i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[x,y,z]} scale={[w,d,1]}><circleGeometry args={[1,40]}/><meshPhysicalMaterial color="#263943" metalness={.52} roughness={.16} clearcoat={1} clearcoatRoughness={.08} transparent opacity={.82}/></mesh>)}
  {/* Overhead iron canopy ribs and rain gutters give the platform a readable roof silhouette. */}
  <group position={[0,0,1]}>
   {[-10,-6,-2,2,6,10].map((z,i)=><group key={i} position={[0,0,z]}>
    <mesh position={[-5.2,6.2,0]} rotation={[0,0,-.12]}><boxGeometry args={[.18,12.5,.22]}/><meshStandardMaterial color="#202c34" metalness={.72} roughness={.38}/></mesh>
    <mesh position={[5.2,6.2,0]} rotation={[0,0,.12]}><boxGeometry args={[.18,12.5,.22]}/><meshStandardMaterial color="#202c34" metalness={.72} roughness={.38}/></mesh>
    <mesh position={[0,9.3,0]}><boxGeometry args={[10.8,.16,.2]}/><meshStandardMaterial color="#36434a" metalness={.68} roughness={.42}/></mesh>
   </group>)}
   <mesh position={[0,9.25,0]}><boxGeometry args={[11,.12,23]}/><meshStandardMaterial color="#26343c" metalness={.25} roughness={.28} transparent opacity={.34} side={THREE.DoubleSide}/></mesh>
  </group>
  {/* Fine airborne rain mist catches the warm practical lights. */}
  <Sparkles count={150} scale={[36,7,42]} size={1.35} speed={.22} opacity={.24} color="#b9d5e7" noise={1.1} position={[0,3.2,0]}/>
  <mesh position={[0,0,-24]}><boxGeometry args={[60,9,.3]}/><meshStandardMaterial color="#141b22" roughness={1}/></mesh>
  {/* Newly opened outer yard: service road, freight containers and tower silhouette. */}
  <mesh position={[17,-.08,1]}><boxGeometry args={[18,.12,28]}/><meshStandardMaterial color="#30353a" roughness={.96}/></mesh>
  <mesh position={[-18,-.08,-5]}><boxGeometry args={[12,.12,20]}/><meshStandardMaterial color="#292e34" roughness={.96}/></mesh>
  {[-1,1].map((side)=><group key={side} position={[17+side*5,0,-5]}><mesh position={[0,1.3,0]} castShadow><boxGeometry args={[.28,2.6,22]}/><meshStandardMaterial color="#343c43" metalness={.35}/></mesh>{Array.from({length:9},(_,i)=><mesh key={i} position={[0,.18+i*.28,-10+i*2.5]}><boxGeometry args={[.38,.08,.08]}/><meshStandardMaterial color="#a18a68"/></mesh>)}</group>)}
  <group position={[18,0,9]}><mesh position={[0,3,0]} castShadow><boxGeometry args={[4.5,6,4.5]}/><meshStandardMaterial color="#35434b" roughness={.82}/></mesh><mesh position={[0,6.1,0]}><coneGeometry args={[3.5,1.5,4]}/><meshStandardMaterial color="#202a31" metalness={.25}/></mesh><mesh position={[0,3,2.28]}><boxGeometry args={[1.1,1.8,.05]}/><meshStandardMaterial color="#f3bd76" emissive="#d88c42" emissiveIntensity={.8}/></mesh></group>
  <group position={[-18,0,-7]}><mesh position={[0,1.5,0]} castShadow><boxGeometry args={[6,3,5]}/><meshStandardMaterial color="#3b3530" roughness={.9}/></mesh><mesh position={[0,3.1,0]}><boxGeometry args={[6.3,.2,5.3]}/><meshStandardMaterial color="#20262c"/></mesh><mesh position={[0,1.3,2.53]}><boxGeometry args={[1.3,2.3,.06]}/><meshStandardMaterial color="#111820"/></mesh></group>
  {/* Signal control tower — a landmark visible across the eastern yard. */}
  <group position={[18,0,9]}>
    <mesh position={[0,3.4,0]} castShadow><boxGeometry args={[5.4,6.8,5.2]}/><meshStandardMaterial color="#293943" roughness={.86}/></mesh>
    <mesh position={[0,7,0]}><boxGeometry args={[6,.28,5.8]}/><meshStandardMaterial color="#18232b" metalness={.3}/></mesh>
    <mesh position={[0,4.1,2.67]}><boxGeometry args={[1.5,2.2,.08]}/><meshStandardMaterial color="#f0b877" emissive="#f0a34b" emissiveIntensity={1.25}/></mesh>
    <mesh position={[0,7.5,0]}><coneGeometry args={[3.7,1.5,4]}/><meshStandardMaterial color="#18232b" metalness={.2}/></mesh>
    <mesh position={[0,8.65,0]}><cylinderGeometry args={[.06,.1,1.1,8]}/><meshStandardMaterial color="#aab6bd" metalness={.8}/></mesh>
  </group>
  {/* Underground archive entrance, stairs and reinforced doorway. */}
  <group position={[0,0,-20]}>
    <mesh position={[0,-.02,0]} receiveShadow><boxGeometry args={[11,.24,8]}/><meshStandardMaterial color="#343b40" roughness={.9}/></mesh>
    {[-4.2,4.2].map(x=><mesh key={x} position={[x,2,-.1]} castShadow><boxGeometry args={[.75,4.1,5.4]}/><meshStandardMaterial color="#4a4944" roughness={.94}/></mesh>)}
    <mesh position={[0,4, -.1]} castShadow><boxGeometry args={[9, .7, 5.4]}/><meshStandardMaterial color="#262f35" roughness={.9}/></mesh>
    <mesh position={[0,1.8,2.55]}><boxGeometry args={[3.1,3.5,.16]}/><meshStandardMaterial color="#111b22" metalness={.7} roughness={.35}/></mesh>
    <mesh position={[0,1.8,2.66]}><boxGeometry args={[.07,3.1,.05]}/><meshStandardMaterial color="#bc9c6f" metalness={.7}/></mesh>
    {Array.from({length:5},(_,i)=><mesh key={i} position={[0,-.16+i*.02,3.1+i*.62]}><boxGeometry args={[5.3,.22,.58]}/><meshStandardMaterial color="#55534e" roughness={.9}/></mesh>)}
    <pointLight position={[0,3.2,3.3]} color="#dfa65f" intensity={7} distance={9}/>
  </group>
  {/* Station master's office: a separate, weathered records annex. */}
  <group position={[-11,0,-13]}>
    <mesh position={[0,1.7,0]} castShadow><boxGeometry args={[7.4,3.4,5.6]}/><meshStandardMaterial color="#302e2b" roughness={.95}/></mesh>
    <mesh position={[0,3.5,0]}><boxGeometry args={[7.8,.25,6]}/><meshStandardMaterial color="#171d22" roughness={.9}/></mesh>
    <mesh position={[0,1.4,2.84]}><boxGeometry args={[1.6,2.7,.09]}/><meshStandardMaterial color="#111820" metalness={.4}/></mesh>
    <mesh position={[-2.35,2.1,2.88]}><boxGeometry args={[1.05,.95,.08]}/><meshStandardMaterial color="#e7b878" emissive="#9b5c2b" emissiveIntensity={.75}/></mesh>
    <pointLight position={[-2.35,2.1,3.4]} color="#e5a66a" intensity={4.5} distance={8}/>
  </group>
  {/* Freight containers and a branching service track define the outer yard. */}
  <group position={[23,0,-3]}>
    {[-5,0,5].map((z,i)=><group key={z} position={[0,0,z]}>
      <mesh position={[0,1.55,0]} castShadow><boxGeometry args={[5.6,3.1,4.4]}/><meshStandardMaterial color={i===1?"#59646b":"#354a50"} metalness={.28} roughness={.8}/></mesh>
      {Array.from({length:8},(_,j)=><mesh key={j} position={[-2.45+j*.7,1.55,2.22]}><boxGeometry args={[.055,2.8,.05]}/><meshStandardMaterial color="#a1a29a" metalness={.55}/></mesh>)}
      <mesh position={[0,3.16,0]}><boxGeometry args={[5.8,.12,4.6]}/><meshStandardMaterial color="#222d34" metalness={.35}/></mesh>
    </group>)}
  </group>
  {/* A narrow track leads to the overgrown riverside platform. */}
  <mesh position={[0,-.08,14]}><boxGeometry args={[9,.12,16]}/><meshStandardMaterial color="#343638" roughness={.95}/></mesh>
  {[-2.8,2.8].map(x=><mesh key={x} position={[x,.02,14]}><boxGeometry args={[.16,.14,17]}/><meshStandardMaterial color="#62676b" metalness={.82}/></mesh>)}
  {Array.from({length:15},(_,i)=><mesh key={i} position={[0,-.12,6+i*.95]}><boxGeometry args={[6.2,.16,.22]}/><meshStandardMaterial color="#493a30" roughness={.95}/></mesh>)}
  {/* River, reeds and a low riverside platform. */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.16,23]} receiveShadow><planeGeometry args={[60,5]}/><meshStandardMaterial color="#182e38" metalness={.35} roughness={.25} transparent opacity={.94}/></mesh>
  <group position={[0,0,17]}>
    <mesh position={[0,.15,0]}><boxGeometry args={[12,.3,5]}/><meshStandardMaterial color="#5a554c" roughness={.95}/></mesh>
    <mesh position={[0,2.7,-1.7]}><boxGeometry args={[7,.2,.2]}/><meshStandardMaterial color="#292e32"/></mesh>
    <mesh position={[-3,1.35,-1.7]}><boxGeometry args={[.2,2.7,.2]}/><meshStandardMaterial color="#292e32"/></mesh>
    <mesh position={[3,1.35,-1.7]}><boxGeometry args={[.2,2.7,.2]}/><meshStandardMaterial color="#292e32"/></mesh>
    <pointLight position={[0,4,-1.7]} color="#f4c17b" intensity={8} distance={13}/>
  </group>
  {/* Clear readable landmarks make the eight connected districts discoverable. */}
  <Text position={[0,3.2,7]} fontSize={.52} color="#edce9f" outlineWidth={.035} outlineColor="#101820" anchorX="center">RIVERDALE JUNCTION</Text>
  <Text position={[-10,3.9,-1.8]} fontSize={.38} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">OLD TICKET OFFICE</Text>
  <Text position={[0,5.5,-6.8]} fontSize={.42} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">CARRIAGE 47</Text>
  <Text position={[-18,4.5,-3.2]} fontSize={.42} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">MAINTENANCE SHED</Text>
  <Text position={[22,4.5,-10]} fontSize={.42} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">OUTER RAIL YARD</Text>
  <Text position={[18,9,13]} fontSize={.42} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">SIGNAL TOWER</Text>
  <Text position={[0,5,-16]} fontSize={.42} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">UNDERGROUND ARCHIVE</Text>
  <Text position={[0,3.5,20]} fontSize={.4} color="#edce9f" outlineWidth={.03} outlineColor="#101820" anchorX="center">RIVERSIDE PLATFORM</Text>
  {[-20,-15,15,20].map(x=><mesh key={x} position={[x,.12,12]}><boxGeometry args={[.16,.24,10]}/><meshStandardMaterial color="#66594a"/></mesh>)}
  <fog attach="fog" args={["#101923",20,54]}/>
 </group>
}


function CoupleCharacters({
 position, roomId, userId, slot, selectedCharacter, onPartnerStatus, playerPositionRef,
}: {
 position:[number,number,number]; roomId:string; userId:string; slot:number;
 selectedCharacter:"man"|"woman"; onPartnerStatus:(online:boolean)=>void;
 playerPositionRef:React.RefObject<THREE.Vector3>;
}) {
 const body=useRef<RapierRigidBody|null>(null);
 const visual=useRef<THREE.Group>(null);
 const remoteRoot=useRef<THREE.Group>(null);
 const keys=useRef<Record<string,boolean>>({});
 const {camera,gl}=useThree();
 const cameraYaw=useRef(0);
 const pointerDrag=useRef<{pointerId:number;lastX:number}|null>(null);
 const cameraTarget=useMemo(()=>new THREE.Vector3(),[]);
 const lookTarget=useMemo(()=>new THREE.Vector3(),[]);
 const forward=useMemo(()=>new THREE.Vector3(),[]);
 const right=useMemo(()=>new THREE.Vector3(),[]);
 const move=useMemo(()=>new THREE.Vector3(),[]);
 const remoteTarget=useMemo(()=>new THREE.Vector3(),[]);
 const localMoving=useRef(false);
 const {connected,remotePlayer,sendPosition}=useRoomMultiplayer(roomId,userId,slot);
 useEffect(()=>{onPartnerStatus(connected&&Boolean(remotePlayer));},[connected,remotePlayer,onPartnerStatus]);

 useEffect(()=>{
  const down=(event:KeyboardEvent)=>{
   const target=event.target as HTMLElement|null;
   if(target&&(target.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(target.tagName)))return;
   const key=event.key.toLowerCase();
   if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," "].includes(key))event.preventDefault();
   keys.current[key]=true;
  };
  const up=(event:KeyboardEvent)=>{keys.current[event.key.toLowerCase()]=false;};
  const clear=()=>{keys.current={};};
  window.addEventListener("keydown",down,{passive:false});
  window.addEventListener("keyup",up);
  window.addEventListener("blur",clear);
  return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);};
 },[]);

 useEffect(()=>{
  const element=gl.domElement;
  const down=(event:PointerEvent)=>{if(event.button===0)pointerDrag.current={pointerId:event.pointerId,lastX:event.clientX};};
  const movePointer=(event:PointerEvent)=>{
   const drag=pointerDrag.current;
   if(!drag||drag.pointerId!==event.pointerId)return;
   const delta=event.clientX-drag.lastX;
   cameraYaw.current-=delta*.006;
   drag.lastX=event.clientX;
  };
  const up=(event:PointerEvent)=>{if(pointerDrag.current?.pointerId===event.pointerId)pointerDrag.current=null;};
  element.addEventListener("pointerdown",down);
  window.addEventListener("pointermove",movePointer);
  window.addEventListener("pointerup",up);
  window.addEventListener("pointercancel",up);
  return()=>{element.removeEventListener("pointerdown",down);window.removeEventListener("pointermove",movePointer);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);};
 },[gl]);

 useFrame((_,dt)=>{
  const rb=body.current;
  if(!rb)return;
  const step=Math.min(dt,.04);
  let ix=0,iz=0;
  if(keys.current.a||keys.current.arrowleft)ix-=1;
  if(keys.current.d||keys.current.arrowright)ix+=1;
  if(keys.current.w||keys.current.arrowup)iz+=1;
  if(keys.current.s||keys.current.arrowdown)iz-=1;
  if(keys.current.q)cameraYaw.current+=step*1.45;
  if(keys.current.e)cameraYaw.current-=step*1.45;
  forward.set(Math.sin(cameraYaw.current),0,Math.cos(cameraYaw.current));
  right.set(forward.z,0,-forward.x);
  move.copy(forward).multiplyScalar(iz).addScaledVector(right,ix);
  if(move.lengthSq()>1)move.normalize();
  const current=rb.linvel();
  const speed=keys.current.shift?5.2:3.35;
  rb.setLinvel({x:THREE.MathUtils.damp(current.x,move.x*speed,13,step),y:current.y,z:THREE.MathUtils.damp(current.z,move.z*speed,13,step)},true);
  const pos=rb.translation();
  playerPositionRef.current.set(pos.x,pos.y-.55,pos.z);
  const moving=Math.hypot(current.x,current.z)>.18||move.lengthSq()>.01;
  localMoving.current=moving;
  if(visual.current&&moving)visual.current.rotation.y=THREE.MathUtils.damp(visual.current.rotation.y,Math.atan2(move.x,move.z),12,step);
  sendPosition([pos.x,pos.y-.55,pos.z],visual.current?.rotation.y||0,moving,selectedCharacter);

  cameraTarget.set(pos.x-Math.sin(cameraYaw.current)*5.2,pos.y+2.55,pos.z-Math.cos(cameraYaw.current)*5.2);
  camera.position.lerp(cameraTarget,1-Math.exp(-step*5.5));
  lookTarget.set(pos.x,pos.y+.35,pos.z);
  camera.lookAt(lookTarget);

  if(remoteRoot.current&&remotePlayer){
   remoteTarget.set(remotePlayer.position[0],remotePlayer.position[1],remotePlayer.position[2]);
   remoteRoot.current.position.lerp(remoteTarget,1-Math.exp(-step*12));
   remoteRoot.current.rotation.y=THREE.MathUtils.damp(remoteRoot.current.rotation.y,remotePlayer.rotation,10,step);
  }
 });

 const startingX=slot===1?-1.2:1.2;
 return <>
  <RigidBody ref={body} position={[position[0]+startingX,.82,position[2]]} colliders={false} enabledRotations={[false,false,false]} linearDamping={2.2} angularDamping={8} friction={1} restitution={0} ccd>
   <CapsuleCollider args={[.48,.3]} friction={1} restitution={0}/>
   <group ref={visual} position={[0,-.55,0]}>
    <AvatarErrorBoundary fallback={<ProceduralInvestigator character={selectedCharacter} moving={localMoving}/>}><InvestigatorAvatar character={selectedCharacter} moving={localMoving}/></AvatarErrorBoundary>
   </group>
  </RigidBody>
  {remotePlayer&&<group ref={remoteRoot} position={[remotePlayer.position[0],remotePlayer.position[1],remotePlayer.position[2]]}>
   <AvatarErrorBoundary fallback={<ProceduralInvestigator character={remotePlayer.character} moving={remotePlayer.moving}/>}><InvestigatorAvatar character={remotePlayer.character} moving={remotePlayer.moving}/></AvatarErrorBoundary>
  </group>}
 </>;
}

function Hotspot({item,active,onClick,playerPositionRef}:{item:Chapter["objects"][number];active:boolean;onClick:()=>void;playerPositionRef:React.RefObject<THREE.Vector3>}){
 const ring=useRef<THREE.Mesh>(null);
 const core=useRef<THREE.Mesh>(null);
 const label=useRef<THREE.Mesh>(null);
 const nearby=useRef(false);
 useFrame((state,dt)=>{
  const player=playerPositionRef.current;
  const dx=player.x-item.position[0],dy=player.y-item.position[1],dz=player.z-item.position[2];
  nearby.current=dx*dx+dy*dy+dz*dz<4.2*4.2;
  if(ring.current){ring.current.visible=nearby.current;ring.current.rotation.z+=dt*.55;const pulse=1+Math.sin(state.clock.elapsedTime*2.4)*.09;ring.current.scale.setScalar(pulse);}
  if(core.current){core.current.visible=nearby.current;const material=core.current.material as THREE.MeshBasicMaterial;material.opacity=.55+Math.sin(state.clock.elapsedTime*2.8)*.2;}
  if(label.current)label.current.visible=nearby.current;
 });
 const inspect=()=>{if(nearby.current)onClick();};
 return <group position={item.position}>
  <mesh ref={ring} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.32,.018,8,32]}/><meshBasicMaterial color="#f7c77f" transparent opacity={.8}/></mesh>
  <mesh ref={core}><sphereGeometry args={[.075,12,12]}/><meshBasicMaterial color="#ffe0a8" transparent/></mesh>
  <mesh onClick={inspect}><sphereGeometry args={[.68,12,12]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
  <Text ref={label} position={[0,.72,0]} fontSize={.19} maxWidth={3.2} anchorX="center" anchorY="middle" textAlign="center" color={active?"#b8e4c7":"#ffe7bd"} outlineWidth={.012} outlineColor="#101820">
   {active?"✓ ":"◈ "}{item.label}
  </Text>
 </group>;
}

function StationAtmosphere(){
 const steam=useRef<THREE.Group>(null);
 const flicker=useRef<THREE.PointLight>(null);
 const beacon=useRef<THREE.PointLight>(null);
 useFrame((state)=>{
  const t=state.clock.elapsedTime;
  if(steam.current){
   steam.current.children.forEach((child,i)=>{
    const phase=(t*.22+i*.19)%1;
    child.position.y=.2+phase*4.6;
    child.position.x=Math.sin(t*.55+i*1.7)*(.12+phase*.42);
    const s=.38+phase*.95;
    child.scale.setScalar(s);
    const material=(child as THREE.Mesh).material as THREE.MeshBasicMaterial;
    material.opacity=(1-phase)*.16;
   });
  }
  if(flicker.current)flicker.current.intensity=13+Math.sin(t*7.1)*1.2+Math.sin(t*17.3)*.45;
  if(beacon.current)beacon.current.intensity=2.8+Math.max(0,Math.sin(t*1.4))*1.8;
 });
 return <group>
  {/* Exhaust steam drifting above the old carriage. */}
  <group ref={steam} position={[1.6,2.4,-4.8]}>
   {Array.from({length:7},(_,i)=><mesh key={i} position={[Math.sin(i*2)*.18,i*.52,Math.cos(i)*.12]}>
    <sphereGeometry args={[.58,14,12]}/>
    <meshBasicMaterial color="#aebdca" transparent opacity={.12} depthWrite={false}/>
   </mesh>)}
  </group>
  {/* Suspended sodium lamps and cold signal beacons. */}
  <group position={[-5.2,7.8,1]}>
   <mesh><cylinderGeometry args={[.055,.055,1.5,8]}/><meshStandardMaterial color="#26333b" metalness={.8}/></mesh>
   <mesh position={[0,-.78,0]}><sphereGeometry args={[.23,16,12]}/><meshStandardMaterial color="#f4c58c" emissive="#e9a85e" emissiveIntensity={2.4}/></mesh>
   <pointLight ref={flicker} position={[0,-.9,0]} color="#f0b777" intensity={14} distance={17} decay={2}/>
  </group>
  <group position={[7,6.5,-5]}>
   <mesh><boxGeometry args={[.5,.18,.5]}/><meshStandardMaterial color="#1d2a33" metalness={.8}/></mesh>
   <mesh position={[0,-.18,0]}><sphereGeometry args={[.16,12,10]}/><meshStandardMaterial color="#7db8d8" emissive="#5a9ec8" emissiveIntensity={2.8}/></mesh>
   <pointLight ref={beacon} position={[0,-.25,0]} color="#75b8dc" intensity={3} distance={12}/>
  </group>
  {/* Suspended power cables break up the empty skyline. */}
  {[-1,1].map(side=><group key={side}>
   <mesh position={[side*13,5.2,-11]} rotation={[0,0,side*.08]}><cylinderGeometry args={[.035,.035,27,6]}/><meshStandardMaterial color="#151e25" metalness={.65} roughness={.5}/></mesh>
   <mesh position={[side*13,5.2,8]} rotation={[0,0,side*.08]}><cylinderGeometry args={[.035,.035,27,6]}/><meshStandardMaterial color="#151e25" metalness={.65} roughness={.5}/></mesh>
  </group>)}
 </group>;
}

function ChapterStage({index}:{index:number}){
 const warm="#d5a66d", steel="#273640", dark="#101820", paper="#b6a17f";
 const wall=(w:number,h:number,d:number,color:string)=> <mesh castShadow receiveShadow><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color} roughness={.88}/></mesh>;
 const lamp=(x:number,y:number,z:number,color="#e7a85f")=><group position={[x,y,z]}><mesh><sphereGeometry args={[.16,12,10]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.1}/></mesh><pointLight color={color} intensity={5} distance={9}/></group>;
 const crate=(x:number,y:number,z:number,w=1.8,h=1.4,d=1.4)=><group position={[x,y,z]}><mesh castShadow><boxGeometry args={[w,h,d]}/><meshStandardMaterial color="#51483c" roughness={.94}/></mesh>{[-1,1].map(n=><mesh key={n} position={[n*w*.28,0,d/2+.012]}><boxGeometry args={[.07,h*.92,.025]}/><meshStandardMaterial color="#a78a5d" metalness={.3}/></mesh>)}</group>;
 const desk=(x:number,z:number)=><group position={[x,0,z]}><mesh position={[0,1,0]} castShadow><boxGeometry args={[2.8,.16,1.25]}/><meshStandardMaterial color="#49382b" roughness={.72}/></mesh>{[-1,1].map(n=><mesh key={n} position={[n*1.15,.48,0]}><boxGeometry args={[.16,.96,1.05]}/><meshStandardMaterial color="#30271f"/></mesh>)}<mesh position={[0,1.11,.08]}><boxGeometry args={[.9,.025,.58]}/><meshStandardMaterial color={paper} roughness={1}/></mesh>{lamp(0,1.6,-.35)}</group>;
 return <group>
  {index===0&&<group position={[-5,0,-12]}>{wall(13,5,.35,"#343b40")}<mesh position={[0,1.7,.2]}><boxGeometry args={[5.8,1.15,.12]}/><meshStandardMaterial color="#18232b" metalness={.3}/></mesh><Text position={[0,1.7,.28]} fontSize={.34} color="#e6c38d" anchorX="center">RIVERDALE  /  PLATFORM 03</Text>{[-5,5].map(x=><group key={x} position={[x,0,.5]}>{wall(.22,4,.25,"#171f25")}<mesh position={[0,3.3,.2]}><boxGeometry args={[1.6,.12,.5]}/><meshStandardMaterial color={warm} emissive={warm} emissiveIntensity={.35}/></mesh></group>)}{lamp(-5,3,1)}{lamp(5,3,1)}</group>}
  {index===1&&<group position={[-10,0,-5]}>{wall(7,4.5,.35,"#4a4035")}<mesh position={[0,1.8,.22]}><boxGeometry args={[4.4,1.5,.12]}/><meshStandardMaterial color="#111a20"/></mesh>{Array.from({length:8},(_,i)=><mesh key={i} position={[-1.7+(i%4)*1.12,.95+Math.floor(i/4)*.75,.31]}><boxGeometry args={[.75,.52,.035]}/><meshStandardMaterial color={i===3?"#b78b54":"#776b59"}/></mesh>)}{desk(0,-.8)}<Text position={[0,3.4,.25]} fontSize={.3} color="#e5c99c" anchorX="center">TICKET OFFICE  /  RECORDS</Text></group>}
  {index===2&&<group position={[0,0,-3]}>{wall(15,4.6,.28,"#27323a")}<mesh position={[0,1.45,.2]}><boxGeometry args={[12,2.4,.16]}/><meshStandardMaterial color="#18232b" metalness={.55}/></mesh>{Array.from({length:7},(_,i)=><group key={i} position={[-5.2+i*1.72,1.35,.34]}><mesh><boxGeometry args={[1.45,1.9,.12]}/><meshStandardMaterial color="#4b4034"/></mesh>{Array.from({length:5},(_,j)=><mesh key={j} position={[0,-.7+j*.34,.09]}><boxGeometry args={[1.2,.035,.04]}/><meshStandardMaterial color="#b99b6d"/></mesh>)}</group>)}<Text position={[0,3.5,.3]} fontSize={.35} color="#e2c18e" anchorX="center">CARRIAGE 47  —  SERVICE RECORD</Text></group>}
  {index===3||index===4?<group position={[-18,0,-7]}>{wall(9,5,.4,index===3?"#303a40":"#453b31")}<mesh position={[0,2.3,.25]}><boxGeometry args={[7.2,3.4,.15]}/><meshStandardMaterial color="#111a20"/></mesh>{Array.from({length:5},(_,i)=><group key={i} position={[-2.8+i*1.4,2.1,.38]}><mesh><boxGeometry args={[1.15,2.8,.08]}/><meshStandardMaterial color="#584633"/></mesh>{Array.from({length:6},(_,j)=><mesh key={j} position={[0,-1.05+j*.38,.08]}><boxGeometry args={[.94,.035,.04]}/><meshStandardMaterial color="#c1a77c"/></mesh>)}</group>)}<Text position={[0,4,.3]} fontSize={.3} color="#e6c38d" anchorX="center">{index===3?"RESTRICTED ARCHIVE":"ARCHIVE  /  FILE 047"}</Text>{desk(0,-1.1)}{lamp(-3,3.4,.6)}{lamp(3,3.4,.6)}</group>:null}
  {index===5&&<group position={[18,0,9]}>{wall(8,5,.4,"#293a42")}<mesh position={[0,2.2,.25]}><boxGeometry args={[6.8,3.4,.12]}/><meshStandardMaterial color="#0e171d"/></mesh>{Array.from({length:3},(_,i)=><group key={i} position={[-2+i*2,2,.4]}><mesh><boxGeometry args={[1.55,2.6,.12]}/><meshStandardMaterial color="#384b54" metalness={.3}/></mesh><mesh position={[0,0,.1]}><boxGeometry args={[1.2,.8,.025]}/><meshStandardMaterial color="#a78a5e" emissive="#73552f" emissiveIntensity={.25}/></mesh></group>)}<Text position={[0,4,.3]} fontSize={.3} color="#e7c58e" anchorX="center">SIGNAL CONTROL  /  LIVE CIRCUIT</Text>{lamp(-3,3.2,.6,"#e2a65e")}{lamp(3,3.2,.6,"#7cb8d5")}</group>}
  {index===6||index===7?<group position={[-18,0,-7]}>{wall(8,4.6,.35,"#3b3028")}<mesh position={[0,1.9,.22]}><boxGeometry args={[6.3,2.9,.1]}/><meshStandardMaterial color="#172027"/></mesh>{desk(0,-.7)}<mesh position={[0,2.5,.38]}><boxGeometry args={[2.1,1.15,.08]}/><meshStandardMaterial color="#756044"/></mesh><Text position={[0,2.5,.45]} fontSize={.22} color="#f0d7a8" anchorX="center">CONFIDENTIAL</Text>{lamp(-3,3.2,.5)}{lamp(3,3.2,.5)}</group>:null}
  {index===8&&<group position={[17,0,-6]}>{Array.from({length:5},(_,i)=>crate(-4+i*2,1.1,0,1.7,2.2,2.2))}{wall(13,4,.25,"#25313a")}<Text position={[0,3,.2]} fontSize={.32} color="#e5c28b" anchorX="center">FREIGHT YARD  /  CONTAINER 047</Text>{lamp(-5,3,1)}{lamp(5,3,1)}</group>}
  {index===9&&<group position={[-18,0,-8]}>{wall(9,5,.4,"#4a4136")}<mesh position={[0,2.3,.25]}><boxGeometry args={[7,3.4,.1]}/><meshStandardMaterial color="#182027"/></mesh>{Array.from({length:6},(_,i)=><group key={i} position={[-3+i*1.2,2,.4]}><mesh><boxGeometry args={[.65,2.3,.09]}/><meshStandardMaterial color="#574735"/></mesh><mesh position={[0,.25,.1]}><boxGeometry args={[.4,.42,.035]}/><meshStandardMaterial color="#a58a61" metalness={.4}/></mesh></group>)}<Text position={[0,4,.3]} fontSize={.32} color="#e5c28b" anchorX="center">MAINTENANCE  /  RELAY BAY</Text>{desk(0,-1)}{lamp(-3,3,.5)}</group>}
  {index===10&&<group position={[18,0,9]}>{wall(8,8,.35,"#263942")}<mesh position={[0,4.2,.22]}><boxGeometry args={[6.6,5.8,.1]}/><meshStandardMaterial color="#101b22"/></mesh>{Array.from({length:4},(_,i)=><mesh key={i} position={[-2.5+i*1.65,4,.4]}><boxGeometry args={[1.25,4.8,.08]}/><meshStandardMaterial color="#51616a" metalness={.5}/></mesh>)}<Text position={[0,7,.3]} fontSize={.34} color="#e8c993" anchorX="center">UPPER SIGNAL DECK</Text>{lamp(-3,6,.6,"#9bc5d8")}{lamp(3,6,.6,"#e2a65e")}</group>}
  {index===11&&<group position={[0,0,16]}>{wall(15,4,.3,"#25333b")}<mesh position={[0,1.5,.2]}><boxGeometry args={[12,2.4,.08]}/><meshStandardMaterial color="#101a20"/></mesh>{Array.from({length:6},(_,i)=><mesh key={i} position={[-5+i*2,1.2,.32]}><boxGeometry args={[1.7,1.8,.05]}/><meshStandardMaterial color="#3f504f" roughness={1}/></mesh>)}<mesh position={[0,3.1,.3]}><boxGeometry args={[.12,2.2,.12]}/><meshStandardMaterial color={warm} emissive={warm} emissiveIntensity={1.4}/></mesh><Text position={[0,3.8,.3]} fontSize={.3} color="#e8c993" anchorX="center">RIVERSIDE  /  THE LAST LETTERS</Text>{lamp(-5,2.8,.5,"#d2b17e")}{lamp(5,2.8,.5,"#d2b17e")}</group>}
 </group>;
}

function World({chapter,chapterIndex,onInspect,inspected,roomId,userId,slot,selectedCharacter,onPartnerStatus}:{chapter:Chapter;chapterIndex:number;onInspect:(id:string)=>void;inspected:string[];roomId:string;userId:string;slot:number;selectedCharacter:"man"|"woman";onPartnerStatus:(online:boolean)=>void}){
 const playerPositionRef=useRef(new THREE.Vector3(0,0,5));
 return <Canvas shadows dpr={[1,1.5]} camera={{position:[0,3.6,11.5],fov:43}} gl={{antialias:true,powerPreference:"high-performance",alpha:false,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.12}}>
  <color attach="background" args={["#090f17"]}/><fog attach="fog" args={["#111923",18,58]}/>
  <hemisphereLight args={["#a9c4df","#17120f",1.05]}/>
  <ambientLight intensity={.28}/>
  <directionalLight position={[-12,18,8]} intensity={2.15} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-28} shadow-camera-right={28} shadow-camera-top={28} shadow-camera-bottom={-28} shadow-bias={-0.00018}/>
  <spotLight position={[-8,8,1]} angle={.72} penumbra={.8} intensity={145} distance={34} color="#f2b978" castShadow/>
  <spotLight position={[2,10,-8]} angle={.9} penumbra={.85} intensity={190} distance={42} color="#9ebfe7"/>
  <pointLight position={[-8,3,1]} color="#ffad62" intensity={18} distance={16}/>
  <pointLight position={[2,4,-5]} color="#8dbbe8" intensity={16} distance={18}/>
  <pointLight position={[-7,5,-4]} color="#e6a765" intensity={22} distance={24}/>
  <pointLight position={[7,5,2]} color="#7daed0" intensity={17} distance={22}/>
  <spotLight position={[0,11,1]} target-position={[0,0,1]} angle={.82} penumbra={.92} intensity={95} distance={32} color="#c7d6e1"/>

  <Physics gravity={[0,-9.81,0]} timeStep="vary" interpolate>
    <RigidBody type="fixed" colliders={false}><CuboidCollider args={[30,.25,25]} position={[0,-.48,0]} friction={1}/></RigidBody>
    {/* Collision layout: compact colliders around structures, clear walking lanes. */}
    <RigidBody type="fixed" colliders={false} friction={1}>
      {/* Passenger railcar, with platform-side walking lane left open. */}
      <CuboidCollider args={[1.45,1.55,8.2]} position={[0,1.35,-3]}/>
      {/* Ticket office and waiting shelter */}
      <CuboidCollider args={[2.6,1.45,2.25]} position={[-10,1.45,-5]}/>
      <CuboidCollider args={[2.25,1.45,1.45]} position={[8,1.45,1]}/>
      {/* Ticket equipment and benches */}
      <CuboidCollider args={[.42,1.05,.42]} position={[-7,1.05,3]}/>
      <CuboidCollider args={[1.4,.5,.55]} position={[4,.5,2]}/>
      <CuboidCollider args={[1.4,.5,.55]} position={[6,.5,2]}/>
      {/* Water tower and outer service buildings */}
      <CuboidCollider args={[1.8,2.8,1.8]} position={[13,2.8,-8]}/>
      <CuboidCollider args={[2.8,1.4,2.4]} position={[-18,1.4,-7]}/>
      <CuboidCollider args={[2.1,2.8,2.1]} position={[18,2.8,9]}/>
      {/* Footbridge support posts only; keep the stair approach clear. */}
      <CuboidCollider args={[.22,2.4,.22]} position={[-4.2,2.4,-20]}/>
      <CuboidCollider args={[.22,2.4,.22]} position={[4.2,2.4,-20]}/>
      {/* Yard perimeter */}
      <CuboidCollider args={[30,3,.5]} position={[0,1.5,-25]}/>
      <CuboidCollider args={[30,3,.5]} position={[0,1.5,25]}/>
      <CuboidCollider args={[.5,3,25]} position={[-30,1.5,0]}/>
      <CuboidCollider args={[.5,3,25]} position={[30,1.5,0]}/>
    </RigidBody>
    <Station/><ChapterStage index={chapterIndex}/><StationAtmosphere/><ContactShadows position={[0,-.19,0]} opacity={.42} scale={42} blur={2.8} far={9} resolution={512} color="#03070b"/><Rain/>
    <CoupleCharacters position={[0,0,5]} roomId={roomId} userId={userId} slot={slot} selectedCharacter={selectedCharacter} onPartnerStatus={onPartnerStatus} playerPositionRef={playerPositionRef}/>
    {chapter.objects.map(o=><Hotspot key={o.id} item={o} active={inspected.includes(o.id)} onClick={()=>onInspect(o.id)} playerPositionRef={playerPositionRef}/>) }
  </Physics>
 </Canvas>;
}

export default function Home(){
 const [supabase] = useState(() => createClient());
 const [roomId,setRoomId] = useState<string|null>(null);
 const [userId,setUserId] = useState<string|null>(null);
 const [playerSlot,setPlayerSlot] = useState<number|null>(null);
 const [selectedCharacter,setSelectedCharacter] = useState<"man"|"woman"|null>(null);
 const [selectionConfirmed,setSelectionConfirmed] = useState(false);
 const [selectionSaving,setSelectionSaving] = useState(false);
 const [selectionError,setSelectionError] = useState("");
 const [roomLoading,setRoomLoading] = useState(true);
 const [roomError,setRoomError] = useState("");
 const [partnerOnline,setPartnerOnline] = useState(false);
 const [openingStage,setOpeningStage] = useState(0);
 const [openingDismissed,setOpeningDismissed] = useState(false);
 useEffect(()=>{
  let active=true;
  async function loadRoomPlayer(){
   try {
    const params=new URLSearchParams(window.location.search);
    const id=params.get("room");
    if(!id){
     window.location.replace("/play");
     return;
    }
    const {data:authData,error:authError}=await supabase.auth.getUser();
    if(!active)return;
    if(authError||!authData.user){
     setRoomError("Your sign-in session could not be verified. Return to the lobby and sign in again; your room progress is preserved.");
     setRoomLoading(false);
     return;
    }
    const {data:player,error:playerError}=await supabase.from("room_players").select("user_id, character_slot, character_choice").eq("room_id",id).eq("user_id",authData.user.id).maybeSingle();
    if(!active)return;
    if(playerError){
     console.error("Could not load room membership:",playerError.message);
     setRoomError("We could not verify your membership in this room. Check your connection and retry.");
     setRoomLoading(false);
     return;
    }
    if(!player){
     setRoomError("This account is not a member of this room. Sign in with the account that accepted the invitation.");
     setRoomLoading(false);
     return;
    }
    setRoomError("");
    setRoomId(id);
    setUserId(authData.user.id);
    setPlayerSlot(player.character_slot);
    const savedAvatar = authData.user.user_metadata?.avatar_profile as { body?: string } | undefined;
    if(player.character_choice === "man" || player.character_choice === "woman"){
     setSelectedCharacter(player.character_choice);
     setSelectionConfirmed(true);
    } else if(savedAvatar?.body === "man" || savedAvatar?.body === "woman"){
     setSelectedCharacter(savedAvatar.body);
    }
    setRoomLoading(false);
   } catch (error) {
    console.error("Unexpected investigation startup error:",error);
    if(active){
     setRoomError("The room could not be opened because the connection failed. Your saved progress is safe; retry or return to the lobby.");
     setRoomLoading(false);
    }
   }
  }
  void loadRoomPlayer();
  return ()=>{active=false;};
 },[supabase]);
async function confirmCharacterSelection(){
 if(!roomId || !userId || !playerSlot || !selectedCharacter) return;
 setSelectionSaving(true);setSelectionError("");
 const {error}=await supabase.from("room_players").update({character_choice:selectedCharacter}).eq("room_id",roomId).eq("user_id",userId);
 setSelectionSaving(false);
 if(error){setSelectionError("Could not save your character. Please check the database update step and try again.");console.error(error.message);return;}
 setSelectionConfirmed(true);
 }
 const { state: sharedState, loading: sharedLoading, error: sharedError, dispatch } = useSharedGameState(roomId,userId);
 const chapterIndex = sharedState?.chapter_index ?? 0;
 const chapter = chapters[chapterIndex] ?? chapters[0];
 const clues: Clue[] = sharedState?.clues ?? [];
 const score = sharedState?.shared_state.score ?? 0;
 const inspected = sharedState?.shared_state.inspected ?? [];
 const resolved = sharedState?.shared_state.resolved ?? [];
 const result = sharedState?.shared_state.result ?? null;
 const solved = sharedState?.shared_state.flags?.archiveUnlocked === true;
 const finalRelayAligned = sharedState?.shared_state.flags?.finalRelayAligned === true;
 const [objectId,setObjectId]=useState<string|null>(null);
 const object=chapter.objects.find(o=>o.id===objectId);
 const progress=((chapterIndex+1)/chapters.length)*100;
 const [panel,setPanel]=useState<"none"|"notebook"|"board"|"discussion">("none");
 const [sound,setSound]=useState(false);
 const [code,setCode]=useState("");
 const [music,setMusic]=useState<AudioContext|null>(null);
 const [actionError,setActionError]=useState("");
 const [discussionDraft,setDiscussionDraft]=useState<string|null>(null);
 const [evidenceSearch,setEvidenceSearch]=useState("");
 const [discussionSaving,setDiscussionSaving]=useState(false);
 const play=(freq=440)=>{if(!sound)return;try{const ctx=music??new AudioContext();if(!music)setMusic(ctx);const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.value=freq;gain.gain.setValueAtTime(.08,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.35);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.36)}catch{}};
 const callerMessage="You both came. Good. I wasn&apos;t certain either of you would. Twenty years ago, two people disappeared from this station. The official records say they never existed. One of you will find what happened. The other will find out why it was hidden. Do not trust the station master. And whatever you do... do not let the 11:47 train leave.";
 function playCallerVoice(){if(typeof window==="undefined"||!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const line=new SpeechSynthesisUtterance(callerMessage);line.rate=.88;line.pitch=.72;line.volume=1;const voice=window.speechSynthesis.getVoices().find(v=>/en-GB|en-IN/i.test(v.lang));if(voice)line.voice=voice;window.speechSynthesis.speak(line);}
 useEffect(()=>{if(!sound||!music)return;const nodes:[OscillatorNode,GainNode][]=[];[55,82.41,110].forEach((f,i)=>{const o=music.createOscillator(),g=music.createGain();o.type=i===0?"sine":"triangle";o.frequency.value=f;g.gain.value=i===0?.012:.006;o.connect(g);g.connect(music.destination);o.start();nodes.push([o,g]);});return()=>{nodes.forEach(([o])=>{try{o.stop()}catch{}})}},[sound,music]);
 const isResolved=(id:string)=>resolved.includes(`${chapterIndex}:${id}`);
 function inspect(id:string){setObjectId(id);setActionError("");void dispatch("inspect_object",{object_id:id}).catch((e)=>setActionError(e.message||"Could not sync this inspection."));play(620);}
 async function investigateObject(){
  if(!object||isResolved(object.id))return;
  try{
   const action=await dispatch("resolve_object",{object_id:object.id});
   setActionError("");
   if(action)play(780);
  }catch(e){setActionError(e instanceof Error?e.message:"Could not save evidence.");}
 }
 async function next(){
  if(chapterIndex===chapters.length-1){setPanel("discussion");return;}
  const allResolved=chapter.objects.every(o=>resolved.includes(`${chapterIndex}:${o.id}`));
  if(!allResolved){setObjectId(null);setActionError("There are still objects to investigate in this area. Work together to inspect all three.");return;}
  try{
   await dispatch("advance_chapter",{expected_chapter_index:chapterIndex});
   setObjectId(null);setCode("");setActionError("");play(510);
  }catch(e){setActionError(e instanceof Error?e.message:"Could not advance the investigation.");}
 }
 async function unlock(){
  try{await dispatch("solve_keypad",{code});setCode("");setActionError("");play(900);}
  catch(e){setActionError(e instanceof Error?e.message:"The code was not accepted.");play(180);}
 }
 async function activateRelay(){
  try{
   await dispatch("activate_coop_switch",{switch_id:playerSlot===1?"north":"south"});
   setActionError("");play(720);
  }catch(e){setActionError(e instanceof Error?e.message:"Could not engage the signal lever.");}
 }
 async function closeResult(){
  try{await dispatch("dismiss_result");await next();}
  catch(e){setActionError(e instanceof Error?e.message:"Could not update the investigation.");}
 }
 const discussionText=discussionDraft ?? sharedState?.shared_state.discussion ?? "";
 async function saveDiscussion(){
  setDiscussionSaving(true);
  try{await dispatch("save_discussion",{text:discussionText});setDiscussionDraft(null);setPanel("none");}
  catch(e){setActionError(e instanceof Error?e.message:"Could not save your discussion.");}
  finally{setDiscussionSaving(false);}
 }
 const ending=score>=20?"The Truth Seekers":score>=13?"The Unfinished Case":"The Missing Pieces";
 const currentChapterComplete=chapter.objects.every(o=>resolved.includes(`${chapterIndex}:${o.id}`));
 const chapterResolvedCount=chapter.objects.filter(o=>resolved.includes(`${chapterIndex}:${o.id}`)).length;
 const chapterRemaining=Math.max(0,chapter.objects.length-chapterResolvedCount);
 const touchKey=(key:string,down:boolean)=> (event:React.PointerEvent<HTMLButtonElement>)=>{
  event.preventDefault();
  window.dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{key,bubbles:true}));
 };
 return <main className="min-h-screen bg-[#080d13] text-white"><style jsx global>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:wght@500;600;700&display=swap');*{box-sizing:border-box}body{margin:0;background:#080d13}.game-serif{font-family:'Playfair Display',serif}.game-mono{font-family:'DM Mono',monospace}.glass{background:rgba(9,14,21,.78);backdrop-filter:blur(16px);border:1px solid rgba(235,193,132,.18)}.fade-in{animation:reveal .55s ease both}@keyframes reveal{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes letter-drift{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-9px) rotate(-2deg)}}`}</style>
 <header className="fixed inset-x-0 top-0 z-20 border-b border-amber-100/10 bg-[#080d13]/90 px-4 py-3 shadow-[0_8px_32px_rgba(0,0,0,.28)] backdrop-blur-2xl md:px-7">
  <div className="flex items-center justify-between gap-3">
   <div className="min-w-0"><div className="game-serif truncate text-base tracking-[.13em] text-amber-100 md:text-lg">THE MIDNIGHT FILES</div><div className="game-mono mt-1 text-[7px] tracking-[.24em] text-white/40 md:text-[8px] md:tracking-[.32em]">A TWO-PLAYER INVESTIGATION · CASE 047</div></div>
   <div className="hidden min-w-0 flex-1 items-center justify-center gap-2 px-5 lg:flex"><span className={partnerOnline?"game-mono mr-2 whitespace-nowrap text-[8px] tracking-widest text-emerald-200":"game-mono mr-2 whitespace-nowrap text-[8px] tracking-widest text-white/35"}>{partnerOnline?"● PARTNER CONNECTED":"○ PARTNER OFFLINE"}</span>{chapters.map((c,i)=><span key={c.title} title={c.title} className={i<chapterIndex?"h-1.5 min-w-2 flex-1 rounded-full bg-amber-200":i===chapterIndex?"h-1.5 min-w-2 flex-1 rounded-full bg-amber-200/70":"h-1.5 min-w-2 flex-1 rounded-full bg-white/15"}/>)}</div>
   <div className="flex shrink-0 items-center gap-2"><div className="hidden text-right sm:block"><div className="game-mono text-[8px] tracking-widest text-amber-100/80">{String(chapterIndex+1).padStart(2,"0")} / {String(chapters.length).padStart(2,"0")} CHAPTER</div><div className="mt-1 text-[10px] text-white/40">{score} investigation points</div></div><button onClick={()=>{setSound(s=>!s);if(!sound){const a=new AudioContext();setMusic(a);a.resume();}}} aria-label={sound?"Turn sound off":"Turn sound on"} className="glass rounded-full px-3 py-2 text-xs">{sound?"♫":"♪"} <span className="hidden sm:inline">{sound?"SOUND ON":"SOUND OFF"}</span></button><button onClick={()=>setPanel("board")} className="glass rounded-full px-3 py-2 text-xs">EVIDENCE · {clues.length}</button></div>
  </div>
  <div className="mt-3 h-px overflow-hidden bg-white/[.07] lg:hidden"><div className="h-full bg-gradient-to-r from-amber-200/50 to-amber-100 transition-all" style={{width:progress+"%"}}/></div>
 </header>
 {((sharedError||actionError) && roomId) && <div className="fixed left-1/2 top-[74px] z-[70] w-[min(92vw,620px)] -translate-x-1/2 rounded-xl border border-rose-300/30 bg-[#2a1318]/95 px-4 py-3 text-xs text-rose-100 shadow-xl">{actionError||sharedError}<button className="ml-3 underline" onClick={()=>setActionError("")}>Dismiss</button></div>}
 <div className="relative h-[100svh] min-h-[680px] w-full overflow-hidden pt-16"><div className="absolute inset-0"><Suspense fallback={<div className="flex h-full items-center justify-center text-amber-100">Loading station…</div>}>{roomLoading || (roomId && sharedLoading) ? (
 <div className="flex h-full items-center justify-center text-amber-100">Connecting to investigation…</div>
) : roomId && userId && playerSlot && selectedCharacter && selectionConfirmed ? (
 <World chapter={chapter} chapterIndex={chapterIndex} onInspect={inspect} inspected={inspected.filter(key=>key.startsWith(`${chapterIndex}:`)).map(key=>key.slice(String(chapterIndex).length+1))} roomId={roomId} userId={userId} slot={playerSlot} selectedCharacter={selectedCharacter} onPartnerStatus={setPartnerOnline}/>
) : (
 <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center p-6 text-center"><div className="game-mono text-[9px] tracking-[.3em] text-amber-200/70">INVESTIGATION CONNECTION</div><h2 className="game-serif mt-4 text-3xl text-amber-50">{roomError || sharedError ? "The case file could not be opened." : "We could not identify your investigator."}</h2><p className="mt-3 text-sm leading-6 text-white/55">{roomError || sharedError || "Your account is not linked to this room. Return to the lobby and rejoin the invitation."}</p><div className="mt-6 flex w-full flex-col gap-2 sm:flex-row"><button onClick={()=>window.location.reload()} className="flex-1 rounded-lg bg-amber-200 px-5 py-3 text-xs font-semibold text-[#17120c]">RETRY CONNECTION</button><a href="/play" className="flex-1 rounded-lg border border-white/15 px-5 py-3 text-xs text-white/70">RETURN TO LOBBY</a></div><p className="mt-4 text-[9px] text-white/30">Your saved investigation progress is not deleted by retrying.</p></div>
)}</Suspense></div><div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070b11]/75 via-transparent to-[#070b11]/85"/><div className="pointer-events-none absolute left-5 top-24 z-10 max-w-xs fade-in md:left-8"><p className="game-mono text-[9px] tracking-[.28em] text-amber-200">CHAPTER {String(chapterIndex+1).padStart(2,"0")} / {String(chapters.length).padStart(2,"0")} · {chapter.time}</p><h1 className="game-serif mt-2 text-3xl leading-tight md:text-5xl">{chapter.title}</h1><p className="mt-2 text-xs text-white/55">{chapter.location}</p><div className="glass mt-5 rounded-xl p-4"><p className="game-mono text-[9px] tracking-widest text-amber-200">CURRENT OBJECTIVE</p><p className="mt-2 text-sm">{chapter.objective}</p><p className="mt-3 border-t border-white/10 pt-3 text-xs leading-5 text-white/55">{chapter.intro[0]}</p>{chapterIndex===0&&<div className="mt-3 rounded-lg border border-amber-200/15 bg-black/25 p-3"><p className="text-[10px] leading-5 text-white/70">“You both came. Good. I wasn&apos;t certain either of you would. Twenty years ago, two people disappeared from this station. The official records say they never existed. One of you will find what happened. The other will find out why it was hidden. Do not trust the station master. And whatever you do... do not let the 11:47 train leave.”</p><button onClick={playCallerVoice} className="mt-3 rounded-lg bg-amber-200/15 px-3 py-2 text-[9px] tracking-wider text-amber-100">▶ HEAR CALLER · SYNTHESISED PREVIEW</button><p className="mt-2 text-[9px] text-white/35">Temporary browser-generated voice. Replace with recorded voice acting for the final release.</p></div>}<div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-amber-300 transition-all" style={{width:`${progress}%`}}/></div></div></div>
 <div className="pointer-events-none absolute bottom-24 left-5 z-10 hidden max-w-xs text-[10px] leading-5 text-white/45 md:block">MOVE · WASD / ARROW KEYS<br/>CAMERA · DRAG TO ORBIT / Q + E TO TURN<br/>REMOTE PARTNER · LIVE SYNC<br/>INSPECT · CLICK OBJECTS IN THE WORLD<br/>INVESTIGATE · OPEN THE OBJECT FILE<br/>Use the mouse to explore the scene.</div>
 <section aria-label="Investigation progress" className="glass absolute bottom-24 right-5 z-20 hidden w-64 rounded-xl p-4 shadow-2xl md:block">
  <div className="flex items-center justify-between"><span className="game-mono text-[8px] tracking-[.2em] text-amber-200">FIELD STATUS</span><span className="text-[9px] text-white/40">{Math.round(progress)}% CASE</span></div>
  <div className="mt-3 flex items-end justify-between"><div><p className="game-serif text-2xl text-white">{chapterResolvedCount}<span className="text-white/30">/{chapter.objects.length}</span></p><p className="mt-1 text-[9px] tracking-wider text-white/40">AREA DETAILS VERIFIED</p></div><div className="text-right"><p className="game-serif text-2xl text-amber-100">{clues.length}</p><p className="mt-1 text-[9px] tracking-wider text-white/40">CLUES FOUND</p></div></div>
  <div className="mt-3 flex gap-1">{chapter.objects.map(o=><span key={o.id} title={o.label} className={isResolved(o.id)?"h-1.5 flex-1 rounded-full bg-emerald-300/80":"h-1.5 flex-1 rounded-full bg-white/15"}/>)}</div>
  <p className="mt-3 text-[10px] leading-5 text-white/55">{chapterRemaining===0?"All details in this area are verified. You can move the investigation forward.":chapterRemaining+" detail"+(chapterRemaining===1?"":"s")+" still need to be investigated in this area."}</p>
  <div className="mt-3 grid grid-cols-2 gap-2"><button onClick={()=>setPanel("board")} className="rounded-lg border border-amber-100/20 bg-amber-100/[.06] px-2 py-2 text-[9px] tracking-wider text-amber-100 transition hover:bg-amber-100/[.12]">OPEN EVIDENCE</button><button onClick={()=>setPanel("discussion")} className="rounded-lg border border-white/10 px-2 py-2 text-[9px] tracking-wider text-white/65 transition hover:bg-white/[.06]">DISCUSS THEORY</button></div>
 </section>
 <div className="absolute bottom-24 left-4 z-20 grid grid-cols-3 gap-1 sm:hidden" style={{touchAction:"none"}}>
 <span/><button aria-label="Move forward" onPointerDown={touchKey("w",true)} onPointerUp={touchKey("w",false)} onPointerLeave={touchKey("w",false)} onPointerCancel={touchKey("w",false)} className="h-12 w-12 rounded-xl border border-amber-200/35 bg-black/65 text-lg text-amber-100">▲</button><span/>
 <button aria-label="Move left" onPointerDown={touchKey("a",true)} onPointerUp={touchKey("a",false)} onPointerLeave={touchKey("a",false)} onPointerCancel={touchKey("a",false)} className="h-12 w-12 rounded-xl border border-amber-200/35 bg-black/65 text-lg text-amber-100">◀</button>
 <button aria-label="Move backward" onPointerDown={touchKey("s",true)} onPointerUp={touchKey("s",false)} onPointerLeave={touchKey("s",false)} onPointerCancel={touchKey("s",false)} className="h-12 w-12 rounded-xl border border-amber-200/35 bg-black/65 text-lg text-amber-100">▼</button>
 <button aria-label="Move right" onPointerDown={touchKey("d",true)} onPointerUp={touchKey("d",false)} onPointerLeave={touchKey("d",false)} onPointerCancel={touchKey("d",false)} className="h-12 w-12 rounded-xl border border-amber-200/35 bg-black/65 text-lg text-amber-100">▶</button>
 </div><div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-2"><button onClick={()=>setPanel("notebook")} className="glass rounded-lg px-4 py-3 text-xs">▤ Notebook</button><button onClick={()=>setPanel("board")} className="glass rounded-lg px-4 py-3 text-xs">⌘ Evidence board</button><button onClick={()=>{setDiscussionDraft(null);setPanel("discussion");}} className="glass rounded-lg px-4 py-3 text-xs">◉ Discuss</button>{currentChapterComplete&&chapterIndex<chapters.length-1&&<button onClick={next} className="rounded-lg bg-amber-200 px-4 py-3 text-xs font-semibold text-[#17120c]">Next area →</button>}</div><div className="absolute bottom-5 right-5 z-10 hidden rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-right text-[10px] text-white/60 sm:block">EVIDENCE <b className="text-amber-200">{clues.length}</b><br/>POINTS <b className="text-amber-200">{score}</b></div></div>
 {roomId && userId && playerSlot && !selectionConfirmed && !roomLoading && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#070b11]/95 p-5 backdrop-blur-xl"><div className="glass fade-in w-full max-w-3xl rounded-3xl p-6 md:p-9"><p className="game-mono text-[9px] tracking-[.32em] text-amber-200">THE MIDNIGHT FILES · PLAYER {playerSlot}</p><h1 className="game-serif mt-3 text-4xl md:text-6xl">Choose your investigator.</h1><p className="mt-3 max-w-xl text-sm leading-6 text-white/55">This is your character throughout the investigation. Your partner will make their own choice on their device.</p><div className="mt-8 grid gap-5 md:grid-cols-2"><button onClick={()=>setSelectedCharacter("man")} className={`group rounded-2xl border p-4 text-left transition duration-300 ${selectedCharacter==="man"?"border-amber-200/70 bg-amber-200/[.09] shadow-[0_0_40px_rgba(211,171,111,.1)]":"border-white/10 bg-white/[.025] hover:border-amber-200/40 hover:bg-white/[.05]"}`}><div className="relative h-56 overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_25%,rgba(197,160,108,.2),transparent_58%),linear-gradient(180deg,#26313b,#10161d)]"><div className="absolute inset-0 opacity-20" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",backgroundSize:"28px 28px"}}/><Canvas camera={{position:[0,1.4,4.7],fov:32}} gl={{alpha:true,antialias:true}}><ambientLight intensity={1.7}/><directionalLight position={[3,5,4]} intensity={2.2}/><pointLight position={[-3,2,1]} color="#d3a36a" intensity={2}/><InvestigatorAvatar character="man" moving={false}/></Canvas><div className="absolute bottom-3 left-3 game-mono text-[8px] tracking-[.22em] text-amber-100/65">FIELD OPERATIVE · 01</div></div><p className="game-serif mt-4 text-2xl">The Investigator</p><p className="mt-1 text-xs text-white/45">A measured observer with an eye for details.</p></button><button onClick={()=>setSelectedCharacter("woman")} className={`group rounded-2xl border p-4 text-left transition duration-300 ${selectedCharacter==="woman"?"border-amber-200/70 bg-amber-200/[.09] shadow-[0_0_40px_rgba(211,171,111,.1)]":"border-white/10 bg-white/[.025] hover:border-amber-200/40 hover:bg-white/[.05]"}`}><div className="relative h-56 overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_25%,rgba(183,131,159,.2),transparent_58%),linear-gradient(180deg,#352b38,#15131a)]"><div className="absolute inset-0 opacity-20" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",backgroundSize:"28px 28px"}}/><Canvas camera={{position:[0,1.4,4.7],fov:32}} gl={{alpha:true,antialias:true}}><ambientLight intensity={1.7}/><directionalLight position={[3,5,4]} intensity={2.2}/><pointLight position={[-3,2,1]} color="#d49ab0" intensity={2}/><InvestigatorAvatar character="woman" moving={false}/></Canvas><div className="absolute bottom-3 left-3 game-mono text-[8px] tracking-[.22em] text-rose-100/65">FIELD OPERATIVE · 02</div></div><p className="game-serif mt-4 text-2xl">The Analyst</p><p className="mt-1 text-xs text-white/45">A sharp mind who notices what others miss.</p></button></div>{selectionError&&<p className="mt-4 text-sm text-rose-300">{selectionError}</p>}<button disabled={!selectedCharacter||selectionSaving} onClick={confirmCharacterSelection} className="mt-6 w-full rounded-xl bg-amber-200 py-4 text-sm font-semibold text-[#17120c] disabled:opacity-40">{selectionSaving?"Saving your choice…":"Confirm character and enter station →"}</button><p className="mt-3 text-center text-[10px] text-white/35">Your partner chooses independently. You can both select the same character.</p></div></div>}

 {roomId && userId && playerSlot && selectionConfirmed && chapterIndex===0 && !openingDismissed && !roomLoading && <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-[#060a0f] p-5">
  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(128,84,50,.22),transparent_62%)]"/>
  <div className="absolute inset-0 opacity-25" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px)",backgroundSize:"42px 42px"}}/>
  <div className="relative w-full max-w-2xl text-center fade-in">
   <div className="game-mono text-[9px] tracking-[.4em] text-amber-200/70">THE MIDNIGHT FILES · A COOPERATIVE MYSTERY</div>
   <div className="relative mx-auto mt-10 flex h-52 max-w-sm items-center justify-center">
    <div className="absolute h-40 w-64 rotate-[-5deg] rounded-sm border border-amber-100/25 bg-[#c7b18c] shadow-[0_25px_80px_rgba(0,0,0,.55)]" style={{animation:"letter-drift 5s ease-in-out infinite"}}>
     <div className="absolute inset-3 border border-[#66533e]/45"/>
     <div className="relative mt-8 game-serif text-2xl tracking-[.14em] text-[#3b3025]">RIVERDALE</div>
     <div className="game-mono mt-2 text-[9px] tracking-[.32em] text-[#6e5a43]">RAILWAY · PLATFORM 3</div>
     <div className="absolute bottom-4 right-5 rounded-full border border-[#75573d]/60 px-3 py-1 game-mono text-[8px] text-[#655039]">11:47 PM</div>
    </div>
    <div className="absolute right-4 top-3 h-9 w-9 rotate-12 rounded-full border-2 border-rose-950/60 bg-[#7c382d] shadow-lg"><div className="mt-2 text-[6px] tracking-tighter text-amber-100">47</div></div>
   </div>
   <div className="mt-5 min-h-[170px]">
    {openingStage===0 ? (
     <>
      <p className="game-serif text-3xl leading-tight text-amber-50 md:text-4xl">Two envelopes.<br/>Two names.</p>
      <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-white/55">They arrive separately, at two different homes. Both are addressed in the same unfamiliar handwriting.</p>
     </>
    ) : openingStage===1 ? (
     <>
      <p className="game-mono text-[9px] tracking-[.35em] text-amber-200">THE TICKET</p>
      <p className="game-serif mt-3 text-3xl text-amber-50">Riverdale Junction</p>
      <p className="mt-2 text-sm text-white/60">Platform 3 · Tonight · No return journey printed.</p>
      <p className="mt-4 text-xs text-white/40">The date is today. The ink is still wet.</p>
     </>
    ) : openingStage===2 ? (
     <>
      <p className="game-serif text-3xl text-amber-50">The last train is almost empty.</p>
      <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-white/55">Rain moves across the carriage window. The station lights appear through the mist. You have both followed the tickets to the same place.</p>
     </>
    ) : openingStage===3 ? (
     <>
      <p className="game-mono text-[9px] tracking-[.35em] text-amber-200">11:47 PM · PLATFORM 3</p>
      <p className="game-serif mt-3 text-3xl text-amber-50">Both phones begin to ring.</p>
      <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/60">An unknown caller. No signal. No number. The ringing stops on the same breath.</p>
     </>
    ) : (
     <>
      <p className="game-mono text-[9px] tracking-[.35em] text-amber-200">INCOMING CALL · UNKNOWN</p>
      <p className="game-serif mt-3 text-2xl leading-tight text-amber-50 md:text-3xl">“{callerMessage}”</p>
      <button onClick={playCallerVoice} className="mt-4 rounded-full border border-amber-200/25 px-4 py-2 game-mono text-[9px] tracking-widest text-amber-100/70">▶ HEAR CALLER · SYNTHESISED PREVIEW</button>
     </>
    )}
   </div>
   <button onClick={()=>{if(openingStage<4)setOpeningStage(s=>s+1);else setOpeningDismissed(true);}} className="mt-8 min-w-64 rounded-full bg-amber-200 px-8 py-4 game-mono text-[10px] font-semibold tracking-[.2em] text-[#17120c] shadow-[0_0_40px_rgba(232,185,116,.14)] hover:bg-amber-100">{["OPEN THE ENVELOPE","READ THE TICKET","BEGIN THE JOURNEY","ANSWER THE CALL","ENTER THE STATION"][openingStage]}</button>
   <p className="mt-5 game-mono text-[8px] tracking-[.25em] text-white/25">THE STORY IS SHARED · YOUR DISCOVERIES WILL BE SHARED TOO</p>
  </div>

 </div>}
 {object&&<div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm md:items-center"><div className="glass fade-in w-full max-w-lg rounded-2xl p-6"><div className="game-mono text-[9px] tracking-widest text-amber-200">FIELD INSPECTION · {chapter.location.toUpperCase()}</div><h2 className="game-serif mt-2 text-2xl">{object.label}</h2><p className="mt-4 text-sm leading-7 text-white/70">{object.detail}</p>{object.clue&&<div className="mt-4 rounded-lg border border-amber-200/20 bg-amber-200/5 p-3"><div className="text-[9px] tracking-widest text-amber-200">POTENTIAL EVIDENCE</div><p className="mt-1 text-sm">{object.clue.title}</p></div>}{chapterIndex===3&&object.id==="keypad"&&!solved&&<div className="mt-4"><p className="text-xs text-white/55">The frozen clock reads 11:47. Enter the four digits.</p><input value={code} disabled={solved} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,4))} placeholder="0000" className="mt-3 w-full rounded-lg border border-white/15 bg-black/40 p-3 text-center text-2xl tracking-[.5em] outline-none"/><button disabled={code.length!==4||solved} onClick={unlock} className="mt-2 w-full rounded-lg bg-amber-200 py-3 text-xs font-semibold text-black disabled:opacity-40">{solved?"Archive unlocked":"Unlock archive"}</button></div>}{chapterIndex===3&&object.id==="keypad"&&solved&&<div className="mt-4 rounded-lg bg-emerald-300/10 p-3 text-sm text-emerald-200">Access granted. The archive lock disengages.</div>}{chapterIndex===10&&object.id==="override"&&finalRelayAligned&&<div className="mt-4 rounded-lg bg-emerald-300/10 p-3 text-sm text-emerald-200">Both investigators engaged their levers. The paired signal relay is aligned.</div>}{chapterIndex===3&&object.id==="keypad"&&solved?(currentChapterComplete?<button onClick={next} className="mt-4 w-full rounded-lg bg-emerald-300 py-3 text-sm font-semibold text-black">Enter the archive →</button>:<p className="mt-3 text-xs leading-5 text-emerald-100/60">The code is accepted. Inspect the other archive details together before entering.</p>):chapterIndex===10&&object.id==="override"&&!finalRelayAligned?<div className="mt-5 rounded-xl border border-amber-200/20 bg-amber-200/[.06] p-4"><p className="game-mono text-[9px] tracking-widest text-amber-200">TWO-PERSON SIGNAL RELAY</p><p className="mt-2 text-xs leading-6 text-white/65">The relay has two levers. Each investigator must engage their own side. Your assigned lever is <b className="text-amber-100">{playerSlot===1?"NORTH":"SOUTH"}</b>.</p><button onClick={activateRelay} className="mt-3 w-full rounded-lg bg-amber-200 py-3 text-sm font-semibold text-[#17120c]">Engage {playerSlot===1?"north":"south"} lever</button><p className="mt-2 text-[10px] text-white/40">The relay will only align when both separate players have engaged their levers.</p></div>:chapter.choices[chapter.objects.findIndex(o=>o.id===object.id)]?<button disabled={isResolved(object.id)} onClick={investigateObject} className="mt-5 w-full rounded-lg bg-amber-200 py-3 text-sm font-semibold text-[#17120c] disabled:opacity-50">{isResolved(object.id)?"Already investigated":"Investigate this object"}</button>:object.id!=="keypad"?<button onClick={investigateObject} className="mt-5 w-full rounded-lg bg-amber-200 py-3 text-sm font-semibold text-[#17120c]">{isResolved(object.id)?"Evidence recorded":"Collect evidence"}</button>:null}<button onClick={()=>setObjectId(null)} className="mt-2 w-full rounded-lg border border-white/10 py-2 text-xs text-white/55">Close inspection</button></div></div>}
 {result&&<div className="fixed inset-0 z-40 flex items-end justify-center bg-black/65 p-4 backdrop-blur-md md:items-center"><div className="glass fade-in w-full max-w-xl rounded-2xl p-6"><div className="game-mono text-[9px] tracking-widest text-amber-200">YOUR DECISION · CONSEQUENCE</div><h2 className="game-serif mt-3 text-2xl">{result.title}</h2><p className="mt-4 text-sm leading-7 text-white/70">{result.reaction}</p><div className="mt-5 rounded-lg border border-white/10 p-4"><p className="game-mono text-[9px] text-amber-200">DISCUSS TOGETHER</p><p className="mt-2 text-sm text-white/70">{chapter.discussion}</p></div><button onClick={closeResult} className="mt-5 w-full rounded-lg bg-amber-200 py-3 text-sm font-semibold text-black">{chapterIndex===chapters.length-1?"Close the case":currentChapterComplete?"Continue to next area →":"Return to investigation"}</button></div></div>}
 
 {panel!=="none"&&<div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"><button onClick={()=>setPanel("none")} className="absolute inset-0" aria-label="Close panel"/><aside className="relative h-full w-full max-w-md overflow-y-auto border-l border-amber-200/15 bg-[#0d141c] p-6 shadow-2xl"><div className="flex items-center justify-between"><div className="game-mono text-[10px] tracking-widest text-amber-200">THE MIDNIGHT FILES</div><button onClick={()=>setPanel("none")} className="rounded-full bg-white/10 px-3 py-2">✕</button></div><h2 className="game-serif mt-4 text-3xl">{panel==="board"?"Evidence board":panel==="discussion"?"Discuss together":"Case notebook"}</h2>{panel==="discussion"?<><p className="mt-4 text-sm leading-7 text-white/65">{chapter.discussion}</p><textarea value={discussionText} onChange={e=>setDiscussionDraft(e.target.value)} placeholder="Write down your shared theory…" className="mt-5 min-h-36 w-full rounded-xl border border-white/10 bg-white/5 p-4 text-sm outline-none"/><button disabled={discussionSaving} onClick={saveDiscussion} className="mt-3 w-full rounded-xl bg-amber-200 py-3 text-sm font-semibold text-black disabled:opacity-50">{discussionSaving?"Saving…":"Save shared notes"}</button></>:<div className="mt-6">
 {panel==="board"&&<div className="mb-4"><label className="game-mono mb-2 block text-[8px] tracking-[.2em] text-white/40" htmlFor="evidence-search">SEARCH THE CASE FILE</label><input id="evidence-search" value={evidenceSearch} onChange={e=>setEvidenceSearch(e.target.value)} placeholder="Search names, objects, details…" className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-xs text-white outline-none transition placeholder:text-white/25 focus:border-amber-100/45"/></div>}
 <div className="mb-3 flex items-center justify-between"><span className="game-mono text-[8px] tracking-[.18em] text-amber-100/65">{panel==="board"?"EVIDENCE REGISTER":"RECENT DISCOVERIES"}</span><span className="text-[9px] text-white/35">{clues.length} TOTAL</span></div>
 {clues.length===0?<p className="rounded-xl border border-dashed border-white/10 p-5 text-sm leading-6 text-white/45">No evidence collected yet. Explore the station and inspect objects to build your case file.</p>:clues.filter(c=>(c.title+" "+c.detail).toLowerCase().includes(evidenceSearch.trim().toLowerCase())).length===0?<p className="rounded-xl border border-dashed border-white/10 p-5 text-sm text-white/45">No evidence matches that search. Try another name or detail.</p>:clues.filter(c=>(c.title+" "+c.detail).toLowerCase().includes(evidenceSearch.trim().toLowerCase())).map((c)=>{const i=clues.indexOf(c);return <article key={c.id??c.title} className="group relative mb-3 overflow-hidden rounded-xl border border-amber-200/15 bg-gradient-to-br from-amber-100/[.07] to-transparent p-4 transition hover:border-amber-100/35"><div className="absolute bottom-0 left-0 top-0 w-px bg-amber-200/35"/><div className="flex items-center justify-between"><div className="game-mono text-[8px] tracking-[.18em] text-amber-200">EVIDENCE {String(i+1).padStart(2,"0")}</div><span className="text-[8px] tracking-wider text-white/25">VERIFIED</span></div><div className="mt-2 text-sm font-medium text-white/90">{c.title}</div><p className="mt-2 text-xs leading-6 text-white/50">{c.detail}</p>{c.byUser&&<p className="mt-3 border-t border-white/[.07] pt-2 text-[9px] text-white/30">RECORDED BY {c.byUser}</p>}</article>})}
 </div>}<div className="mt-8 border-t border-white/10 pt-5 text-xs text-white/45">{clues.length} clues collected · {score} investigation points</div>{chapterIndex===chapters.length-1&&currentChapterComplete&&<div className="mt-6 rounded-xl bg-amber-200/10 p-4"><div className="game-mono text-[9px] text-amber-200">CASE CLOSED</div><div className="game-serif mt-2 text-2xl">{ending}</div><p className="mt-2 text-xs leading-6 text-white/55">You arrived as two investigators. You leave with a story that belongs to both of you.</p><button onClick={async()=>{try{await dispatch("reset_game");setPanel("none");setObjectId(null);setActionError("");}catch(e){setActionError(e instanceof Error?e.message:"Could not reset the case.");}}} className="mt-4 rounded-lg bg-amber-200 px-4 py-2 text-xs font-semibold text-black">Play again</button></div>}</aside></div>}
 </main>;
}


