import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Eye, RotateCcw, Volume2, VolumeX, BookOpen, Play, Pause } from "lucide-react";
import { Goods } from "./Goods";
import { Join } from "./Join";
import { hasRibbons } from "./encore.mjs";
import { bands, candidates, clues, chimes, calls, lanternOrder, lanternStops, lanternTarget, lanternNames, marks, riddles, receipts } from "./errand.mjs";
import { ease, mix, gongView } from "./district.mjs";
import { CUES } from "./score.mjs";

const road = [-3,21,92];
const picked = (a,b) => a.band===b.band && a.mark===b.mark;

// Only mutate the renderer's current shot. Keep this clock separate from the
// React progress state so the entire HUD doesn't re-render on every frame.
function useStage(engine, id, run, reduced) {
  const shot=useRef(null);
  const [startGate]=useState(run.lights);
  const seed=run.seed;
  useLayoutEffect(()=>{
    const trio = ["give","homecoming","encore"].includes(id) ? candidates(seed) : null;
    const pick = trio && id!=="give" ? trio.findIndex(n=>picked(n,clues(seed))) : 1;
    const s = {id,elapsed:0,still:reduced,seed,trio,pick,seek:pick,gate:startGate,road:road[startGate]};
    if (id==="echo") { s.shop="gong";s.welcome=true; }
    shot.current=s;
    engine.stage(s);
    let last=performance.now(), raf;
    function tick(now) {
      const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
      s.elapsed+=dt;
      if (s.cue) {
        s.shape=mix(s.shape,s.cue.group,1-Math.exp(-dt*3));
        s.cue.reach=ease(Math.min(1,(s.elapsed-s.cue.at)*5.2));
      }
      if (s.strike) s.strike=Math.max(0,s.strike-dt*3.2);
      if (s.seek!==s.pick) {
        s.pick=mix(s.pick,s.seek,1-Math.exp(-dt*14));
        if (Math.abs(s.pick-s.seek)<.016) s.pick=s.seek;
      }
      if (s.travel) {
        const {at,end,goal}=s.travel;
        const t=Math.min(1,(s.elapsed-at)/end);
        s.road=mix(road[s.gate],road[goal],ease(t));
        if (t>=1) {
          s.gate=goal;s.lit=null;
          const {arrive}=s.travel;s.travel=null;arrive();
        }
      }
      raf=requestAnimationFrame(tick);
    }
    if (!reduced) raf=requestAnimationFrame(tick);
    return ()=>{ cancelAnimationFrame(raf);shot.current=null;engine.stage(null); };
  },[engine,id,seed,reduced,startGate]);
  return useCallback((action,value,arrive)=>{
    const s=shot.current;
    if (!s) return;
    if (action==="hit" && s.id==="echo") {
      s.impact={index:value,time:performance.now()};
      s.respond=true;
    } else if (action==="hit" && !s.still) s.strike=value ? 1.01 : .37;
    if (action==="select") {
      s.seek=value;
      if (s.still) s.pick=value;
    }
    if (action==="gesture") {
      s.cue={...value,at:s.elapsed,reach:s.still?1:0};
      s.shape=s.still?value.group:(s.shape ?? 0);
    }
    if (action==="light") s.lit=value;
    if (action==="cross") {
      if (s.still) {
        s.gate=value;s.road=road[value];s.lit=null;
        arrive();
      } else s.travel={at:s.elapsed,end:value===1 ? 1.74 : 2.54,goal:value,arrive};
    }
  },[]);
}

export function GongNote({ notes, t, show=false, done=0, now=-1 }) {
  return <span className="cy-gong-note" role="group" aria-label={t("锣声笺|Gong call")}>
    {notes.map((n,i)=><span key={i} data-done={i<done} data-now={i===now}>
      <i style={{"--size":(23-6*n)+"px"}}/>
      <small>{show ? t(chimes[n]) : i+1}</small>
    </span>)}
  </span>;
}

