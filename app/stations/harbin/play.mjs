import { ready, touchStar, moonPaths } from "./quest.mjs";
import { clamp, lerp } from "./paths.mjs";
import { canMake, canCelebrate } from "./journal.mjs";
import { ids } from "./stops.mjs";

// A round owns its physics and its score. The journal only receives the
// resulting keepsake, so cancelling or replaying never erases an old one.
export const views = ["spire","corridor","slope"];
export const seats = [[18,0],[10.9,12.75],[10.9,-12.75]];
export const lanePairs=[[0,1],[2,3],[3,4],[5,6]];
export const padTargets=[0,2,4];
export const drumBars=[[0,1,0,2],[1,0,2,1,2],[2,1,0,1,2]];
export const beatSeconds=.72;
export const showBeat=1.28;
export const icePulse=1.72;
export const laps=[.22,.49,.74];
export const slideStart=long=>long?.104:.28;
const mod=(x,max)=>(x%max+max)%max;
const valid=(v,n)=>Number.isInteger(v) && v>=0 && v<n;
export function sledHeight(x) { return .24+10.1*(1-x)**2.36; }
export function sledPoint(s,who) {
  const n=s.riders[who];
  const u=lerp(slideStart(s.long),1,n.dist);
  return [-18-62*u,39+(lanePairs[s.pair][who]-3)*1.76,sledHeight(u)];
}
export function newRound(id,book,choice=0) {
  const base={id, t:0, stage:"choose", done:false, feedback:"", flash:0, duo:false, assist:false, music:[]};
  switch (id) {
    case "gate":return {...base,paper:book.paper,affixed:false,lift:0};
    case "moon":return ready(book)?{...base,line:-1,joined:[],node:0}:null;
    case "tree":{
      const active=book.done.includes("tree")?[]:book.lamps.slice(0,2);
      const seat=[0,1,2].find(i=>!active.includes(i))??0;
      return {...base,active,seat,tone:book.tone,rotation:[4,5,0],stage:"align",lift:0};
    }
    case "wheel":return {...base,stage:"rising",height:0,focus:0,captured:[],angle:0,portrait:false};
    case "fish":return {...base,stage:"aim",angle:choice%2 ? -.47 : .48,ram:false};
    case "bells":return {...base,notes:[],strikes:[],theme:book.bellTone,heard:-1,progress:0,last:-1};
    case "slide":return {...base,long:true,pair:1,matched:0,assisted:false,riders:[0,1].map(()=>({dist:0,v:0,beats:[],times:[],end:null}))};
    case "stage":return {...base,pattern:drumBars[choice%drumBars.length],step:0,heard:-1,pad:-1,strike:-10};
    case "waltz":return {...base,marks:[0,0],held:[false,false],phase:[0,0],skating:[0,0]};
    case "house":return {...base,dip:0,soak:0,cracks:[],drink:0};
    case "top":return {...base,spin:0,speed:0,strokes:0,angle:0,sign:1};
    case "frost":return {...base,fan:0,mist:0,power:1,sign:1};
    case "river":return {...base,stage:"haul",gain:0,tension:0,pulls:0,last:-1,line:0,call:-1};
    case "finale":
      return canCelebrate(book) ? {...base,notes:book.notes.length?book.notes:[2,4,5,6,4,3,2],
        tone:book.gift?.tone??book.tone,heard:-1,cut:book.gift?.cut??book.paper,wish:book.gift?.wish??0} : null;
    case "gift":return canMake(book)?{...base,tone:book.tone,wish:0,cut:book.paper,shelf:1,...book.gift,affixed:false,tied:false,turn:0}:null;
    default:return null;
  }
}

