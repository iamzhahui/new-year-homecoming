import {useState} from "react";
import {ArrowRight, Camera, CloudRain, Fish, Footprints, RotateCcw} from "lucide-react";
import {byId} from "./village.mjs";
import {lampId,mark} from "./journal.mjs";
import {couplets,teaNames,coffeeNames} from "./pigments.mjs";
import {LanternStudio} from "./Lantern";
import {Bookplate, CoupletDesk} from "./WriteSpring";
import {CoffeeWindow, Tea, Market, Breakfast, FoodList} from "./TeaTable";
import {Carving, Gathering, Drum, FollowWater, Observation} from "./Observe";
import {Skywell} from "./Skywell";

const replays={
  shore:["academy","湖岸识景笺|Lake silhouette"],
  academy:["canal","南湖书院藏书笺|Academy bookplate"],
  hall:["carving","门楼小记|Gate sketch"],
  carving:["trees","梅纹书签|Plum bookmark"],
  trees:["market","古树同行牌|Meeting sign"],
  corner:["lantern","听鼓笺|Drum note"],
  market:["inn","年货篮|New Year hamper"],
  breakfast:["lantern","年早点已放入行囊|Breakfast packed"],
  paper:["inn","新春门联|Spring couplets"],
  window:["tea","窗边风味卡|Window tasting card"],
  tea:["inn","徽州茶席 · 团圆章|Tea table · Reunion seal"],
};

function Inn({t,book,setup,show,visit,photo,room}) {
  const [moved,choose]=useState(false);
  const home=room?.home||book.home;
  const sameLamp=home.lamp&&book.lamp&&lampId(home.lamp)===lampId(book.lamp);
  const sameBasket=book.market.length>0&&book.market.every(item=>home.basket.includes(item));
  const place=async choice=>choose(await setup(choice)?"done":"failed");
  return <>
    <div className="hc-room-list">
      <div><b>{t("鱼灯|Lantern")}</b>
        {book.lamp?[-1,1].map(side=><button key={side} aria-pressed={!!sameLamp&&home.side===side}
          onClick={()=>place(side)}>{t(side===1?"挂右边|Right":"挂左边|Left")}</button>):
          <button onClick={()=>visit("lantern")}>{t("去扎灯|Make one")}<ArrowRight/></button>}
      </div>
      <div><b>{t("春联|Couplets")}</b>{couplets[book.couplet]?
        <button aria-pressed={home.couplet===book.couplet} onClick={()=>place("couplet")}>{t("贴上|Put up")} · {couplets[book.couplet][2]}</button>:
        <button onClick={()=>visit("paper")}>{t("去写春联|Write a pair")}<ArrowRight/></button>}</div>
      <div><b>{t("年货|Hamper")}</b>{book.market.length?
        <button aria-pressed={sameBasket} onClick={()=>place("basket")}>{t("摆上年货|Set out treats")}</button>:
        <button onClick={()=>visit("market")}>{t("去赶集|Go shopping")}<ArrowRight/></button>}</div>
    </div>
    {(room||home.lamp||home.couplet!==null||home.basket.length>0)&&<p className="hc-dim">
      {t(room?"同游小院|Shared inn":"院里|At home")} · {t(home.lamp?"灯已挂|Lantern up":"等灯|No light")} · {t(home.couplet!==null?"联已贴|Couplets up":"等联|No couplets")}
      {home.couplet!==null&&<>「{couplets[home.couplet][2]}」</>}
      {home.basket.length>0&&<> · {t("年货已摆好|Treats set out")}</>}
    </p>}
    {room&&<div className="hc-row"><button onClick={()=>show("pair")}>{t(room.host?"查看同游与保存布置|Room and save":"查看同游|Room")}</button></div>}
    {moved==="failed"&&<p role="alert">{t("布置未能保存，请到院心重试。|Step into the courtyard and retry.")}</p>}
    {moved==="done"&&!room&&<p role="status">{t(book.home.lamp?"门前灯亮了，团圆章已收入手账。|The lantern is lit. Reunion seal earned.":"已经布置好了，出门回头看看。|All set. Look back from the lane.")}</p>}
    <div className="hc-row">
      <button className="hc-primary" onClick={()=>photo("home")}><Camera/>{t("门前留影|Door portrait")}</button>
      <button onClick={()=>show("rain")}><CloudRain/>{t("四水归堂|Skywell puzzle")}</button>
      {book.rain&&<button onClick={()=>photo("rain")}>{t("看檐雨|Rain view")}</button>}
    </div>
  </>;
}

