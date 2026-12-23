import {useEffect,useRef,useState} from "react";
import {Camera,Check,Copy,ExternalLink,Flower2,Footprints,Gift,LogOut,RotateCcw,Stamp,UsersRound} from "lucide-react";
import {formatCode,marketLink,validCode} from "./link.mjs";
import {itemName,options} from "./story.mjs";
import {distance} from "./navigation.mjs";
import {Line,Choices,Turntable,ScrollPreview,colors} from "./crafts";
import {Blossom,locations} from "./map";

const problems={
  pendingGift:"同伴还有一份年礼没收。|Your companion still has a gift waiting.",
  giftGone:"这件年礼已经收回或更换。|This gift is no longer available.",
  full:"两位都到齐了，换一个同游码吧。|Two people are already here.",
  expired:"这次同游已经结束，可以再开一间。|This visit ended. Start a new one.",
  code:"请核对八位同游码。|Check the eight-character code.",
  away:"同伴暂时离开，等对方回来再继续。|Your companion is away.",
  wait:"等两人都收好花再开始下一束。|Both of you need to take the finished bouquet.",
  meet:"两人都到西湖路花档后才能合扎。|Meet at Xihu flowers to work together.",
  changed:"花束有更新，请看一眼再确认。|The bouquet changed. Review it and try again.",
  offline:"暂时连不上本机花市。|The local market is unreachable.",
  busy:"本机同游人数已满。|The local preview is at capacity.",
  waitPaper:"等两个人都收好这张挥春。|Wait until both have kept this scroll.",
  paperMeet:"两人都到挥春摊才能合写。|Meet at the calligraphy stall.",
  paperChanged:"纸上有变化，看好再落印。|Check the changed scroll before stamping.",
  order:"看看红纸上最上面的浅色字。|Find the top unfilled character on the paper.",
  same:"同一浏览器请从同伴页加入，两人各自存档。|Use the companion page for a separate save.",
};

export function useCompanion(endpoint,engine,visitor,invitation,apply) {
  const ref=useRef(null);
  const [info,changed]=useState({});
  useEffect(()=>{
    if(!endpoint||!engine)return;
    const service=marketLink({endpoint,engine,visitor,invitation,changed,
      accept:item=>apply({type:"gift",item}),receive:item=>apply({type:"cooperate",item})});
    ref.current=service;
    return ()=>{ref.current=null;service.close();};
  },[endpoint,engine,visitor,invitation,apply]);
  return {...info,endpoint,visitor,invitation,send:(op,args)=>ref.current?.send(op,args)};
}

function VisitLink({code,tr}) {
  return <a className="gz-visit" href={"?visit="+code} target="_blank" rel="noopener noreferrer">
    <ExternalLink/>{tr("在本机打开同伴页|Open a separate companion tab")}
  </a>;
}

