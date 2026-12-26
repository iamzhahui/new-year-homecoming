import { useLayoutEffect, useRef } from "react";
import { ChevronRight, Footprints, Map, X, Check, NotebookText } from "lucide-react";
import { errands, receipts, traditions, currentErrand, delivered, lanternStops } from "./errand.mjs";
import Rhythm from "./Rhythm";
import { Goods } from "./Goods";
import { Exchange, TeaTable, CakeTable, Recipe } from "./Workshops";
import { GongNote, Tokens } from "./Parade";

function Ledger({ t, run, clue }) {
  const n=run.step;
  if (n===3) return <Recipe t={t} clue={clue}/>;
  if (n===4) return <div className="cy-note-row"><Goods kind="cake" id={clue.mark}/>
    <div><strong>{t("粿底的四个圆点|Dots under the cake")}</strong><GongNote t={t} notes={clue.gongs}/></div>
  </div>;
  if (n>=5) return <Tokens t={t} clue={clue}/>;
  return <div className="cy-note-row">
    <Goods kind={n===2?"pair":n===1?"clack":"basket"}/>
    <strong>{t(n===2 ? "回礼 · 惠姨家的大桔|Hui’s mandarins" :
      n===1 ? "阿姐的口信 · 塔西茶铺|Message · Tea shop to the west" :
      "阿嬷的年篮|Grandma’s basket")}</strong>
  </div>;
}

function Waybill({ t, run, clue, area, follow, close, map, street, home, receipt }) {
  const job=currentErrand(run);
  const end=delivered(run);
  const here=job?.place;
  const stop=area.stops[here];
  const n=run.step;
  const last=errands[n-1];
  const what = n===6 && run.lights>0 ? lanternStops[run.lights] : job?.title;
  return <>
    <div className="cy-ink-tag">{t(receipt ? "新线索|New clue" : "阿嬷的年篮|Grandma’s basket")}　·　{n} / {errands.length}</div>
    <h2>{receipt ? <><Check/>{t(last.title)}</> : t(end ? "送到了，团圆啦|Reunited" : "给英歌队的阿姐送年篮|A basket for your sister")}</h2>
    <div className="cy-tally" aria-hidden="true">{errands.map((job,i)=><i key={job.id} data-done={n>i}/>)}</div>
    <div className="cy-voice">
      <Goods kind="face" id={end?"finale":(receipt ? last.place : here)}/>
      <p>{t(receipt || end ? receipts[n-1] : job.line)}</p>
    </div>
    <Ledger {...{ t, clue, run }}/>
    {(receipt || end) && <p className="cy-custom"><b>{t("潮汕年俗|Teochew New Year")}</b>　{t(traditions[n-1])}</p>}
    {!receipt && n>0 && <details className="cy-treasures">
      <summary>{t(end ? "八张年俗笺|Eight New Year notes" : "翻看已收的线索|Check the clues")}</summary>
      <ol>{receipts.slice(0,n).map((line,i)=><li key={i}><b>{t(errands[i].title)}</b>　{t(end ? traditions[i] : line)}</li>)}</ol>
    </details>}
    {end ? <button className="cy-primary" onClick={home}>{t("再听团圆鼓|Replay the reunion")}<ChevronRight/></button> : <>
      <div className="cy-next"><span>{t("下一步|Next")} · {t(stop.label)}</span><strong>{t(what)}</strong></div>
      <div className="cy-route">
        <button className="cy-primary" onClick={()=>follow(true)}><Footprints/>{t(street ? "接着做|Continue" : "带我去|Lead me")}</button>
        {!street && <button onClick={()=>follow(false)}>{t("直达|Jump ahead")}</button>}
        <button onClick={map}><Map/>{t("地图|Map")}</button>
      </div>
    </>}
    <button className="cy-later" onClick={close}>{t("先回街上|Back to the street")}</button>
  </>;
}

export function StorySheet(props) {
  const { t, run, job, close, id, engine, reduced }=props;
  const read=id==="receipt" || id==="basket";
  const visit=useRef(null);
  const shop=read ? null : job?.place;
  useLayoutEffect(()=>{
    if (!shop) return;
    const scene={id:"counter",shop,still:reduced,welcome:true};
    visit.current=scene;
    engine.stage(scene);
    return ()=>{ visit.current=null;engine.stage(null); };
  },[engine,shop,reduced]);
  return <div className={"cy-shade cy-wrap"+(read?"":" cy-at-counter")}
    onClickCapture={()=>{ if (visit.current) visit.current.respond=true; }}>
    {!read && <div className="cy-shop-line" aria-hidden="true">
      <b>{t(job.speaker)}</b><p>{t(job.line)}</p>
    </div>}
    <article className={"cy-parcel"+(read?" cy-waybill":id==="drum"?" cy-quest-drum":"")} role="dialog" aria-modal="true"
      aria-label={t(read?"年篮线索|Basket clues":job.title)}>
      <button className="cy-x" aria-label={t("回到街上|Back to the street")} onClick={close}><X/></button>
      {read ? <Waybill {...props} receipt={id==="receipt"}/> : <>
        <div className="cy-ink-tag">{t("送年篮|The basket")}　·　{run.step+1} / {errands.length}</div>
        <h2>{t(job.title)}</h2>
        <div className="cy-voice"><Goods kind="face" id={job.place}/><p><b>{t(job.speaker)}</b>　{t(job.line)}</p></div>
        {id==="swap" && <Exchange {...props}/>}
        {id==="pour" && <TeaTable {...props}/>}
        {id==="bake" && <CakeTable {...props} slip={<GongNote t={t} notes={props.clue.gongs}/>}/>}
        {id==="drum" && <Rhythm t={t} sound={props.sound} practice={props.practice}
          earn={props.record} basket/>}
      </>}
    </article>
  </div>;
}

export function BasketLink({ t, run, open, className="" }) {
  const job=currentErrand(run);
  return <button className={"cy-pocket "+className} onClick={open}>
    {run ? <Goods kind="basket"/> : <NotebookText/>}
    <span>{t(run ? "年篮|Basket" : "送年篮|Take the quest")}{run && "　"+run.step+" / "+errands.length}
      <b>{t(job?.title || (run ? "团圆鼓|Reunion" : "一篮好彩头|A basket of luck"))}</b></span>
    <ChevronRight/>
  </button>;
}
