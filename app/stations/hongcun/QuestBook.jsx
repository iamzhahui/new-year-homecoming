import {useState} from "react";
import {ArrowRight,Check,ChevronRight,Eye,Fish,Footprints,Hand,Lock,MapPin,NotebookPen,Orbit,PersonStanding,Stamp,Stars,Utensils,Waves,X} from "lucide-react";
import {cover} from "./Opening";
import {byId} from "./village.mjs";
import {destination,levels} from "./quests.mjs";

const icons=[Fish,Stamp,Utensils,Waves,Orbit,Stars];
const scales={
  wood:["梅花鳞|Blossom scale","#a4281c"],
  bells:["铜铃鳞|Chime scale","#81401a"],
  sluice:["水纹鳞|Water scale","#0c6163"],
};
function Scale({id,t}){
  const [name,color]=scales[id];
  return <svg className="hc-medal" role="img" aria-label={t(name)} viewBox="0 0 40 40">
    <circle cx="20" cy="20" r="19" fill={color} stroke="#ffcd74" strokeWidth="2"/>
    <circle cx="20" cy="20" r="16" fill="none" stroke="#ffe7a5" strokeWidth="1"/>
    {id==="wood"?<g fill="#ffdc8c">
      {Array.from({length:5},(_,i)=><ellipse key={i} cx="20" cy="13" rx="4.6" ry="6" transform={"rotate("+i*72+" 20 20)"}/>)}
      <circle cx="20" cy="20" r="3.7" stroke={color} strokeWidth="3"/>
    </g>:id==="bells"?<g fill="#ffdc8c">
      <path d="M9 26q3-3 3-9c0-11 16-11 16 0q0 6 3 9Z"/>
      <circle cx="20" cy="10" r="3.5"/><circle cx="20" cy="28" r="2.5"/>
    </g>:<path d="M9 15q3-4 11 0t11 0M9 21q3-4 11 0t11 0M9 27q3-4 11 0t11 0"
      fill="none" stroke="#ffdc8c" strokeWidth="2.3" strokeLinecap="round"/>}
  </svg>;
}
const chapterName=i=>i===0?"主线|Story":i===5?"尾声|Finale":"支线|Errand";
const fraction=q=>q.next?(q.xp-q.floor)/(q.next[0]-q.floor):1;
export function QuestTrail({t,quest,book,guided,first,switchView,status,board,guide,compact}){
  const target=destination(quest.goal,book);
  const inChannel=status.tracking?.startsWith("water-");
  const walking=inChannel||status.tracking?.startsWith("quest:");
  const active=guided&&target&&!compact;
  const close=active&&status.near===target.place;
  const action=active&&(inChannel?"逆水中|Upstream":walking?"带路中|Following":close?"动手|Play":"带路|Go");
  return <div className={"hc-tracker"+(compact?" hc-mini":"")}>
    <div className="hc-task">
      <button className="hc-level" aria-label={t("任务簿|Quests")} onClick={board} aria-keyshortcuts="Q">
        <NotebookPen/><span>{t("任务|Quests")} <b>Lv.{quest.level}</b></span><i style={{"--earned":fraction(quest)}}/>
      </button>
      {active&&<button className="hc-next" onClick={()=>guide(quest.goal)} disabled={walking}>
        <span><small>{t(quest.current.name)}　{quest.goal.index+1}/{quest.current.steps.length}</small>
          {t(inChannel?"逆水找月沼|Follow the stream":byId[target.place].name)}</span>
        <strong>{close?<Hand/>:<Footprints/>}{t(action)}</strong>
      </button>}
    </div>
    <button className="hc-pov" onClick={switchView} aria-pressed={first} aria-keyshortcuts="V"
      aria-label={t(first?"切换到第三人称|Switch to third person":"切换到第一人称|Switch to first person")}>
      {first?<Eye/>:<PersonStanding/>}<span>{t(first?"第一视角|First person":"第三视角|Third person")}</span>
    </button>
  </div>;
}