export function Party({team,pose,go,tr,open,dismiss,api,game,visit,visiting}) {
  const {room,send,error,lost,visitor,invitation,working}=team;
  const [code,setCode]=useState(validCode(invitation)?invitation:"");
  const [copied,copy]=useState(null);
  const warning=error&&<p className="gz-room-error" role="status">{tr(problems[error]??"请再试一次。|Please try again.")}</p>;
  if(!room)return <div className="gz-controls">
    <Line name={tr("阿穗|Sui")}>{tr("约个人来，分头拣花，再一起扎个好意头。|Meet at the flower stall and make a bouquet together.")}</Line>
    <p>{tr(visitor?"你在同伴页。进度和相片单独保存在这个浏览器。|Companion page. Your progress and photos have a separate save.":
      "本机双人试玩。两个人可以在同一台电脑的两个窗口里逛街，各自操作。|Two local players. Each person controls their own window on this computer.")}</p>
    {!visitor&&<button className="gz-solid" disabled={working||lost} onClick={()=>send("host")}>
      <UsersRound/>{tr("发起同游|Start a visit")}</button>}
    <label className="gz-entry">{tr("同游码|Visit code")}
      <input autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code}
        placeholder={tr("输入八位同游码|Eight characters")} onChange={e=>setCode(formatCode(e.target.value))}/>
    </label>
    <button className={visitor?"gz-solid":""} disabled={!validCode(code)||working||lost} onClick={()=>send("join",{code})}>
      {tr("加入同游|Join visit")}</button>
    {warning}
    {error==="same"&&validCode(code)&&<VisitLink code={code} tr={tr}/>}
    {lost&&<button onClick={()=>send("leave")}>{tr("退出重连|Stop reconnecting")}</button>}
    <p>{tr("双方可看见对方的位置和合作中的年礼。客厅布置和个人年礼由你选择分享。房间留在本机，离开 15 分钟后过期。|Share game position and collaborative crafts. Inviting someone home or giving a gift is optional. Rooms expire after 15 minutes away.")}</p>
  </div>;
  const {seat,craft,here}=room,partner=lost?null:room.partner;
  const walking=partner&&Math.ceil(distance(pose.pos,partner.pos));
  const away=room.reserved?tr("同伴暂离|Companion away"):tr("等同伴加入|Waiting for someone");
  const where=partner?.at?tr(locations[partner.at].join("|")):tr("花街上|On the street");
  const together=partner?.at==="flower"&&here==="flower";
  const atGate=partner?.at==="westgate"&&here==="westgate";
  const openCraft=craft.done||together||here==="flower";
  const rendezvous=()=>{
    if(!partner)return;
    const [x,y]=partner.pos;
    dismiss();
    api.go({id:"companion",pos:[x,y],yaw:partner.yaw*180/Math.PI});
  };
  return <div className="gz-controls">
    <div className="gz-token"><code>{room.code}</code>
      <button onClick={async()=>{
        try{await navigator.clipboard.writeText(room.code);copy(room.code);}catch{copy("manual");}
      }}>{copied===room.code?<Check/>:<Copy/>}{tr(copied===room.code?"已复制|Copied":copied==="manual"?"长按选择|Select code":"复制同游码|Copy code")}</button></div>
    <Line name={tr(seat===0?"主花|Centre":"配花|Accents")}>
      {partner?tr("同伴在|Partner at ")+where+" · "+walking+" m":away}
    </Line>
    {seat===0&&!room.reserved&&<>
      <VisitLink code={room.code} tr={tr}/>
      <p>{tr("或在本机另一个浏览器打开广州站，输入上方同游码。|Or join using this code in another browser on this computer.")}</p>
    </>}
    {warning}
    {room.incoming&&<div className="gz-invitation">
      <strong>{tr("同伴送来|Gift from your partner · ")}{itemName(room.incoming.item,tr)}</strong>
      {game.guest&&<p>{tr("收下会替换手账里上一份赠礼，已摆放的年礼会保留。|Replaces the last gift in your journal. Arranged gifts stay.")}</p>}
      <div className="gz-choices">
        <button className="gz-solid" disabled={working||lost} onClick={()=>send("present",{step:"accept",ticket:room.incoming.ticket})}>{tr("收进手账|Accept")}</button>
        <button disabled={working||lost} onClick={()=>send("present",{step:"decline",ticket:room.incoming.ticket})}>{tr("退回|Return")}</button>
      </div>
    </div>}
    {room.house&&partner&&<button className="gz-solid" onClick={()=>visit(!visiting)}>
      <Footprints/>{tr(visiting?"回自己的客厅|Back to my room":"去同伴家串门|Visit their room")}</button>}
    <button className="gz-solid" disabled={lost} onClick={()=>openCraft?open("together"):go("flower")}>
      <Flower2/>{tr(craft.done?"查看合扎年花|View your bouquet":openCraft?"一起扎年花|Arrange together":"去西湖路花档会合|Meet at Xihu flowers")}
    </button>
    <button disabled={lost} onClick={()=>room.scroll?.done||here==="scroll"?open("compose"):go("scroll")}>
      <Stamp/>{tr(room.scroll?.done?"查看合写挥春|See shared scroll":here==="scroll"?"一起写挥春|Write a scroll together":"去挥春摊会合|Meet at Calligraphy")}
    </button>
    {partner&&<div className="gz-choices">
      <button onClick={rendezvous} disabled={walking<=1}><Footprints/>{tr("找同伴|Meet up")}</button>
      <button onClick={()=>atGate?open("photo"):go("westgate")}><Camera/>{tr(atGate?"和同伴合照|Pose together":"去花门|Walk to the gate")}</button>
    </div>}
    {!!game&&(partner||room.invitation||room.outgoing)&&<div className="gz-choices">
      {room.invitation?<button disabled={working} onClick={()=>send("house",{step:"close"})}>
        {tr("收起客厅邀请|Close my room")}</button>:Object.values(game.home).some(Boolean)&&
        <button disabled={!partner||working} onClick={()=>send("house",{step:"open",layout:game.home})}>
          {tr("邀请看我家|Invite home")}</button>}
      {(game.tree||game.flowers||game.paper||game.shared||game.sharedPaper)&&
        <button onClick={()=>open("gift")}><Gift/>{tr(room.outgoing?"查看已送年礼|Check gift":"给同伴送礼|Give a gift")}</button>}
    </div>}
    {room.invitation&&<p>{tr("同伴现在可以参观邀请时的布置。收起邀请后就会离开。|Your partner can see the layout you invited them to. Close to end their visit.")}</p>}
    <p>{tr("花档一人挑主花和花瓶，另一人配左右枝。挥春摊一人排字，另一人选羊印。作品各收一份。|Pair the main flower and vase with two accents, or set characters and stamp a scroll. You each keep a copy.")}</p>
    <button className="gz-text" disabled={working} onClick={async()=>{await send("leave");dismiss();}}>
      <LogOut/>{tr(seat===0?"结束同游|End visit":"离开同游|Leave visit")}</button>
  </div>;
}