export function result(book,s) {
  if (!s) return book;
  const next={...book};
  if (s.id==="tree" && !book.done.includes("tree")) {
    next.lamps=[...s.active]; next.tone=s.tone;
  }
  if (!s.done) return next;
  if (ids.includes(s.id) && !next.done.includes(s.id)) next.done=[...next.done,s.id];
  switch (s.id) {
    case "moon": if(ready(book))next.reunited=true;break;
    case "gate": next.paper=s.paper;next.track="";break;
    case "tree":next.tone=s.tone;next.lamps=[0,1,2];break;
    case "top":next.bestSpin=Math.max(next.bestSpin,Math.floor(s.spin)); break;
    case "bells":next.notes=[...s.notes];next.bellTone=s.theme;break;
    case "slide":{
      if (s.matched!==laps.length || s.assisted) break;
      next.tracks=[...book.tracks];
      const i=Number(s.long);
      next.tracks[i]=Math.min(next.tracks[i]??Infinity,s.gap);
      break;
    }
    case "gift":
      if (canMake(book)) next.gift={tone:s.tone,wish:s.wish,cut:s.cut,shelf:s.shelf};
      break;
  }
  return next;
}

function tone(s,pitch=0,sound="chime") {
  s.music.push([pitch,sound]);
}

function feedback(s,text,sound="chime") {
  s.feedback=text;
  s.flash=.98;
  tone(s,3,sound);
}

function finish(s) {
  s.done=true;
  s.stage="done";
  s.finish=s.t;
  s.feedback="";
  tone(s,4,"finish");
}

export function syncDistance(s) {
  const a=s.riders[0],b=s.riders[1];
  return Math.abs(a.dist-b.dist);
}
export function iceWindow(s) {
  return mod(s.t,icePulse)/icePulse;
}
// The renderer and pointer hit test share endpoints, including the moving ice.
export function haulRig(s) {
  const ice=[-26,-32.07+s.line*5.25+s.tension*.46,.556+s.line*.24];
  const ropes=[-1,1].map(d=>[
    [-26+d*.86,ice[1]+.91,ice[2]+.29],
    [-26+d*1.62,-24.9+s.line*.59,1.02]
  ]);
  return {ice,ropes};
}
export function matched(s) {
  return s.rotation[s.seat]===padTargets[s.seat];
}
export function lightStep(s,step) {
  s.rotation[s.seat]=mod(s.rotation[s.seat]+step,6);
  tone(s,matched(s) ? 6 : s.rotation[s.seat]);
}
function pull(s) {
  const beat=Math.floor(s.t/icePulse);
  if (s.last===beat) return;
  s.last=beat;
  const good=Math.abs(iceWindow(s)-.61)<.19;
  s.pulls++;
  s.gain=clamp(s.gain+(good?.34:.16),0,1);
  feedback(s,good?"好嘞！齐了！|Heave together!":"跟住金圈，再来！|Pull on gold!","drum");
}

function push(s,who) {
  const rider=s.riders[who];
  if (rider.end!==null) return;
  const i=laps.findIndex((d,k)=>!rider.beats.includes(k) && Math.abs(rider.dist-d)<.081);
  if (i<0) return;
  rider.beats.push(i);
  rider.times[i]=s.t;
  const other=s.riders[1-who].times[i];
  if (other!==undefined && Math.abs(s.t-other)<.46) {
    s.matched++;
    feedback(s,"合拍！|In sync!");
  }
  rider.v+=.023;
  tone(s,who?4:2,"chime");
}


