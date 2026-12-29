import { editableOrModified } from "../../station-ui/travel-controls.mjs";
import React, {useEffect,useLayoutEffect,useRef,useState} from "react";
import {Aperture,Camera,ArrowRight,ArrowUp,Undo2,Lightbulb,Check,
  Download,Eye,PersonStanding,Focus,Footprints,Hand,Play,RotateCcw,Volume2,VolumeX,X,ZoomIn,ZoomOut} from "lucide-react";
import {lessonStart,lessonTick,lessonPoints,answer,passLesson,repeatLesson,masks,moves} from "./opera.mjs";
import {byId,nextPrint,places,prints,wishes} from "./experience.mjs";
import {paintings,pourTrace,foods,dips,snacks,cupGoals,teaScore,plateScore,kitchenTick,
  cue,greeting,poemDeal,shuffled} from "./activities.mjs";
import {silks,warpHint,warpStart,raiseWarp,warpScore} from "./brocade.mjs";
import {keepsake,gatePair,paperCut,savePrint,sugarCanvas,brocade} from "./art.mjs";
import {clamp} from "./daylight.mjs";
import {suitOf,rankOf,tileName,suits,rankNames,handForRound,groupTiles} from "./tiles.mjs";
import {blooms,bloomById,findBloom} from "./blooms.mjs";
import {castDart,charge,matchResult,pots,targets} from "./pitch.mjs";
import {launch,soar,flightWindow,flightLength} from "./flight.mjs";
import {crossing,drift,reach} from "./river.mjs";

const percent=x=>Math.round(100*x)+"%";
const average=a=>Math.round(a.reduce((s,v)=>s+v,0)/a.length);
const trigger=code=>code==="Space"||code==="KeyF";
const digits=["Digit1","Digit2","Digit3"];

// Frame listeners all use the same visibility-aware clock as the 3D scene.
function useControls(api,{tick,down,up,cancel}){
  const live=useRef(null);
  useLayoutEffect(()=>{live.current={tick,down,up,cancel};});
  useEffect(()=>{
    const off=api.listen((dt,t)=>live.current.tick?.(dt,t));
    const press=e=>{
      if(editableOrModified(e)||e.defaultPrevented||api.suspended())return;
      if(e.code==="Space"&&e.target?.closest?.("button:focus-visible"))return;
      if(!trigger(e.code)&&!digits.includes(e.code))return;
      e.preventDefault();
      if(!e.repeat)live.current.down?.(e.code);
    };
    const release=e=>live.current.up?.(e.code);
    const stop=()=>live.current.cancel?.();
    window.addEventListener("keydown",press);
    window.addEventListener("keyup",release);
    window.addEventListener("blur",stop);
    document.addEventListener("visibilitychange",stop);
    return ()=>{
      off();window.removeEventListener("keydown",press);window.removeEventListener("keyup",release);
      window.removeEventListener("blur",stop);document.removeEventListener("visibilitychange",stop);
    };
  },[api]);
}

function Hold({start,stop,cancel=stop,children,...rest}){
  return <button type="button" {...rest}
    onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);start();}}
    onPointerUp={stop} onPointerCancel={cancel} onLostPointerCapture={cancel}
    onKeyDown={e=>{if(["Space","Enter"].includes(e.code)){e.preventDefault();if(!e.repeat)start();}}}
    onKeyUp={e=>{if(["Space","Enter"].includes(e.code)){e.preventDefault();stop();}}}
    onBlur={cancel}>{children}</button>;
}

function Start({p,children,hint}){
  return <div className="cd-dock cd-start">
    <div className="cd-line">
      <span className="cd-mark">{p.place.mark}</span>
      <div><strong>{p.t(p.place.npc)}</strong><p>{greeting(p.place,p.book,p.t)}</p></div>
    </div>
    {hint&&<small>{p.t(hint)}</small>}
    <div className="cd-buttons">{children}</div>
  </div>;
}

// Physics updates live outside React. Render only a snapshot of the UI
// values, so a partially advanced frame cannot leak into a concurrent render.
function useFrameState(initial){
  const model=useRef(initial);
  function copy(input){
    const result={...input};
    for(const key in result)if(Array.isArray(result[key]))result[key]=result[key].slice();
    return result;
  }
  const [hud,render]=useState(()=>copy(initial));
  return [model,hud,()=>render(copy(model.current))];
}

const faces=masks.map(m=>m.name);
const studio={
  id:"school",kind:"school",title:"跟师傅接招|Mirror the master",npc:"班主|Stage master",mark:"招",
  line:"我在右边先来。记住我的身段，再从左边照着接。|I’ll show you the moves on the right. Copy them in order on the left.",
};

function School(p){
  const {api,book,change,sound,t,duet,leave}=p;
  const live=useRef(null),[run,show]=useState(null);
  function publish(event){
    if(!event)return;
    const game=live.current;
    api.patch({lesson:game});
    if(event==="won"){
      change(passLesson(book,game));
      api.celebrate();sound.play("gong",.419);
    }else if(event==="watch"||event==="match")sound.play("silk",.34);
    else if(event==="together")sound.play("gong",.293);
    else if(event==="miss"||event==="recall"&&game.index===0)sound.play("clapper",.274);
    show({...game});
  }
  function start(advanced=false){
    live.current=lessonStart(advanced);
    publish("watch");
  }
  function hint(){
    const game=live.current;
    if(!game||game.phase!=="recall")return;
    game.guided=true;publish("hint");
  }
  function act(i){
    const game=live.current;
    if(game)publish(answer(game,i));
  }
  useControls(api,{
    tick(dt){if(live.current)publish(lessonTick(live.current,dt));},
    down(key){
      if(!live.current){if(trigger(key))start();}
      else if(digits.includes(key))act(digits.indexOf(key));
      else if(trigger(key))publish(repeatLesson(live.current));
    },
  });
  if(!run)return <Start p={p} hint={book.lesson?
    `初试 ${book.lesson} 分 · 加演 ${book.encore||"—"} 分。加演从四招起步。|Debut ${book.lesson} · Encore ${book.encore||"—"}. The encore opens with four moves.`:
    "答招不限时。过三轮，送你一顶双翎小戏冠。|Take your time. Three rounds earn you a feathered headdress."}>
    <button className="cd-primary" aria-keyshortcuts="F" onClick={()=>start()}>{t("请师傅出招|Begin")}<kbd aria-hidden="true">F</kbd></button>
    {book.lesson>0&&<button onClick={()=>start(true)}>{t("加演六招|Encore · Six moves")}</button>}
  </Start>;
  const {size,index,round,phase,steps,guided,shown}=run;
  if(phase==="won")return <div className="cd-dock cd-school-win">
    <div className="cd-line"><span className="cd-mark">翎</span><div>
      <small>{t(run.advanced?"加演|Encore":"初试|Debut")}　{lessonPoints(run)} / 100</small>
      <strong>{t("师徒同台 · 双翎小戏冠|A feathered headdress")}</strong>
      <p>{t("戏冠戴好咯。想摘下来，去地图里的「寻芙蓉」。|All dressed up! Toggle your crown in Map → Blooms.")}</p>
    </div></div>
    <div className="cd-buttons">
      <button className="cd-primary" onClick={duet}><Camera/>{t("同台合影|Stage portrait")}</button>
      <button onClick={leave}>{t("戴着去逛|Wear it outside")}</button>
      <button onClick={()=>start(true)}>{t("加演六招|Encore · Six moves")}</button>
    </div>
  </div>;
  const watch=phase==="watch",recall=phase==="recall";
  const count=index+(phase==="match"?1:0);
  const status=watch?t("看师傅|Watch")+" · "+t(moves[steps[index]]):
    phase==="miss"?t("顺序差了一点，再看一遍|Watch that order again"):
    phase==="together"?t("好！合个亮相|Strike a pose together!"):
    t("轮到你|Your turn");
  return <div className="cd-dock cd-school" data-phase={phase} data-round={round}>
    <div className="cd-steps" aria-live="polite">
      <strong>{status}</strong>
      <span aria-label={t("轮次|Round")}>{round} / 3</span>
      <div>{steps.slice(0,size).map((move,i)=>{
        const reveal=watch?i===index:guided||i<count;
        return <i key={i} data-lit={reveal} style={{"--ink":reveal?masks[move].color:"transparent"}}>
          {reveal?t(moves[move]):"·"}
        </i>;
      })}</div>
    </div>
    <div className="cd-buttons">
      {moves.map((name,i)=><button key={name} data-move={i} aria-label={t(name)} aria-keyshortcuts={String(i+1)} disabled={!recall}
        data-cue={watch?steps[index]===i:shown===i}
        style={{"--paint":masks[i].color}} onClick={()=>act(i)}>
        <kbd>{i+1}</kbd>{t(name)}
      </button>)}
      <button aria-label={t("重看身段|Watch again")} disabled={!recall} onClick={()=>publish(repeatLesson(live.current))}><RotateCcw/><kbd>F</kbd></button>
      <button aria-label={t("显示顺序|Reveal order")} disabled={!recall||guided} onClick={hint}><Lightbulb/></button>
    </div>
  </div>;
}

