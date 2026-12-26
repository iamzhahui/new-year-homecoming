import { useEffect, useRef, useState } from "react";
import { BellRing, ChevronsRight, Pause, Play, X } from "lucide-react";
import { deliveries } from "./post.mjs";
import { byId } from "./valley.mjs";

import Hands from "./Hands.jsx";
import { handover } from "./parcel.mjs";

export default function PostRide({ api, tr, book, save, close, viewSwitch }) {
  const [ride, set] = useState(null);
  const [horse] = useState(book.horse);
  const recorded = useRef(-1);
  useEffect(() => {
    const game = api.current;
    if (!game) return;
    game.post(horse, set);
    return () => game.endPost();
  }, [api, horse]);
  useEffect(() => {
    if (!ride?.deliveries.length || recorded.current >= ride.deliveries.length) return;
    recorded.current = ride.deliveries.length;
    save(null, { parcels: [...new Set([...book.parcels, ...ride.deliveries])] });
  }, [ride, save, book.parcels]);
  if (!ride) return null;
  const act = (name, value) => api.current.postAction(name, value);
  const stop = deliveries[ride.index];
  if (ride.phase !== "ride")
    return <Hands {...{ api, tr, close }} key={ride.index} game={handover} mode={ride.index} action={act} />;
  return (
    <div className="hem-immersive hem-post">
      <div className="hem-scene-top">
        <button onClick={close}>
          <X />
          {tr("下车|Leave")}
        </button>
        <b>
          {tr("爬犁送年礼|Sleigh gifts")}　{ride.deliveries.length} / 3
        </b>
      </div>

      {viewSwitch}
      <div className="hem-next">
        {ride.paused ? tr("停在雪道边|Paused") : tr(byId[stop.place].name)} <small>{ride.remain} m</small>
      </div>
      <div className="hem-post-drive">
        <div className="hem-post-directions">
          {[
            ["左看|Left", 0.96],
            ["向前|Front", 0],
            ["右看|Right", -0.96],
          ].map(([label, v]) => (
            <button key={v} aria-pressed={ride.orbit === v} onClick={() => act("view", v)}>
              {tr(label)}
            </button>
          ))}
        </div>
        <div className="hem-ski-pad">
          <button onClick={() => act("pause")}>
            {ride.paused ? <Play /> : <Pause />}
            {tr(ride.paused ? "继续|Go" : "停一停|Pause")}
          </button>
          <button onClick={() => act("ring")}>
            <BellRing />
            {tr("摇铃|Ring")}
          </button>
          <button aria-pressed={ride.swift} onClick={() => act("fast")}>
            <ChevronsRight />
            {tr(ride.swift ? "慢慢走|Slow" : "跑快点|Trot")}
          </button>
        </div>
      </div>
    </div>
  );
}