export function act(s,action,v=0) {
  if (!s || s.done) return;
  if(s.id==="gift" || s.id==="gate"){
    if(action==="select" && valid(v,s.id==="gift"?3:2)){
      s.selected=v;
      return;
    }
    if(action==="miss"){
      feedback(s,s.stage==="shelf"?"松手时要对准桌面的光圈。|Release over a table ring.":"再靠近一点，松手贴上去。|Drop closer to the lamp.","miss");
      return;
    }
    if(action==="stick" && s.selected!=null) {
      v=s.selected;
      action=s.id==="gate"?"paper":s.affixed?"wish":"cut";
    }
    if(["paper","cut","wish","redo"].includes(action))s.selected=null;
    if(action==="redo") {s.affixed=false;s.tied=false;s.stage="choose";s.turn=0;}
  }
  if (action==="assist") { s.assist=!s.assist; return; }
  if (action==="duo" && s.stage==="choose") { s.duo=!s.duo; return; }
  switch (s.id) {
    case "moon":
      if(action==="star")touchStar(s,v);
      if(action==="trace") {
        const arm=s.line<0?moonPaths.findIndex((_,i)=>!s.joined.includes(i)):s.line;
        touchStar(s,moonPaths[arm]?.[s.node]);
      }
      if(s.joined.length===3)finish(s);
      break;
    case "gate":
      if(s.stage!=="choose")break;
      if (action==="paper" && valid(v,2)) {s.paper=v;s.affixed=true;s.flash=.62;tone(s,v+1);}
      if (action==="lift" && s.affixed && Number.isFinite(v)) s.lift=clamp(v,0,1);
      if ((action==="take" || s.lift===1) && s.affixed) { s.stage="walking";s.t=0;tone(s,5); }
      break;
    case "tree":
      if (s.stage!=="align") break;
      if (action==="tone" && valid(v,3)) s.tone=v;
      if (action==="turn" && Math.abs(v)===1) lightStep(s,v);
      if (action==="aim") lightStep(s,padTargets[s.seat]-s.rotation[s.seat]);
      if (action==="seat" && valid(v,3) && !s.active.includes(v)) s.seat=v;
      if (action==="ignite") {
        if (!matched(s)) { feedback(s,"把蓝尖转到金线|Line up the blue tip with gold","miss"); break; }
        s.active.push(s.seat);
        s.lift=s.t;
        s.stage="radiate";
        tone(s,s.seat*2+1,"rise");
      }
      break;
    case "wheel":
      if (action==="high") {s.height=1;s.stage="aim";}
      if (action==="focus" && valid(v,3)) {s.focus=v;s.angle=0;s.portrait=false;}
      if (action==="portrait") s.portrait=!s.portrait;
      if (action==="pan") s.angle=clamp(v,-.25,.25);
      if (action==="photo" && s.height>=.62 && !s.portrait) {
        if (!s.captured.includes(s.focus)) s.captured.push(s.focus);
        tone(s,s.focus+2,"shutter");
        if (s.captured.length===3) finish(s);
        else {s.focus=[0,1,2].find(i=>!s.captured.includes(i));s.angle=0;}
      }
      break;
    case "fish":
      if (action==="pan") s.angle=clamp(v,-1.15,1.15);
      if (action==="ram") s.ram=!s.ram;
      if (action==="photo" && !s.ram) {
        if (Math.abs(s.angle)>.085) feedback(s,"再转一点，让两半重合|Turn until both halves meet","miss");
        else finish(s);
      }
      break;

    case "bells":
      if (s.stage!=="choose") break;
      if (action==="theme" && valid(v,2)) s.theme=v;
      if (action==="note" && valid(v,7) && s.notes.length<7) {
        s.notes.push(v);s.last=v;s.strikes[v]=s.t;tone(s,v);
      }
      if (action==="undo") s.notes.pop();
      if (action==="phrase" && Array.isArray(v) && v.length===7 && v.every(i=>valid(i,7))) s.notes=[...v];
      if (action==="listen" && s.notes.length===7) {s.stage="walk";s.t=0;}
      break;
    case "slide":
      if (s.stage==="choose") {
        if (action==="long") s.long=!s.long;
        if (action==="pair" && valid(v,lanePairs.length)) s.pair=v;
        if (action==="start") {s.stage="sliding";s.t=0;tone(s,0,"rise");}
      } else if (action==="push" && (v===0 || (s.duo && v===1))) push(s,v);
      break;
    case "waltz":
      if (action==="start" && s.stage==="choose") {s.stage="skate";s.t=0;}
      if ((action==="hold" || action==="release") && (v===0 || (s.duo && v===1))) {
        s.held[v]=action==="hold";
      }
      if(action==="glide" && s.stage==="skate" && Array.isArray(v)) {
        const [who,delta]=v;
        if((who===0 || (s.duo && who===1)) && Number.isFinite(delta) && s.marks[who]<3)
          s.phase[who]+=clamp(delta,0,.33);
      }
      if (action==="arc" && (v===0 || (s.duo && v===1))) s.skating[v]=1;
      break;
    case "stage":
      if (action==="listen") {
        s.stage="echo";s.t=0;s.step=0;s.heard=-1;
      }
      if (action==="pad" && s.stage==="answer" && valid(v,3)) {
        s.pad=v;s.flash=.42;s.strike=s.t;
        if (v===s.pattern[s.step]) {
          tone(s,v,"drum");s.step++;s.feedback="";
          if (s.step===s.pattern.length) finish(s);
        } else feedback(s,"听听这一拍|Try this beat again","miss");
      }
      break;
    case "house":
      if (action==="lower" && s.stage==="choose" && Number.isFinite(v)) s.dip=clamp(v,0,1);
      if ((action==="dip" || s.dip===1) && s.stage==="choose") {s.stage="soaking";s.t=0;tone(s,3,"water");}
      if (action==="knock" && s.stage==="shell" && valid(v,5) && !s.cracks.includes(v)) {
        s.cracks.push(v);
        tone(s,6-s.cracks.length,"crack");
        if (s.cracks.length===5) s.stage="serve";
      }
      if (action==="pour" && s.stage==="serve" && valid(v,2)) {s.drink=v;tone(s,4,"water");finish(s);}
      break;
    case "top":
      if (action==="flick" && Number.isFinite(v) && Math.abs(v)>.09) {
        if (s.stage==="choose" || s.speed===0) {
          s.stage="spin";s.sign=Math.sign(v);s.spin=0;s.t=0;s.strokes=0;
        }
        const forward=s.sign===Math.sign(v);
        s.strike=s.t;
        s.stroke=Math.sign(v);
        s.speed=clamp(s.speed+(forward?1:-.5)*clamp(Math.abs(v),.4,1)*1.59,0,3.44);
        if (forward) s.strokes++;
        feedback(s,forward?"转起来了！|Keep it spinning!":"顺着转向抽|Flick with the spin",forward?"whip":"miss");
      }
      break;
    case "frost":
      if (action==="fan" && valid(v,3)) s.fan=v;
      if (action==="throw") {
        s.stage="flight";s.t=0;s.mist=0;
        s.power=Number.isFinite(v)&&v?clamp(Math.abs(v),.84,1.18):1;
        s.sign=v<0?-1:1;
        tone(s,3,"ice");
      }
      if (action==="seek" && Number.isFinite(v)) {s.mist=clamp(v,0,1.56);s.stage="paused";}
      if (action==="resume") {
        if(s.mist>=1.56)s.mist=0;
        s.stage="flight";
      }
      if (action==="photo" && s.mist>=.15) finish(s);
      break;
    case "river":
      if(action==="miss")feedback(s,"抓住两根绳子中的一根，往下拉。|Grab either rope and pull down.","miss");
      if (action==="tension" && Number.isFinite(v)) s.tension=clamp(v,0,1);
      if (action==="haul" || s.tension===1) {s.tension=0;pull(s);}
      break;
    case "finale":
      if (action==="start" && s.stage==="choose") {s.stage="show";s.t=0;}
      if (action==="skip") {s.heard=6;finish(s);}
      break;
    case "gift":
      if (["tone","cut","wish","shelf"].includes(action) && valid(v,3)) {
        if(action==="cut")s.affixed=true;
        if(action==="wish")s.tied=true;
        s[action]=v;s.flash=.57;tone(s,v+2);
      }
      if (action==="carry" && s.stage==="shelf")s.carry=Number.isFinite(v)?clamp(v,0,2):null;
      if (action==="turn" && Number.isFinite(v))s.turn=clamp(v,-1.1,1.1);
      if (action==="setDown" && s.affixed && s.tied) {s.stage="shelf";s.turn=0;s.carry=null;}
      if (action==="back") s.stage="choose";
      if (action==="place" && s.affixed && s.tied) finish(s);
      break;
  }
}

