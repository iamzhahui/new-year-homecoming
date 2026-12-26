import { useEffect, useRef, useState } from "react";
import { Camera, Check, Download, Flower2, Home as House, Images, MapPinned, Send, Stamp, TreeDeciduous, X } from "lucide-react";
import { QuestLog } from "./quest";
import { active } from "./lamp.mjs";
import { Line, Choices } from "./crafts";
import { Blossom, locations } from "./map";
import { arrange,itemName,nextStop,options,stamps } from "./story.mjs";
import { frames,photoCamera,photoSpot,roomCamera,renderPostcard } from "./album.mjs";

const houseSpots={left:"左窗|Left",table:"茶案|Table",window:"右窗|Right",paper:"正墙|Wall",whole:"全屋|Room"};
function displayName(key,item,tr) {
  return (key==="guest"?tr("赠礼 · |Gift · "):key==="shared"?tr("合扎 · |Joint · "):key==="sharedPaper"?tr("合写 · |Joint · "):"")+itemName(item,tr);
}
const presentIcon=item=>item?.kind==="tree"?TreeDeciduous:item?.kind==="paper"?Stamp:Flower2;

export function GuestRoom({tr,visit,open,dismiss}){
  return <div className="gz-controls">
    <Line name={tr("阿嫲|Grandma")}>{tr("欢迎来串门。这里是同伴布置的客厅，一起影张相啦！|Welcome to your companion’s room. Take a picture together!")}</Line>
    <button className="gz-solid" onClick={()=>open("photo")}><Camera/>{tr("在同伴家留影|Take a photo here")}</button>
    <button onClick={dismiss}>{tr("在屋里走走|Look around")}</button>
    <button onClick={()=>visit(false)}><House/>{tr("回自己的客厅|Return to my room")}</button>
  </div>;
}

export function Home({api,game,finish,go,tr,clock,team,visit}) {
  const [draft,set]=useState(game.home),[slot,choose]=useState("whole"),[light,replay]=useState(null);
  const canvas=useRef(null);
  const [glassView,zoom]=useState(false);
  const assets=["tree","flowers","guest","shared","paper","sharedPaper"].filter(key=>game[key]);
  const finished=game.seals.length===stamps.length;
  const owned=assets.length>0||game.seals.includes("print")||finished;
  useEffect(()=>{
    const picture=api.roomShot(roomCamera(glassView?"glass":slot),draft,game,light),c=canvas.current,ctx=c.getContext("2d");
    c.width=900;c.height=500;
    ctx.drawImage(picture,0,0,c.width,c.height);
  },[api,game,light,slot,draft,glassView]);
  function lookAt(id){zoom(false);choose(id);}
  function put(item){
    const dest=item.kind==="paper"?"paper":slot==="paper"||slot==="whole"?"window":slot;
    set(arrange(draft,item,dest));lookAt(dest);
    api.sound?.("put");
  }
  const any=Object.values(draft).some(Boolean);
  return <div className="gz-house">
    <div className="gz-room-view">
      <canvas ref={canvas} aria-label={tr("客厅实际布置预览|Room preview")}/>
      <div className="gz-room-light">
        <button aria-pressed={light===null} onClick={()=>replay(null)}>{clock.clock}</button>
        {[1,3].map((v,i)=><button key={v} aria-pressed={light===v} onClick={()=>replay(v)}>{tr(i?"夜景|Night":"日景|Day")}</button>)}
      </div>
    </div>
    <div className="gz-controls">
      <Line name={tr("阿嫲|Grandma")}>{owned?tr("睇下摆边度好？先选位置，再选年礼。|Select a place, then a gift."):
        tr("去花街拣份年礼，回来帮我布置一下，好唔好？|Bring back a gift to decorate our room.")}</Line>
      {team?.room?.house&&!team.lost&&<button onClick={()=>visit(true)}>{tr("去同伴家串门|Visit their room")}</button>}
      {owned?<><div className="gz-choices gz-places">{Object.entries(houseSpots).map(([k,v])=>
        <button key={k} aria-pressed={!glassView&&slot===k} onClick={()=>lookAt(k)}>{draft[k]&&<Check/>}{tr(v)}</button>)}</div>
        <div className="gz-items">{assets.map(k=>{
          const item=game[k],Icon=presentIcon(item);
          return <button key={k} onClick={()=>put(item)}><Icon/>{displayName(k,item,tr)}</button>;
        })}
        {game.seals.includes("print")&&<button aria-pressed={draft.fu} onClick={()=>{
          set({...draft,fu:!draft.fu});lookAt("paper");
        }}><Stamp/>{tr(draft.fu?"收起福字|Remove print":"挂福字|Hang print")}</button>}
        {!glassView&&draft[slot]&&<button onClick={()=>set({...draft,[slot]:null})}><X/>{tr("收起这件|Put away")}</button>}</div>
        {finished&&<Choices tr={tr} label="十二花印 · 客厅彩窗|12 seals · Stained glass" choices={["原窗|Plain",...options.recipe]}
          value={draft.glass} choose={glass=>{
            set({...draft,glass});zoom(true);api.sound?.("put");
          }}/>}
        <p>{glassView?tr("彩窗特写。点一下位置，就能继续摆年礼。|Window detail. Choose a place to keep decorating."):tr("全屋视角默认把花放到右窗。挥春会同时挂在正墙和门边。|The room view places flowers on the right. Scrolls hang on the wall and by the door.")}</p>
        <button className="gz-solid" disabled={!any&&!Object.values(game.home).some(Boolean)}
          onClick={()=>finish({type:"place",home:draft},any?"年礼已安放|Your gifts are on display":"布置已收好|Room cleared")}>
          <House/>{tr("保存布置|Save arrangement")}</button>
      </>:<>
        <button className="gz-solid" onClick={()=>go("kumquat")}><TreeDeciduous/>{tr("去拣年桔|Pick a kumquat")}</button>
        <button onClick={()=>go("flower")}><Flower2/>{tr("去配花枝|Arrange flowers")}</button>
      </>}
    </div>
  </div>;
}

