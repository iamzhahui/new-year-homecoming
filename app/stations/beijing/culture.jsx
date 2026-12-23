"use client";
import { useEffect, useState } from "react";
import { Bird, ChevronLeft, ChevronRight,Ear,Hand, Play, Footprints, Volume2, Navigation2, Route } from "lucide-react";
import { Choice,Next,Workshop,CanvasArt,Undo,padLocation,DrumBeats } from "./workbench.jsx";
import { strokeAt } from "./drum.mjs";
import { scenes,sounds } from "./festival.mjs";
import { courses } from "./ice.mjs";
import { stagePicture,footlights } from "./playhouse.mjs";
import { clamp } from "./plan.mjs";
import { emblem } from "./art.mjs";

export function Drum({t,cue,follow,audio,firstStroke}) {
  const [taps,setTaps]=useState(()=>firstStroke===0||firstStroke===1?[firstStroke]:[]);
  const done=taps.length===3;
  function knock(beat) {
    if(done)return;
    setTaps([...taps,beat]);cue(beat?"rim":"drum",0,-.25);
  }
  function hit(e) {
    if(done){audio.drum(taps);return;}
    if(e.detail===0){knock(0);return;}
    const [u,v]=padLocation(e,e.currentTarget.getBoundingClientRect(),2);
    knock(strokeAt(Math.hypot(u-1,v-1)));
  }
  return <Workshop art={<button className="bj-drum" onClick={hit} aria-label={t(done?"重听鼓点|Replay beats":"敲鼓|Beat the drum")}><span>春</span></button>}
    hint={t(done?"往牌楼走，你的鼓点会从斜街那头传回来。|Walk towards the arch to hear your rhythm echo down the lane.":"鼓心咚，鼓边嗒。敲三下，听听谁在斜街那头应你。|Tap three times. Try the deep centre and the sharp rim.")}
    foot={done?<><button className="bj-sub" onClick={()=>setTaps([])}>{t("重敲|Reset")}</button>
      <Next onClick={()=>follow("drum",taps)} icon={<Footprints/>}>{t("循声去牌楼|Follow the echo")}</Next></>:
      <><Next onClick={()=>knock(0)} icon={<Hand/>}>{t("敲鼓心|Centre")}</Next>
        <button className="bj-sub" onClick={()=>knock(1)}>{t("敲鼓边|Rim")}</button></>}>
    <DrumBeats t={t} taps={taps}/>
    {done?<button className="bj-link" onClick={()=>audio.drum(taps)}><Play/>{t("听一遍|Play beats")}</button>:
      <small>{t("认准蓝底金字的牌楼，往西南进斜街。|Look southwest for the blue and gold arch.")}</small>}
  </Workshop>;
}

const storefronts=["福笺年画|Prints","冰糖葫芦|Tanghulu","彩泥兔儿爷|Lord Rabbit"];
export function Signs({t,follow,clue,onMatch,cue}) {
  const [wrong,miss]=useState(false);
  const choices=[2,0,1];
  function guess(i){
    if(i===clue){miss(false);cue("bell");onMatch();}
    else {miss(true);cue("knock");}
  }
  return <Workshop art={clue===null?<div className="bj-silhouettes">{choices.map(i=>
    <CanvasArt key={i} label={t(storefronts[i])} size={160} draw={c=>emblem(c,i,160,"#344e49")}/>)}</div>:
    <div className="bj-oldsign"><CanvasArt label={t("眼前的幌子|Shop banner")} size={240}
      draw={c=>emblem(c,clue,240)}/></div>}
    hint={t(clue===null?"拿着旧剪影，沿街找到三面幌子。|Take these three silhouettes down the street.":"瞧瞧这面幌子，是哪家铺子？|Which shop uses this sign?")}
    foot={clue===null?<Next onClick={()=>follow("lane",0)}>{t("从街口出发|Start down the street")}</Next>:null}>
    {clue===null?<p className="bj-line">{t("一方木版、一串红果和一位长耳朵的小客人。|A print block, sugar fruit and a long-eared guest.")}</p>:
      <><div className="bj-stack">{choices.map(i=><button key={i} onClick={()=>guess(i)}>{t(storefronts[i])}</button>)}</div>
        <small>{wrong?t("再看一眼幌子上的轮廓。|Look again at the silhouette."):t("已找到 |Found ")+clue+"/3"}</small></>}
  </Workshop>;
}

