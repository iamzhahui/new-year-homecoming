import { editableOrModified } from "../../station-ui/travel-controls.mjs";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, CircleX, Footprints, Lightbulb, LocateFixed, Pause, RotateCcw } from "lucide-react";
import { Tea, Rubbing } from "./pastimes";
import { ramSeal } from "./paper.mjs";
import { options } from "./story.mjs";
import { distance, turn, TRAIL } from "./navigation.mjs";
import { caseOf, dealPackets, flowerOrder, lines, litBit, pairWords, petals, guideTo, placeOf, switches, wishes } from "./lamp.mjs";
import { wordsFor, corners, errors, glazes, slipRecord, teas } from "./clues.mjs";
import { aimPitch, collected, gardenAt, goalFor, hunting, nearGoal, pointSet, project, valuesFor } from "./sights.mjs";

const countBits=mask=>mask.toString(2).replaceAll("0","").length;
const measure=()=>typeof window==="undefined"?[0,0]:[innerWidth,innerHeight];
const tags={
  gate:"接过灯穗|Take the tassel",pot:"翻看盆底|Look under a pot",tea:"点一块茶牌|Pick a tea sign",
  couplet:"补门联|Complete the verse",bud:"认花|Pick a bloom",hunt:"取下花笺|Take the slip",
  stems:"插花|Arrange",glaze:"取釉色|Choose a glaze",pairs:"翻利是|Match wishes",
  rub:"擦出福字|Rub the print",words:"排字|Set type",stamp:"盖羊印|Stamp",settle:"安放年礼|Set out gifts",light:"点亮木棉灯|Light the lamp",
};
const colors={pot:["#d93c2b","#117f76","#faf1d9"],tea:["#c13722","#127763","#a05b2a"],glaze:["#b72c28","#fff2dc","#3c989c"],
  bud:["#fb9faf","#eb4f29","#ffc21c"]};
const kinds={settle:["左窗|Left sill","正墙|Wall","右窗|Right sill"],pot:options.pot,tea:teas,glaze:glazes,bud:options.stem,stems:options.stem};
const namesFor=(q,tr)=>valuesFor(q).map((v,i)=>{
  if(q.stage==="pairs")return tr("利是封 |Packet ")+(i+1)+
    (collected(q,i)||q.flips.includes(i)?" · "+tr(pairWords[q.deck[i]]):"");
  if(q.stage==="light")return tr("灯瓣 |Petal ")+(i+1)+tr(litBit(q.lights,i)?" 已亮| lit":" 未亮| dark");
  if(q.stage==="gate"||q.stage==="hunt")return tr(tags[q.stage]);
  if(q.stage==="stamp")return tr((q.cursor?corners:options.seal)[v]);
  return kinds[q.stage]?tr(kinds[q.stage][i]):String(v);
});

export function LampMark({q,tr}){
  const n=petals(q);
  return <span className="gz-lamp-mark" aria-label={tr("已找回灯瓣 |Petals found ")+n+"/5"} role="img">
    <svg viewBox="-23 -23 46 46" width="40" height="40" aria-hidden="true">
      {[0,1,2,3,4].map(i=><g key={i} transform={`rotate(${i*72})`}>
        <path d="M0-2C-13-12-5-22 0-20C5-22 13-12 0-2" fill={i<n?"#fc542d":"#1f413b"} stroke={i<n?"#ffcb73":"#e3cf98"} strokeWidth="1.2"/>
        <path d="M0-2Q-4-9 0-14Q4-9 0-2" fill={i<n?"#ffb747":"#547469"}/>
      </g>)}
      <circle r="3.5" fill="#ffdc84"/>
    </svg>
    <span>{n}<i>/</i>5</span>
  </span>;
}

function Seal({i}){
  const ref=useRef(null);
  useEffect(()=>{
    const c=ref.current.getContext("2d");
    c.clearRect(0,0,96,96);
    ramSeal(c,48,48,45,i,"#a32d20","#ffedbe");
  },[i]);
  return <canvas ref={ref} width="96" height="96" aria-hidden="true"/>;
}

