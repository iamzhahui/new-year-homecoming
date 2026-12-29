import { editableOrModified } from "../../station-ui/travel-controls.mjs";
import {useEffect,useLayoutEffect,useState} from "react";
import {ArrowRight,Camera,Check,Lightbulb,ListChecks,RotateCcw,Undo2,Volume2,X} from "lucide-react";
import {postcard,savePhoto,vantage} from "./postcards.mjs";
import {byId} from "./village.mjs";
import {hamper,couplets} from "./pigments.mjs";
import {court,choose,freshField,nextPour,spots,sizes,symbols,chimes,undoPour} from "./encounters.mjs";

const pillars=["左门柱|Left jamb","门楣|Lintel","右门柱|Right jamb"];
const wishes=[
  "米香甜糯，讨个年年高。|Sticky rice for a year of growth.",
  "剥开金皮，大吉大利。|An easy-peel fruit for luck.",
  "彩纸一拧，甜甜蜜蜜。|Twists of paper hide a sweet wish.",
  "炭炉烤得酥，一口掉芝麻。|Baked in embers, sprinkled with sesame.",
  "山里晒得干，竹节步步高。|From a bamboo grove, dried in the sun.",
];
const result={
  serve:"三样年货，一桌团圆|The New Year table is set",
  post:"红联迎春，开门见喜|Your door is ready to welcome spring",
  drum:"三声齐了，灯队就要出发了|Three beats. The procession is ready.",
  letter:"「梅开三朵，金鳞藏木」|“Three blossoms hide a scale”",
  bells:"铜铃鳞 · 铃舌刻着「八斗水，两家分」|Chime scale · Eight measures for two homes",
  sluice:"水纹鳞 · 三片金鳞集齐了|Water scale · You found all three!",
  moon:"鱼灯醒了，月沼有了第二轮月亮|The fish wakes. A second moon shines in the pond.",
  stars:"星光入水，年年有余|May every year bring abundance",
};
function instruction(s,t){
  if(s.done)return t(result[s.id]);
  if(s.id==="post"){
    const text=couplets[s.content][s.step];
    return t(s.wrong?["面向门，先找右手边的门柱。|Start at the right post.","下联挂在左边。|Hang the second line on the left."][s.step]:
      ["上联贴在哪边？|Where does the first line go?","再贴下联|Now the second line","最后贴上横批|Finish with the heading"][s.step])+"　「"+text+"」";
  }
  if(s.id==="serve"){
    const kind=s.content[s.order[s.step]];
    return s.wrong?t("桂婶说的是|Aunt Gui means ")+t(hamper[kind][0]):t(wishes[kind]);
  }
  if(s.id==="drum")return t(s.wrong?"刚才回声在另一边，再听一遍。|Listen again, it was the other side.":s.demo?
    "听鼓声，看哪边的灯穗在摇。|Listen and watch which tassel swings.":"轻敲灯穗摇动那一边的鼓。|Strike the drum below the moving tassel.");
  if(s.id==="letter")return t(s.wrong?"这只船上没有信，再看一眼船头的印。|No letter here. Check the seals on the bows.":
    "阿竹的信藏在五瓣红梅下，点船捞信。|Tap the boat with a five-petal plum seal to lift it.");
  if(s.id==="bells")return t(s.demo?"看哪只铃亮了，记住四声铃响。|Watch the chimes. Remember four sounds.":s.wrong?
    "回声散了，从第一声开始。|Start again from the first chime.":"按刚才的顺序，轻叩四次铜铃。|Tap the chimes in the order you heard.");
  if(s.id==="sluice"){
    if(s.hint){
      const [i,j]=nextPour(s.volumes);
      return t("下一步，|Next, ")+sizes[i]+t(" 斗桶倒进 | into ")+sizes[j]+t(" 斗桶| bucket");
    }
    return t(s.wrong?"空桶倒不出水，满桶接不住水。|You need water in the first bucket and space in the next.":s.selected<0?
      "分成两份四斗。点一桶水，再点接水的桶。|Make two equal shares of four. Tap a source, then a receiver.":
      "点接水的桶，倒到满或空为止。|Tap a receiver. Water pours until empty or full.");
  }
  if(s.id==="moon")return t(s.step===3?"最后一笔，点亮鱼的眼睛。|Touch the eye to wake your fish.":s.wrong?
    "先寻梅，再听铃，最后才是分水。|First the blossom, then the chime, then water.":
    "按找回的先后，点三片金鳞嵌入灯身。|Tap the scales in the order you found them.");
  return t(s.wrong?"跟着最亮的星，接着画。|Follow the brightest star.":"从鱼嘴出发，点按或划过亮星。|Start at the nose. Tap or slide through the bright stars.");
}