function Playback({ t, sound, run, finish, shot, aspect, gongs=false }) {
  const [line]=useState(()=>clues(run.seed)[gongs?"gongs":"call"]);
  const [n,next]=useState(0);
  const [listening,set]=useState(!gongs);
  const [now,point]=useState(-1);
  const [hint,help]=useState(false);
  const [wrong,warn]=useState(false);
  const [round,replay]=useState(0);
  const labels=gongs?chimes:calls;
  const targets=gongs && gongView(aspect).targets;
  const hit=useCallback(i=>{
    sound.voice(gongs ? "gong"+i : i ? "wood" : "drum");
    shot("hit",i);
  },[sound,gongs,shot]);

  useEffect(()=>{
    if (!listening) return;
    const timers=line.map((value,i)=>setTimeout(()=>{
      point(i);hit(value);
    },470+i*769));
    timers.push(setTimeout(()=>{point(-1);set(false);},383+line.length*769));
    return ()=>timers.forEach(clearTimeout);
  },[line,listening,round,hit]);

  function tap(index) {
    if (listening || n>=line.length) return;
    hit(index);
    if (index!==line[n]) { warn(true);help(true);return; }
    warn(false);
    next(n+1);
    if (n===line.length-1) finish(line);
  }
  const guide=listening ? "看亮起的拍子，等我敲完再接。|Watch the pulses, then answer." :
    wrong ? "再试一次，跟着亮起的提示敲。|Try again. Follow the highlighted notes." :
    gongs ? "圆点越大，锣声越低。照着衬纸，直接点锣。|Larger dots sound lower. Tap the gongs to match the paper." :
    "轮到你了，照着刚才的顺序敲三下。|Your turn. Repeat the three sounds.";
  return <div className={gongs?"cy-metal":"cy-playback"}>
    {gongs ? <div className="cy-gong-title">
      <span>{t("锣鼓铺　·　阿胜|Gong shop · Sheng")}　5 / 8</span>
      <h2>{t("照粿笺，敲四声！|Play four notes!")}</h2>
      <GongNote notes={line} t={t} show={hint} now={wrong?n:now} done={n}/>
    </div> :
      <div className="cy-call-row" aria-live="polite">
        {line.map((v,i)=><span key={i} data-done={i<n} data-now={i===now || (wrong && i===n)}>
          {(i<n || hint || i===now) ? t(labels[v]) : i+1}
        </span>)}
      </div>}
    {!gongs && <p role="status">{t(guide)}</p>}
    <div className={gongs?"cy-rack":"cy-strike"}>
      {labels.map((label,i)=>{
        const goal=targets?.[i];
        const style=goal ? {left:goal.left*100+"%",top:goal.top*100+"%",
          "--boss":goal.diameter*100+"dvh"} : undefined;
        return <button key={i} className={gongs?"cy-ring-mark":"cy-instrument"} style={style}
          data-lit={listening && line[now]===i} disabled={listening} onClick={()=>tap(i)}>
          {!gongs && <Goods kind={i?"clack":"drum"}/>}
          <span>{t(label)}</span>
        </button>;
      })}
    </div>
    {gongs && <p role="status">{t(guide)}</p>}
    <div className="cy-listen">
      <button onClick={()=>{warn(false);point(-1);set(true);replay(round+1);}}><RotateCcw/>{t(gongs && !round ? "听示范|Listen" : "再听一遍|Replay")}</button>
      <button aria-pressed={hint} onClick={()=>help(!hint)}><Eye/>{t(hint ? "收起提示|Hide" : gongs ? "标出高低|Show pitch" : "看暗号|Show call")}</button>
    </div>
  </div>;
}

function Chase({ t, sound, shot, run, clue, reduced, finish }) {
  const [gate,set]=useState(run.lights);
  const [wrong,warn]=useState(false);
  const [busy,lock]=useState(false);
  const timer=useRef(null);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const target=lanternTarget(run.seed,gate);
  function choose(mark,i) {
    if (busy) return;
    if (mark!==target) { sound.voice("wood");warn(true);return; }
    sound.voice("stamp");warn(false);lock(true);
    shot("light",i);
    // The first two doors save at once, including if the player leaves
    // during the crossing. The last door is the end of the task.
    if (gate<2) finish({gate,mark});
    timer.current=setTimeout(()=>{
      if (gate===2) { finish({gate,mark});return; }
      const arrive=()=>{ set(gate+1);lock(false); };
      shot("cross",gate+1,arrive);
    },reduced ? 120 : 530);
  }
  return <>
    <div className="cy-riddle">
      <span>{t(lanternStops[gate])}　{gate+1} / 3</span>
      <h3>{t(gate ? riddles[gate][target] : "找一盏跟红桃粿同纹的灯。|Find the lantern that matches your cake.")}</h3>
    </div>
    {!busy && lanternOrder(run.seed,gate).map((mark,i)=><button className="cy-choose" key={i}
      onClick={()=>choose(mark,i)} style={{left:(23+i*27)+"%"}}>
      <span>{t(lanternNames[gate][mark])}</span>
    </button>)}
    <div className="cy-way" role="status">
      {busy ? <p>{t(gate===2 ? "三灯齐亮，追上她了！|All three lit. You caught up!" :
        gate===1 ? "灯亮了，过桥去体育中心！|Across the bridge to the field!" :
        "灯亮了，往新华路走！|On to Xinhua Road!")}</p> :
        wrong ? <p><Goods kind="lantern" id={gate*3+target}/>{t("再找找这个图案。|Try this motif.")}</p> :
        gate===0 ? <p><Goods kind="cake" id={clue.mark}/>{t("篮里的红桃粿|Your cake")}</p> :
        <p>{t("猜出谜底，点亮花灯。|Tap the lantern that solves the riddle.")}</p>}
    </div>
  </>;
}