// These are the things the previous stall handed over. Draw them from
// the same case as the 3D props so a reload never changes the evidence.
function Evidence({q,tr}){
  const c=caseOf(q);
  if(q.stage==="tea"){
    const n=teas[c.tea].split("|")[0].length;
    return <svg viewBox="0 0 64 48" className="gz-sample" role="img"
      aria-label={tr(["茶票，红底两字|Ticket, red, two characters","茶票，青底两字|Ticket, green, two characters","茶票，棕底三字|Ticket, brown, three characters"][c.tea])}>
      <path d="M1 4H63V20a4 4 0 0 0 0 8V44H1V28a4 4 0 0 0 0-8Z" fill="#ffe6b6"/>
      <rect x="6" y="7" width="52" height="34" rx="2" fill={colors.tea[c.tea]}/>
      <g fill="none" stroke="#ffe6aa" strokeWidth="1.3">
        <path d="M11 12H53M11 36H53"/>
        {Array.from({length:n},(_,i)=><rect key={i} x={27+(i-(n-1)/2)*14} y="19" width="10" height="10"/>)}
      </g>
    </svg>;
  }
  if(q.stage==="bud"){
    const n=c.bud===2?14:5;
    return <svg viewBox="0 0 56 54" className="gz-sample" role="img"
      aria-label={tr(["粉红五瓣花样|Pink, five petals","朱红五瓣花样|Red, five petals","金黄细瓣花样|Gold, many narrow petals"][c.bud])}>
      <path fill="#ffeed0" d="M1 1H55V46L47 53H1Z"/>
      <path fill="none" stroke="#bf7334" d="M4 50V4H52V44L45 50Z"/>
      <path d="M9 49Q21 34 31 22M21 35Q22 47 40 42Q33 34 21 35M17 40Q4 33 12 18Q20 29 17 40" fill="#406849" stroke="#66512a" strokeWidth="1.3"/>
      <g transform="translate(32 22)">
        {Array.from({length:n},(_,i)=><ellipse key={i} cx="0" cy="-8" rx={n===5?6.4:2.2} ry="9.6" transform={`rotate(${i*360/n})`}
          fill={colors.bud[c.bud]} stroke={["#d65f69","#b63012","#cc7e14"][c.bud]} strokeWidth=".86"/>)}
        <circle r="4.5" fill="#ffb332" stroke="#a9421d" strokeDasharray="1.8 2"/>
      </g>
    </svg>;
  }
  if(q.stage==="glaze")return <svg className="gz-sample" viewBox="0 0 54 53" role="img"
    aria-label={tr(["荔枝皮般的红釉|Deep red glaze","荔枝肉般的白釉|Milky white glaze","青绿的釉色|Teal glaze"][c.glaze])}>
    <path fill={colors.glaze[c.glaze]} stroke="#f9d6a4" strokeWidth="3" d="M7 6Q29 13 50 4L44 25L48 32L25 49L21 39L8 29L11 19Z"/>
    <path fill="none" stroke="#cb9145" strokeWidth="2.8" d="M8 12Q28 19 49 10M10 25Q30 32 44 25"/>
    <path fill="none" stroke="white" opacity=".65" strokeWidth="3" d="M16 17L15 23M15 29L21 33"/>
  </svg>;
  if(q.stage==="stamp"&&!q.cursor)return <span className={"gz-sample gz-proof"+(c.side?" gz-proof-right":"")} role="img"
    aria-label={tr(options.seal[c.seal])+" · "+tr(corners[c.side])}><Seal i={c.seal}/></span>;
  return null;
}

function progress(q,tr) {
  const n=q.cursor,c=caseOf(q);
  switch(q.stage){
    case "couplet":return lines[c.couplet].slice(0,2+n)+"□".repeat(2-n);
    case "words":return wishes[c.words].slice(0,n)+"□".repeat(4-n);
    case "hunt":return tr("花笺 |Slips ")+n+"/3";
    case "stems":return n?flowerOrder(q).slice(0,n).map(i=>tr(options.stem[i])).join(" · ")+" · □":tr("插入第一枝|First stem");
    case "stamp":return n?tr(options.seal[c.seal])+tr(" · 落印| · Place"):tr("选羊印|Choose a seal");
    case "pairs":return tr("已配对 |Matched ")+countBits(q.found)+"/4";
    case "rub":return tr("已拓 |Printed ")+countBits(q.ink)+"/9";
    case "settle":return tr(["摆年桔|Citrus tree","放年花|Bouquet","贴挥春|Scroll"][n]);
    case "light":return tr("已点亮 |Glowing ")+countBits(q.lights)+"/5";
    default:return null;
  }
}