function slide(s,dt) {
  const r=s.riders;
  for (const [index,rider] of r.entries()) {
    if (rider.end!==null) continue;
    if (s.assist) s.assisted=true;
    if ((s.assist || (index===1 && !s.duo)) && laps.some(d=>Math.abs(rider.dist-d)<.012)) push(s,index);
    const slope=2.36*(1-rider.dist)**1.36;
    const gravity=s.long ? .029 : .071;
    rider.v=clamp(rider.v+dt*(.013+gravity*slope-.32*rider.v),.017,.245);
    rider.dist+=dt*rider.v;
    if (rider.dist>=1) {
      rider.end=s.t-(rider.dist-1)/rider.v;
      rider.dist=1;
      tone(s,index+2,"chime");
    }
  }
  if (r.every(a=>a.end!==null)) {
    s.gap=Math.abs(r[0].end-r[1].end);
    finish(s);
  }
}

function skate(s,dt) {
  for (let k=0;k<2;k++) {
    if (s.marks[k]>=3) continue;
    const gliding = s.held[k] || s.skating[k] || s.assist || (k===1 && !s.duo);
    if (gliding) s.phase[k]+=dt*.32;
    if (s.phase[k]>=1) {
      s.phase[k]=0;s.marks[k]++;s.skating[k]=0;
      tone(s,s.marks[k]*2-k);
    }
  }
  if (s.marks.every(v=>v===3)) finish(s);
}