function Duet({api,t,capture,sound}){
  const [mask,wear]=useState(-1),[stance,pose]=useState(0);
  function changeMask(){
    const index=mask===3?-1:mask+1;
    api.patch({tryMask:index});
    wear(index);
    sound.play("silk",.361);
  }
  function turn(){
    const index=(stance+1)%4;
    api.patch({stance:index});
    pose(index);sound.play("clapper",.291);
  }
  useControls(api,{down(code){
    if(trigger(code))capture();
    else if(code==="Digit1")changeMask();
    else if(code==="Digit2")turn();
  }});
  return <div className="cd-dock cd-duet">
    <div className="cd-buttons">
      <button onClick={changeMask}><kbd>1</kbd>{t("脸谱|Mask")} · {t(mask<0?"本色|Off":faces[mask])}</button>
      <button onClick={turn}><kbd>2</kbd>{t("换身段|Pose")} {stance+1}/4</button>
      <button className="cd-primary" onClick={()=>capture()}><Camera/>{t("合影|Snap")}<kbd>F</kbd></button>
    </div>
  </div>;
}

function Opera(p){
  const {api,t,sound,win}=p;
  const [ref,hud,show]=useFrameState({age:0,round:0,phase:"intro",points:[],misses:0,turn:0,slow:false});
  function start(slow){
    const a=ref.current;
    a.slow=slow;a.phase="cue";a.age=0;
    sound.play("clapper");show();
  }
  function hit(){
    const a=ref.current;
    if(a.phase==="intro"){start(false);return;}
    if(a.phase!=="cue")return;
    const q=cue(a.age,a.round,a.slow);
    if(q.ready||a.manual){
      a.points.push(a.manual?65:q.points);
      a.phase="turn";a.age=0;
      a.word=q.exact&&!a.manual?"正中板眼|Perfect":"好身段|On cue";
      sound.play("silk");api.patch({turn:0,count:a.round});
    }else{
      a.word=q.early?"稍早，再等一等|A little early":"慢了半拍|A little late";
      a.phase="miss";a.age=0;a.misses++;
      sound.play("clapper",.22);
    }
    show();
  }
  useControls(api,{
    down(code){if(trigger(code))hit();},
    tick(dt){
      const a=ref.current;
      if(a.phase==="intro"||a.phase==="over")return;
      a.age+=dt;
      if(a.phase==="cue"){
        const q=cue(a.age,a.round,a.slow);
        if(q.ready&&!a.sounded){sound.play("clapper",.38);a.sounded=true;}
        if(!q.ready&&!q.early&&!a.manual)hit();
        if(a.manual&&q.progress>1)a.age-=dt;
      }else if(a.phase==="miss"&&a.age>.81){
        a.phase="cue";a.age=0;a.sounded=false;
      }else if(a.phase==="turn"){
        const u=clamp(a.age/1.224);
        api.patch({turn:u});
        if(u>=.46&&!a.struck){a.struck=true;sound.play("gong",.381);}
        if(u>=1){
          a.round++;
          a.age=0;a.phase=a.round===4?"bow":"cue";
          api.patch({count:a.round,turn:-1,celebrate:a.round===4});
          a.sounded=false;a.struck=false;
        }
      }else if(a.phase==="bow"){
        api.patch({bow:Math.sin(Math.PI*clamp(a.age/1.127))});
        if(a.age>1.28){
          a.phase="over";
          win(Math.max(45,average(a.points)-a.misses*3));
          return;
        }
      }
      show();
    },
  });
  if(hud.phase==="intro")return <Start p={p} hint="看金圈收拢，碰到白圈时打板。合演四次变脸。|Strike as the gold ring meets the white one. Four turns.">
    <button className="cd-primary" onClick={()=>start(false)}><Play/>{t("打板开场|Take the stage")}</button>
    <button onClick={()=>start(true)}>{t("慢半拍|Slower")}</button>
    <button onClick={()=>{ref.current.manual=true;start(true);}}>{t("自由打板|Untimed")}</button>
    {p.book.done.includes("5")&&<button onClick={p.school}>{t("跟师傅接招|Mirror the master")}</button>}
    {p.book.done.includes("5")&&<button onClick={p.duet}><Camera/>{t("同台合影|Stage portrait")}</button>}
  </Start>;
  const q=cue(hud.age,hud.round,hud.slow);
  const isCue=hud.phase==="cue",ready=isCue&&(hud.manual||q.ready);
  const word=hud.phase==="bow"?"满堂彩|Bravo!":isCue?(ready?"打板！|Strike!":"等金圈合拢|Wait for gold"):hud.word;
  return <div className="cd-opera-controls">
    <div className="cd-sequence">{[0,1,2,3].map(i=><i key={i} data-lit={hud.round>i}>{hud.round>i?"✦":i+1}</i>)}</div>
    <div className="cd-clap" data-ready={ready}>
      <svg viewBox="0 0 156 156" aria-hidden="true">
        <circle cx="78" cy="78" r="43" fill="none" stroke="#fff3da" strokeWidth="2" />
        {isCue&&<circle cx="78" cy="78" r={43+clamp(1-q.progress,-.29,1)*31} fill="none" stroke="#ffbc42" strokeWidth="4"/>}
      </svg>
      <button onClick={hit} aria-label={t("打板|Strike")} disabled={!isCue}>
        <b>{isCue?t("板|Tap"):t(faces[(hud.round+(hud.phase==="turn"&&hud.age>.562?1:0))%4])}</b>
        {isCue&&<kbd>F</kbd>}
      </button>
    </div>
    <b className="cd-cue-label">{t(word)}</b>
    {hud.misses>=2&&!hud.manual&&<button className="cd-assist" onClick={()=>{ref.current.manual=true;show();}}>{t("改为自由打板|Play untimed")}</button>}
  </div>;
}

function Syrup(p){
  const {api,t,sound,book,win}=p;
  const [pattern,setPattern]=useState(book.pattern);
  const [playing,setPlay]=useState(false),[progress,report]=useState(0);
  const [paused,setPaused]=useState(false),[point,setPoint]=useState([160,115]);
  const path=useRef(null),samples=useRef([]),cursor=useRef(0),drag=useRef(null);
  const holding=useRef(false),done=useRef(false),assisted=useRef(false),miss=useRef(0);
  const choice=paintings[pattern];
  useLayoutEffect(()=>{
    if(!playing)return;
    const length=path.current.getTotalLength(),n=Math.ceil(length/3.41);
    samples.current=Array.from({length:n+1},(_,i)=>{
      const pt=path.current.getPointAtLength(length*i/n);return [pt.x,pt.y];
    });
    setPoint(samples.current[0]);report(0);
  },[pattern,playing]);
  function mark(num){
    const n=samples.current.length;
    if(done.current||!n)return;
    cursor.current=num;report(num/n);
    setPoint(samples.current[Math.min(n-1,Math.floor(num))]);
    if(num>=n){
      done.current=true;
      holding.current=false;
      sound.play("china",.47);
      api.patch({display:true});
      win(assisted.current?78:Math.max(72,100-Math.floor(miss.current/4)),{pattern});
    }
  }
  function begin(){
    if(playing||drag.current)return;
    sound.play("china",.278);api.patch({drawing:true});setPlay(true);
  }
  function hold(){if(!playing||done.current||drag.current)return;assisted.current=true;holding.current=true;setPaused(false);}
  function stop(){holding.current=false;}
  useControls(api,{
    down(code){if(!trigger(code))return;if(playing)hold();else begin();},
    up(code){if(trigger(code))stop();},cancel(){stop();drag.current=null;},
    tick(dt){
      const n=samples.current.length;
      if(!holding.current||!n||done.current)return;
      const next=Math.min(n,cursor.current+dt*n*.217);
      for(const v of [.333,.667,1]){
        const threshold=Math.round(v*n);
        if(cursor.current<threshold&&next>=threshold){
          mark(threshold);stop();setPaused(true);sound.play("china",.312);return;
        }
      }
      mark(next);
    },
  });
  function trace(e){
    if(!drag.current||e.pointerId!==drag.current.id)return;
    const svg=e.currentTarget;
    const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const point=[q.x,q.y];
    const next=pourTrace(samples.current,Math.floor(cursor.current),drag.current.last,point,22);
    const lost=next===Math.floor(cursor.current);
    if(lost)miss.current++;
    setPaused(lost);
    mark(next);drag.current.last=point;
  }
  if(!playing)return <Start p={p} hint="选个花样。按住亮点，沿着虚线慢慢牵糖丝。|Pick a design, then drag the glowing bead along the dotted line.">
    {paintings.map((item,i)=><button key={i} aria-pressed={i===pattern} onClick={()=>setPattern(i)}>{t(item.name)}</button>)}
    <button className="cd-primary" onClick={begin}>{t("舀糖开画|Draw")}</button>
  </Start>;
  return <>
    <svg className="cd-syrup" viewBox="0 0 320 250" role="img" aria-label={t(choice.name)}
      onPointerDown={e=>{if(drag.current||holding.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:e.pointerId,last:null};trace(e);}}
      onPointerMove={trace} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={choice.detail} stroke="#874318" opacity=".4" strokeWidth="2"/>
        <path ref={path} d={choice.outline} stroke="#6e3716" strokeDasharray="2 7" strokeWidth="3.5"/>
        {[[11,"#a74309"],[8,"#ea7b0d"],[5,"#ffba22"],[2,"#ffe8a0"]].map(([w,color])=>
          <path key={w} d={choice.outline} strokeWidth={w} stroke={color} pathLength="1" strokeDasharray={progress+" 1"}/>)}
        <path d={choice.outline} pathLength="1" stroke="#fff1b7" strokeWidth="6" strokeDasharray=".049 .951" strokeDashoffset={-progress}/>
      </g>
      <circle cx={point[0]} cy={point[1]} r="16" fill="#ed8a12" opacity=".58"/>
      <circle cx={point[0]} cy={point[1]} r="9" fill="#ffcf45" stroke="#fff9d8" strokeWidth="3"/>
    </svg>
    <div className="cd-dock cd-sugar-bar">
      <div><b>{t(choice.name)} · {percent(progress)}</b>
        <p>{t(paused?"从金珠接着画，也可以再按住续糖|Continue from the bead or hold again":"沿虚线拖动金珠，也可按住 F 分三段续糖|Drag the bead or hold F in three pours")}</p></div>
      <Hold className="cd-primary" start={hold} stop={stop}><Hand/>{t("按住续糖|Hold to pour")}</Hold>
    </div>
  </>;
}