const cardTitle={westgate:"西湖路花门|Xihu gateway",home:"团圆客厅|Reunion room",portrait:"迎春画社|Print studio",street:"花街漫步|Street view"};
export function Postcard({game,pose,api,tr,dismiss,store,from,open,team,visiting}) {
  const id=photoSpot(from==="portrait"?"portrait":pose.near);
  const [angle,set]=useState(0),[frame,design]=useState(0);
  const [pending,busy]=useState(false),[record,saved]=useState(null);
  const ref=useRef(null);
  const [light,replay]=useState(null);
  const interior=id==="home";
  const paired=id==="portrait"||id==="westgate"||(interior&&angle===0);
  const companion=paired&&team.room?.partner?.at===id&&!team.lost;
  const name=tr(interior&&visiting?"同伴的客厅|Partner’s room":cardTitle[id]);
  const [carry,equip]=useState(game.carry);
  useEffect(()=>{
    if(record||pending)return;
    const el=ref.current;
    api.paint(game,visiting??game.home);
    api.dress(paired&&carry?game[carry]:null);
    function refresh(){
      const narrow=api.isPortrait();
      const view=photoCamera(id,angle,narrow);
      if(view)view.companion=companion;
      api.frame(view);
      renderPostcard(el,api.capture(light),frame,tr("广州 · |Guangzhou · ")+name);
    }
    refresh();
    window.addEventListener("resize",refresh);
    return ()=>{window.removeEventListener("resize",refresh);api.frame(null);api.dress(null);};
  },[api,id,angle,frame,game,carry,name,paired,tr,record,pending,companion,light,visiting]);
  const snap=async()=>{
    const data=ref.current.toDataURL("image/jpeg",.93);
    busy(true);api.sound?.("photo");
    const card={id,frame,data,time:Date.now()};
    const ok=await store(card);
    saved({card,ok});busy(false);
  };
  return <div className="gz-photo-studio">
    <div className="gz-photo-stage"><canvas ref={ref} aria-label={tr("相片预览|Postcard preview")}/></div>
    {record?<div className="gz-controls">
      <h3>{record.ok?tr("照片已收入手账|Saved to your journal"):tr("本次可看，请下载留存|Session only. Download to keep.")}</h3>
      <p>{tr("同一取景点保留最近一张。|Your latest shot at each location is kept.")}</p>
      {game.seals.length===stamps.length&&!game.home.glass&&
        <p>{tr("十二花印齐了！回客厅给两扇窗嵌上花格吧。|You have all twelve seals! Fit stained glass at home.")}</p>}
      <a className="gz-solid" download={"guangzhou-"+id+".jpg"} href={record.card.data}><Download/>{tr("下载贺年照|Download photo")}</a>
      <button onClick={()=>saved(null)}><Camera/>{tr("再拍一张|Retake")}</button>
      <button onClick={()=>open("book")}><Images/>{tr("翻开手账|Open journal")}</button>
      <button onClick={dismiss}>{tr("继续逛|Back to the street")}</button>
    </div>:<div className="gz-controls">
      <Line name={name}>{companion?tr("同伴已经到啦，一起拍张照。|Your companion is here. Pose together!"):interior&&paired?tr("和阿嫲一起，把今年的新家拍下来。|Take a family portrait with Grandma."):paired?tr("和阿穗合张照，留住花街的好意头。|Take a New Year portrait with Sui."):
        tr("用眼前的风景寄一份羊年祝福。|Send a new year wish from this view.")}</Line>
      {interior?<div className="gz-choices">
        <button aria-pressed={angle===0} onClick={()=>set(0)}>{tr("合照|Portrait")}</button>
        <button aria-pressed={angle===1} onClick={()=>set(1)}>{tr("全屋|Room")}</button>
        {[1,3].map((v,i)=><button key={v} aria-pressed={light===v} onClick={()=>replay(v===light?null:v)}>{tr(i?"夜景|Night":"日景|Day")}</button>)}
      </div>:paired&&<Choices label="机位|Angle" tr={tr} choices={["正面|Front","左侧|Left","右侧|Right"]} value={angle} choose={set}/>}
      {paired&&(game.tree||game.flowers||game.guest?.kind==="flowers"||game.guest?.kind==="tree"||game.shared)&&<div className="gz-choices gz-photo-carry">
        <button aria-pressed={!carry} onClick={()=>equip(null)}>{tr("空手|No gift")}</button>
        {["tree","flowers","guest","shared"].filter(k=>game[k]&&game[k].kind!=="paper").map(k=>
          <button key={k} aria-pressed={carry===k} onClick={()=>equip(k)}>{displayName(k,game[k],tr)}</button>)}
      </div>}
      <Choices label="相框|Frame" tr={tr} choices={frames} value={frame} choose={design}/>
      <button className="gz-solid" disabled={pending} onClick={snap}><Camera/>{tr(pending?"正在保存|Saving":"按下快门|Take photo")}</button>
      <p>{tr("每个取景点在本机保留最近一张。|One latest photo per view, saved here.")}</p>
    </div>}
  </div>;
}

