"use client";
import { useState } from "react";
import { Check, Gift, ScrollText } from "lucide-react";
import { Workshop,CanvasArt,Next,Undo } from "./workbench.jsx";
import { households,wishes,ingredients } from "./festival.mjs";
import { dishes,dish,groupPicture } from "./art.mjs";
import { homes } from "./plan.mjs";
import { Calligraphy } from "./calligraphy.jsx";

const diners=[
  ["姥姥|Grandma","给我留碗热乎乎的饺子。|A bowl of hot dumplings, please.",2],
  ["舅舅|Uncle","就爱这口冲鼻子的芥末。|I love sharp mustard.",1],
  ["小燕儿|Yan","脆生生的，带点山楂的酸甜。|Something crunchy with sweet and sour haw.",3],
  ["小姨|Auntie","我想吃那道年年有余。|The fish means plenty for the new year.",0]
];

export function Dinner({t,book,win,cue}) {
  const [seats,seat]=useState([]),[hint,tell]=useState("");
  const guest=diners[seats.length],full=seats.length===4;
  function serve(i) {
    if(guest[2]!==i){tell("先听听想吃什么，再换一道试试。|Listen to the request, then try another dish.");return;}
    seat([...seats,i]);tell("");cue("chop");
  }
  return <Workshop art={full?<CanvasArt label={t("团圆小像|Family portrait")} draw={c=>groupPicture(c,{dishes:seats})}/>:
    <div className="bj-table">{diners.map(([name],i)=>
      <div className={i===seats.length?"bj-guest current":"bj-guest"} key={name}>
        {i<seats.length?<CanvasArt label={t(dishes[seats[i]])} draw={c=>dish(c,seats[i])}/>:
          <i>{i===seats.length?"筷":"席"}</i>}<span>{t(name)}</span>
      </div>)}</div>}
    hint={t(full?"开饭喽！都往里挤一挤，留张全家福。|Dinner is served! Gather round for a portrait.":guest[0])}
    foot={full?<Next done onClick={()=>win({dishes:seats})}>{t("把小像收进手账|Keep portrait")}</Next>:
      <Undo t={t} disabled={!seats.length} onClick={()=>{seat(seats.slice(0,-1));tell("");}}/>}>
    {!full && <><p className="bj-line">{t(guest[1])}</p>
      <div className="bj-dishes">{dishes.map((name,i)=><button key={name} disabled={seats.includes(i)} onClick={()=>serve(i)}>
        <CanvasArt draw={c=>dish(c,i)} label=""/>{t(name)}</button>)}</div>
      {hint && <small role="status">{t(hint)}</small>}</>}
    <small>{book.home?t("你包的饺子 · |Your dumplings · ")+t(ingredients[book.home.stuffing]):t("今晚吃姥姥包的，也可以去西厢亲手包。|Grandma made dumplings. You can make your own in the west wing.")}</small>
  </Workshop>;
}

const marks=["燕","梅","鱼","梅","燕","鱼"];
const clues={梅:"梅花|Plum",鱼:"锦鲤|Carp",燕:"燕子|Swallow"};
export function Stones({t,win,cue}) {
  const [open,turn]=useState([]),[pairs,keep]=useState([]);
  function reveal(i){
    const first=open.length===1?open[0]:null;
    if(first!==null && marks[first]===marks[i]){
      keep([...pairs,marks[i]]);turn([]);cue("bell");
    } else {turn(first===null?[i]:[first,i]);cue("click");}
  }
  const done=pairs.length===3;
  return <Workshop art={<div className="bj-stones">{marks.map((m,i)=>{
    const known=pairs.includes(m),shown=known||open.includes(i);
    return <button key={i} aria-label={t("门墩 |Stone ")+(i+1)+(shown?" "+t(clues[m]):"")}
      className={known?"matched":shown?"face":""} onClick={()=>reveal(i)} disabled={shown && open.length!==2 || known}>
      <span>{shown?m:"囍"}</span>{known && <Check/>}
    </button>;
  })}</div>} hint={t(done?"梅、鱼、燕，三家都记住了。|Plum, carp and swallow. Now you know the three homes.":"翻开门墩，找齐三对相同的花样。|Turn over the stones and match three pairs.")}
    foot={done?<Next done onClick={()=>win({done:true})}>{t("收下窗花花边|Keep the paper border")}</Next>:
      <button className="bj-sub" onClick={()=>turn([])}>{t("扣回来|Turn back")}</button>}>
    <div className="bj-housekey">{homes.map(h=><div key={h.id}><b>{h.mark}</b>
      {pairs.includes(h.mark)?t(h.name):"…"} </div>)}</div>
    {open.length===2 && <small role="status">{t("这一对不一样。记住它们的位置，再翻一块。|Not a pair. Remember their positions and try another.")}</small>}
  </Workshop>;
}