export function QuestBook({t,quest,book,guide,close,track,guided}){
  const [active,select]=useState(quest.current?.id||"main");
  const [picked,setStep]=useState(null);
  const {paths,level,next,title,xp}=quest;
  const index=paths.findIndex(p=>p.id===active),path=paths[index];
  const current=picked===null?path.goal||path.steps.at(-1):path.steps[picked];
  const target=destination(current,book),prereq=target.helper;
  const locked=path.locked||(!current.done&&current!==path.goal);
  const location=byId[target.place];
  const goal=path.goal;
  const Symbol=icons[index];
  return <section className="hc-quests" style={{"--art":"url("+cover+")"}} aria-label={t("宏村任务簿|Hongcun quests")}>
    <div className="hc-quest-ledger">
      <header>
        <h2>{t("任务簿|Quests")}</h2>
        <div className="hc-rank">
          <div><strong>Lv.{level}　{t(title)}</strong>　<span>{xp}{next?" / "+next[0]:""} XP</span></div>
          <i style={{"--earned":fraction(quest)}}/>
          <small>{next?t("下一级解锁|Next unlock")+" · "+t(next[2]):t("最高等级 · 萤火相随|Highest rank · Fireflies follow you")}</small>
        </div>
        <button className="hc-x" aria-label={t("回到村里|Back to village")} onClick={close}><X/></button>
      </header>
      <div className="hc-chapters">
        <nav aria-label={t("选择故事|Choose a story")}>
          {paths.map((p,i)=>{
            const Icon=icons[i];
            return <button key={p.id} aria-pressed={p.id===active} onClick={e=>{
              select(p.id);setStep(null);e.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"});
            }}><Icon/><span><small>{t(chapterName(i))}　{p.locked?<Lock/>:!p.goal?<Check/>:p.count+"/"+p.steps.length}</small>
              <b>{t(p.name)}</b></span>
              {p.id===quest.current?.id&&guided?<i/>:<ChevronRight/>}</button>;
          })}
        </nav>
        <article>
          <div className="hc-ribbon"><Symbol/><span>{t(path.name)}</span><small>
            {path.steps.filter(s=>s.done).reduce((a,s)=>a+s.xp,0)} / {path.steps.reduce((a,s)=>a+s.xp,0)} XP</small></div>
          <div className="hc-route">{path.steps.map((s,i)=><button key={s.id}
            aria-label={(i+1)+" · "+t(s.name)} disabled={!s.done&&s!==goal} aria-pressed={s===current}
            onClick={()=>setStep(i)}><span>{s.done?scales[s.id]?<Scale id={s.id} t={t}/>:<Check/>:s!==goal||path.locked?<Lock/>:i+1}</span>
          </button>)}</div>
          <h3>{t(current.name)}<small>{current.done?t(scales[current.id]?.[0]||"已完成|Done"):"+"+current.xp+" XP"}</small></h3>
          <p>{t(locked?"月沼的鱼灯醒来，南湖的星路才会亮。完成「鱼灯寻月」六段主线即可赴约。|Finish all six lantern chapters to light the way across South Lake.":current.hint)}</p>
          {prereq&&<p className="hc-first">{t("先完成|First")} · {t(target.name)}</p>}
          <div className="hc-quest-foot">
            <span><MapPin/>{t(location.name)}　·　{t(location.host)}</span>
            <div>
              {locked?<button className="hc-primary" onClick={()=>{select("main");setStep(null);}}>{t("查看主线|Main story")}<ArrowRight/></button>:<>
                <button className="hc-primary" onClick={()=>guide(current)}><Footprints/>{t(current.done?"重温这一段|Replay":prereq?"去准备|Prepare first":"跟着线索走|Follow clue")}</button>
                <button onClick={()=>guide(current,true)}>{t("直接到现场|Go straight there")}</button>
              </>}
            </div>
          </div>
        </article>
      </div>
      <footer><div>{levels.slice(1).map(([ , ,item],i)=><span key={item} className={level>i+1?"earned":""}>
        {level>i+1?<Check/>:<Lock/>} {t(item)}</span>)}</div>
        <button onClick={()=>track(path.locked?null:path.goal)}>{t(goal&&!path.locked&&(!guided||quest.current?.id!==path.id)?
          "跟踪这条线索|Track clue":guided?"收起指引|Hide trail":"自由漫游|Explore")}</button>
      </footer>
    </div>
  </section>;
}
export function Experience({t,gain}){
  const {amount,level,up,found}=gain;
  const [,name,reward]=levels[level-1];
  return <div className="hc-xp" role="status">{scales[found]?<Scale id={found} t={t}/>:<Stars/>}
    <strong>+{amount} XP</strong>
    <span>{up?"Lv."+level+" "+t(name):t(scales[found]?.[0]||"线索已记录|Clue recorded")}
    {up&&<small>{t("解锁|Unlocked")} · {t(reward)}</small>}</span>
  </div>;
}
