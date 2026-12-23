import {
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Download,
  MapPin,
  RotateCcw,
  X,
  Croissant,
  PawPrint,
  UserRound,
  Image as Landscape,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { byId, clamp, places } from "./valley.mjs";
import { courses } from "./course.mjs";
import { lights } from "./solar.mjs";
import { Ribbon } from "./Inn.jsx";
import { pack } from "./dogs.mjs";
import { horseColours } from "./figures.mjs";
import Hands from "./Hands.jsx";
import { sharing } from "./sharing.mjs";

function exportPhoto(photo) {
  const a = document.createElement("a");
  a.download = "禾木-哈登-" + photo.time.replace(":", "") + ".jpg";
  a.href = photo.url;
  a.click();
}

export function PhotoStation(props) {
  const [share, visit] = useState(false);
  if (share) return <Hands {...props} game={sharing} action={() => visit(false)} close={() => visit(false)} />;
  return <Lookout {...props} share={() => visit(true)} />;
}
function Lookout({ api, book, save, tr, close, note, setting, prefs, status, goHome, share }) {
  const [pan, move] = useState(0.02);
  const [zoom, scale] = useState(1);
  const [shot, set] = useState(null);
  const [shown, pose] = useState(false);
  const [lift, elevate] = useState(0);
  const [fine, tune] = useState(false);
  const [friends, invite] = useState(true);
  const pets = shown && book.dogs.length > 0;
  const fingers = useRef(new Map());
  function focus(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = fingers.current;
    v.set(e.pointerId, { x: e.clientX, y: e.clientY, total: 0 });
    if (v.size > 1) for (const p of v.values()) p.total = 100;
  }
  function reframe(e) {
    const v = fingers.current;
    const p = v.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (v.size === 2) {
      const q = [...v.values()].find((other) => other !== p);
      const ratio = Math.hypot(e.clientX - q.x, e.clientY - q.y) / Math.max(9, Math.hypot(p.x - q.x, p.y - q.y));
      scale((z) => clamp(z * ratio, 1, 2.2));
    } else {
      const factor = 1.31 / Math.max(348, e.currentTarget.clientHeight) / zoom;
      move((a) => clamp(a + dx * factor, -0.69, 0.69));
      elevate((b) => clamp(b + dy * factor, -0.179, 0.584));
    }
    p.x = e.clientX;
    p.y = e.clientY;
    p.total += Math.hypot(dx, dy);
  }
  function release(e) {
    const v = fingers.current;
    if (e.type === "pointerup" && v.get(e.pointerId)?.total < 8) {
      api.current.firework(e.clientX, e.clientY);
    }
    v.delete(e.pointerId);
  }
  useEffect(() => {
    if (!api.current) return;
    api.current.photo({ pan, zoom, shown, lift, dogs: shown && friends ? book.dogs : [] });
  }, [api, pan, zoom, shown, lift, friends, book.dogs]);
  useEffect(() => {
    const game = api.current;
    return () => game?.photo(null);
  }, [api]);
  function capture() {
    const time = status.time;
    const url = api.current.postcard(
      time,
      tr("阿勒泰 · 禾木   哈登观景台|Altay · Hemu    Haden lookout"),
      tr(prefs.light === "live" ? "北京时间|Beijing" : "光影回放|Replay"),
    );
    const photo = { url, time, phase: status.phase, live: prefs.light === "live" };
    save("haden", { photo }, "valley");
    api.current.cue("win");
    set(photo);
    if (book.bread && !book.bread.shared)
      note("照片收到了，篮里还有热面包|Photo saved. There's warm bread in your basket");
  }
  if (shot)
    return (
      <div className="hem-immersive hem-souvenir">
        {/* The photograph was taken locally, at the player's chosen camera angle. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={tr("哈登留影|Photo from Haden")} src={shot.url} />
        <div className="hem-scene-top">
          <button onClick={close}>
            <X />
            {tr("收起|Back")}
          </button>
          <b>{tr("已收入手账|Saved in journal")}</b>
        </div>
        <div className="hem-cue">
          <div className="hem-action-row">
            <button onClick={() => set(null)}>
              <RotateCcw />
              {tr("重拍|Retake")}
            </button>
            <button aria-pressed="true" onClick={() => exportPhoto(shot)}>
              <Download />
              {tr("保存照片|Save photo")}
            </button>
            <button onClick={goHome}>{tr("沿东岸回客栈|Return to inn")}</button>
          </div>
        </div>
      </div>
    );
  return (
    <div className="hem-immersive hem-photo">
      <div
        className="hem-lens"
        onPointerDown={focus}
        onPointerMove={reframe}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onWheel={(e) => scale((z) => clamp(z - e.deltaY * 0.002, 1, 2.2))}
      />
      <div key={status.phase + shown + friends} className={shown ? "hem-lens-tip hem-posing" : "hem-lens-tip"}>
        {tr(
          pets && friends
            ? "点自己挥手 · 点狗狗让它看镜头|Tap to wave or get a dog's attention"
            : shown
              ? "点自己挥手 · 拖动取景|Tap yourself to wave"
              : status.phase === "night" && prefs.fireworks && !prefs.still
                ? "轻点夜空放烟花 · 拖动取景|Tap sky for fireworks · Drag to frame"
                : "拖动取景 · 双指或滚轮变焦|Drag to frame · Pinch or scroll to zoom",
        )}
      </div>
      <div className="hem-scene-top">
        <button onClick={close}>
          <X />
          {tr("收起|Back")}
        </button>
        <b>
          {status.time} · {tr(prefs.light === "live" ? "北京时间|Beijing" : "回放|Replay")}
        </b>
      </div>
      <div className="hem-phases">
        {lights.map(([id, label]) => (
          <button key={id} aria-pressed={prefs.light === id} onClick={() => setting({ light: id })}>
            {tr(label)}
          </button>
        ))}
      </div>
      <div className="hem-photo-controls">
        <div className="hem-pose">
          {book.bread && !book.bread.shared && (
            <button onClick={share} aria-label={tr("分面包给阿晴|Share bread")}>
              <Croissant />
              {tr("分面包|Share")}
            </button>
          )}
          <button
            aria-pressed={shown}
            aria-label={tr(shown ? "只看风景|Landscape" : "和雪村合影|Join the photo")}
            onClick={() => {
              pose(!shown);
              elevate(0);
              scale(1);
              move(0.02);
            }}
          >
            {shown ? <Landscape /> : <UserRound />}
            {tr(shown ? "风景|View" : "合影|Pose")}
          </button>
        </div>
        <button className="hem-shutter" onClick={capture} aria-label={tr("按下快门|Take picture")}>
          <Camera />
        </button>
        <div className="hem-pose hem-adjust">
          {pets && (
            <button
              aria-pressed={friends}
              aria-label={tr(friends ? "让狗狗去玩|Without dogs" : "叫狗狗来合影|Call the dogs")}
              onClick={() => invite(!friends)}
            >
              <PawPrint />
              {tr("伙伴|Dogs")}
            </button>
          )}
          <button
            className="hem-tune"
            aria-expanded={fine}
            aria-label={tr("微调取景|Adjust framing")}
            onClick={() => tune((s) => !s)}
          >
            <SlidersHorizontal />
            {zoom.toFixed(1)}×
          </button>
        </div>
        {fine && (
          <div className="hem-framing">
            <label>
              {tr("左 · 右|Pan")}
              <input
                aria-label={tr("取景|Pan")}
                type="range"
                min="-.69"
                max=".69"
                step=".01"
                value={pan}
                onChange={(e) => move(+e.target.value)}
              />
            </label>
            <label>
              {tr("远 · 近|Zoom")}
              <input
                aria-label={tr("变焦|Zoom")}
                type="range"
                min="1"
                max="2.2"
                step=".02"
                value={zoom}
                onChange={(e) => scale(+e.target.value)}
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
export function Journal({ tr, book, close, showMap, meet }) {
  return (
    <div className="hem-paper hem-card hem-journal">
      <div className="hem-page-top">
        <h2>
          <BookOpen />
          {tr("禾木手账|Hemu journal")}
        </h2>
        <button className="hem-x" onClick={close} aria-label={tr("关闭|Close")}>
          <X />
        </button>
      </div>
      <div className="hem-stamp-line">
        <div className={"hem-stamp" + (book.stamps.length ? " hem-earned" : "")}>{tr("禾木|Hemu")}</div>
        <div>
          <h3>{tr(book.stamps.length ? "团圆章已收好|Seal earned" : "带回一枚团圆章|Bring back a seal")}</h3>
          <p>
            {tr(
              "骑马上哈登、拍张村景或滑到终点，任选一种。|Ride to Haden, photograph the village or finish a run.",
            )}
          </p>
        </div>
      </div>
      {book.photo?.url && (
        <div>
          {/* Local canvas data URL. The station also runs without a Next image service. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hem-print" src={book.photo.url} alt={tr("哈登留影|Haden photo")} />
          <button className="hem-link" onClick={() => exportPhoto(book.photo)}>
            <Download />
            {tr("保存留影|Save photo")}
          </button>
        </div>
      )}
      {book.gift ? (
        <div>
          <h3>{tr("羊纹缎带|Ram ribbon")}</h3>
          <Ribbon gift={book.gift} tr={tr} download />
        </div>
      ) : (
        <button className="hem-plain" onClick={() => showMap("inn")}>
          {tr("去客栈织年礼|Weave a ribbon at the inn")}
          <ChevronRight />
        </button>
      )}
      <h3>
        {tr("雪村的大狗|Village dogs")}　{book.dogs.length}/3
      </h3>
      <div className="hem-options">
        {pack.map((dog, i) => (
          <button key={dog.name} onClick={() => meet(i)}>
            {book.dogs.includes(i) ? <Check size={14} /> : <MapPin size={14} />}
            {tr(dog.name)}
          </button>
        ))}
      </div>
      <div className="hem-collection">
        <span>
          {tr("送小羊回家|Lambs home")}　{book.lambs.length}/3
        </span>
        {book.parcels.length > 0 && (
          <span>
            {tr("爬犁送年礼|Sleigh gifts")}　{book.parcels.length}/3
          </span>
        )}
        {book.horse && <span>{tr(horseColours[book.horse.index]?.[0] || "")}</span>}
        {book.snowman && <span>{tr("团圆雪人|Snow friend")}</span>}
        {book.leaf !== null && (
          <span>
            {tr(
              ["红叶 · 左桥孔|Leaf · Left", "红叶 · 中桥孔|Leaf · Centre", "红叶 · 右桥孔|Leaf · Right"][
                book.leaf
              ],
            )}
          </span>
        )}
        {book.prints.map((i) => (
          <span key={i}>{tr(["马蹄印|Hoofprints", "雪靴印|Bootprints", "兔子脚印|Hare tracks"][i])}</span>
        ))}
        {!!book.snowHits && (
          <span>
            {tr("雪仗命中|Snow hits")} × {book.snowHits}
          </span>
        )}
        {book.bread && (
          <span>{tr(book.bread.shared ? "分享了热面包|Bread shared" : "一篮热面包|Warm bread")}</span>
        )}
        {book.tea && <span>{tr("热奶茶|Milk tea")}</span>}
        {book.dry && <span>{tr("暖手套|Dry mittens")}</span>}
      </div>
      {Object.entries(courses).map(([id, c]) => {
        const best = book.best[id];
        return (
          best && (
            <div key={id} className="hem-info-line">
              <b>{tr(c.name)}</b>
              <span>
                {best.points} / {c.targets.length} · {best.time} s {best.assist && tr("辅助|Assist")}
              </span>
            </div>
          )
        );
      })}
      <h3>
        {tr("留下足迹|Trail memories")}　{book.done.length} / {places.length}
      </h3>
      <div className="hem-place-list">
        {places.map((p) => (
          <button key={p.id} onClick={() => showMap(p.id)}>
            <span>{book.done.includes(p.id) ? <Check size={14} /> : <MapPin size={13} />}</span>
            {tr(byId[p.id].name)}
          </button>
        ))}
      </div>
      <small>{tr("手账留在当前浏览器。|Your journal stays in this browser.")}</small>
    </div>
  );
}