function Tea(p){
  const {api,t,sound,win}=p;
  const [ref,hud,refresh]=useFrameState({seat:-1,cup:0,levels:[0,0,0],scores:[0,0,0],pouring:false,hint:""});
  const a=ref.current;
  function sync(){
    api.patch({serve:a.seat!==-1,served:a.scores.every(Boolean),cup:a.cup,levels:a.levels,pouring:a.pouring});
    refresh();
  }
  function seat(side){a.seat=side;a.cup=side?2:0;sound.play("china");sync();}
  function pour(){if(a.pouring||a.seat<0||a.scores[a.cup])return;a.pouring=true;a.hint="";sound.pour(true);sync();}
  function stop(){
    if(!a.pouring)return;
    a.pouring=false;sound.pour(false);
    const i=a.cup;
    const q=teaScore(a.levels[i],cupGoals[i]);
    if(q.state==="just"){
      a.scores[i]=q.points;
      const next=(a.seat?[2,1,0]:[0,1,2]).find(j=>a.scores[j]===0);
      sound.play("china",.364);
      if(next===undefined){sync();win(average(a.scores));return;}
      a.cup=next;a.hint="正好！换一碗。|Just right. Next bowl.";
    }else if(q.state==="low")a.hint="还欠一点，再斟些。|A little more.";
    else{
      a.levels[i]=0;a.hint="斟满咯，这碗重来。|Too full. Try just this one again.";
    }
    sync();
  }
  function pick(i){
    if(a.seat===-1||a.pouring||a.scores[i])return;
    a.cup=i;a.hint="";sync();
  }
  useControls(api,{
    tick(dt){
      if(!a.pouring)return;
      a.levels[a.cup]+=dt*.393;
      if(a.levels[a.cup]>1)stop();else sync();
    },
    down(code){
      if(trigger(code)){if(a.seat===-1)seat(0);else pour();}
      else if(digits.includes(code))pick(digits.indexOf(code));
    },
    up(code){if(trigger(code))stop();},
    cancel(){a.pouring=false;sound.pour(false);sync();},
  });
  if(hud.seat===-1)return <Start p={p} hint="从你坐的那一端开始，三碗茶各有分寸。|Start at your end of the table. Each bowl has a different mark.">
    <button className="cd-primary" onClick={()=>seat(0)}>{t("坐左边|Left seat")}</button>
    <button onClick={()=>seat(1)}>{t("坐右边|Right seat")}</button>
  </Start>;
  return <div className="cd-dock">
    <p aria-live="polite">{t(hud.hint||"按住斟茶，茶色到金线时松手。|Hold to pour. Release at the gold mark.")}</p>
    <div className="cd-trio">
      {cupGoals.map((goal,i)=><button key={i} data-done={!!hud.scores[i]} aria-pressed={i===hud.cup} onClick={()=>pick(i)}>
        <span>{t(["左碗|Left","中碗|Middle","右碗|Right"][i])}{hud.scores[i]?<Check/>:null}</span>
        <Gauge fill={hud.levels[i]} center={goal} radius={.117}/>
      </button>)}
    </div>
    <Hold className="cd-primary cd-wide" start={pour} stop={stop}><kbd>F</kbd>{t(hud.pouring?"到金线时松手|Release at gold":"按住斟茶|Hold to pour")}</Hold>
  </div>;
}

function Gauge({fill,center,radius}){
  return <span className="cd-gauge" aria-hidden="true">
    <span className="cd-goal" style={{left:percent(center-radius),width:percent(2*radius)}}/>
    <span className="cd-fill" style={{width:percent(clamp(fill))}}/>
    <span className="cd-goal-line" style={{left:percent(center)}}/>
  </span>;
}

function Dinner(p){
  const {api,t,sound,win}=p;
  const [ref,hud,update]=useFrameState({dip:p.book.dip,elapsed:0,started:[null,null,null],points:[0,0,0],heat:[null,null,null],hint:"",cooking:false,slow:false});
  const a=ref.current;
  function sync(){api.patch({cooking:a.cooking,heat:a.heat,dip:a.dip,plated:a.points});update();}
  function start(){
    a.cooking=true;sound.play("china",.41);sync();
  }
  function tap(i){
    if(a.points[i])return;
    if(a.started[i]==null){
      a.started[i]=a.elapsed;a.heat[i]=0;a.hint="";
      sound.play("china",.261);
    }else{
      const q=plateScore(a.heat[i]);
      if(q.state==="early"){a.hint="莫慌，还没到金色那格。|Wait for the gold zone.";sync();return;}
      a.heat[i]=a.started[i]=null;
      if(q.state==="done"){
        a.points[i]=q.points;sound.play("china",.51);
        a.hint=q.points>90?"脆嫩巴适！|Spot on!":"这一筷子，正好。|Nicely done.";
        if(a.points.every(Boolean)){
          win(average(a.points),{dip:a.dip},t(dips[a.dip])+" · "+t("团圆年饭|Reunion supper"));
        }
      }else a.hint="火候过了，这盘可以再下。|Missed the window. Drop that dish again.";
    }
    sync();
  }
  useControls(api,{
    tick(dt){
      if(!a.cooking)return;
      a.elapsed+=dt;
      if(a.started.every(v=>v==null))return;
      for(let i=0;i<3;i++){
        if(a.started[i]==null)continue;
        a.heat[i]=kitchenTick(a.elapsed,a.started[i],i,a.slow);
        if(a.heat[i]>1)tap(i);
      }
      sync();
    },
    down(code){
      if(!a.cooking){if(trigger(code))start();return;}
      const i=digits.indexOf(code);
      if(i>=0)tap(i);
      else{
        const next=a.points.findIndex(n=>n===0);
        if(next!==-1)tap(next);
      }
    },
  });
  if(!hud.cooking)return <Start p={p} hint="先挑蘸碟。三样菜可以一起下，到金色区就夹起。|Choose a dip. Cook together or separately, lift in the gold zone.">
    {dips.map((d,i)=><button key={d} aria-pressed={i===hud.dip} onClick={()=>{a.dip=i;sync();}}>{t(d)}</button>)}
    <button onClick={()=>{a.slow=!a.slow;sync();}} aria-pressed={hud.slow}>{t("小火|Gentle heat")}</button>
    <button className="cd-primary" onClick={start}>{t("开锅|Start cooking")}</button>
  </Start>;
  return <div className="cd-dock">
    <b>{t(dips[hud.dip])} · {hud.points.filter(Boolean).length} / 3</b>
    <p>{t(hud.hint||"点一下下锅，进了金色区再点一下夹起。|Tap to cook. Tap again in the gold zone.")}</p>
    <div className="cd-trio">
      {foods.map((food,i)=><button key={food.name} data-ready={hud.heat[i]>=.618} disabled={!!hud.points[i]} onClick={()=>tap(i)}>
        <span><kbd>{i+1}</kbd>{t(food.name)}{hud.points[i]?<Check/>:null}</span>
        <Gauge fill={hud.heat[i]||0} center={.809} radius={.191}/>
        <small>{t(hud.points[i]?"已上桌|Served":hud.heat[i]==null?"下锅|Drop":hud.heat[i]>=.618?"快夹！|Lift!":"在锅里|Cooking")}</small>
      </button>)}
    </div>
  </div>;
}