export function Journal({game,zone,apply,go,tr,cards,open,visiting}) {
  const [view,choose]=useState(null);
  const goal=zone.spots.find(p=>p.id===nextStop(game));
  const sorted=cards.slice().sort((a,b)=>b.time-a.time);
  const assets=["tree","flowers","paper","guest","shared","sharedPaper"].filter(k=>game[k]);
  if(view)return <div className="gz-controls">
    {/* Local JPEGs come directly from the game canvas. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="gz-card-full" src={view.data} alt={tr(cardTitle[view.id])}/>
    <a href={view.data} download={"guangzhou-"+view.id+".jpg"} className="gz-solid"><Download/>{tr("保存照片|Download")}</a>
    <button onClick={()=>choose(null)}>{tr("返回手账|Back to journal")}</button>
  </div>;
  return <div className="gz-controls">
    <div className="gz-book-top"><span>{tr("丁未 · 广州|Guangzhou · Year of the Goat")}</span><b>{game.seals.length} / 12</b></div>
    <QuestLog {...{game,apply,go,tr,visiting}}/>
    <div className="gz-seals">{zone.spots.map(p=>{
      const done=game.seals.includes(p.id);
      return <button key={p.id} aria-label={tr(p.name)+(done?tr(" 已盖印| collected"):"")} onClick={()=>go(p.id)}
        className={done?"gz-stamped":""}><Blossom/>{tr(locations[p.id].join("|"))}</button>;
    })}</div>
    {!active(game.lamp)&&(game.seals.length<12?<button className="gz-solid" onClick={()=>go(goal.id)}>
      <MapPinned/>{tr("下一站 · |Next · ")}{tr(goal.name)}</button>:
      <button className="gz-solid" onClick={()=>go("home")}><Blossom/>
        {tr(game.home.glass?"十二花印 · 回家换彩窗|12 seals · Change the glass":"十二花印齐了，回家装彩窗|12 seals · Fit stained glass at home")}
      </button>)}
    {!!assets.length&&<>
      <h3>{tr("随身年礼|My gifts")}</h3>
      <div className="gz-items">{assets.map(k=>{
        const item=game[k],Icon=presentIcon(item);
        return <button key={k} aria-pressed={game.carry===k} onClick={()=>item.kind==="paper"?go("home"):apply({type:"hold",key:game.carry===k?null:k})}>
          <Icon/>{displayName(k,item,tr)}{game.carry===k&&<Check/>}
        </button>;
      })}</div>
      <p>{tr("选中的盆栽可以带进合照。点印章可以再逛。|The selected plant appears in photos. Tap a seal to visit again.")}</p>
      <div className="gz-choices"><button onClick={()=>go("home")}><House/>{tr("回客厅|Home")}</button>
        <button onClick={()=>open("gift")}><Send/>{tr("赠年礼|Give a gift")}</button></div>
    </>}
    {!assets.length&&<button onClick={()=>open("gift")}><Send/>{tr("收一份年礼|Receive a gift")}</button>}
    {sorted.length>0&&<><h3>{tr("花街相册|Photo album")}</h3>
      <div className="gz-gallery">{sorted.map(c=><button key={c.id} onClick={()=>choose(c)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={tr(cardTitle[c.id])} src={c.data}/></button>)}</div></>}
    <p>{tr("西湖路和教育路取材越秀花市。街道比例、花门造型、摊档和客厅为游戏创作。|Based on Xihu and Jiaoyu Roads. The scale, gateway, stalls and home are original game scenery.")}</p>
  </div>;
}
