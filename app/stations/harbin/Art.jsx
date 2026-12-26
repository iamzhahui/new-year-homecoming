import { useCallback } from "react";
import { printArt } from "./prints.mjs";
import { BookOpen, Camera, Map, Moon, Sun, Sunrise, Sunset, X, ChevronLeft, ChevronRight,
  Footprints, LocateFixed, ArrowUpRight, Navigation, Snowflake, Check, Volume2, VolumeX,
  TimerReset, CircleHelp, ArrowLeft, ArrowRight, Pause, Play, Download, Gift, Users, Sparkles, RotateCcw,
  Drum, Eye, Wind, Flame, Bell, Waves, MountainSnow, TreePine, FerrisWheel, Fish, ThermometerSnowflake,
  Hand, Music, Aperture, MousePointer2, House, CircleDot, Flag, Image as Picture } from "lucide-react";

const library={
  book:BookOpen,map:Map,camera:Camera,moon:Moon,sun:Sun,dawn:Sunrise,dusk:Sunset,
  close:X,left:ChevronLeft,right:ChevronRight,walk:Footprints,here:LocateFixed,fly:ArrowUpRight,
  direction:Navigation,snow:Snowflake,check:Check,audio:Volume2,mute:VolumeX,time:TimerReset,
  help:CircleHelp,back:ArrowLeft,next:ArrowRight,pause:Pause,play:Play,save:Download,gift:Gift,
  users:Users,spark:Sparkles,reset:RotateCcw,stage:Drum,eye:Eye,wind:Wind,fire:Flame,bells:Bell,
  river:Waves,slide:MountainSnow,tree:TreePine,wheel:FerrisWheel,fish:Fish,ice:ThermometerSnowflake,
  hand:Hand,note:Music,lens:Aperture,pointer:MousePointer2,house:House,top:CircleDot,gate:Flag,
  waltz:Footprints,picture:Picture
};
export function Icon({name,size=19,...props}) {
  const Drawing=library[name]||Snowflake;
  return <Drawing aria-hidden="true" size={size} strokeWidth={1.8} {...props}/>;
}

export function Print({index}) {
  const draw=useCallback(canvas=>{
    if(!canvas)return;
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,256,256);
    ctx.drawImage(printArt(index),0,0,256,256);
  },[index]);
  return <canvas className="hb-print-art" ref={draw} width="256" height="256" aria-hidden="true"/>;
}

export function Crystal({lit=[0,1,2],className=""}) {
  return <svg className={className} viewBox="-25 -25 50 50" fill="none" stroke="currentColor" aria-hidden="true">
    {Array.from({length:6},(_,i)=><g key={i} transform={`rotate(${i*60})`} opacity={lit.includes(i%3)?1:.24}>
      <path strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" d="M0 0V-21M-6-17L0-11 6-17M-4-10L0-6 4-10M-3.5-2L0-6 3.5-2" />
      <path fill="currentColor" stroke="none" d="M0-24 2-20 0-18-2-20Z"/>
    </g>)}
    <circle r="3.3" fill="currentColor" stroke="none"/>
  </svg>;
}

export function Seal({children}) {
  return <span aria-hidden="true" className="hb-seal"><span>{children}</span></span>;
}

// These are camera-generated JPEG data URLs. Keep them entirely local and
// skip the network image optimiser, including in the standalone preview.
export function Snapshot({src,alt,className}) {
  if (!src?.startsWith("data:image/jpeg;base64,")) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img decoding="async" className={className} src={src} alt={alt}/>;
}