function Poetry(p){
  const {t,sound,win,api}=p;
  const [deal]=useState(poemDeal);
  const [round,setRound]=useState(0),[errors,wrong]=useState(0),[rejected,reject]=useState([]);
  const card=deal[round];
  function choose(i){
    if(rejected.includes(i))return;
    if(card.options[i]===card.answer){
      sound.play("china",.363);
      if(round===2)win(Math.max(40,100-10*errors),{},deal.map(d=>d.answer).join("　"));
      else{setRound(r=>r+1);reject([]);}
    }else{wrong(n=>n+1);reject([...rejected,i]);}
  }
  useControls(api,{down(code){if(digits.includes(code))choose(digits.indexOf(code));}});
  return <div className="cd-dock cd-verse">
    <div className="cd-line"><span className="cd-mark">{card.word}</span><div>
      <b>{t("飞花令|Poetry")}　{round+1} / 3</b>
      <p>{t(rejected.length?"这句没藏令字。再找一找。|Look for the missing character.":"找出含有左边这个字的诗句。|Which verse contains the character on the left?")}</p>
    </div></div>
    <div className="cd-buttons">{card.options.map((line,i)=>
      <button key={line} disabled={rejected.includes(i)} onClick={()=>choose(i)}><kbd>{i+1}</kbd>{line}</button>)}
    </div>
  </div>;
}

function Snacks(p){
  const {t,sound,api,win}=p;
  const [order]=useState(()=>[...shuffled([0,1,2]),Math.floor(Math.random()*3)]);
  const [tray,pack]=useState([]),[visible,reveal]=useState(true),[tries,attempt]=useState(0);
  function choose(i){
    if(visible)return;
    if(i!==order[tray.length]){
      attempt(n=>n+1);pack([]);api.patch({tray:[]});reveal(true);sound.play("clapper",.197);return;
    }
    sound.play("china",.287);
    api.patch({tray:[...tray,i]});
    if(tray.length===3)win(Math.max(50,100-tries*9));
    else pack([...tray,i]);
  }
  useControls(api,{down(code){
    if(visible&&trigger(code))reveal(false);
    else if(digits.includes(code))choose(digits.indexOf(code));
  }});
  const lineup=values=>values.map(i=>t(snacks[i])).join(" · ");
  if(visible)return <Start p={p}>
    <div className="cd-order">{tries?t("再记一遍|Try again"):t("按顺序装|Pack in order")}　{lineup(order)}</div>
    <button className="cd-primary" onClick={()=>reveal(false)}>{t("记住了|Got it")}</button>
  </Start>;
  return <div className="cd-dock">
    <p>{tray.length?lineup(tray):t("先装哪一个？|What comes first?")}　{tray.length} / 4</p>
    <div className="cd-buttons">{snacks.map((s,i)=><button key={s} onClick={()=>choose(i)}><kbd>{i+1}</kbd>{t(s)}</button>)}
      <button aria-label={t("重看订单|Read again")} onClick={()=>{pack([]);api.patch({tray:[]});attempt(n=>n+1);reveal(true);}}><RotateCcw/></button></div>
  </div>;
}

function Wish(p){
  const {t,api,book,win,change,guide,sound}=p;
  const [choice,choose]=useState(book.wish);
  const next=nextPrint({...book,hunt:true});
  const complete=book.prints.length===3;
  function begin(){
    if(complete){
      sound.play("clapper",.431);
      win(100,{hunt:false,wish:choice},t(wishes[choice]));
    }else{
      change({...book,hunt:true});guide(next.id);
    }
  }
  useControls(api,{down(code){if(trigger(code))begin();}});
  if(complete)return <div className="cd-dock">
    <b>{book.done.includes("1")?greeting(p.place,book,t):t("三印相合，选一句祝福。|Three prints. Choose a wish.")}</b>
    <div className="cd-buttons">{wishes.map((s,i)=><button key={s} aria-pressed={choice===i} onClick={()=>choose(i)}>{t(s)}</button>)}
      <button className="cd-primary" onClick={begin}>{t("挂上窗花|Hang the cutting")}</button>
    </div>
  </div>;
  return <Start p={p} hint={next.clue}>
    <button className="cd-primary" onClick={begin}><Footprints/>{t(book.hunt?"接着找|Keep looking":"领年笺，去找灯|Begin the hunt")}</button>
  </Start>;
}

function FindPrint(p){
  const {book,place,t,guide,change,api,sound}=p;
  const [stamped,set]=useState(false);
  function act(auto){
    if(!stamped){
      const updated={...book,prints:[...new Set([...book.prints,place.id])]};
      change(updated);sound.play("clapper",.516);set(true);
    }else guide(auto?nextPrint(book)?.id||"1":null);
  }
  useControls(api,{down(code){if(trigger(code))act(true);}});
  const more=nextPrint(book);
  const line=[
    "一碗汤圆，团团圆圆。|Sweet dumplings for a family reunion.",
    "枝上红梅，岁岁报春。|Plum blossoms bring news of spring.",
    "一声锣响，好戏开场。|One gong and the show begins.",
  ][prints.indexOf(place)];
  return <div className="cd-dock">
    <div className="cd-line"><span className="cd-mark">{place.mark}</span>
      <div><b>{t(place.name)}　{book.prints.length} / 3</b>
        <p>{t(stamped?more?.clue||"三枚齐了，回写笺斋。|All three. Return to Mr Bai.":line)}</p>
      </div>
    </div>
    <div className="cd-buttons">
      <button className="cd-primary" onClick={()=>act(true)}>{t(stamped?more?"去下一盏|Next lantern":"回写笺斋|To the print shop":"拓下花印|Take the print")}<ArrowRight/></button>
      {stamped&&<button onClick={()=>act(false)}>{t("自己找|Explore on foot")}</button>}
    </div>
  </div>;
}

function Viewfinder(p){
  const {api,t,id,win,capture,sound}=p;
  const free=id==="photo",tower=id==="tower";
  const [posing,pose]=useState(false);
  const firstShot=useRef(null);
  const [index,advance]=useState(0),[view,frame]=useState(null);
  const [help,assist]=useState(false),[hint,say]=useState(false);
  const sample=useRef(0);
  function shoot(){
    if(free){capture();return;}
    const q=api.target(index);
    if(q.settled<.44||!q.centered||!q.zoomed||!q.wide){say(true);return;}
    const image=api.snap();
    if(!image)return;
    if(tower&&!index){
      firstShot.current=image;
      sound.play("china",.211);api.patch({index:1});advance(1);say(false);frame(null);return;
    }
    const shot=tower?gatePair(firstShot.current,image):image;
    const album=capture(shot);
    win(help?80:100,{},album?t("已收进成都相册|Saved to your album"):t("本次游览可回看|Saved for this visit"),shot);
  }
  useControls(api,{
    tick(dt){
      if(free)return;
      sample.current+=dt;
      if(sample.current>.049){sample.current=0;frame(api.target(index));}
    },
    down(code){if(trigger(code))shoot();},
  });
  const ready=view?.settled>=.44;
  const guide=()=>{
    if(free)return p.book.follow?"拖动环看 · 滑动变焦|Drag to orbit · Scroll to zoom":"拖动取景 · 滑动变焦|Drag to frame · Scroll to zoom";
    if(!view)return "轻轻转动镜头|Move the camera gently";
    if(view.lifting)return "登塔看竹海 · 拖动可跳过|Rising above the bamboo · Drag to skip";
    if(!view.centered){
      if(Math.abs(view.dx)>Math.abs(view.dy))return view.dx>0?"镜头向右转 →|Pan right →":"← 镜头向左转|← Pan left";
      return view.dy>0?"镜头抬高 ↑|Tilt up ↑":"镜头压低 ↓|Tilt down ↓";
    }
    if(!view.zoomed)return "点 ＋ 拉近一点|Tap + to zoom in";
    if(!view.wide)return "点 － 退远一点|Tap − to zoom out";
    return ready?"好，按下快门|Ready for the shutter":"稳住镜头…|Hold still…";
  };
  return <>
    <div className="cd-viewfinder" data-ready={ready||free}>
      <i/><i/><i/><i/><span/>
    </div>
    <div className="cd-photo-control">
      {!free&&<b>{t(tower?index===0?"找南门的绿瓦 · 1 / 2|South gate · Green tiles · 1 / 2":"找北廊的竹编顶 · 2 / 2|North pergola · Woven roof · 2 / 2":id==="4"?"静观啃竹 · 无闪光|Bamboo snack · No flash":"静观小憩 · 无闪光|Nap time · No flash")}</b>}
      <p>{t(guide())}</p>
      <div className="cd-tools">
        <button aria-label={t("拉远|Zoom out")} onClick={()=>api.zoom(5)}><ZoomOut/></button>
        <button aria-label={t("拉近|Zoom in")} onClick={()=>api.zoom(-5)}><ZoomIn/></button>
        <button className="cd-shutter" onClick={shoot} aria-label={t("拍照|Shutter")} data-ready={ready||free}><Aperture/></button>
        {free&&p.book.follow&&<button className="cd-autofocus" aria-pressed={posing} onClick={()=>{pose(!posing);api.patch({portrait:!posing});}}>
          <Hand/>{t(posing?"放下手|Relax":"挥个手|Wave")}</button>}
        {!free&&<button className="cd-autofocus" data-hint={hint} onClick={()=>{api.assist(index);assist(true);say(false);}}><Focus/>{t("对焦|Focus")}</button>}
      </div>
    </div>
  </>;
}

