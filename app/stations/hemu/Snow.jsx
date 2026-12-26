import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Crosshair, Shield } from "lucide-react";
import Hands from "./Hands.jsx";
import { meadow } from "./meadow.mjs";

function Fight({ api, tr, book, save, back, close, viewSwitch }) {
  const [match, set] = useState({ score: [0, 0] });
  const [round, next] = useState(1);
  const finished = useRef(false);
  useEffect(() => {
    finished.current = false;
    const game = api.current;
    if (!game) return;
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
      <div className="hem-immersive">
        <div className="hem-scene-top">
          <button onClick={back}>
            <ArrowLeft />
            {tr("回空地|Meadow")}
          </button>
          <b>
            {tr("你|You")} {you}　·　{rival} {tr("多多|Duoduo")}
          </b>
        </div>
        <div className="hem-cue">
          <div className="hem-line">
            {tr(you >= 3 ? "你先命中三球！|Three hits for you!" : "多多赢了这一局|Duoduo won this round")}
          </div>
          <div className="hem-action-row">
            <button onClick={close}>{tr("回村|Return")}</button>
            <button
              aria-pressed="true"
              onClick={() => {
                set({ score: [0, 0] });
                next((n) => n + 1);
              }}
            >
              {tr("再来一局|Again")}
            </button>
          </div>
        </div>
      </div>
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
      {viewSwitch}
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
  const [mode, go] = useState("field");
  if (mode === "fight") return <Fight {...props} back={() => go("field")} />;
  return <Hands {...props} game={meadow} action={go} />;
}
