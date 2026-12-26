"use client";
import {useEffect,useRef,useState} from "react";

declare global { interface Window { Cesium?: any } }
type RouteKey="city"|"mountain"|"coast";
type Props={routeId:RouteKey;vehicleUrl:string;progress:number;speed:number;driver:boolean;onDrive:(progress:number,speed:number)=>void};
const ROUTES:Record<RouteKey,{name:string;points:[number,number][];altitude:number}>={
 city:{name:"San Francisco · Waterfront & Skyline",points:[[-122.4194,37.7749],[-122.414,37.781],[-122.405,37.786],[-122.397,37.781],[-122.392,37.773],[-122.402,37.766],[-122.414,37.768],[-122.4194,37.7749]],altitude:0},
 mountain:{name:"Swiss Alps · Grimsel Pass",points:[[8.333,46.572],[8.315,46.584],[8.294,46.59],[8.276,46.601],[8.256,46.608],[8.238,46.617],[8.22,46.625],[8.205,46.636]],altitude:0},
 coast:{name:"Amalfi Coast · Positano to Amalfi",points:[[14.485,40.628],[14.49,40.622],[14.497,40.619],[14.505,40.615],[14.512,40.612],[14.52,40.61],[14.528,40.633],[14.485,40.628]],altitude:0}
};
export default function RealWorldDrive({routeId,vehicleUrl,progress,speed,driver,onDrive}:Props){
 const host=useRef<HTMLDivElement>(null),viewer=useRef<any>(null),car=useRef<any>(null),routeRef=useRef<any[]>([]),progressRef=useRef(progress),speedRef=useRef(speed),onDriveRef=useRef(onDrive),keys=useRef<Record<string,boolean>>({}),last=useRef(0),[status,setStatus]=useState("Loading real-world 3D scenery…"),[ready,setReady]=useState(false),[loadError,setLoadError]=useState("");
 useEffect(()=>{progressRef.current=progress;speedRef.current=speed;onDriveRef.current=onDrive;},[progress,speed,onDrive]);
 useEffect(()=>{let cancelled=false;let v:any;const start=async()=>{
  try{
   const key=process.env.NEXT_PUBLIC_GOOGLE_MAPS_TILE_API_KEY;
   if(!key){setLoadError("Google Maps Platform key is not configured. Add NEXT_PUBLIC_GOOGLE_MAPS_TILE_API_KEY to the application .env.local file.");return;}
   if(!window.Cesium){await new Promise<void>((resolve,reject)=>{const script=document.createElement("script");script.src="https://cesium.com/downloads/cesiumjs/releases/1.130/Build/Cesium/Cesium.js";script.async=true;script.onload=()=>resolve();script.onerror=()=>reject(new Error("Could not load CesiumJS"));document.head.appendChild(script);const css=document.createElement("link");css.rel="stylesheet";css.href="https://cesium.com/downloads/cesiumjs/releases/1.130/Build/Cesium/Widgets/widgets.css";document.head.appendChild(css);});}
   if(cancelled||!host.current)return;
   const C=window.Cesium;v=new C.Viewer(host.current,{animation:false,timeline:false,baseLayerPicker:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,shouldAnimate:true,globe:false,baseLayer:false,requestRenderMode:false});
   v.scene.globe.show=false;v.scene.screenSpaceCameraController.enableCollisionDetection=false;
   setStatus("Streaming Google Photorealistic 3D Tiles…");
   const tiles=await C.Cesium3DTileset.fromUrl("https://tile.googleapis.com/v1/3dtiles/root.json?key="+encodeURIComponent(key),{showCreditsOnScreen:true});
   if(cancelled){v.destroy();return;}v.scene.primitives.add(tiles);
   const route=ROUTES[routeId];const pts=route.points.map(([lon,lat])=>C.Cartesian3.fromDegrees(lon,lat,8));
   routeRef.current=pts;
   const line=v.entities.add({polyline:{positions:pts,width:8,material:C.Color.fromCssColorString("#d8c7a4"),clampToGround:true}});
   const startPos=pts[0];v.camera.flyTo({destination:C.Cartesian3.fromDegrees(route.points[0][0],route.points[0][1],650),orientation:{heading:C.Math.toRadians(35),pitch:C.Math.toRadians(-28),roll:0},duration:2});
   const heading=(idx:number)=>{const a=route.points[idx],b=route.points[Math.min(idx+1,route.points.length-1)];return C.Math.toRadians(Math.atan2(Math.sin(C.Math.toRadians(b[0]-a[0]))*Math.cos(C.Math.toRadians(b[1])),Math.cos(C.Math.toRadians(a[1]))*Math.sin(C.Math.toRadians(b[1]))-Math.sin(C.Math.toRadians(a[1]))*Math.cos(C.Math.toRadians(b[1]))*Math.cos(C.Math.toRadians(b[0]-a[0]))));};
   const orientation=C.Transforms.headingPitchRollQuaternion(startPos,new C.HeadingPitchRoll(heading(0),0,0));
   car.current=v.entities.add({position:startPos,orientation,model:{uri:vehicleUrl,scale:1.4,minimumPixelSize:70,maximumScale:150}});
   v.camera.lookAt(startPos,new C.HeadingPitchRange(heading(0),C.Math.toRadians(-12),65));
   v.clock.onTick.addEventListener((clock:any)=>{const now=performance.now(),dt=Math.min(.05,(now-(last.current||now))/1000);last.current=now;if(driver){const throttle=keys.current.w||keys.current.arrowup,brake=keys.current.s||keys.current.arrowdown;speedRef.current=Math.max(0,Math.min(190,speedRef.current+(throttle?34:brake?-90:-8)*dt));const next=(progressRef.current+speedRef.current/3.6*dt/4200)%1;progressRef.current=next;if(now%160<40)onDriveRef.current(next,speedRef.current);}const p=progressRef.current*(pts.length-1),i=Math.min(Math.floor(p),pts.length-2),f=p-i;const pos=C.Cartesian3.lerp(pts[i],pts[i+1],f,new C.Cartesian3());const h=heading(i);car.current.position=pos;car.current.orientation=C.Transforms.headingPitchRollQuaternion(pos,new C.HeadingPitchRoll(h,0,0));v.camera.lookAt(pos,new C.HeadingPitchRange(h,C.Math.toRadians(-10),58));});
   viewer.current=v;setReady(true);setStatus("Real-world scenery loaded · "+route.name);
  }catch(e){if(!cancelled)setLoadError(e instanceof Error?e.message:"Unable to initialise real-world scenery.");}
 };
 void start();return()=>{cancelled=true;if(v&&!v.isDestroyed())v.destroy();viewer.current=null;};},[routeId,vehicleUrl,driver]);
 useEffect(()=>{const down=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=true;},up=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false;};window.addEventListener("keydown",down);window.addEventListener("keyup",up);return()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);};},[]);
 return <div className="absolute inset-0 bg-[#101820]"><div ref={host} className="absolute inset-0"/><div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/65 px-5 py-2 text-[10px] tracking-wider text-white/80 backdrop-blur">{loadError||status}</div>{loadError&&<div className="absolute inset-0 grid place-items-center bg-[#101820]/95 p-8 text-center text-white"><div className="max-w-xl"><p className="font-serif text-3xl">Real-world scenery setup needed</p><p className="mt-4 text-sm leading-6 text-white/65">{loadError}</p><p className="mt-4 text-xs text-white/45">Enable Map Tiles API, configure billing, and restrict the key to your website and Map Tiles API. Google attribution is displayed by Cesium.</p></div></div>}</div>;
}
