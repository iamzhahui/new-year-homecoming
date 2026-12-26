import {useState} from "react";
import {X,Footprints,RotateCcw} from "lucide-react";
import {InkDesk} from "./WriteSpring";
import {TeaRitual} from "./TeaRitual";
import {PlumScreen} from "./PlumScreen";
import {byId} from "./village.mjs";
import {mark} from "./journal.mjs";
import {complete} from "./quests.mjs";
import "./workshop.css";

const destinations={
  paper:["inn","金墨春联|Gold couplets"],academy:["canal","藏书笺|Bookplate"],
  tea:["inn","茶席团圆章|Tea reunion seal"],carving:["trees","三梅木纹书签|Plum bookmark"],
};
export const crafts=Object.keys(destinations);

export function Workshop({id,t,sound,save,close,visit,reduce,guide,quest,guided}){
  const [tracked]=useState(guided&&quest.goal?.place===id);
  const [done,set]=useState(false),[round,replay]=useState(0);
  const [next,title]=destinations[id];
  const Play=id==="tea"?TeaRitual:id==="carving"?PlumScreen:InkDesk;
  function finish(data){
    if(done)return;
    save(b=>{
      const made=mark(b,id,data);
      return id==="carving"?complete(made,"wood"):made;
    });
    sound("seal");set(true);
  }
  return <section className={"hc-craft hc-craft-"+id} aria-label={t(byId[id].name)}>
    <header><div><small>{t(byId[id].name)}　/　{t(byId[id].host)}</small>
      <h2>{t(done?title:byId[id].action)}</h2></div>
      <button aria-label={t("回到村里|Back to village")} onClick={close}><X/></button>
    </header>
    <Play key={round} {...{t,id,sound,done,finish,reduce}}/>
    {done&&<footer>
      <p role="status">{tracked&&quest.goal?t((id==="carving"?"梅花鳞 · |Plum scale · ":""))+t(quest.goal.hint):
        t(title)+" · "+t("已收入手账|In your journal")}</p>
      <div><button onClick={()=>{set(false);replay(round+1);}}><RotateCcw/>{t("再来一次|Again")}</button>
        {tracked&&quest.goal?<button className="hc-primary" onClick={()=>guide(quest.goal)}><Footprints/>{t("去|To ")}{t(byId[quest.goal.place].name)}</button>:
          <button className="hc-primary" onClick={()=>visit(next)}><Footprints/>{t("去|Visit ")}{t(byId[next].name)}</button>}
        <button onClick={close}>{t("自由走走|Explore")}</button></div>
    </footer>}
  </section>;
}
