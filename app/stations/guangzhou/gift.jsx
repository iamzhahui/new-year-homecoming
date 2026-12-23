import { useState } from "react";
import { Check,Copy,Gift as GiftIcon } from "lucide-react";
import { itemName } from "./story.mjs";
import { giftCode,unpackGift } from "./gift.mjs";
import { Line } from "./crafts";

export function Gift({game,apply,go,tr,team,initialGift=""}) {
  const items=[game.tree,game.flowers,game.paper,game.shared,game.sharedPaper].filter(Boolean);
  const [code,edit]=useState(initialGift);
  const [sent,copied]=useState(""), [selected,select]=useState(0);
  const gift=unpackGift(code),out=giftCode(items[selected]);
  const outgoing=team?.room?.outgoing;
  async function copy() {
    try{await navigator.clipboard.writeText(out);copied(out);}catch{copied("manual");}
  }
  return <div className="gz-controls">
    {!!items.length&&<>
      <Line name={tr("阿穗|Sui")}>{tr("送朋友一份同款，自己手里的也留着。|Give a copy of your gift. Your own stays with you.")}</Line>
      <div className="gz-choices">{items.map((item,i)=>
        <button key={i} aria-pressed={selected===i} onClick={()=>select(i)}>{item===game.shared?tr("合扎 · |Joint · "):item===game.sharedPaper?tr("合写 · |Joint · "):""}{itemName(item,tr)}</button>)}</div>
      {outgoing?<div className="gz-invitation">
        <p>{tr("等同伴收下|Waiting for acceptance · ")}{itemName(outgoing,tr)}</p>
        <button disabled={team.working||team.lost} onClick={()=>team.send("present",{step:"withdraw"})}>{tr("收回赠礼|Withdraw gift")}</button>
      </div>:team?.room?.partner&&!team.lost&&
        <button className="gz-solid" disabled={team.working} onClick={()=>team.send("present",{step:"send",item:items[selected]})}>
          <GiftIcon/>{tr("赠给同游的伙伴|Give to partner")}</button>}
      {team?.error&&<p role="status">{tr("请到双人同游里查看状态。|Check your visit status.")}</p>}
      <div className="gz-token"><code>{out}</code>
        <button onClick={copy}>{sent===out?<Check/>:<Copy/>}{tr(sent===out?"已复制|Copied":"复制礼码|Copy code")}</button></div>
      <p>{tr(sent==="manual"?"请选中上方礼码复制。|Select the code above and copy it.":
        "朋友在广州站的手账里输入礼码，就能收到这份年礼。|A friend can enter the code in their Guangzhou journal.")}</p>
    </>}
    <label className="gz-entry">{tr("收一份年礼|Receive a gift")}
      <input value={code} maxLength={12} spellCheck={false} placeholder={tr("输入广州礼码|Enter gift code")}
        onChange={e=>edit(e.target.value.trim().toUpperCase())}/>
    </label>
    {code&&!gift&&<p>{tr("再核对一下礼码。|Check the code.")}</p>}
    {gift&&game.guest&&<p>{tr("这会替换随身的朋友赠礼，已摆放的仍保留。|Replaces your previous received gift. Placed items stay.")}</p>}
    <button className="gz-solid" disabled={!gift} onClick={()=>{
      if(apply({type:"gift",item:gift}))go("home");
    }}><GiftIcon/>{gift?tr("收下|Accept ")+itemName(gift,tr):tr("收下年礼|Accept gift")}</button>
  </div>;
}