const games={school:School,bloom:FindBloom,pitch:Pitch,duet:Duet,weave:Weave,parade:Parade,turn:Opera,draw:Syrup,pour:Tea,cook:Dinner,hunt:Wish,verse:Poetry,
  flight:Flight,river:River,tiles:Tiles,order:Snacks,watch:Viewfinder,panorama:Viewfinder,collect:FindPrint,photo:Viewfinder};

function Award({result,p}){
  const {place,id,book,t,retry,leave,next}=p;
  const complete=book.done.length===places.length;
  const gift=id==="1"||id==="2",art=id==="6",silk=id==="loom",photo=result.shot;
  function download(){
    savePrint(keepsake({image:photo,art:gift?paperCut(book):art?sugarCanvas(book.pattern):silk?brocade(book.silk):null,
      heading:t("成都 · 锦官城里过新年|Chengdu · New Year in the city"),
      subheading:gift?t(wishes[book.wish]):art?t(paintings[book.pattern].name):silk?t(silks[book.silk].name):t(place.title)}));
  }
  return <div className="cd-dock cd-award">
    <div className="cd-line">
      <div className="cd-mark">{place.mark}</div>
      <div>
        <small>{t("成都手记|Festival journal")}　{result.score} / 100</small>
        <strong>{t(gift?"年礼到手 · 羊年窗花|Gift · A paper cutting":id==="4"||id==="stars"?"年礼到手 · 竹林相片|Gift · Panda portrait":id==="5"?"好一场变脸！|What a show!":id==="6"?"糖画出炉，摊上见|Your sugar painting is on display":silk?"鱼灯、白鹭和伞都换了新锦色|New colours for your koi, egret and parasol":id==="egret"?"一行白鹭上青天|An egret above the river":id==="parade"?"八灯到齐，好戏开场！|All eight lights are home!":"收下一枚印记|Stamp collected")}</strong>
        {result.note&&<p>{result.note}</p>}
      </div>
    </div>
    <div className="cd-buttons">
      {complete&&<button className="cd-primary" onClick={p.journal}>{t("集齐十六印 · 领画册|All sixteen · Collect print")}</button>}
      <button className={complete?"":"cd-primary"} onClick={leave}>{t("继续逛|Keep exploring")}</button>
      <button onClick={retry}><RotateCcw/>{t("再来|Replay")}</button>
      {id==="5"&&<button onClick={p.school}>{t("跟师傅接招|Mirror the master")}</button>}
      {id==="5"&&<button onClick={p.duet}><Camera/>{t("同台合影|Stage portrait")}</button>}
      {(gift||art||photo||silk)&&<button onClick={download}><Download/>{t("保存年礼|Save print")}</button>}
      {complete?null:silk?<button onClick={()=>p.guide("parade")}>{t("提灯去|Carry the koi")}<ArrowRight/></button>:next&&next.id!==id&&<button onClick={()=>p.guide(next.id)}>{t(next.name)}<ArrowRight/></button>}
    </div>
  </div>;
}

export function Game(props){
  const {id,leave,t,mute,toggleSound}=props;
  const place=id==="school"?studio:id==="duet"?{kind:"duet",title:"同台合影|Stage portrait"}:byId[id]||bloomById[id]||prints.find(p=>p.id===id)||{kind:"photo",name:"留影|Camera"};
  const Active=games[place.kind||"collect"];
  const [result,show]=useState(null);
  function win(score,extra={},note="",shot=null){
    if(result)return;
    props.award(score,extra);show({score,note,shot});
  }
  const p={...props,place,win};
  return <div className="cd-game" data-game={id}>
    <div className="cd-game-top">
      <span>{t(place.title||place.name)}</span>
      <div className="cd-tools">
        {id==="photo"&&<button aria-label={t(props.book.follow?"切到第一人称|First person":"切到跟随视角|Follow view")}
          onClick={props.toggleView}>{props.book.follow?<Eye/>:<PersonStanding/>}</button>}
        <button aria-label={t(mute?"开声音|Unmute":"静音|Mute")} onClick={toggleSound}>{mute?<VolumeX/>:<Volume2/>}</button>
        <button aria-label={t("结束互动|Leave activity")} onClick={leave}><X/></button>
      </div>
    </div>
    {result?<Award result={result} p={p}/>:<Active {...p}/>}
  </div>;
}

function River(p){
  const {api,t,win,sound,book}=p;
  const voyage=useRef(null),input=useRef({left:false,right:false,goal:null});
  const [hud,update]=useState(null),[failed,end]=useState(false);
  function snapshot(run){
    update({...run,goals:run.goals.map(g=>({...g}))});
  }
  function steer(key,pressed){
    if(!voyage.current)return;
    const keys=input.current;
    keys[key]=pressed;
    if(pressed){keys.goal=null;keys.pulse=key;keys.until=voyage.current.age+.167;}
  }
  function begin(gentle){
    end(false);
    const game=crossing(gentle,(book.bests.boat||0)>0&&Math.random()<.5);
    input.current={left:false,right:false,goal:null};
    voyage.current=game;api.patch({river:game});sound.room("river");
    snapshot(game);
  }
  function aim(e){
    const r=e.currentTarget.getBoundingClientRect();
    input.current.goal=clamp((e.clientX-r.left)*2/r.width-1,-1,1);
  }
  useEffect(()=>{
    function key(e){
      const side=["ArrowLeft","KeyA"].includes(e.code)?"left":["ArrowRight","KeyD"].includes(e.code)?"right":"";
      if(!side)return;
      if(e.type==="keyup"){steer(side,false);return;}
      if(e.defaultPrevented||editableOrModified(e)||api.suspended())return;
      e.preventDefault();if(!e.repeat)steer(side,true);
    }
    window.addEventListener("keydown",key);window.addEventListener("keyup",key);
    return ()=>{window.removeEventListener("keydown",key);window.removeEventListener("keyup",key);};
  },[]);
  useControls(api,{
    cancel(){input.current={left:false,right:false,goal:null};},
    down(code){if(trigger(code)&&(!voyage.current||failed))begin(true);},
    tick(dt){
      const run=voyage.current;
      if(!run||failed||run.finished)return;
      const keys=input.current;
      let helm=Number(keys.right)-Number(keys.left);
      if(!helm&&run.age<keys.until)helm=keys.pulse==="left"?-1:1;
      if(keys.goal!=null)helm=(keys.goal-run.lane)*5.22;
      const mark=drift(run,helm,dt);
      if(mark==="lit")sound.play("china",.395);
      if(run.d>=reach){
        run.finished=true;
        if(run.hits<6)end(true);
        else{
          const shot=api.snap();
          if(shot)p.capture(shot);
          win(Math.round(run.score/run.goals.length),{},t("连亮|Streak ")+run.best+t(" 盏 · 入港| · Home"),shot);
        }
      }
      snapshot(run);
    },
  });
  if(!hud||failed)return <Start p={p} hint={failed?"点亮六朵金花就能过关。试试慢游，船会等你。|Light six flowers. In gentle mode the boat waits for you.":"左右掌舵，对准金花。慢游会停船等你，竞速需点亮六朵。|Steer left and right. Gentle waits for you. Race needs six flowers."}>
    <button className="cd-primary" onClick={()=>begin(true)}>{t("慢游|Gentle")}</button>
    <button onClick={()=>begin(false)}>{t("竞速|Race")}</button>
  </Start>;
  const goal=hud.goals[hud.next];
  const dx=(goal?.lane||0)-hud.lane;
  const aligned=Math.abs(dx)<=(hud.slow?.393:.302);
  const word=!goal?"已过桥，准备靠岸|Returning to the pier":hud.stop?"拨动船舵，让金线对准花心|Move the tiller to the flower":
    hud.age-hud.lastSuccess<.91?"金花亮了！|Flower lit!":aligned?"稳住方向|Steady…":dx<0?"向左掌舵 ←|Steer left ←":"向右掌舵 →|Steer right →";
  return <>
    <div className="cd-voyage">
      <div className="cd-chain" aria-label={t("点灯进度|Lanterns")}>
        {hud.goals.map((g,i)=><i key={i} data-light={g.state}>✿</i>)}
      </div>
      <p>{hud.hits} / {hud.goals.length}　{percent(hud.d/reach)}</p>
    </div>
    <div className="cd-rudder">
      <p>{t(word)}</p>
      <div className="cd-helm">
        <Hold aria-label={t("左舵|Left")} start={()=>steer("left",true)} stop={()=>steer("left",false)}>‹</Hold>
        <div className="cd-waterline" role="slider" aria-label={t("舵位|Helm")} aria-valuemin="-100"
          aria-valuemax="100" aria-valuenow={Math.round(hud.lane*100)} tabIndex={0}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);aim(e);}}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))aim(e);}}>
          <div/>
          {goal&&<i style={{left:percent(.5+goal.lane*.5)}}>✿</i>}
          <span style={{left:percent(.5+hud.lane*.5)}}/>
        </div>
        <Hold aria-label={t("右舵|Right")} start={()=>steer("right",true)} stop={()=>steer("right",false)}>›</Hold>
      </div>
      <small>{t("按 A / D，或拖动船舵|A / D or drag the tiller")}</small>
    </div>
  </>;
}