export function SoundCard({t,audio,win,listen,book}) {
  const [notes,record]=useState([]);
  return <Workshop art={<div className="bj-notes">{[0,1,2].map(i=><div key={i} className={notes[i]!=null?"recorded":""}>
    <b>{["初","承","合"][i]}</b>{notes[i]!=null?t(sounds[notes[i]]):"·"}</div>)}</div>}
    hint={t("去街上找三声，或在这里自由配三拍。|Head out to find three sounds or mix your own here.")}
    foot={<><Undo t={t} disabled={!notes.length} onClick={()=>record(notes.slice(0,-1))}/>
      <Next done disabled={notes.length!==3} onClick={()=>{audio.replay(notes);win({notes});}}>{t("收藏声景|Keep the tune")}</Next></>}>
    <button className="bj-sub bj-listen-start" onClick={listen}><Ear/>{t("沿湖采声|Sound walk")}
      {book.sound?.trail?" ✓":""}<small>{t("鸽哨 · 铜铃 · 冰车|Whistle · Bell · Sled")}</small></button>
    <div className="bj-select">{sounds.map((s,i)=><button key={s} onClick={()=>{
      audio.replay([i]);if(notes.length<3)record([...notes,i]);
    }}>{t(s)}</button>)}</div>
    <button className="bj-sub" disabled={!notes.length} onClick={()=>audio.replay(notes)}><Play/>{t("听一遍|Play it")}</button>
  </Workshop>;
}

const tales=[
  ["门外的半盘饺子|A plate of dumplings",
    "乔奶奶听见了门环响，掀了帘，脚底下一盘饺子还冒着热气。|Granny Qiao heard a knock. By the time she lifted the curtain, only a plate of steaming dumplings was there.",
    "她顺着雪地里的小脚印跟到了鱼院。|She followed tiny footprints in the snow to Carp Court.",
    "一推门，小燕儿正踮脚给陆师傅贴春联。|There was Yan on tiptoe, hanging a couplet for Lu.",
    "打那以后，每年初一，三家人都把桌子抬到一个院儿里。|Every New Year since, the three families bring their tables into one courtyard."],
  ["一只倒转的风车|The backwards pinwheel",
    "冰场边儿的风车转得欢，偏有一只往反方向转。|On the ice, one pinwheel spun against the others.",
    "石头沿着冰痕追过银锭桥。|Shi followed the tracks across Yinding Bridge.",
    "原来小燕儿把风车插在倒着拉的冰车上。|Yan had fixed it to the back of her sled and was pulling it backwards.",
    "笑声一片，陆师傅又扎了九只，每家窗上都添了一点红。|Lu laughed and made nine more. A little red appeared in every window."]
];
export function Tea({t,book,win,cue,audio,en}) {
  const [story,set]=useState(book.tea?.story===0?1:0),[order,choose]=useState([]),[message,tell]=useState("");
  const [line,show]=useState(null);
  const tale=tales[story], done=order.length===2;
  useEffect(()=>{
    if(line===null)return;
    const sounds=story===0?["knock","foot","knock","bell"]:["wind","push","push","bell"];
    cue(sounds[line-1]);
    if(sounds[line-1]==="foot"){cue("foot",.3);cue("foot",.65);}
    const timer=setTimeout(()=>show(line===4 || !done?null:line+1),
      Math.max(2800,t(tale[line]).length*(en?72:180)));
    return ()=>clearTimeout(timer);
  },[line,story,done,cue,en,t,tale]);
  function pick(i) {
    show(null);audio.stopVoice();
    if(i!==order.length+2){tell("这句在后头，再想想。|That line comes later.");return;}
    choose([...order,i]);tell("");cue("click");
  }
  return <Workshop art={<div className="bj-story">
    <div className="bj-bowl"><i/><i/><i/></div><b>{t(tale[0])}</b>
    <p aria-live="polite">{t(tale[line??(done?4:1)])}</p>
    <button className="bj-sub" onClick={()=>{
      if(line!==null){show(null);return;}
      if(!audio.tell((done?tale.slice(1):[tale[1]]).map(t).join(" "),en)){
        tell("设备朗读未开启，跟着声响看茶笺吧。|Local narration is off. Follow along on the sound card.");
        show(1);
      } else tell("");
    }}><Volume2/>{t(line!==null?"停下|Stop":"听书|Listen")}</button>
  </div>} hint={t(done?"白先生又补了一句。|One last line from Bai.":"把两张散落的书签排回故事里。|Put the two lost lines back in order.")}
    foot={done?<Next done onClick={()=>win({story})}>{t("收下茶笺|Keep the story")}</Next>:null}>
    {done?<div className="bj-stack">{order.map(i=><p key={i}>{t(tale[i])}</p>)}</div>:
      <div className="bj-stack">{(story===0?[3,2]:[2,3]).map(i=><button key={i} disabled={order.includes(i)} onClick={()=>pick(i)}>{t(tale[i])}</button>)}</div>}
    {message && <small role="status">{t(message)}</small>}
    <button className="bj-sub" onClick={()=>{audio.stopVoice();show(null);choose([]);tell("");set(1-story);}}>{t("换一段书|Another story")}</button>
  </Workshop>;
}