export function JointScroll({team,api,tr,open,go,game}){
  const {room,send,error,lost,working}=team;
  if(!room?.scroll)return <button onClick={()=>open("party")}>{tr("重新同游|Start again")}</button>;
  const {scroll,seat}=room;
  const {writer,placed,seal,words,side,taken,done}=scroll;
  const type=writer===seat,ready=placed.length===4;
  const chars=[...options.words[words].split("|")[0]];
  const both=!lost&&room.here==="scroll"&&room.partner?.at==="scroll";
  const action=async(step,value)=>{
    if(await send("paper",{step,value}))api.sound?.(step==="stamp"?"stamp":"paper");
  };
  const tip=done?"一纸好意头，两人各一份。|A wish for each of you.":!both?
    "两人都到挥春摊就可以动笔。|Meet at the calligraphy stall.":
    type?"你挑四字祝福，从上往下排。同伴落印。|Choose a wish and set its characters from top to bottom.":
    "你挑羊印和位置，等同伴把字排齐再落印。|Choose the seal and corner. Stamp the completed wish.";
  return <div className="gz-craft">
    <Line name={tr(type?"排字|Writer":"盖印|Seal")}>{tr(tip)}</Line>
    <ScrollPreview {...{api,tr,words,side,seal}} length={placed.length} sealed={done}/>
    <div className="gz-controls">
      <p role="status">{tr(options.words[words])} · {placed.length}/4 · {tr(options.seal[seal])} · {tr(side?"右下|Right":"左下|Left")}</p>
      {error&&<p className="gz-room-error" role="status">{tr(problems[error]??"请再试一次。|Please try again.")}</p>}
      {!done&&!both&&<button onClick={()=>open("party")}>{tr("查看同伴位置|Check partner location")}</button>}
      {!done&&both&&(type?<div className="gz-controls">
        <div className="gz-words">{options.words.map((v,i)=>
          <button key={v} disabled={working} aria-pressed={i===words} onClick={()=>action("words",i)}>{v.split("|")[0]}</button>)}</div>
        <div className="gz-glyphs">{[2,0,3,1].map(i=>
          <button key={i} disabled={working||placed.includes(i)} onClick={()=>action("glyph",i)}>{chars[i]}</button>)}</div>
        <button disabled={working||!placed.length} onClick={()=>action("words",words)}><RotateCcw/>{tr("重排|Reset")}</button>
        {ready&&<p>{tr("四字齐了，等同伴盖印。|Ready for your partner’s seal.")}</p>}
      </div>:<>
        <Choices label="羊印|Seal" tr={tr} choices={options.seal} value={seal} disabled={working} choose={v=>action("seal",v)}/>
        <Choices label="位置|Corner" tr={tr} choices={["左下|Left","右下|Right"]} value={side} disabled={working} choose={v=>action("side",v)}/>
        <button className="gz-solid" disabled={working||!ready} onClick={()=>action("stamp")}>
          <Stamp/>{tr(ready?"按下羊印|Press ram seal":"等同伴排好字|Waiting for characters")}</button>
      </>)}
      {done&&<>
        {!taken[seat]?<>
          <button className="gz-solid" disabled={working||lost} onClick={()=>send("paper",{step:"take"})}>
            <Gift/>{tr("收下合写挥春|Keep shared scroll")}</button>
          {game.sharedPaper&&<p>{tr("收下后会更新随身的合写挥春。墙上的挥春会保留。|Replaces your carried joint scroll. Displayed scrolls stay.")}</p>}
        </>:<button className="gz-solid" onClick={()=>go("home")}><Footprints/>{tr("回客厅挂挥春|Hang at home")}</button>}
        <button disabled={working||!both||!taken.every(Boolean)} onClick={()=>action("again")}>
          {tr(!taken.every(Boolean)?"等两人都收好挥春|Waiting for both players":both?"交换分工，再写一张|Swap roles and write again":"回到摊前再合写|Meet here for another")}</button>
      </>}
    </div>
  </div>;
}