// The same target can be touched in the scene or chosen with a number key.
// A transparent hit area stays over the object. Ink and letters remain visible.
function Targets({q,points,labels,choose,tr}){
  const packet=q.stage==="pairs",light=q.stage==="light";
  return points.map((point,i)=>{
    if(!point)return null;
    const [left,top,scale]=point;
    const resolved=collected(q,i),shown=packet&&(resolved||q.flips.includes(i));
    const size=packet?Math.max(40,scale*.58):light?Math.max(44,scale*.56):q.stage==="couplet"?Math.max(36,Math.min(64,scale*.38)):52;
    return <button key={i} className={"gz-target gz-target-"+q.stage+(q.stage==="couplet"&&i>=2?" gz-right":"")+(shown?" gz-flipped":"")}
      aria-label={(packet||light?"":tr("触碰 · |Touch · "))+labels[i]}
      style={{left,top,width:size,height:packet?size*1.12:size}}
      disabled={!!resolved||(packet&&q.flips.length===1&&shown)}
      onClick={()=>choose(i)}>
      {!shown&&<span>{resolved?<Check/>:packet||light?i+1:null}</span>}
    </button>;
  });
}

function ChoiceRow({q,tr,labels,choose}){
  const glyph=q.stage==="words"||q.stage==="couplet";
  const seal=q.stage==="stamp"&&!q.cursor;
  const chips=colors[q.stage==="stems"?"bud":q.stage];
  return <div className={"gz-choices-row"+(glyph?" gz-letters":"")} role="group" aria-label={tr(tags[q.stage])}>
    {labels.map((s,i)=><button key={i} disabled={!!collected(q,i)} onClick={()=>choose(i)}>
      {chips&&<i style={{background:chips[i]}}/>}{seal&&<Seal i={i}/>}{s}
    </button>)}
  </div>;
}

function NextWalk({api,go,going,pose,goal,tr,near}){
  if(going)return <button className="gz-glass gz-walk" onClick={()=>api.cancelWalk()}>
    <Footprints/>{tr(going.face??going.name)} · {Math.ceil(pose.remaining)} m <CircleX/></button>;
  return <button className="gz-act" onClick={()=>go(goal.id)}>
    {near?<LocateFixed/>:<Footprints/>}{near?tr("看向线索|Face the clue"):tr("去|Find ")+tr(goal.name)}<ChevronRight/>
  </button>;
}

function DirectionRow({q,tr,go,slip,hint}){
  return <div className="gz-choices-row gz-directions" role="group" aria-label={tr("绕灯找花笺|Search the lantern")}>
    {TRAIL.map(s=>{
      const taken=!hunting(q,s.id);
      return <button key={s.id} disabled={taken} aria-pressed={s===slip}
        className={hint&&placeOf(q)===s.id?"gz-pointed":undefined} onClick={()=>go(s.id)}>
        {taken?<Check/>:<Footprints/>}{tr(s.face)}
      </button>;
    })}
  </div>;
}

