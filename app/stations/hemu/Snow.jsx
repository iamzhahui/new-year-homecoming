import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Crosshair, Hand, RotateCcw, Shield, Snowflake } from "lucide-react";
import { Panel, Swatches } from "./Controls.jsx";
import { clamp } from "./valley.mjs";

function Roll({ tr, book, api, save, close, note, back }) {
  const [colour, pick] = useState(book.snowman?.colour ?? 0);
  const [hat, wear] = useState(book.snowman?.hat ?? 0);
  const [amount, roll] = useState(0);
  const last = useRef(null);
  useEffect(() => {
    api.current.roll({ colour, hat, amount });
  }, [api, colour, hat, amount]);
  useEffect(() => {
    const game = api.current;
    return () => game.roll(null);
  }, [api]);
  const done = amount >= 2;
  function finish() {
    save("snow", { snowman: { colour, hat } });
    api.current.cue("win");
    note("团圆雪人留在空地，随时能回来找它|Your snow friend will stay here");
    close();
  }
  return (
    <div className="hem-immersive">
      <div className="hem-scene-top">
        <button onClick={back}>
          <ArrowLeft />
          {tr("回空地|Back")}
        </button>
      </div>
      <div className="hem-dock hem-paper">
        <h3>
          {tr(
            done
              ? "穿戴好过新年|Dress for New Year"
              : amount < 1
                ? "先滚一个大雪球|Roll a big snowball"
                : "再滚一个小脑袋|Roll a little head",
          )}
        </h3>
        {!done ? (
          <>
            <p>
              {tr("在雪道上来回滑动，或用下面的按钮滚球。|Swipe back and forth on the strip or use the button.")}
            </p>
            <div
              className="hem-roll"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = e.clientX;
              }}
              onPointerMove={(e) => {
                if (last.current === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const d = Math.abs(last.current - e.clientX) / e.currentTarget.clientWidth;
                last.current = e.clientX;
                roll((n) => clamp(n + d * 0.59, 0, 2));
              }}
              onLostPointerCapture={() => {
                last.current = null;
              }}
            >
              <i style={{ left: (amount < 1 ? amount : 2 - amount) * 83 + "%" }} />
              <b>{Math.round(amount * 50)}%</b>
            </div>
            <button
              className="hem-plain"
              onClick={() => {
                roll(Math.min(2, amount + 0.334));
                api.current.cue("snow");
              }}
            >
              <Snowflake />
              {tr("滚一滚|Roll")}
            </button>
          </>
        ) : (
          <>
            <Swatches tr={tr} value={colour} change={pick} />
            <div className="hem-options">
              {["绒球帽|Pom-pom", "小礼帽|Top hat"].map((s, i) => (
                <button key={s} aria-pressed={hat === i} onClick={() => wear(i)}>
                  {tr(s)}
                </button>
              ))}
            </div>
            <button className="hem-red" onClick={finish}>
              {tr("系好围巾|Tie the scarf")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Fight({ api, tr, book, save, back, close }) {
  const [match, set] = useState({ score: [0, 0] });
  const [round, next] = useState(1);
  const finished = useRef(false);
  useEffect(() => {
    finished.current = false;
    const game = api.current;
    game.match(set);
    return () => game.match(null);
  }, [api, round]);
  const [you, rival] = match.score;
  const done = you >= 3 || rival >= 3;
  useEffect(() => {
    if (!done || finished.current) return;
    finished.current = true;
    save("snow", { snowHits: book.snowHits + you });
  }, [book, done, save, you]);
  if (done)
    return (
      <Panel
        title={tr(you >= 3 ? "你先命中三球！|Three hits for you!" : "多多赢了这一局|Duoduo won this round")}
        {...{ tr, close }}
      >
        <div className="hem-figures">
          <div>
            <b>{you}</b>
            {tr("你|You")}
          </div>
          <div>
            <b>{rival}</b>
            {tr("多多|Duoduo")}
          </div>
        </div>
        <div className="hem-row">
          <button className="hem-plain" onClick={back}>
            {tr("回空地|Meadow")}
          </button>
          <button
            className="hem-red"
            onClick={() => {
              set({ score: [0, 0] });
              next((n) => n + 1);
            }}
          >
            <RotateCcw />
            {tr("再来一局|Again")}
          </button>
        </div>
      </Panel>
    );
  const message = match.duck
    ? "躲好啦！|In cover"
    : match.incoming
      ? "雪球来了，快躲！|Duck now!"
      : match.status === "hit"
        ? match.hit
          ? "被砸中了|You got hit"
          : "打中了！|A hit!"
        : match.status === "miss"
          ? match.hit
            ? "躲过去了|Dodged!"
            : "提前一点扔|Aim a little ahead"
          : "点多多扔雪球 · 先中三球获胜|Tap Duoduo to throw · First to three";
  return (
    <div className="hem-immersive hem-fight">
      <div
        className="hem-aim"
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          api.current.throwBall({
            x: (2 * (e.clientX - r.left)) / r.width - 1,
            y: 1 - (2 * (e.clientY - r.top)) / r.height,
          });
        }}
      />
      <div className="hem-scene-top">
        <button onClick={back}>
          <ArrowLeft />
          {tr("离开|Leave")}
        </button>
        <b>
          {tr("你|You")} {you}　·　{rival} {tr("多多|Duoduo")}
        </b>
      </div>
      <div className={"hem-next" + (match.incoming ? " hem-danger" : "")}>{tr(message)}</div>
      <div className="hem-ski-pad">
        <button onClick={() => api.current.dodge()}>
          <Shield />
          {tr("躲开|Duck")} S
        </button>
        <button onClick={() => api.current.throwBall()}>
          <Crosshair />
          {tr("瞄准投球|Throw")} E
        </button>
      </div>
    </div>
  );
}
export default function Snow(props) {
  const { tr, book, close } = props;
  const [mode, go] = useState(null);
  const back = () => go(null);
  if (mode === "roll") return <Roll {...props} back={back} />;
  if (mode === "fight") return <Fight {...props} back={back} />;
  return (
    <Panel
      tr={tr}
      title={tr("雪人空地|Snow meadow")}
      tag={tr("邻家伙伴 · 多多|Duoduo · neighbour")}
      close={close}
    >
      <p>
        {tr(
          "这里雪厚，够堆好几个雪人。来和我打一场？我起手的时候，躲到雪堆后面。|Plenty of snow here! Up for a snowball fight? Duck behind the drift when I throw.",
        )}
      </p>
      <button className="hem-plain" onClick={() => go("roll")}>
        <Snowflake />
        {tr(book.snowman ? "重堆一个雪人|Rebuild snow friend" : "堆个团圆雪人|Build a snow friend")}
      </button>
      <button className="hem-red" onClick={() => go("fight")}>
        <Hand />
        {tr("来打雪仗|Snowball fight")}
      </button>
    </Panel>
  );
}