function Tile({value,chosen=false}){
  const n=rankOf(value),s=suitOf(value);
  const dots=Array.from({length:n},(_,i)=>{
    if(n===1)return [12,18];
    if(n<4)return [12,18+12*(i-(n-1)/2)];
    if(n===5&&i===4||n===7&&i===0)return [12,n===5?18:5];
    const j=n===7?i-1:i;
    const cols=n===9?3:2,rows=Math.floor(n/cols);
    const y=n===7?13:rows===2?8:rows===3?7:5;
    return [cols===3?4+8*(j%3):6+12*(j%2),y+Math.floor(j/cols)*(n===7?9:(36-2*y)/(rows-1))];
  });
  return <span className="cd-tile" data-chosen={chosen} aria-hidden="true">
    {!s?<><b>{rankNames[n-1]}</b><b>萬</b></>:<svg viewBox="0 0 24 36">
      {dots.map(([x,y],i)=>{
        const col=i%4===0?"#b42618":i%3===1?"#154c72":"#14614f";
        const r=n===1?9:n<6?4.43:3.21;
        return s===1?<g key={i}>
          <circle cx={x} cy={y} r={r} strokeWidth={r*.38} stroke={col} fill="none"/>
          <circle cx={x} cy={y} r={r*.446} fill={col}/>
        </g>:<g key={i} transform={`translate(${x} ${y})`} fill={i===0&&n%2?"#b32415":"#14614f"}>
          <rect x="-1.8" y={-r} rx="1" width="3.6" height={r*2}/>
          <rect x="-2.8" y="-.87" width="5.6" height="1.74"/>
        </g>;
      })}
    </svg>}
  </span>;
}

function Tiles(p){
  const {t,win,sound}=p;
  const [hands]=useState(()=>[0,1,2].map(i=>handForRound(i)));
  const [round,set]=useState(0),[stage,step]=useState("intro"),[miss,penalty]=useState(0);
  const [wrong,reject]=useState([]),[hint,help]=useState("");
  const hand=hands[round];
  function choose(i){
    if(wrong.includes(i))return;
    const missing=stage==="suit";
    if(missing?hand.missing!==i:!groupTiles([...hand.tiles,i])){
      reject([...wrong,i]);penalty(v=>v+1);
      help(missing?"桌上还有这一门。找没出现的那一门。|That suit is present. Find the absent one.":suitOf(i)===hand.missing?
        "这门已经定缺，换一张。|That suit is out. Try another.":"还没成组。相同三张或同门连号都算一组。|Use three of a kind or a run in one suit.");
      sound.play("clapper",.24);return;
    }
    help("");reject([]);step(missing?"hand":"solved");
    sound.play("china",.386);
  }
  function next(){
    if(round===2){win(Math.max(40,100-miss*7));return;}
    set(round+1);step("suit");
  }
  if(stage==="intro")return <Start p={p} hint="简化牌谜。每组三张同门连号或三张一样，另留一对。不计番。|Match runs or triples plus one pair. A short puzzle, no stakes.">
    <button className="cd-primary" onClick={()=>step("suit")}>{t("摆牌|Deal")}</button>
  </Start>;
  const rows=stage==="solved"?groupTiles([...hand.tiles,hand.answer]):[hand.tiles];
  const prompts=["找出牌面缺的那一门。|Which suit is missing?",
    "补一张，凑齐三张一组和一对。|Complete the sets and one pair.",
    "胡啦！这手牌可以这样拆。|Complete! These groups fit."];
  return <div className="cd-dock cd-puzzle">
    <b>{t("川麻小局|Sichuan puzzle")}　{round+1}/3　{stage!=="suit"&&t("缺|Out · ")+t(suits[hand.missing])}</b>
    <div className="cd-hand">
      {rows.map((row,i)=><div key={i} role="img" aria-label={row.map(x=>t(tileName(x))).join(" ")}>
        {row.map((x,k)=><Tile key={k} value={x} chosen={stage==="solved"&&x===hand.answer}/>)}
      </div>)}
    </div>
    <p>{t(hint||prompts[["suit","hand","solved"].indexOf(stage)])}</p>
    {stage==="suit"&&<div className="cd-buttons">
      {suits.map((s,i)=><button key={s} onClick={()=>choose(i)} disabled={wrong.includes(i)}><Tile value={i*10+2}/>{t(s)}</button>)}
    </div>}
    {stage==="hand"&&<div className="cd-buttons">
      {hand.options.map(v=><button key={v} disabled={wrong.includes(v)} aria-label={t(tileName(v))} onClick={()=>choose(v)}><Tile value={v}/></button>)}
    </div>}
    {stage==="solved"&&<button className="cd-primary" onClick={next}>{t(round<2?"下一手|Next hand":"收牌留印|Claim stamp")}</button>}
  </div>;
}


function Weave(p){
  const {api,t,sound,win,book}=p;
  const [variant,set]=useState(book.silk);
  const [puzzle,deal]=useState(null);
  const weaving=puzzle!==null;
  const canvas=useRef(null);
  useLayoutEffect(()=>{
    const node=canvas.current;
    if(!node)return;
    const ctx=node.getContext("2d");
    ctx.drawImage(brocade(variant),0,0,node.width,node.height);
  },[variant,weaving]);
  function preview(v){
    set(v);
    api.patch({weave:{variant:v,bits:0,moves:0,side:3}});
  }
  function commit(next){
    deal(next);
    api.patch({weave:{variant,side:next.side,moves:next.moves,bits:next.bits}});
  }
  function start(side){
    const bits=warpStart(side);
    commit({bits,original:bits,side,history:[],moves:0,hints:0,tip:-1});
    sound.play("clapper",.312);
  }
  function toggle(i){
    if(!puzzle||!puzzle.bits)return;
    const {side,bits,history,moves,hints}=puzzle;
    const next=raiseWarp(bits,i,side);
    sound.play("clapper",.334);
    commit({...puzzle,bits:next,moves:moves+1,history:[...history.slice(-31),bits],tip:-1});
    if(next===0){
      sound.play("china",.361);
      win(warpScore(side,moves+1,hints),{silk:variant},
        t(silks[variant].name)+" · "+(moves+1)+t(" 梭| moves"));
    }
  }
  function nudge(){
    if(!puzzle||puzzle.tip>=0)return;
    deal({...puzzle,tip:warpHint(puzzle.bits,puzzle.side).index,hints:puzzle.hints+1});
  }
  function undo(){
    if(!puzzle?.history.length)return;
    commit({...puzzle,bits:puzzle.history.at(-1),history:puzzle.history.slice(0,-1),tip:-1});
  }
  useControls(api,{down(key){
    if(!puzzle){
      if(digits.includes(key))preview(digits.indexOf(key));
      if(trigger(key))start(3);
    }else if(trigger(key))nudge();
  }});
  if(!puzzle)return <Start p={p} hint="锦缎系上鱼灯，春雨里的纸伞也会染成同色。|Your silk colours the koi streamer and your umbrella in Spring rain.">
    {silks.map(({name,silk},i)=><button key={name} aria-pressed={variant===i} onClick={()=>preview(i)}>
      <i className="cd-floss" style={{background:silk}}/>{t(name)}
    </button>)}
    <button className="cd-primary" onClick={()=>start(3)}>{t("九格开织|Weave 3 × 3")}</button>
    <button onClick={()=>start(4)}>{t("十六格|4 × 4")}</button>
  </Start>;
  const {bits,moves,side,tip}=puzzle;
  return <div className="cd-weave">
    <div className="cd-fabric" data-size={side} style={{gridTemplateColumns:"repeat("+side+",1fr)"}}>
      <canvas width={768} height={768} ref={canvas}/>
      {Array.from({length:side*side},(_,i)=><button key={i} data-dark={!!(bits&1<<i)} data-pick={tip===i}
        aria-pressed={!(bits&1<<i)} onClick={()=>toggle(i)} aria-label={t("织格|Square ")+(i+1)}>
        {tip===i?<Hand/>:bits&1<<i?<i/>:null}
      </button>)}
    </div>
    <div className="cd-loom-notes">
      <b>{t(silks[variant].name)} · {moves}{t(" 梭| moves")}</b>
      <p>{t(tip<0?"点击一格，连同上下左右一起翻转。让全部花纹亮起。|Flip a square and its four neighbours. Light the full pattern.":"试着翻转手形标记的格子。|Try the square marked with a hand.")}</p>
      <div className="cd-buttons">
        <button disabled={!puzzle.history.length} onClick={undo}><Undo2/>{t("退一梭|Undo")}</button>
        <button aria-label={t("重置花样|Reset cloth")} onClick={()=>commit({...puzzle,bits:puzzle.original,history:[],moves:0,tip:-1})}><RotateCcw/></button>
        <button className="cd-primary" onClick={nudge}><Lightbulb/>{t("提示|Hint")}</button>
      </div>
    </div>
  </div>;
}

