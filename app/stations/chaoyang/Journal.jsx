import { useEffect, useRef, useState } from "react";
import { BookOpen, CirclePlay, Download, Music2, Square, MapPin } from "lucide-react";
import { CUES, PHRASES, PATTERNS, WISHES, yearLabel } from "./score.mjs";
import { MAIN, EXTRAS } from "./district.mjs";
import { photoIds, chosenGift } from "./journal.mjs";
import { BeatStrip } from "./BeatStrip";
import { CardPrint } from "./PrintStudio";
import { saveImage } from "./artwork.mjs";

export const photoTitles = {
  square: "开场年笺|Opening print",
  turn: "巡游剪影|Yingge in motion", finale: "终场合照|Finale portrait",
  terrace: "年夜留影|Lantern portrait", camera: "街头随拍|Around the town",
};
function giftName(gift, t) {
  return gift.kind === "drum" ? t("合鼓|Duet") + " · " + t(PHRASES[gift.phrase].title)
    : (gift.together ? t("合制 · |Duet · ") : "") + t(PATTERNS[gift.pattern]) + " · " + t(WISHES[gift.wish]);
}

export function Photo({ src, id, t }) {
  return <div className="cy-photo-result">
    {/* Captures are local data URLs. A network image optimiser cannot serve them. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={t(photoTitles[id])}/>
    <button onClick={() => saveImage(src, id + ".jpg")}><Download/>{t("保存图片|Download")}</button>
  </div>;
}

function Player({ gift, sound, t, choose, gifts }) {
  const [beat, setBeat] = useState(-1);
  const paper = useRef(null);
  useEffect(() => () => sound.stop(), [sound]);
  function play() {
    if (beat !== -1) { sound.stop(); setBeat(-1); }
    else { setBeat(0); sound.play(gift, setBeat); }
  }
  return <div className="cy-player">
    {gift.kind === "card" && <div className="cy-paper-preview">
      <CardPrint gift={gift} t={t} canvasRef={paper}/>
      <button onClick={() => saveImage(paper.current.toDataURL(),"card.png")}><Download/>{t("保存年笺|Save print")}</button>
    </div>}
    <div className="cy-record">
      <small>{t(yearLabel)}　/　{t("潮阳年礼|Chaoyang keepsake")}</small>
      <h3>{giftName(gift, t)}</h3>
      <BeatStrip t={t} notes={gift.beats} active={beat}/>
      <div className="cy-actions">
        {beat >= 0 && <span>{beat + 1} · {t(CUES[gift.beats[beat]])}</span>}
        <button className="cy-primary" onClick={play}>{beat < 0 ? <CirclePlay/> : <Square/>}
          {t(beat < 0 ? "播放年礼|Play gift" : "停止|Stop")}</button>
      </div>
      {gifts.length > 1 && <label className="cy-library">{t("切换年礼|Choose gift")}
        <select value={gift.id} onChange={e => { sound.stop(); choose(e.target.value); }}>
          {gifts.map(g => <option value={g.id} key={g.id}>{giftName(g,t)}</option>)}
        </select>
      </label>}
    </div>
  </div>;
}

export default function Journal({ book, area, t, sound, choose, visit, openPhoto }) {
  const saved = chosenGift(book);
  const shots = photoIds.filter(id => book.photos[id]);
  const [page, setPage] = useState(openPhoto && shots.includes(openPhoto) ? 1 : saved ? 0 : shots.length ? 1 : 2);
  const [current, setCurrent] = useState(shots.includes(openPhoto) ? openPhoto : shots[0]);
  function stamp(id) {
    const acquired = book.done.includes(id);
    return <button key={id} data-earned={acquired} onClick={() => visit(id,false)}>
      <span>{t(area.stops[id].label)}</span>
      <small>{acquired ? t(area.stops[id].prize) : t("前往|Visit")}</small>
    </button>;
  }
  const count = ids => ids.filter(id => book.done.includes(id)).length + " / " + ids.length;
  return <>
    <div className="cy-tabs">
      {[["年礼|Gifts", Music2], ["相册|Photos", BookOpen], ["足迹|Visits", MapPin]].map(([heading, Icon], i) =>
        <button key={i} aria-pressed={page === i} onClick={() => setPage(i)}><Icon/>{t(heading)}</button>)}
    </div>
    {page === 0 && (saved
      ? <Player key={saved.id} gift={saved} gifts={book.gifts} choose={choose} t={t} sound={sound}/>
      : <div className="cy-blank"><h3>{t("把鼓声带回家|Bring a beat home")}</h3>
        <p>{t("去合鼓堂接一段鼓点，或到年礼坊拓一张年笺。任选一种都能收下潮阳印章。|Record a duet or print a card. Either earns the Chaoyang stamp.")}</p>
        <div className="cy-actions">{["drum","card"].map(id =>
          <button key={id} onClick={() => visit(id,false)}>{t(area.stops[id].label)}</button>)}</div>
      </div>)}
    {page === 1 && (current ? <>
      <div className="cy-pills">{shots.map(id => <button key={id} aria-pressed={current === id}
        onClick={() => setCurrent(id)}>{t(photoTitles[id])}</button>)}</div>
      <Photo id={current} t={t} src={book.photos[current]}/>
      <small>{t("每个机位保留最近一张，喜欢的照片可以另存。|The latest shot per location stays here. Download any you want to keep.")}</small>
    </> : <div className="cy-blank"><p>{t("听头鼓收下开场年笺，或沿街拍照留念。|Hear the opening beats for your first print or take a street photo.")}</p></div>)}
    {page === 2 && <>
      <div className="cy-count"><span>{t("潮阳六景|Six scenes")}　{count(MAIN)}</span>
        {saved && <b>{t("潮阳印|Stamped")}</b>}</div>
      <div className="cy-stamps">{MAIN.map(stamp)}</div>
      <div className="cy-count cy-extras">{t("街坊支线|Side trips")}　{count(EXTRAS)}</div>
      <div className="cy-stamps">{EXTRAS.map(stamp)}</div>
    </>}
    <div className="cy-storage">{t("存于此浏览器 · 同款年礼仅保留最新一份|On this browser · Repeating a print or tune replaces that version")}</div>
  </>;
}