const tints=["胭脂红|Red","月白|Moon","琥珀|Amber"];
export function Stage({t,win,cue}) {
  const [scene,backdrop]=useState(1),[tint,light]=useState(1),[playing,play]=useState(false);
  const [player,move]=useState(72),[spots,count]=useState(0);
  const done=spots===3;
  const lean=playing?Math.sin(player*.108):0;
  const message=!playing?"选一幕影戏，挑盏灯色，敲锣开场。|Choose a shadow play and a light, then strike the gong.":
    done?"三盏灯都亮了，唱个喏，谢幕喽！|All three lights glow! Time to take a bow.":
    "拖着影偶从左到右走台，依次点亮三盏脚灯。|Drag the puppet across the stage to light each lamp from left to right.";
  function step(x){
    move(clamp(x,55,343));
    if(!done && Math.abs(x-footlights[spots])<32){count(n=>Math.min(3,n+1));cue(spots===1?"drum":"bell");}
  }
  function start(){move(56);count(0);play(true);cue("gong");cue("drum",.32);cue("drum",.56);}
  const drag=playing?{
    onPress:(x,y,e)=>{e.currentTarget.setPointerCapture(e.pointerId);step(x);},
    action:e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))step(padLocation(e,e.currentTarget.getBoundingClientRect(),400)[0]);}
  }:{};
  return <Workshop art={<div className={"bj-theatre"+(playing?" playing":"")}>
    <CanvasArt draw={c=>stagePicture(c,{scene,tint,player:playing?player:195,spots,lean})} label={t(scenes[scene])} {...drag}/>
    <div className="bj-curtain left"/><div className="bj-curtain right"/>
  </div>} hint={t(message)}
    foot={playing?<><button className="bj-sub" onClick={()=>play(false)}>{t("换戏|New set")}</button>
      {done?<Next done onClick={()=>win({scene,tint})}>{t("谢幕|Take a bow")}</Next>:
        <Next onClick={()=>step(footlights[spots])}>{t("走一台步|Take a step")} · {spots}/3</Next>}</>:
      <Next icon={<Play/>} onClick={start}>{t("鸣锣开台|Strike gong")}</Next>}>
    {!playing?<><Choice t={t} items={scenes} value={scene} onChange={backdrop}/>
      <Choice t={t} items={tints} value={tint} onChange={light}/></>:
      <><b className="bj-calligraphy">{t(scenes[scene])}</b>
        <div className="bj-progress">{footlights.map((x,i)=><i key={x} className={i<spots?"bj-filled":""}/>)}</div>
        <small>{t(["玉兔点梅，一枝报春。|The rabbit finds the first plum blossom.","银锭落雪，西山送春。|Snow on the bridge, spring beyond the hills.","灯市人归，围炉迎春。|After the lantern fair, the family gathers."][scene])}</small></>}
  </Workshop>;
}