export function JointBouquet({team,api,tr,open,go,game}) {
  const {room,send,error,working,lost}=team;
  const [selected,focus]=useState(null);
  if(!room)return <button onClick={()=>open("party")}>{tr("重新同游|Start again")}</button>;
  const {seat,craft}=room;
  const {stems,vase,tied,taken,done}=craft;
  const {stem,vase:glaze}=options;
  const host=seat===0;
  const slot=host?1:selected??(stems[0]===null?0:2);
  const ready=!stems.includes(null);
  const both=!lost&&room.here==="flower"&&room.partner?.at==="flower";
  const lock=working||lost;
  const item={kind:"flowers",stems,vase,pattern:craft.pattern};
  const tip=done?"两个人的年花扎好了！|Your bouquet is ready!":!both?
    "等两人都到西湖路花档，就可以一起动手。|Meet at Xihu flowers to begin.":
    host?"你选主花和瓶色。同伴来配左右两枝。|Pick the centre bloom and vase. Your partner adds the sides.":
      "你配左右两枝，同伴选主花和瓶色。|Add the two accents. Your partner picks the centre bloom and vase.";
  return <div className="gz-craft">
    <Line name={tr(host?"主花|Centre":"配花|Accents")}>{tr(tip)}</Line>
    <Turntable {...{api,item,tr}}/>
    <div className="gz-controls">
      <div className="gz-slots">
        {["左枝|Left","主花|Centre","右枝|Right"].map((name,i)=>
          <button key={name} disabled={lock||!both||done||host!==(i===1)} aria-pressed={!done&&slot===i}
            onClick={()=>focus(i)}>
            <small>{tr(name)}</small>{stems[i]===null?"＋":tr(stem[stems[i]])}
          </button>)}
      </div>
      {error&&<p className="gz-room-error" role="status">{tr(problems[error]??"请再试一次。|Please try again.")}</p>}
      {!done&&both&&<>
        <div className="gz-stems">{stem.map((name,i)=>
          <button key={name} aria-pressed={stems[slot]===i} disabled={lock} onClick={async()=>{
            if(await send("stem",{slot,value:i})){api.sound?.("put");focus(null);}
          }}><Blossom ink={colors.stem[i]}/>{tr(name)}</button>)}</div>
        {host&&<Choices label="花瓶|Vase" tr={tr} choices={glaze} swatches={colors.vase} value={vase}
          disabled={lock} choose={value=>send("vase",{value})}/>}
        <button className="gz-solid" disabled={lock||!ready||tied[seat]} onClick={()=>send("tie")}>
          {tr(!ready?"请选满三枝|Fill all three slots":tied[seat]?"等同伴系好丝带|Waiting for your partner":tied[1-seat]?"同伴已系好，轮到你了|Your turn to tie":"系上丝带|Tie your ribbon")}</button>
      </>}
      {!done&&!both&&<button onClick={()=>open("party")}>{tr("查看同伴位置|Check partner location")}</button>}
      {done&&<>
        {!taken[seat]?<>
          <button className="gz-solid" disabled={lock} onClick={()=>send("take")}><Gift/>{tr("收下合扎年花|Keep our bouquet")}</button>
          {game.shared&&<p>{tr("收下后会更新随身的合扎年花。已摆放的花束会保留。|This replaces the carried joint bouquet. The room stays unchanged.")}</p>}
        </>:<button className="gz-solid" onClick={()=>go("home")}><Footprints/>{tr("带合扎年花回家|Take our bouquet home")}</button>}
        {host&&<button disabled={lock||!taken.every(Boolean)} onClick={()=>send("again")}>
          {tr(taken.every(Boolean)?"再扎一束|Make another":"等两人都收好花|Waiting for both players")}</button>}
      </>}
    </div>
  </div>;
}