export function Tokens({ t, clue }) {
  return <div className="cy-tokens">
    <span><Goods kind="cake" id={clue.mark}/>{t(marks[clue.mark])}{t("印| stamp")}</span>
    <span><Goods kind="band" id={clue.band}/>{t(bands[clue.band])}{t("布| cloth")}</span>
  </div>;
}

function FindHer({ t, sound, finish, shot, run, clue }) {
  const [pick,look]=useState(1);
  const [info,read]=useState(false);
  const [wrong,warn]=useState("");
  const badge=candidates(run.seed)[pick];
  function move(dir) {
    const n=(pick+dir+3)%3;
    warn("");look(n);
    sound.voice("wood");
    shot("select",n);
  }
  function give() {
    if (!picked(badge,clue)) {
      warn(badge.mark!==clue.mark ?
        "「咱俩腰带一样，再瞧瞧腰牌？」|“Same sash. Check her badge again.”" :
        "「腰牌跟我一样，她的腰带呢？」|“My badge matches. What about her sash?”");
      sound.voice("wood");read(true);return;
    }
    finish(badge);
  }
  return <>
    <div className="cy-seek">
      <p>{t("对上阿姐的腰牌和腰带|Match both her badge and sash")}</p>
      <Tokens t={t} clue={clue}/>
    </div>
    <button className="cy-orbit" onClick={()=>move(-1)} aria-label={t("看上一位|Previous performer")}><ChevronLeft/></button>
    <button className="cy-orbit cy-right" onClick={()=>move(1)} aria-label={t("看下一位|Next performer")}><ChevronRight/></button>
    <div className="cy-handoff">
      <p role="status">{wrong?t(wrong):info ? t(marks[badge.mark])+" · "+t(bands[badge.band]) :
        t("第 |Dancer ")+(pick+1)+t(" 位　|　")+" / 3"}</p>
      <div>
        <button onClick={()=>{read(!info);warn("");}} aria-pressed={info}><Eye/>{t(info && !wrong ? "收起|Hide" : "细看衣饰|Inspect")}</button>
        <button className="cy-primary" onClick={give}><Goods kind="basket"/>{t("递上年篮|Hand over")}</button>
      </div>
    </div>
  </>;
}

function Homecoming({ t, sound, run, openBook, begin, join, award }) {
  const [beat,show]=useState(-1);
  useEffect(()=>{
    sound.play(run.take,show);
    return ()=>sound.stop();
  },[run.take,sound]);
  return <>
    <div className="cy-reunion-title">
      <h2>{t("年篮送到，团圆啦！|Together at last!")}</h2>
      <p>{t(receipts.at(-1))}</p>
    </div>
    <div className="cy-reunion">
      <div className="cy-song">
        <button aria-label={t(beat<0 ? "再听年鼓|Hear the drums again" : "停止年鼓|Stop drums")} onClick={()=>{
          if(beat<0) sound.play(run.take,show);
          else {sound.stop();show(-1);}
        }}>{beat<0 ? <Play/> : <Pause/>}</button>
        <strong>{t("你的年鼓|Your beat")}</strong>
        {run.take.beats.map((mask,i)=><i key={i} data-on={i===beat} data-rest={!mask}>{t(CUES[mask])}</i>)}
      </div>
      <div>
        <button onClick={openBook}><BookOpen/>{t("翻手账|Journal")}</button>
        <button className="cy-primary" onClick={join}><Goods kind={hasRibbons(award)?"ribbon":"clack"}/>
          {t(hasRibbons(award) ? "再接一场|Dance again" : "跟阿姐接槌|Join the dance")}</button>
        <button onClick={begin}><RotateCcw/>{t("再送一篮|Play again")}</button>
      </div>
    </div>
  </>;
}

export function Parade(props) {
  const { t, engine, run, id, reduced, close, silent, toggle }=props;
  const shot=useStage(engine,id,run,reduced);
  return <div role="region" className={"cy-parade cy-segment-"+id} aria-label={t("年篮任务|Basket quest")}>
    <button className="cy-orbit cy-leave" aria-label={t("回到街上|Back to the street")} onClick={close}><ArrowLeft/></button>
    <button className="cy-orbit cy-right cy-leave" aria-label={t(silent?"开启声音|Unmute":"静音|Mute")} onClick={toggle}>
      {silent ? <VolumeX/> : <Volume2/>}
    </button>
    {id==="call" && <>
      <div className="cy-call-title">
        <span>{t("文光塔　·　英歌队|Wenguang Pagoda · Yingge")}</span>
        <h2>{t("阿澄说，先对个暗号！|Echo Cheng’s call!")}</h2>
      </div>
      <Playback {...props} shot={shot}/>
    </>}
    {id==="echo" && <Playback {...props} shot={shot} gongs/>}
    {id==="lights" && <Chase {...props} shot={shot}/>}
    {id==="give" && <FindHer {...props} shot={shot}/>}
    {id==="homecoming" && <Homecoming {...props}/>}
    {id==="encore" && <Join {...props} shot={shot}/>}
  </div>;
}