export function Bridge({t,frame}) {
  return <Workshop art={<div className="bj-landscape"><i/><i/><i/><b>银锭观山</b><div className="bj-arch"/></div>}
    hint={t("银锭桥头，找一张自己的西山剪影。|Frame a view of the Western Hills.")}
    foot={<Next onClick={frame}>{t("举起相机|Raise camera")}</Next>}>
    <p className="bj-line">{t("往西北转，一线桥栏、后海水面和远山都装进镜头。|Turn northwest to fit the bridge, lake and distant hills in the frame.")}</p>
    <small>{t("听到鸽哨，留意树梢上的鸽群。拍进三只就有一张特别的合影。手账保留最近一张。|Watch above the treetops for the flock. Catch three in the frame for a special shot. Your journal keeps the latest one.")}</small>
  </Workshop>;
}

export function IceIntro({t,book,launch}) {
  const [course,select]=useState(book.ice?.course===0?1:0);
  return <Workshop art={<div className="bj-rinkdiagram">
    <svg viewBox="0 0 300 240">
      <ellipse cx="150" cy="120" rx="143" ry="109" fill="#c7dfe1" stroke="#537f83" strokeWidth="3"/>
      <path d={course===0?"M152 42C22 28 2 190 131 196S313 45 177 39":"M173 45C282 7 298 211 160 121S23 199 109 194C181 192 173 31 204 50"} fill="none" stroke="#fff8df" strokeWidth="11" strokeLinecap="round"/>
      {Array.from({length:course?9:7},(_,i)=>{
        const a=i*2*Math.PI/(course?9:7),x=150+Math.cos(a)*103,y=120+Math.sin(course?2*a:a)*73;
        return <g key={i} transform={"translate("+x+" "+y+")"}><path d="M0 -18V19" stroke="#9f6730" strokeWidth="3"/><ellipse rx="12" ry="15" fill="#c93c23"/><circle r="5" fill="#ffca58"/></g>;
      })}
    </svg>
    <small>{t("前海 · 冬嬉游戏场|Qianhai · winter game")}</small>
  </div>} hint={t("沿着金色灯门滑，松开撑杆也能滑一段。|Push and glide through the golden lantern gates.")}
    foot={<Next onClick={()=>launch(course)}>{t("坐上冰车|Ride")}<Route/></Next>}>
    <Choice items={courses} t={t} value={course} onChange={select}/>
    <p>{t("左右转向，撑杆加速，刹车减速。可随时改用领滑。|Steer, push and brake. Turn on assisted steering at any time.")}</p>
    {book.ice?.best?.[course] && <small>{t("最少撑杆 |Fewest pushes ")+book.ice.best[course]}</small>}
  </Workshop>;
}

export function LensBar({t,hud,api,close,shot}) {
  const angle=hud.yaw+71*Math.PI/180;
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
  const aim=Math.abs(delta)<.22 && Math.abs(hud.tilt+.056)<.135;
  return <div className="bj-lens">
    <div className="bj-frame"><i/><i/><i/><i/></div>
    <span className="bj-guidance">{aim?t(hud.birds?"鸽影入镜 · 快拍！|Flock in frame!":"西山入镜 · 可以拍了|Hills in frame. Ready."):
      t(Math.abs(delta)<.22?hud.tilt<-.056?"抬高镜头|Tilt up":"压低镜头|Tilt down":delta>0?"往左转 · 西北|Pan left · NW":"往右转 · 西北|Pan right · NW")}</span>
    <button className="bj-watch" disabled={hud.watch} onClick={()=>api.current.waitBirds()}>
      <Bird/>{t(hud.watch?"鸽哨过海|Flock passing":"等鸽哨|Watch for pigeons")}</button>
    <div className="bj-photo-actions">
      <button onClick={close}>{t("收起|Back")}</button>
      <button onClick={()=>api.current.rotate(-.16,0)} aria-label={t("左转|Left")}><ChevronLeft/></button>
      <button className="bj-shutter" onClick={shot} aria-label={t("拍下西山|Capture hills")} disabled={!aim}/>
      <button onClick={()=>api.current.rotate(.16,0)} aria-label={t("右转|Right")}><ChevronRight/></button>
      <button onClick={()=>api.current.aim()}><Navigation2/>{t("对准|Aim")}</button>
    </div>
  </div>;
}