function Parade(p){
  const {api,t,book,stick,win}=p;
  const route=useRef(null),sample=useRef(0),complete=useRef(false);
  const [info,report]=useState(null);
  function snapshot(run){
    report({i:run.index,count:run.gates.length,aim:run.gates[run.index]?.label,
      meters:Math.ceil(run.meters),angle:Math.round(run.heading),age:run.age,
      following:run.following,finished:run.finish!=null,bloom:run.age-run.last<.936});
  }
  function begin(west){
    route.current=api.startParade(west);
    snapshot(route.current);
  }
  function follow(){if(route.current)api.followLamp(true);}
  function stop(){api.followLamp(false);}
  useControls(api,{
    down(code){
      if(!route.current){
        if(trigger(code)||digits.includes(code))begin(code==="Digit2");
      }else if(trigger(code))follow();
    },
    up(code){if(trigger(code))stop();},cancel:stop,
    tick(dt){
      if(complete.current)return;
      const run=route.current;
      if(!run)return;
      if(run.finish!=null&&run.age-run.finish>2.124){
        complete.current=true;
        const shot=api.snap();if(shot)p.capture(shot);
        const line=t(run.west?"西廊|West":"东廊|East")+" · "+run.finish.toFixed(1)+t(" 秒| s");
        win(run.score,{},line,shot);return;
      }
      sample.current+=dt;
      if(sample.current>.066){snapshot(run);sample.current=0;}
    },
  });
  if(!info)return <Start p={p} hint={book.done.includes("loom")?
    "新织的锦缎已系上。用摇杆或 WASD 跑灯，按住 F 可带路一段。|Silk tied. Use WASD or the stick. Hold F to follow one trail.":
    "摇杆或 WASD 跑灯，按住 F 可带路一段。先去织锦还能给灯系彩带。|WASD or stick. Hold F to follow one trail. Weave a silk first to add a streamer."}>
    <button className="cd-primary" onClick={()=>begin(false)}>{t("跑东廊|East walk")}</button>
    <button onClick={()=>begin(true)}>{t("跑西廊|West walk")}</button>
    {!book.done.includes("loom")&&<button onClick={()=>p.guide("loom")}>{t("先去织锦|Weave first")}<ArrowRight/></button>}
  </Start>;
  if(info.finished)return <div className="cd-homecoming">{t("灯归锦里|Welcome home")}</div>;
  return <>
    <div className="cd-run" data-collected={info.i} data-bloom={info.bloom}>
      <span><ArrowUp style={{transform:"rotate("+info.angle+"deg)"}}/>{t(info.aim)} · {info.meters} m</span>
      <small>{t("灯花|Lights")}　{info.i} / {info.count}　{info.age.toFixed(1)} s</small>
    </div>
    {stick}
    <div className="cd-carry">
      <span>{t(info.following?"到灯下松手|Release at the light":"沿金点走，穿过灯花|Follow the dots into the light")}</span>
      <Hold start={follow} stop={stop} className="cd-primary" aria-label={t("带路一段|Guide one leg")}>
        <Footprints/>{t("按住带路|Hold to follow")}<kbd>F</kbd>
      </Hold>
    </div>
  </>;
}


function Pitch(p){
  const {api,t,win,sound}=p;
  const [ref,hud,show]=useFrameState({phase:"intro",shots:[],selected:0,slow:false,pair:false,
    hold:0,power:0,elapsed:0,last:"",side:0});
  const run=ref.current;
  function start(pair,slow=false){
    Object.assign(run,{phase:"pick",shots:[],selected:0,slow,pair,hold:0,power:0,elapsed:0,last:"",side:0});
    api.patch({pitch:run});sound.play("clapper",.32);show();
  }
  function choose(i){
    if(run.phase!=="pick")return;
    run.selected=i;run.last="";
    sound.play("china",.21);show();
  }
  function begin(){
    if(run.phase!=="pick"||api.suspended())return;
    run.last="";run.phase="hold";run.hold=0;run.power=0;show();
  }
  function cancel(){
    if(run.phase!=="hold")return;
    run.power=0;run.phase="pick";show();
  }
  function release(){
    if(api.suspended()){cancel();return;}
    if(run.phase!=="hold")return;
    const shot=castDart(run.selected,run.power,run.shots.length,run.side);
    run.shots.push(shot);
    run.elapsed=0;run.phase="fly";run.resolved=false;
    sound.play("silk",.358);show();
  }
  function resolve(shot){
    run.resolved=true;
    const score=matchResult(run.shots,run.pair);
    const current=run.side?score.blue:score.red;
    if(shot.hit){
      const trio=current.trio&&run.shots.filter(s=>s.player===run.side&&s.hit&&s.index===shot.index).length===1;
      run.last=trio?"三色满堂  ＋4|All three  +4":Math.abs(shot.error)<.061?"正中壶心！|Dead centre!":"入壶！|In the pot!";
      sound.play(trio?"gong":"china",.57);
    }else{
      run.last=shot.error>0?"投远了，少蓄点力|Long. Use less power.":"差一点，再加把力|Short. Hold longer.";
      sound.play("clapper",.21);
    }
  }
  useControls(api,{
    down(code){
      if(trigger(code))begin();
      else if(digits.includes(code))choose(digits.indexOf(code));
    },
    up(code){if(trigger(code))release();},cancel,
    tick(dt){
      if(run.phase==="hold"){
        run.hold+=dt;
        run.power=charge(run.hold,run.slow);
        show();
      }else if(run.phase==="fly"){
        const shot=run.shots.at(-1);
        run.elapsed+=dt;
        if(!run.resolved&&run.elapsed>=shot.impact){resolve(shot);show();}
        if(run.elapsed<shot.impact+.843)return;
        const last=run.shots.length===(run.pair?6:5);
        if(!last){
          run.phase="pick";run.side=run.pair?run.shots.length%2:0;run.power=0;
          show();return;
        }
        const score=matchResult(run.shots,run.pair);
        if(!score.points){run.phase="retry";show();return;}
        run.phase="over";
        const summary=run.pair?score.red.score+" ∶ "+score.blue.score:score.red.count+" / 5 "+t("中|in");
        win(run.slow?Math.min(85,score.percent):score.percent,{},t(score.title)+" · "+summary);
      }
    },
  });
  if(hud.phase==="intro")return <Start p={p} hint="按住蓄力，到金线松手。近壶 2 分，远壶 3 分，集齐三色再加 4 分。双人轮流各投三次。|Hold and release at the gold line. Near pots score 2, far 3. All colours add 4. Pairs alternate, three each.">
    <button className="cd-primary" onClick={()=>start(false)}>{t("单人五投|Five throws")}</button>
    <button onClick={()=>start(true)}>{t("同屏双人|Two players")}</button>
    <button onClick={()=>start(false,true)}>{t("慢速练手|Slow play")}</button>
  </Start>;
  if(hud.phase==="retry")return <div className="cd-dock cd-retry">
    <b>{t("竹筹都落在壶外了|They all fell outside")}</b>
    <p>{t("投进一支就能盖印。再试试，光点落到壶口时松手。|One hit earns the seal. Release when the dots reach the rim.")}</p>
    <div className="cd-buttons">
      <button className="cd-primary" onClick={()=>start(hud.pair,hud.slow)}><RotateCcw/>{t("再来一局|Rematch")}</button>
      <button onClick={()=>start(false,true)}>{t("慢速练手|Slow play")}</button>
    </div>
  </div>;
  const pair=hud.pair,flight=hud.phase==="fly",held=hud.phase==="hold";
  const tally=matchResult(flight&&!hud.resolved?hud.shots.slice(0,-1):hud.shots,pair);
  const target=targets[hud.selected],good=Math.abs(hud.power-target.center)<=target.radius;
  const round=Math.floor((hud.shots.length-(flight?1:0))/(pair?2:1))+1;
  const turn=pair?t(hud.side?"蓝方|Blue":"红方|Red"):t("竹筹|Throw");
  const score=pair?t("红|Red ")+tally.red.score+"　"+t("蓝|Blue ")+tally.blue.score:
    tally.red.score+" "+t("分|pts");
  const aim=flight?"竹筹在空中|Dart in flight":held?good?"松手！|Let go!":"对准金线|Aim for gold":"选壶，按住蓄力|Choose a pot, then hold";
  return <div className="cd-dock cd-pitch" data-phase={hud.phase} data-turn={hud.side}>
    <div className="cd-throws"><b>{turn} {round}/{pair?3:5}</b>
      <span role="status">{t(hud.last||aim)}</span><b>{score}</b>
    </div>
    <Gauge center={target.center} radius={target.radius} fill={hud.power}/>
    <div className="cd-buttons">
      {pots.map((pot,i)=><button key={pot.name} aria-label={t(pot.name)} aria-pressed={hud.selected===i}
        disabled={flight||held} data-hit={hud.shots.some(s=>s.hit&&s.player===hud.side&&s.index===i&&(!flight||hud.resolved||s!==hud.shots.at(-1)))}
        onClick={()=>choose(i)}><kbd>{i+1}</kbd>{t(pot.name)} {pot.points}</button>)}
      <Hold className="cd-primary" disabled={flight} data-ready={held&&good} start={begin} stop={release} cancel={cancel}>
        {t(flight?"已投|Thrown":held?"松手投|Release":"蓄力|Hold")}<kbd>F</kbd>
      </Hold>
    </div>
  </div>;
}

