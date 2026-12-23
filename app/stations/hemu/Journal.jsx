import { BookOpen, Camera, Check, ChevronRight, Download, MapPin, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { byId, places } from "./valley.mjs";
import { courses } from "./course.mjs";
import { lights } from "./solar.mjs";
import { Ribbon } from "./Inn.jsx";
import { horseColours } from "./figures.mjs";

function exportPhoto(photo) {
  const a = document.createElement("a");
  a.download = "禾木-哈登-" + photo.time.replace(":", "") + ".jpg";
  a.href = photo.url;
  a.click();
}

export function PhotoStation({ api, book, save, tr, close, note, setting, prefs, status, goHome }) {
  const [pan, move] = useState(0.02);
  const [zoom, scale] = useState(1);
  const [shot, set] = useState(null);
  const [shown, pose] = useState(false);
  useEffect(() => {
    api.current.photo({ pan, zoom, shown });
  }, [api, pan, zoom, shown]);
  useEffect(() => {
    const game = api.current;
    return () => game.photo(null);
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
      <section className="hem-paper hem-card">
        <div className="hem-page-top">
          <h2>{tr("哈登留影|Haden postcard")}</h2>
          <button className="hem-x" onClick={close} aria-label={tr("关闭|Close")}>
            <X />
          </button>
        </div>
        {/* Local canvas data URL. The station also runs without a Next image service. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hem-print" alt={tr("禾木雪村全景|Hemu village")} src={shot.url} />
        <p>
          {tr(
            "照片和团圆章已收进手账。顺东边的灯笼，可以走回客栈。|Photo and seal saved. The eastern lanterns lead to the inn.",
          )}
        </p>
        <div className="hem-row">
          <button className="hem-plain" onClick={() => set(null)}>
            <RotateCcw />
            {tr("重拍|Retake")}
          </button>
          <button className="hem-red" onClick={() => exportPhoto(shot)}>
            <Download />
            {tr("保存照片|Save photo")}
          </button>
        </div>
        <button className="hem-link" onClick={goHome}>
          {tr("沿东岸回客栈|Return to the inn")}
        </button>
      </section>
    );
  return (
    <div className="hem-immersive hem-photo">
      <div className="hem-scene-top">
        <button onClick={close}>
          <X />
          {tr("收起|Back")}
        </button>
        <b>
          {status.time} · {tr(prefs.light === "live" ? "北京时间|Beijing" : "回放|Replay")}
        </b>
      </div>
      <div className="hem-photo-controls">
        <div className="hem-phases">
          {lights.map(([id, label]) => (
            <button key={id} aria-pressed={prefs.light === id} onClick={() => setting({ light: id })}>
              {tr(label)}
            </button>
          ))}
        </div>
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
          <button className="hem-shutter" onClick={capture} aria-label={tr("按下快门|Take picture")}>
            <Camera />
          </button>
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
        <button onClick={() => pose(!shown)}>
          {tr(shown ? "只看风景|Landscape" : "和雪村合影|Join the photo")}
        </button>
        {book.bread && !book.bread.shared && (
          <button
            onClick={() => {
              save("oven", { bread: { ...book.bread, shared: true } });
              note("和阿晴分了面包，暖乎乎的|You shared the warm bread with Qing");
            }}
          >
            {tr("分面包给阿晴|Share bread")}
          </button>
        )}
      </div>
    </div>
  );
}
export function Journal({ tr, book, close, showMap }) {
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
      <div className="hem-collection">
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
            <div key={id} className="hem-line">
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