const reward={pot:"桔香|Citrus",couplet:"春色|Spring",glaze:"花影|Blossom",rub:"福气|Fortune",stamp:"团圆|Reunion"};
const sfx={gate:"slip",hunt:"slip",tea:"tea",pairs:"paper",stamp:"stamp",words:"paper"};
export function Quest({game,zone,pose,api,apply,tr,go,going,commandRef}){
  const q=game.lamp;
  const [hint,showHint]=useState(false),[feedback,say]=useState("");
  const timer=useRef(null);
  const [[w,h],resize]=useState(measure);
  useEffect(()=>{
    const update=()=>resize(measure());
    addEventListener("resize",update);
    return ()=>{removeEventListener("resize",update);clearTimeout(timer.current);};
  },[]);
  const {title,clue,help}=wordsFor(q,tr);
  const garden=gardenAt(q,zone,pose.pos,api.nav);
  const goal=garden?.goal??goalFor(q,zone);
  const near=!going&&(garden?!!garden.slip:nearGoal(q,zone,pose.pos,api.nav));
  const searching=garden?.inside&&!going;
  const facing=near&&Math.abs(turn(pose.yaw,goal.yaw*Math.PI/180))<.82&&Math.abs(pose.pitch)<.61;
  const points=facing?pointSet(q,goal.id).map(p=>project(p,pose,w,h)):[];
  const pinOnly=q.stage==="light"||q.stage==="pairs";
  const spare=pinOnly?22:10;
  const visible=p=>p&&p[0]>=spare&&p[0]<w-spare&&p[1]>spare&&p[1]<h-(pinOnly?spare:52);
  const cropped=points.some(p=>!visible(p));
  const aligned=!pinOnly||!cropped&&distance(goal.pos,pose.pos)<.81&&
    Math.abs(turn(pose.yaw,goal.yaw*Math.PI/180))<.28&&Math.abs(pose.pitch-aimPitch(goal.id))<.18;
  const focus=facing&&aligned;
  const labels=namesFor(q,tr);
  const values=garden?[goal.id]:valuesFor(q);
  const counter=progress(q,tr);
  function flash(msg){
    clearTimeout(timer.current);
    say(msg);
    timer.current=setTimeout(()=>say(""),2050);
  }
  function submit(value,tile){
    const pos=api.pose().pos;
    if(garden?gardenAt(q,zone,pos,api.nav)?.slip?.id!==goal.id:!nearGoal(q,zone,pos,api.nav))return;
    if(!apply({type:"lantern",step:q.stage,site:goal.id,value,tile,deck:q.stage==="glaze"?dealPackets():undefined})){
      if(errors[q.stage]){
        flash((garden?tr(goal.name)+" · ":"")+tr(errors[q.stage]));
        api.sound("paper");
      }
      return;
    }
    showHint(false);
    const earned=reward[q.stage]&&(q.stage!=="stamp"||q.cursor===1)&&(q.stage!=="couplet"||q.cursor===1)&&
      (q.stage!=="rub"||(q.ink|1<<value)===511);
    const match=q.stage==="pairs"&&q.flips.length===1&&q.deck[q.flips[0]]===q.deck[value];
    if(earned)flash(tr("找回灯瓣 · |Petal found · ")+tr(reward[q.stage]));
    else if(match)flash(tr(pairWords[q.deck[value]])+tr(" · 配成一对| · Matched"));
    else if(q.stage==="hunt")flash(tr(goal.name)+tr(" · 收好花笺| · Slip collected"));
    else if(q.stage==="settle"&&q.cursor<2)flash(tr(["年桔就位|Citrus placed","年花就位|Flowers placed"][q.cursor]));
    else if(q.stage==="gate")flash(tr("灯穗上系着桔叔的纸条|A note from Gat on the tassel"));
    else say("");
    if(q.stage!=="rub"||earned)api.sound(earned||q.stage==="light"&&(q.lights^switches[value])===31?"complete":match?"stamp":sfx[q.stage]??"put");
  }
  function choose(i){
    if(!focus||values[i]===undefined||collected(q,i))return;
    submit(values[i],q.stage==="words"?i:undefined);
  }
  useEffect(()=>{
    const single=q.stage==="gate"||q.stage==="hunt";
    commandRef.current=(id,shortcut)=>{
      if(id&&!shortcut&&id!==goal.id&&!(q.stage==="hunt"&&id==="crossing")){
        flash(tr("线索在|Try ")+tr(goal.name)+tr("。暂停任务可单独逛摊。|. Pause the quest to explore."));
        return true;
      }
      if(going)api.cancelWalk();
      else if(searching&&!near)showHint(v=>!v);
      else if(!focus||cropped)go(goal.id);
      else if(single)submit(values[0]);
      else showHint(v=>!v);
      return true;
    };
    const key=e=>{
      if(e.repeat||e.defaultPrevented||editableOrModified(e))return;
      const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if(!n)return;
      const i=Number(n[1])-1;
      if(searching&&TRAIL[i]&&hunting(q,TRAIL[i].id)){
        e.preventDefault();go(TRAIL[i].id);
      }else if(focus&&!garden&&values[i]!==undefined){
        e.preventDefault();choose(i);
      }
    };
    addEventListener("keydown",key);
    return ()=>{commandRef.current=null;removeEventListener("keydown",key);};
  });
  const paused=()=>{
    if(going)api.cancelWalk();
    apply({type:"lantern",action:"pause",step:q.stage});
  };
  function dock(){
    if(searching)return <>
      {focus?<button className="gz-act" onClick={()=>choose(0)}>{tr(tags.hunt)} · {q.cursor}/3<ChevronRight/></button>
        :near?<NextWalk {...{api,going,pose,tr,goal,go,near}}/>
        :<span className="gz-note">{tr("绕哪边？|Which side? ")}{counter}</span>}
      <DirectionRow {...{q,tr,go,hint}} slip={garden.slip}/>
    </>;
    if(!focus)return <NextWalk {...{api,going,pose,tr,goal,go,near}}/>;
    switch(q.stage){
      case "gate":return <button className="gz-act" onClick={()=>choose(0)}>
        <span aria-hidden="true"><LampMark q={q} tr={tr}/></span>{tr(tags[q.stage])}<ChevronRight/></button>;
      case "pour":return <Tea tr={tr} game={game} api={api} infusion={caseOf(q).tea} letters={lines[caseOf(q).couplet].slice(0,2)} finish={({fill})=>submit(fill)}/>;
      case "rub":return <span className="gz-note">{tr("滑动拓福|Rub to reveal")} · {counter}</span>;
      case "pairs":return <span className="gz-note">{q.flips.length===2?tr("记住这两张，再翻一封|Remember these. Turn another.") :counter}</span>;
      case "light":return <span className="gz-note">{counter}
        <button onClick={()=>submit("reset")} aria-label={tr("灯瓣复位|Reset petals")}><RotateCcw/></button></span>;
      default:return <>
        {counter&&<span className="gz-note">{counter}</span>}
        <ChoiceRow {...{q,tr,labels,choose}}/>
      </>;
    }
  }
  const reading=near&&(q.stage==="couplet"?" gz-verse":q.stage==="pairs"?" gz-match":"");
  return <>
    {focus&&<Targets tr={tr} q={q} points={points.map(p=>visible(p)?p:null)} labels={labels} choose={choose}/>}
    {q.stage==="words"&&!near&&!going&&feedback===tr("找回灯瓣 · |Petal found · ")+tr(reward.rub)&&<div className="gz-print-game gz-revealed" aria-hidden="true">
      <div className="gz-rub"><span>福</span><strong>{wishes[caseOf(q).words]}</strong></div>
    </div>}
    {focus&&q.stage==="rub"&&<div className="gz-print-game"><Rubbing tr={tr} api={api} ink={q.ink} brush={submit}/></div>}
    <div className={"gz-story"+(reading||"")}>
      <div className="gz-heading">
        <LampMark q={q} tr={tr}/><strong>{title}</strong>
        <button aria-pressed={hint} aria-label={tr("线索提示|Hint")} onClick={()=>{say("");showHint(!hint);}}><Lightbulb/>{tr(hint?"线索|Clue":"提示|Hint")}</button>
        <button onClick={paused} aria-label={tr("暂停任务，自由逛街|Pause quest to explore")} title={tr("暂停任务，自由逛街|Explore freely")}><Pause/></button>
      </div>
      <div className="gz-riddle">
        <Evidence q={q} tr={tr}/>
        {feedback&&near?<p className="gz-reply" role="status">{feedback}</p>
          :<p aria-live="polite">{hint?help:clue}</p>}
      </div>
      {feedback&&!near&&<div className="gz-whisper" role="status">{feedback}</div>}
    </div>
    <div className={"gz-task-dock"+(focus||searching?" gz-do-"+q.stage:"")}>
      {dock()}
    </div>
  </>;
}

export function QuestLog({game,apply,go,tr,visiting}){
  const q=game.lamp,done=q.stage==="lit";
  const follow=()=>{
    if(done||q.paused)apply({type:"lantern",step:q.stage,action:done?"again":"pause"});
    go(done?"westgate":guideTo(q));
  };
  const slips=slipRecord(q,tr);
  return <div className="gz-log">
    <LampMark q={q} tr={tr}/>
    <div><strong>{tr("阿嫲的木棉灯|Grandma’s lantern")}</strong>
      <div className="gz-riddle"><Evidence q={q} tr={tr}/><p>{wordsFor(q,tr).clue}</p></div>
      {slips&&<p>{tr("收好的花笺 · |Slips · ")}{slips}</p>}</div>
    {!visiting&&<button onClick={follow}>{tr(done?"再解一回|Play again":q.paused?"继续任务|Resume quest":"跟随线索|Follow clue")}<Footprints/></button>}
  </div>;
}