export function Door({lines=[],mark="",knock,tone=0}) {
  return <div className={"bj-door"+(tone?" bj-inked":"")}>
    <div className="bj-lintel">{lines[2]||mark+"院"}</div>
    <div className="bj-doors">{knock?<button className="bj-knock" onClick={knock} aria-label={mark+"院"}>叩</button>:<span>福</span>}</div>
    <div className="bj-scroll bj-left">{lines[1]}</div>
    <div className="bj-scroll bj-right">{lines[0]}</div>
  </div>;
}
export function Visit({id,t,book,cue,win}) {
  const index=households.indexOf(id),home=homes[index],wish=wishes[index];
  const [stage,set]=useState(0),[hint,tell]=useState(""),[gift,send]=useState(0),[lines,hang]=useState([]);
  const [tone,setTone]=useState(book[id]?.tone||0);
  function knock(){cue("knock");set(1);}
  function select(i){
    if(i!==index){tell("这副联和别家的心愿更合衬。|That one fits another neighbour better.");return;}
    tell("");set("write");cue("click");
  }
  function stick(i){
    if(i!==lines.length){tell("面对院门，上联在右，下联在左，最后贴横批。|Face the door. Right strip first, then left, then the top.");return;}
    tell("");hang([...lines,wish[i+1]]);cue("snip");
    if(i===2)set(3);
  }
  const giftLabels=["道声过年好|A greeting","送热饺子|Dumplings","送糖葫芦|Tanghulu"];
  const message=["敲门|Knock","听心愿，挑横批。|Match a headline to the wish.","把春联贴到门框上。|Put up the couplet.","再捎句吉祥话。|Give a greeting."];
  if(stage==="write")return <Calligraphy {...{t,tone,setTone,cue}} words={wish[3]} complete={()=>set(2)}/>;
  return <Workshop art={<Door mark={home.mark} tone={tone} lines={lines} knock={stage===0?knock:null}/>}
    hint={t(home.name)+" · "+t(message[stage])} foot={stage===0?<Next onClick={knock}>{t("叩门拜年|Knock on the door")}</Next>:
      stage===3?<Next done onClick={()=>win({couplet:index,gift,tone})}>{t("过年好呀！|Happy New Year!")}</Next>:null}>
    {stage===0 && <p className="bj-line">{t("摸摸兜里的福笺，叩两声门环。|Check your red paper and tap the knocker.")}</p>}
    {stage===1 && <><p className="bj-line">“{t(wish[0])}”</p><div className="bj-stack">{wishes.map((w,i)=>
      <button key={w[3]} onClick={()=>select(i)}><ScrollText/>{w[3]}{t(["| · Good health","| · Abundance","| · Reunion"][i])}</button>)}</div></>}
    {stage===2 && <div className="bj-stack">{[1,0,2].map(i=>
      <button key={i} onClick={()=>stick(i)} disabled={lines.includes(wish[i+1])}>{wish[i+1]} · {t(["右联|Right","左联|Left","横批|Top"][i])}</button>)}</div>}
    {stage===3 && <>
      <div className="bj-stack">{giftLabels.map((s,i)=><button key={s} aria-pressed={i===gift} disabled={i===1&&!book.home||i===2&&!book.sweet}
        onClick={()=>send(i)}><Gift/>{t(s)}</button>)}</div>
      <small>{t("心意到了就好。带上手作年货，还能听到街坊的新答话。|A greeting is enough. Homemade treats bring a different reply.")}</small></>}
    {hint && <small role="status">{t(hint)}</small>}
  </Workshop>;
}