function FindBloom({api,t,place,change,book,leave,capture,sound}){
  const [ref,hud,show]=useFrameState({pressed:false,progress:0,finished:false,view:api.flowerTarget()});
  const a=ref.current;
  function start(){
    if(!a.finished&&api.flowerTarget().centered){a.pressed=true;show();}
  }
  function stop(){a.pressed=false;}
  useControls(api,{
    down(code){if(trigger(code)){if(a.finished)capture();else start();}},
    up(code){if(trigger(code))stop();},cancel:stop,
    tick(dt){
      if(a.finished)return;
      const v=api.flowerTarget();
      if(!v.centered)a.pressed=false;
      const was=a.progress;
      a.progress=clamp(a.progress+dt*(a.pressed?1.28:-.923));
      const moved=Math.abs(v.dx-a.view.dx)+Math.abs(v.dy-a.view.dy);
      if(a.progress===1){
        a.finished=true;a.pressed=false;
        change(findBloom(book,place.id));
        sound.play("silk",.511);
        api.tryOn();
      }
      if(was!==a.progress||moved>.35||v.centered!==a.view.centered){
        a.view=v;
        show();
      }
    },
  });
  if(hud.finished)return <div className="cd-dock cd-tailor">
    <p><b>{t("新衣上身|New outfit")} · {t(place.dye)}</b>　{t("芙蓉|Blooms")} {book.blooms.length} / {blooms.length}</p>
    <small>{t(book.hairpin?"花已集齐，双鬓簪芙蓉。|All five. Your new hairpins are on.":"游览图里点「寻芙蓉」，随时可换色。|The hibiscus page of your map holds your wardrobe.")}</small>
    <div className="cd-buttons">
      <button className="cd-primary" aria-label={t("新衣留影|Portrait")} aria-keyshortcuts="F" onClick={()=>capture()}><Camera/>{t("新衣留影|Portrait")}<kbd>F</kbd></button>
      <button onClick={leave}>{t("继续逛|Keep exploring")}</button>
    </div>
  </div>;
  const {centered,closeness,dx,dy}=hud.view;
  const hint=Math.abs(dx)>Math.abs(dy)?(dx>0?"向右转 →|Pan right →":"← 向左转|← Pan left")
    :dy>0?"向上抬 ↑|Tilt up ↑":"向下看 ↓|Tilt down ↓";
  return <>
    <svg className="cd-sight" viewBox="-60 -60 120 120" data-ready={centered} aria-hidden="true">
      <circle r="48" stroke="currentColor" strokeWidth="1" opacity={.42+closeness*.53}/>
      <circle r="52" stroke="#ffcf69" strokeWidth="4" pathLength="100" strokeDasharray={hud.progress*100+" 100"} transform="rotate(-90)" />
      {[0,72,144,216,288].map(deg=><path key={deg} transform={"rotate("+deg+")"} fill="currentColor" stroke="none"
        d="M0 -39Q-8 -49 -3 -53Q-1 -55 0 -52Q2 -55 4 -52Q7 -48 0 -39Z"/>)}
      <path stroke="currentColor" strokeWidth="1" d="M0 -4V4M-4 0H4"/>
    </svg>
    <div className="cd-dock cd-needle">
      <p>{t(centered?"花心入圈，按住描金|Hold to trace the flower":hint)}</p>
      <Hold className="cd-primary" aria-label={t("描金|Trace")} aria-keyshortcuts="F" start={start} stop={stop} disabled={!centered} data-ready={centered}>
        {t("描金|Trace")}<kbd>F</kbd>
      </Hold>
    </div>
  </>;
}

function Flight(p){
  const {api,t,win,book,sound}=p;
  const flight=useRef(null),pressed=useRef(false);
  const [hud,update]=useState(null),[failed,fail]=useState(false);
  function snapshot(run){
    update({...run,gates:run.gates.map(g=>g.state),target:run.gates[run.next]?.rise});
  }
  function begin(gentle){
    fail(false);
    const state=launch(gentle,book.done.includes("egret")&&Math.random()<.5);
    pressed.current=false;
    flight.current=state;
    api.patch({flight:state});sound.room("river");sound.play("silk",.413);
    snapshot(state);
  }
  function up(value){pressed.current=value;}
  useControls(api,{
    cancel(){up(false);},
    down(code){
      if(!trigger(code))return;
      if(!flight.current)begin(true);
      else up(true);
    },
    up(code){if(trigger(code))up(false);},
    tick(dt){
      const run=flight.current;
      if(!run)return;
      if(run.arrived){
        run.lap+=dt;
        if(run.lap>=2.038){
          flight.current=null;
          const shot=api.snap();
          if(shot)p.capture(shot);
          win(Math.round(run.score/run.gates.length),{},t(`穿过 ${run.hits} 环 · 最长连穿 ${run.best} 环|${run.hits} rings · Best streak ${run.best}`),shot);
        }
        return;
      }
      const event=soar(run,pressed.current,dt);
      if(event==="lit")sound.play("china",.376);
      if(event==="home"){
        run.arrived=true;run.lap=0;
        sound.play("silk",.49);
      }else if(event==="retry"){
        flight.current=null;up(false);
        api.patch({flight:null});sound.room("garden");
        fail(true);return;
      }
      if(event||run.age-(run.drawn||0)>.042){
        run.drawn=run.age;snapshot(run);
      }
    },
  });
  if(!hud||failed)return <Start p={p} hint={failed?
    `这回穿过 ${hud.hits} 环。试试乘风，江风会在环前等你。|${hud.hits} rings. Try Breeze for a pause before each ring.`:
    "按住上升，松手滑翔。把白羽送进金色区间。乘风会等你，竞飞须穿过六环。|Hold to rise, release to glide. Keep the feather in the gold zone. Breeze waits. Sprint needs six rings."}>
    <button className="cd-primary" onClick={()=>begin(true)}>{t("乘风|Breeze")}</button>
    <button onClick={()=>begin(false)}>{t("竞飞|Sprint")}</button>
  </Start>;
  if(hud.arrived)return null;
  const margin=flightWindow(hud);
  const aim=hud.target??.5;
  const aligned=Math.abs(aim-hud.rise)<=margin;
  const label=hud.target==null?"穿桥而归|Coming home":hud.age-hud.last<.572?"好，穿过去了！|Through the ring!":
    aligned?"稳住，保持高度|Hold your height":hud.rise<aim?"按住，乘风而上 ↑|Hold to rise ↑":"松手，借风滑翔 ↓|Release to glide ↓";
  const lo=clamp(aim-margin),hi=clamp(aim+margin);
  return <>
    <div className="cd-voyage cd-flight" data-hits={hud.hits} data-index={hud.next} data-wait={hud.waiting}>
      <div className="cd-chain" aria-label={t("穿环进度|Rings")}>
        {hud.gates.map((g,i)=><i key={i} data-light={g}>◯</i>)}
      </div>
      <p>{hud.hits} / {hud.gates.length}　{percent(hud.d/flightLength)}</p>
    </div>
    {hud.target!=null&&<div className="cd-airflow" role="meter" aria-label={t("风中高度|Lift")}
      aria-valuenow={Math.round(hud.rise*100)} aria-valuemin="0" aria-valuemax="100" data-ready={aligned}
      data-rise={hud.rise.toFixed(3)} data-aim={aim.toFixed(3)}>
      <b style={{bottom:percent(lo),height:percent(hi-lo)}}/>
      <span style={{bottom:percent(hud.rise)}}><svg viewBox="0 0 52 31" aria-hidden="true">
        <path fill="currentColor" d="M0 2 Q17 2 24 12 L26 3 29 12 Q35 3 52 2 Q42 7 43 12 Q35 12 29 19 L31 27 26 24 21 27 23 18 Q17 12 9 12 Q10 8 0 2"/>
      </svg></span>
    </div>}
    <div className="cd-wing">
      <p>{t(label)}</p>
      <Hold aria-label={t("振翅|Flap")} aria-keyshortcuts="F" aria-pressed={hud.pressed} start={()=>up(true)} stop={()=>up(false)}>
        <ArrowUp/>{t("振翅|Flap")}<kbd>F</kbd>
      </Hold>
    </div>
  </>;
}
