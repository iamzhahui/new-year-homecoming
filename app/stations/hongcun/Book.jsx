import { useEffect, useState } from "react";
import { Camera, Check, ChevronLeft, ChevronRight, Fish, Footprints, House, Stamp } from "lucide-react";
import { byId, places } from "./village.mjs";
import { earnedSeal, lampId } from "./journal.mjs";
import { couplets, hamper, pigments, teaNames, coffeeNames } from "./pigments.mjs";
import { FoodList } from "./TeaTable";
import { FishArt } from "./Lantern";
import { CoupletPreview } from "./WriteSpring";
import { recentPhotos, vantage } from "./postcards.mjs";
import { BullSeal } from "./OxStudy";
import { Print } from "./Camera";

export function Book({book,t,save,visit,walk,sound,album=false,temporary,show}){
  const chosen=book.lamp?book.collection.findIndex(p=>lampId(book.lamp)===lampId(p)):-1;
  const swap=d=>save({...book,lamp:book.collection[(chosen+d+book.collection.length)%book.collection.length],carry:true});
  const [part,tab]=useState(album?2:0),[photos,load]=useState([]),[shot,pick]=useState(null);
  const [unavailable,fail]=useState(false);
  useEffect(()=>{
    let live=true;
    recentPhotos(temporary).then(list=>{if(live)load(list);}).catch(()=>{if(live)fail(true);});
    return ()=>{live=false;};
  },[temporary]);
  return <>
    <div className="hc-kicker">{t("丁未 · 黄山|Year of the Ram · Huangshan")}</div>
    <h2>{t("宏村手账|Hongcun journal")}</h2>
    <div className="hc-row hc-book-tabs">
      {["行囊|Bag","足迹|Visits","相册|Album"].map((s,i)=>
        <button key={i} aria-pressed={part===i} onClick={()=>{tab(i);pick(null);}}>{t(s)} {i===1?book.done.length+"/16":i===2?photos.length:""}</button>)}
    </div>
    {part===0&&<>
      <div className="hc-reunion">
        <Stamp/><div><b>{t(earnedSeal(book)?"宏村团圆章|Hongcun reunion seal":"还差一枚团圆章|Earn a reunion seal")}</b>
          <p>{t(earnedSeal(book)?"这份年味，已经带回来了。|A memory to take with you.":"试两泡茶，或提自制鱼灯巡游、拍倒影、回家挂灯。|Brew twice or take your fish on a walk, to the pond or home.")}</p>
        </div>
      </div>
      <div className="hc-row">
        <button onClick={()=>visit("lantern")}><Fish/>{t(book.lamp?"再扎一盏|New lantern":"做鱼灯|Make a fish")}</button>
        <button onClick={()=>visit("tea")}>{t("去喝茶|Tea time")}</button>
        <button onClick={()=>visit("inn")}><House/>{t("回民宿|Go home")}</button>
      </div>
      {book.lamp&&<>
        <div className="hc-artboard hc-night"><FishArt lamp={book.lamp} t={t}/></div>
        {book.collection.length>1&&<div className="hc-row">
          <button onClick={()=>swap(-1)} aria-label={t("上一盏|Previous fish")}><ChevronLeft/></button>
          <span>{t("我的鱼灯|My lanterns")} {chosen+1}/{book.collection.length}</span>
          <button onClick={()=>swap(1)} aria-label={t("下一盏|Next fish")}><ChevronRight/></button>
        </div>}
        <div className="hc-row">
          <b>{t(pigments[book.lamp.tone].name)}</b>
          <button onClick={()=>save({...book,carry:!book.carry})}>{t(book.carry?"收好灯|Put away":"提起灯|Carry fish")}</button>
          <button className="hc-primary" onClick={()=>walk("parade")}>{t(book.parade?"再巡一回|Parade again":"提灯巡游|Parade")}</button>
          <button onClick={()=>show("river")}>{t("鱼灯游水圳|River lights")}{book.blossoms>0?" · "+book.blossoms+"/16":""}</button>
          <button onClick={()=>visit("moon")}><Camera/>{t("去月沼|Moon Pond")}</button>
        </div>
      </>}
      {book.ox===4&&<div className="hc-row">
        <BullSeal/><b>{t("水牛印|Water ox seal")}</b>
        <button onClick={()=>walk("ox")}>{t("沿水脉走一圈|Walk the water trail")}</button>
      </div>}
      {book.done.includes("carving")&&<p>{t("承志堂 · 三梅木纹书签|Chengzhi Hall · Plum bookmark")}</p>}
      {book.shopping.length>0&&book.shopping.length<3&&<p>{t("正在挑选|Shopping")} · {book.shopping.map(i=>t(hamper[i][0])).join(" / ")}</p>}
      {book.market.length>0&&<p>{t("年货篮|Hamper")} · {book.market.map(i=>t(hamper[i][0])).join(" / ")}</p>}
      {book.bookplate&&<p>{t("藏书笺|Bookplate")} · {book.bookplate}</p>}
      {book.tea!==null&&<p>{t("徽州茶席|Tea")} · {t(teaNames[book.tea])}</p>}
      {book.coffee!==null&&<p>{t("小楼风味|Coffee")} · {t(coffeeNames[book.coffee])}</p>}
      {book.meet&&<p>{t("相约|Meet at ")}{t(byId[book.meet].name)}</p>}
      {book.water&&<p>{t("已记下水圳近路，逆水向北，转东，再向北。|Canal shortcut saved. North, east, then north.")}</p>}
      {book.rain&&<p>{t("民宿天井听雨中|Rain falls into the skywell")}</p>}
      {couplets[book.couplet]&&<CoupletPreview pair={book.couplet}/>}
      <p>{t("早点钱袋|Breakfast purse")} · {book.coins} {t("枚|coins")} · {book.orders} {t("单|orders")}</p>
      <FoodList {...{t,book,save,sound}}/>
    </>}
    {part===1&&<div className="hc-catalog">{places.map(p=>
      <button key={p.id} onClick={()=>visit(p.id)}>
        {book.done.includes(p.id)?<Check/>:<Footprints/>}{t(p.name)}
      </button>)}</div>}
    {part===2&&(shot?<><Print card={shot} t={t}/><div className="hc-row">
      <button onClick={()=>pick(null)}>{t("返回相册|Back to album")}</button>
    </div></>:photos.length?<div className="hc-gallery">{photos.map(p=><button key={p.id} aria-label={t(vantage[p.place])} onClick={()=>pick(p)}>
      <picture><img loading="lazy" src={p.thumb} alt={t(vantage[p.place])}/></picture><span>{t(vantage[p.place])}</span>
    </button>)}</div>:<p>{t(unavailable?"相册暂不可用，拍照时可直接下载。|Album unavailable. Shots can still be downloaded.":"在画桥或月沼拍下第一张照片吧。|Try your first photo at the bridge or pond.")}</p>)}
    <p className="hc-dim">{t(temporary?"访客手账与照片仅保留到这次离开。|Guest memories last until you leave this page.":"手账和照片保存在此浏览器。|Your journal and photos stay in this browser.")}</p>
  </>;
}