const games={
  academy:Bookplate,carving:Carving,shore:Observation,hall:Observation,
  paper:CoupletDesk,tea:Tea,window:CoffeeWindow,market:Market,breakfast:Breakfast,
  trees:Gathering,corner:Drum,canal:FollowWater,lantern:LanternStudio,inn:Inn,rain:Skywell,
};
export function Activity(props) {
  const {panel,t,book,save,sound,photo,walk,visit,close,show}=props;
  const water=panel.startsWith("water-");
  const id=water?"canal":panel;
  const place=byId[id]||byId.inn;
  const [ok,complete]=useState(false),[round,rerun]=useState(0);
  const Component=games[id];
  const done=()=>{sound("seal");complete(true);};
  function finish(patch={}){save(mark(book,id,patch));done();}
  const ready=ok&&replays[id];
  return <>
    <div className="hc-kicker">{t(place.name)} · {t(place.real?"实景取材|Village landmark":"游戏布景|Story location")}</div>
    <h2>{id==="rain"?t("四水归堂|Four streams, one well"):ready?t(ready[1]):t(place.action)}</h2>
    {!ready&&id!=="rain"&&<p className="hc-intro"><b>{t(place.host)}</b>{t(place.line)}</p>}
    {ready?<div className="hc-result">
      <div className="hc-result-seal">{t("宏村|HC")}</div>
      <p>{t("已收进宏村手账|Saved in your Hongcun journal")}</p>
      {id==="breakfast"&&<FoodList {...props}/>}
      {id==="tea"&&<p>{t(teaNames[book.tea])}</p>}
      {id==="window"&&<p>{t(coffeeNames[book.coffee])}</p>}
      {id==="paper"&&<p>{couplets[book.couplet][2]}</p>}
      {id==="academy"&&<div className="hc-glyph">{book.bookplate}</div>}
      <div className="hc-row">
        {id==="window"&&<button className="hc-primary" onClick={()=>photo("window")}><Camera/>{t("推窗看月沼|Open the window")}</button>}
        {id==="corner"&&book.lamp&&<button className="hc-primary" onClick={()=>walk("parade")}>{t("领鱼灯巡游|Lead the parade")}</button>}
        <button className={id==="window"?"":"hc-primary"} onClick={()=>visit(ready[0])}>
          <Footprints/>{t("去|Visit ")}{t(byId[ready[0]].name)}
        </button>
        <button onClick={()=>{complete(false);rerun(round+1);}}><RotateCcw/>{t("再玩一次|Replay")}</button>
        <button onClick={close}>{t("自由走走|Explore")}</button>
      </div>
    </div>:Component?<Component key={round} {...props} id={id} finish={finish} done={id==="trees"?finish:done} leg={water?Number(panel.at(-1)):0}/>:
    <div className="hc-row">
      {id==="moon"&&!book.lamp&&<button className="hc-primary" onClick={()=>visit("lantern")}><Fish/>{t("先去扎鱼灯|Make a lantern")}</button>}
      <button className={id==="moon"&&!book.lamp?"":"hc-primary"} onClick={()=>{if(id==="moon"&&book.lamp)save({...book,carry:true});photo(id);}}>
        <Camera/>{t(id==="bridge"?"从岸边拍画桥|Frame the bridge":book.lamp?"举灯取景|Pose with my fish":"先拍月沼|Photograph the pond")}
      </button>
      {id==="moon"&&book.lamp&&<button onClick={()=>show("river")}>{t("鱼灯游水圳|River lights")}</button>}
      {id==="moon"&&book.lamp&&<button onClick={()=>walk("parade")}>{t("加入巡游|Join the parade")}</button>}
    </div>}
  </>;
}