export function CloseUp({task,t,api,sound,finish,exit,quest,guide,board,quiet,temporary,book,album,setup}){
  const {id}=task;
  const arranging=!!court[id];
  const [s,set]=useState(()=>({...freshField(id),content:id==="post"?book.couplet:id==="serve"?book.market:null}));
  const [placing,report]=useState(null);
  async function place(){
    report("pending");
    try{report(await setup(id==="post"?"couplet":"basket")?"saved":"retry");}
    catch{report("retry");}
  }
  const {demo,tune}=s;
  const beat=id==="drum"?s.step:null;
  const [print,keep]=useState(null),[canShoot,allowPhoto]=useState(false);
  const ending=id==="stars"||id==="moon";
  async function capture(){
    if(!canShoot||print==="busy")return;
    keep("busy");
    try{
      const place=id==="moon"?"awaken":"stars";
      const card=await postcard(api.current.capture(false),place,4,t(vantage[place])+" · "+t("黄山宏村|Hongcun"),book.ox===4);
      sound("camera");
      card.sky=3;
      try{await savePhoto(card,temporary);keep("saved");}catch{keep(card);}
    }catch{keep("failed");}
  }
  useLayoutEffect(()=>{
    api.current?.focus(ending&&s.done?{...s,onReady:()=>allowPhoto(true)}:s);
  },[s,api,ending]);
  useEffect(()=>{
    if(!demo)return;
    if(beat!==null){
      const k=tune[beat];
      const cue=setTimeout(()=>{
        sound("listen",k?.92:-.92);
        set(q=>({...q,echo:k,pulse:q.pulse+1}));
      },390);
      const end=setTimeout(()=>set(q=>({...q,demo:false,wrong:false})),1610);
      return ()=>{clearTimeout(cue);clearTimeout(end);};
    }
    const play=tune.map((v,i)=>setTimeout(()=>{
      sound("bell",(v-1)*.65);
      set(q=>({...q,echo:v,step:i+1,pulse:q.pulse+1}));
    },480+i*760));
    play.push(setTimeout(()=>set(q=>({...q,demo:false,step:0,echo:-1,hit:-1})),480+tune.length*760));
    return ()=>play.forEach(clearTimeout);
  },[demo,tune,beat,sound]);

  function press(i){
    const next=choose(s,i);
    if(next===s)return;
    set(next);
    if(id==="drum")sound("stepDrum");
    else if(id==="bells")sound("bell",(i-1)*.65);
    else sound(next.pour?"pour":next.wrong?"tap":id==="letter"?"paper":id==="moon"?"knot":"cup");
    if(next.done){
      if(arranging)place();
      else{finish(task);sound("seal");}
    }
  }
  useEffect(()=>{
    const keyboard=e=>{
      if(e.repeat||e.defaultPrevented||editableOrModified(e))return;
      if(e.key==="Escape")exit();
      if(/^[1-9]$/.test(e.key))press(Number(e.key)-1);
    };
    window.addEventListener("keydown",keyboard);
    return ()=>window.removeEventListener("keydown",keyboard);
  });
  const next=quest.goal;
  const target=id==="sluice"&&s.hint?nextPour(s.volumes):null;
  const label=i=>{
    if(id==="post")return t(pillars[i]);
    if(id==="serve")return t(hamper[s.content[i]][0]);
    if(id==="drum")return t(i===0?"左鼓|Left drum":"右鼓|Right drum");
    if(id==="letter")return t(symbols[s.order[i]])+t("纸船| boat");
    if(id==="bells")return t(chimes[i])+t("铃| bell");
    if(id==="sluice")return sizes[i]+t(" 斗桶| bucket");
    if(id==="moon")return i===3?t("鱼灯点睛|Paint the eye"):t(symbols[s.order[i]])+t("鳞| scale");
    return t("星光 |Star ")+(i+1);
  };
  const n=id==="stars"?spots.stars.length:3;
  const note=id==="post"?"贴联|Post":id==="serve"?"摆盘|Serve":id==="drum"?"听鼓|Echo":id==="moon"?"点睛|Awaken":id==="stars"?"连星|Trace":id==="letter"?"捞信|Letter":id==="bells"?"叩铃|Chime":"分水|Pour";
  return <section className={"hc-field hc-field-"+id+(s.done?" is-done":"")} aria-label={t(task.name)}
    onPointerMove={id==="stars"?e=>{
      if(!e.buttons)return;
      const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-star]");
      if(hit)press(Number(hit.dataset.star));
    }:undefined}>
    <header>
      <div><small>{t(byId[task.place].name)}　/　{t(note)}　{!task.done&&"+"+task.xp+" XP"}</small><h2>{t(task.name)}</h2></div>
      <button onClick={exit} aria-label={t("回到村里|Back to village")}><X/></button>
    </header>
    <div className="hc-field-goal" role="status">
      <strong>{placing==="retry"?t("还没放好，请回院心再试。|Step into the courtyard and try again."):
        placing==="pending"?t("正在布置…|Setting up…"):instruction(s,t)}</strong>
      {!s.done&&id==="bells"&&<div className="hc-echo">
        {tune.map((k,i)=><span key={i} className={i<s.step?(demo&&s.step-1===i?"playing":"heard"):""}>
          {s.hint||i<s.step?t(chimes[k]):i+1}</span>)}
      </div>}
      {!s.done&&id==="sluice"&&<span>{t("目标|Goal")}　4　/　4　/　0</span>}
      {!s.done&&(arranging||id==="moon"||id==="stars"||id==="drum")&&<span>{Math.min(s.step,n)} / {n}</span>}
    </div>
    {!s.done&&spots[id].map(([x,y],i)=>{
      const k=s.order[i];
      if(id==="moon"&&(i===3?s.step!==3:s.step>=3||k<s.step))return null;
      if(arranging&&s.order.slice(0,s.step).includes(i))return null;
      const highlight=arranging?s.hint&&i===s.order[s.step]:id==="drum"?s.hint&&s.echo===i:id==="moon"?(s.hint&&k===s.step)||i===3:id==="letter"?s.hint&&k===0:
        id==="stars"?i===s.step:id==="bells"?i===s.echo||s.hint&&s.tune[s.step]===i:
        s.selected===i||target?.includes(i);
      return <button key={i} className={"hc-target"+(highlight?" lit":"")+(i===3&&id==="moon"?" hc-eye-dot":"")}
        disabled={demo||id==="stars"&&i<s.step} aria-label={label(i)} style={{"--x":x,"--y":y}}
        aria-pressed={id==="sluice"?s.selected===i:undefined}
        onClick={()=>press(i)} data-star={id==="stars"?i:undefined}
        onPointerDown={id==="stars"?()=>press(i):undefined}>
        {arranging?<b>{label(i)}</b>:id==="sluice"?<b>{s.volumes[i]} / {sizes[i]}</b>:id==="bells"?<b>{t(chimes[i])}</b>:id==="drum"?<b>{label(i)}</b>:
          id==="letter"&&s.wrong&&s.hit===i?<b>{t("空船|Empty")}</b>:null}
      </button>;
    })}
    <footer>
      {placing==="pending"?null:placing==="retry"?<button onClick={place}><RotateCcw/>{t("重新布置|Try again")}</button>:s.done?<>
        <div className="hc-field-after">
          <p>{t(arranging?id==="post"?"这一副春联会一直挂在民宿门口。|Your calligraphy will greet you at the inn.":"你的年货摆在茶桌上了，进屋就能看见。|Your treats await on the tea table.":id==="stars"?"阿竹把头灯交给了你。往后每逢新春，愿你记得南湖这夜的星光。|A-Zhu gives you the lead lantern. May each new year bring back these stars over South Lake.":
            id==="moon"&&next?.id!=="stars"?"金鳞归位，灯火照亮月沼。你已接过阿竹的领头灯。|You carry the lead lantern. Its light now shines on Moon Pond.":next?.hint||"任务已完成，带着灯火回村吧。|All done. Carry your light back into the village.")}</p>
          <div>
            <button onClick={board}><ListChecks/>{t("任务簿|Quests")}</button>
            {ending&&(print==="saved"?<button onClick={album}><Check/>{t("已入册 · 查看|View in album")}</button>:
              print?.url?<a href={print.url} download={"hongcun-"+id+".jpg"}>{t("下载留影|Download")}</a>:
              <button disabled={!canShoot||print==="busy"} onClick={capture}><Camera/>{t(!canShoot?"等灯入画|Framing…":print==="busy"?"留影中|Saving":print==="failed"?"重拍|Retry":"留影入册|Save photo")}</button>)}
            {next&&!arranging&&(!ending||id==="moon"&&next.id==="stars")?<button className="hc-red" onClick={()=>guide(next)}>{t("去|To ")}{t(byId[next.place].name)}<ArrowRight/></button>:
              <button className="hc-red" onClick={exit}><Check/>{t(arranging?"回到小院|Courtyard":"回村赏灯|Explore")}</button>}
          </div>
        </div>
      </>:<>
        {(id==="bells"||id==="drum")&&<button disabled={demo} onClick={()=>set({...s,hint:false,wrong:false,demo:true,step:beat??0,echo:-1,hit:-1})}>
          {quiet?<RotateCcw/>:<Volume2/>}{t(quiet?"再看一次|Replay":"再听一次|Listen again")}</button>}
        {id==="sluice"&&<>
          <button disabled={!s.moves.length} onClick={()=>set(undoPour(s))}><Undo2/>{t("撤回|Undo")}</button>
          <button disabled={!s.step} onClick={()=>set(freshField(id))}><RotateCcw/>{t("重来|Reset")}</button>
        </>}
        {id!=="stars"&&<button aria-pressed={s.hint} disabled={demo} onClick={()=>set({...s,wrong:false,hint:!s.hint,selected:-1})}>
          <Lightbulb/>{t(s.hint?"收起提示|Hide hint":id==="bells"?"看顺序|Show order":"提示|Hint")}</button>}
      </>}
    </footer>
  </section>;
}
