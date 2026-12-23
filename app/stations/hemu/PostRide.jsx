import { useEffect, useRef, useState } from "react";
import { BellRing, ChevronRight, ChevronsRight, Hand, Leaf, Pause, Play, ShoppingBasket, X } from "lucide-react";
import { deliveries } from "./post.mjs";
import { byId } from "./valley.mjs";

const gifts = [
  ["jam", "果酱|Jam", ShoppingBasket],
  ["mittens", "厚手套|Mittens", Hand],
  ["cones", "松果串|Pine cones", Leaf],
];

export default function PostRide({ api, tr, book, save, close }) {
  const [ride, set] = useState(null);
  const [horse] = useState(book.horse);
  const recorded = useRef(-1);
  useEffect(() => {
    const game = api.current;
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
  const moving = ride.phase === "ride",
    finish = ride.phase === "finish";
  return (
    <section className="hem-immersive hem-post">
      <div className="hem-scene-top">
        <button onClick={close}>
          <X />
          {tr("下车|Leave")}
        </button>
        <b>
          {tr("爬犁送年礼|Sleigh gifts")}　{ride.deliveries.length} / 3
        </b>
      </div>
      {moving ? (
        <>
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
        </>
      ) : (
        <div className="hem-dock hem-paper">
          <small className="hem-tag">
            {tr(byId[stop.place].name)} · {tr(stop.to)}
          </small>
          <h3>
            {tr(
              finish
                ? "三家灯亮，年礼送到！|Three homes aglow!"
                : ride.phase === "offer"
                  ? "这一站送什么？|Which gift?"
                  : "年礼收到了！|Delivered!",
            )}
          </h3>
          <p>{tr(ride.phase === "offer" ? stop.wish : stop.reply)}</p>
          {ride.phase === "offer" ? (
            <>
              {ride.wrong && (
                <small role="status">{tr("看看还带了什么，再挑一件。|Try a different gift.")}</small>
              )}
              <div className="hem-options">
                {gifts.map(([id, label, Icon]) => (
                  <button key={id} onClick={() => act("offer", id)}>
                    <Icon />
                    {tr(label)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button className="hem-red" onClick={finish ? close : () => act("depart")}>
              {finish
                ? tr("下车逛面包房|Visit the bakery")
                : tr("下一站|Next stop") + " · " + tr(byId[deliveries[ride.index + 1].place].name)}
              <ChevronRight />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