export function step(s,dt) {
  if (!s) return;
  s.t+=dt;
  s.flash=Math.max(0,s.flash-dt);
  if (!s.flash) s.feedback="";
  if (s.done) {
    if(s.id==="top") s.angle+=s.sign*dt*6.28*Math.min(s.speed,2)*Math.exp(-.58*(s.t-s.finish));
    return;
  }
  switch (s.id) {
    case "gate":if (s.stage==="walking" && s.t>=2.82) finish(s);break;
    case "tree":
      if (s.stage==="radiate" && s.t-s.lift>=1.27) {
        if (s.active.length===3) finish(s);
        else {s.seat=[0,1,2].find(i=>!s.active.includes(i));s.stage="align";}
      }
      break;
    case "wheel":
      if (s.stage==="rising") {
        s.height=Math.min(1,s.height+dt/12);
        if (s.height===1) s.stage="aim";
      }
      break;
    case "bells":
      if (s.stage==="walk") {
        s.progress=Math.min(s.t/6.6,1);
        const hit=Math.floor(s.progress*7);
        if (hit!==s.heard && hit<7) {
          s.heard=hit;tone(s,s.notes[hit]);
        }
        if (s.progress>=1) finish(s);
      }
      break;
    case "slide": if (s.stage==="sliding") slide(s,dt);break;
    case "waltz": if(s.stage==="skate") skate(s,dt);break;
    case "stage": {
      if(s.stage!=="echo") break;
      const k=Math.floor(s.t/beatSeconds);
      if (k>=s.pattern.length) {s.stage="answer";s.flash=0;break;}
      if (s.heard!==k) {
        s.heard=k;s.pad=s.pattern[k];s.flash=.52;s.strike=s.t;tone(s,s.pad,"drum");
      }
      break;
    }
    case "house":
      if (s.stage==="soaking") {
        s.dip=1;s.soak=clamp(s.t/2.66,0,1);
        if (s.soak===1) {s.stage="shell";tone(s,5,"crack");}
      }
      break;
    case "top":
      if (s.stage==="spin") {
        if (s.assist && s.speed<1.3) act(s,"flick",s.sign);
        s.speed=Math.max(0,s.speed-dt*(.83+s.speed*.31));
        s.spin+=dt*s.speed;
        s.angle+=s.sign*dt*s.speed*2*Math.PI;
        if(s.spin>=12 && s.strokes>=3) finish(s);
        else if (s.speed===0) {
          s.stage="choose";s.feedback="劲儿小了，连抽几下|Try a few quick flicks";s.flash=2.5;
        }
      }
      break;
    case "frost":
      if (s.stage==="flight") {
        s.mist=Math.min(1.56,s.mist+dt*.32);
        if(s.mist>=1.56)s.stage="paused";
      }
      break;
    case "finale":{
      if (s.stage!=="show") break;
      const n=Math.floor(s.t/showBeat);
      if (n<7 && n!==s.heard) {
        s.heard=n;
        tone(s,s.notes[n]);
        tone(s,(s.notes[n]+2)%7);
      }
      if (n>=9) finish(s);
      break;
    }
    case "river":{
      const phase=iceWindow(s);
      const call=phase<.21?0:phase<.42?1:phase<.8?2:3;
      if (s.call!==call && call!==3 && s.gain<1) tone(s,call,"call");
      s.call=call;
      if (s.assist && iceWindow(s)>.56 && iceWindow(s)<.76) pull(s);
      s.line=lerp(s.line,s.gain,1-Math.exp(-dt*3.8));
      if (s.line>.975) finish(s);
      break;
    }
  }
}
