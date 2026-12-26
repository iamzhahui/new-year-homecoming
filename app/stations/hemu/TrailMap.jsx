import { memo, useId, useState } from "react";
import {StationMapSurface} from "../../station-ui/StationUI.jsx";
import { ArrowRight, PawPrint, Check, Footprints, MapPin, Navigation, Signpost, X } from "lucide-react";
import { bridges, buildings, byId, distance, places, river, route, trails, trunks } from "./valley.mjs";

import { rideStops, through } from "./valley.mjs";
import { deliveries, initialDistance, sample } from "./post.mjs";

import { pack } from "./dogs.mjs";
import { searches, searchPath, corral } from "./flock.mjs";

const dogTrails = searches.map((_, i) => searchPath(i));
const pathLength = (line) => Math.round(line.slice(1).reduce((sum, p, i) => sum + distance(line[i], p), 0));
const tours = {
  post: {
    label: "爬犁送礼|Sleigh",
    title: "马拉爬犁送年礼|Sleigh deliveries",
    hint: "从雪地马厩出发，过两座桥，听三户人家说说年愿，送对礼物点亮灯笼。|Start at the stables. Cross both bridges and light the lanterns with gifts for three homes.",
    ids: ["stable", "bridge", "hut", "east", "inn", "oven"],
    line: Array.from({ length: 144 }, (_, i) =>
      sample(initialDistance + (i / 143) * (deliveries.at(-1).metre - initialDistance)),
    ),
  },
  ride: {
    label: "骑马上山|Ride",
    title: "骑马去哈登观景台|Ride to Haden",
    hint: "牵马过禾木桥，穿白桦林，绕上长坡看雪村。你随时可以接过缰绳。|Cross Hemu Bridge and ride through the birches up to Haden. Take over whenever you like.",
    ids: ["stable", ...rideStops],
    line: through(byId.stable.pos, rideStops),
  },
};

const channel = Array.from({ length: 72 }, (_, i) => [i * 2 - 72, river(i * 2 - 72)]);
const points = (path) => path.map(([x, z]) => x.toFixed(2) + "," + z.toFixed(2)).join(" ");
const pinSize = 3.35;
const landLabels = [
  [0, -36, "哈登山坡|Haden"],
  [11, 35, "老村|Village"],
  [-35, -15, "桦林|Birches"],
];

const Country = memo(function Country({ uid, mini, tr }) {
  return (
    <>
      <defs>
        <linearGradient id={uid + "base"} x2="0" y2="1">
          <stop stopColor="#b7d0da" />
          <stop offset=".53" stopColor="#edf3ef" />
          <stop offset="1" stopColor="#fbf0d8" />
        </linearGradient>
        <linearGradient id={uid + "stream"} x2=".9" y2="0">
          <stop stopColor="#78b4c5" />
          <stop offset=".58" stopColor="#5392a3" />
          <stop offset="1" stopColor="#76aabb" />
        </linearGradient>
        <g id={uid + "pine"}>
          <path d="M0 0v-1.2" stroke="#815e4c" strokeWidth=".39" />
          <path d="M0-4.6-1.4-1h2.8Z" fill="#5e847d" />
          <path d="M0-4.75-1.03-2.1 0-2.56l.75.42Z" fill="#fffef4" />
        </g>
      </defs>
      <rect x="-72" y="-67" width="144" height="133" fill={"url(#" + uid + "base)"} />
      <path
        d="M-70-54-53-64-43-54-19-68-11-57 5-62 16-53 33-64 53-51 71-64V-23L43-31 29-44 3-49-17-43-36-47-72-24Z"
        fill="#7c9fb4"
        opacity=".4"
      />
      <path d="M-69-33-52-61-41-47-29-63-20-51-10-56 6-47 31-62 43-43 49-51 72-31V-69H-71Z" fill="#e2edf1" />
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M-75 ${-52 + i * 4.1}Q-55 ${-38 + i * 4} -29 ${-56 + i * 4.35}T17 ${-58 + i * 4.6}T75 ${-46 + i * 3.5}`}
          stroke="#eaf4f7"
          strokeWidth=".37"
          fill="none"
          opacity=".95"
        />
      ))}
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <polyline points={points(channel)} stroke="#eaf8fc" strokeWidth="12.4" />
        <polyline points={points(channel)} stroke={"url(#" + uid + "stream)"} strokeWidth="10.1" />
        <polyline points={points(channel)} stroke="#9bc9d0" strokeWidth=".46" strokeDasharray="2 1.5 4 3" />
        {bridges.map((x) => (
          <g key={x}>
            <rect x={x - 2.8} y={river(x) - 7.6} width="5.6" height="15.2" fill="#aa754f" />
            <path
              d={`M${x},${river(x) - 7.3}v14.6`}
              stroke="#f9dab4"
              strokeWidth="4.4"
              strokeDasharray=".52 .76"
            />
          </g>
        ))}
        {trails.map((line, i) => (
          <polyline
            key={i}
            points={points(line)}
            stroke={mini ? "#ad8762" : "#fffdf4"}
            strokeWidth={mini ? 1.38 : 2.13}
          />
        ))}
        {!mini &&
          trails.map((line, i) => (
            <polyline key={i} points={points(line)} stroke="#b88d62" strokeWidth=".5" strokeDasharray=".64 .84" />
          ))}
      </g>
      {trunks
        .filter(([, , name], i) => i % (mini ? 4 : name === "birch" ? 3 : 2) === 0)
        .map(([x, z, , s], i) => (
          <use key={i} href={"#" + uid + "pine"} transform={`translate(${x},${z}) scale(${s})`} opacity=".82" />
        ))}
      {buildings.map(([x, z, , s], i) => (
        <g key={i} transform={`translate(${x},${z}) scale(${s})`}>
          <path d="M-2.7-1.5h5.4v3.9h-5.4Z" fill="#92573d" />
          <path d="M-3.7-.8 0-4 3.7-.8" fill="#79392d" stroke="#fffdf7" strokeWidth=".93" />
          <path d="M-2 0h1.2v1.4H-2ZM.7 0h1.2v1.4H.7Z" fill="#ffce72" />
        </g>
      ))}
      {!mini && (
        <g textAnchor="middle" fontSize="2.26" fontWeight="700" fill="#4a6572">
          {landLabels.map(([x, z, t]) => (
            <text key={t} x={x} y={z}>
              {tr(t)}
            </text>
          ))}
          <text x="-1" y="-4.24" fill="#e3f7ff" letterSpacing="1" transform="rotate(5)">
            {tr("禾木河|HEMU RIVER")}
          </text>
        </g>
      )}
    </>
  );
});

export function Atlas({ status, selected, choose, done = [], mini = false, tr, tour }) {
  const uid = useId().replaceAll(":", "");
  const dest = byId[selected];
  const live = mini ? status.search : null;
  const pup = tour?.pup ?? live?.i;
  const line = tour?.line || (live ? dogTrails[pup] : dest && !mini ? route(status.pos, dest.pos) : []);
  const here = pup == null && !mini && places.find((p) => distance(p.pos, status.pos) < 5);
  const marker = here ? here.pos : status.pos;
  return (
    <svg
      className="hem-atlas"
      viewBox="-66 -64 132 124"
      preserveAspectRatio={mini ? "xMidYMid slice" : "xMidYMid meet"}
      aria-label={tr("禾木雪村游览图|Map of Hemu")}
      role={mini ? "img" : "group"}
    >
      <Country {...{ uid, mini, tr }} />
      <polyline
        points={points(status.track)}
        fill="none"
        stroke="#496c81"
        strokeWidth={mini ? 1.45 : 0.92}
        opacity=".83"
        strokeLinecap="round"
        strokeDasharray="1.2 1.2"
      />
      {dest && (
        <polyline
          points={points(line)}
          fill="none"
          stroke="#bd4633"
          strokeWidth={tour ? 1.53 : 1.1}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={tour ? "4.2 1.07" : "1.5 1.4"}
        />
      )}
      {pup == null &&
        places.map((p, i) => {
          const name = tr(p.name),
            active = tour ? tour.ids.includes(p.id) : p.id === selected;
          return mini ? (
            <circle
              key={p.id}
              cx={p.pos[0]}
              cy={p.pos[1]}
              r={active ? 4 : 2.3}
              fill={active ? "#c73924" : "#704735"}
              stroke="#fff8de"
              strokeWidth="1.2"
            />
          ) : (
            <g
              key={p.id}
              className="hem-map-pin"
              transform={`translate(${p.pos[0]},${p.pos[1]})`}
              role="button"
              opacity={tour && !active ? 0.42 : 1}
              tabIndex={0}
              aria-pressed={active}
              aria-label={name}
              onClick={() => choose(p.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  choose(p.id);
                }
              }}
            >
              <circle r="5.8" fill="transparent" />
              {active && tour && <circle r="5" fill="#ffefbd" stroke="#ae3e19" strokeWidth=".38" />}
              <circle
                r={active ? pinSize + 0.57 : pinSize}
                fill={active ? "#b73320" : done.includes(p.id) ? "#357467" : "#213e51"}
                stroke="#fff5d9"
                strokeWidth=".54"
              />
              <text fill="#fff7e0" textAnchor="middle" y="1.13" fontSize="3.2" fontWeight="700">
                {tour ? (active ? tour.ids.indexOf(p.id) + 1 : "") : i + 1}
              </text>
            </g>
          );
        })}
      {pup != null && (
        <>
          <g transform={`translate(${corral.join(",")})`} fill="#2d7667" stroke="#fff5db" strokeWidth=".61">
            <path d="M-5 0L0-5 5 0V4H-5Z" />
            <path d="M-1.4 4V0H1.4V4" fill="#fff5db" />
          </g>
          {(!live || !live.back) && (
            <g transform={`translate(${searches[pup].lost.join(",")})`}>
              <circle r="5.65" fill="#edb745" stroke="#fff7e0" strokeWidth=".71" />
              <path fill="#73432d" d="M-2-1Q-7-3-4 .6L-2.8 1C-2.4 5 2.4 5 2.8 1L4 .6Q7-3 2-1Z" />
              <path fill="#fff9eb" d="M-2.7-.4C-5-2-2-4-1.5-3.4Q0-5 1.5-3.4C3-4 4-1 2.7-.4Z" />
            </g>
          )}
          <g transform={`translate(${(live?.at || pack[pup].home).join(",")})`}>
            <circle r="4.99" fill="#154956" stroke="#fff7e0" strokeWidth=".8" />
            <g fill="#fff1cd">
              <ellipse cy="1.5" rx="2.4" ry="1.84" />
              {[-2.76, -0.95, 0.95, 2.76].map((x) => (
                <ellipse key={x} cx={x} cy={Math.abs(x) > 2 ? -1 : -2.16} rx=".741" ry="1.083" />
              ))}
            </g>
          </g>
          {!mini &&
            [
              [pack[pup].home, pack[pup].name],
              [searches[pup].lost, searches[pup].name],
              [corral, "羊圈|Fold"],
            ].map(([[x, z], name]) => (
              <text
                key={name}
                x={x}
                y={z - 7.1}
                fontSize="4.3"
                fontWeight="700"
                textAnchor="middle"
                fill="#213f4a"
                stroke="#fff6dd"
                strokeWidth="1.86"
                paintOrder="stroke"
              >
                {tr(name)}
              </text>
            ))}
        </>
      )}
      <g
        transform={`translate(${marker[0]},${marker[1]}) rotate(${(status.yaw * 180) / Math.PI})`}
        pointerEvents="none"
      >
        {here ? (
          <circle r="5.57" stroke="#d04128" strokeWidth=".79" fill="none" />
        ) : (
          <circle r={mini ? 5.4 : 2.2} stroke="#fff" strokeWidth={mini ? 1.83 : 0.76} fill="#cb402b" />
        )}
        <path
          d={mini ? "M0-13-4-7H4Z" : here ? "M0-9.33-2.08-5.83H2.08Z" : "M0-6-2.1-3.15H2.1Z"}
          fill="#c83320"
          stroke="#fff"
          strokeWidth=".62"
        />
      </g>
    </svg>
  );
}

export default function TrailMap({ tr, status, done, close, go, initial, setup, lambs, meet }) {
  const [id, setPlace] = useState(initial || status.destination || "stable");
  const [mode, setMode] = useState(status.search ? "find" : "village");
  const [index, chooseDog] = useState(
    status.search?.i ??
      Math.max(
        0,
        searches.findIndex((_, i) => !lambs.includes(i)),
      ),
  );
  const hunt = mode === "find";
  const { place, name, where } = searches[index];
  const ongoing = hunt && status.search?.i === index;
  const tour = hunt ? { pup: index, line: dogTrails[index], label: "雪地寻羊|Find lambs" } : tours[mode];
  function select(place) {
    setPlace(place);
    setMode("village");
  }
  const dest = byId[id];
  const length = pathLength(tour?.line || route(status.pos, dest.pos));
  return (
    <div className="hem-chart hem-paper" role="dialog" aria-label={tr("雪村地图|Valley map")}>
      <div className="hem-page-top">
        <h2>
          <Signpost />
          {tr("雪村地图|Valley map")}
        </h2>
        <button className="hem-x" aria-label={tr("关闭|Close")} onClick={close}>
          <X />
        </button>
      </div>
      <div className="hem-route-switch" role="group" aria-label={tr("游览路线|Routes")}>
        {["village", "find", "post", "ride"].map((key) => (
          <button key={key} type="button" aria-pressed={key === mode} onClick={() => setMode(key)}>
            {tr(key === "find" ? "雪地寻羊|Lambs" : tours[key]?.label || "自由逛村|Village")}
          </button>
        ))}
      </div>
      <div className="hem-chart-grid">
        <div className="hem-cartography">
          <StationMapSurface><Atlas tr={tr} status={status} selected={id} tour={tour} choose={select} done={done} /></StationMapSurface>
          <div className="hem-map-ruler">
            <Navigation size={13} />
            {tr("当前位置|You")}
            <i />
            {tr(tour?.label || "步行路线|Trail")}
          </div>
        </div>
        <div className="hem-map-panel">
          {hunt && (
            <div className="hem-place-list hem-pack">
              {searches.map((trail, i) => (
                <button key={trail.place} type="button" onClick={() => chooseDog(i)} aria-pressed={i === index}>
                  <span>{lambs.includes(i) ? <Check size={15} /> : <PawPrint size={15} />}</span>
                  {tr(pack[i].name)}
                  <small>
                    {tr(byId[trail.place].name)}　·　{tr(trail.name)}
                  </small>
                </button>
              ))}
            </div>
          )}
          {tour && !hunt && (
            <div className="hem-place-list hem-waypoints">
              {tour.ids.map((place, i) => (
                <button key={place} onClick={() => select(place)}>
                  <span>{i + 1}</span>
                  {tr(byId[place].name)}
                </button>
              ))}
            </div>
          )}
          {!tour && (
            <div className="hem-place-list">
              {places.map((p, i) => (
                <button key={p.id} type="button" onClick={() => select(p.id)} aria-pressed={id === p.id}>
                  <span className={done.includes(p.id) ? "hem-visited" : ""}>{i + 1}</span>
                  {tr(p.name)}
                </button>
              ))}
            </div>
          )}
          <div className="hem-map-info">
            <div className="hem-info-line">
              <h3>{hunt ? tr(pack[index].name) + " · " + tr(where) : tr(tour?.title || dest.action)}</h3>
              <small>{length} m</small>
            </div>
            <p>
              {hunt
                ? tr("跟着爪印找到|Follow the paw prints to ") +
                  tr(name) +
                  tr(
                    "，喂一把草，系上小铜铃，送它回马厩旁过年。|. Offer hay, tie on a bell and walk home to the fold.",
                  )
                : tr(tour?.hint || dest.hint)}
            </p>
            <div className="hem-row">
              {hunt ? (
                <>
                  <button
                    className="hem-plain"
                    onClick={() => (status.near === place || ongoing ? close() : go(place, false))}
                  >
                    <Footprints />
                    {tr(byId[place].name)}
                  </button>
                  <button className="hem-red" onClick={() => (ongoing ? close() : meet(index))}>
                    <PawPrint />
                    {ongoing ? tr("接着走|Resume") : tr("去找|Meet ") + tr(pack[index].name)}
                  </button>
                </>
              ) : (
                <>
                  <button className="hem-plain" onClick={() => go(tour ? "stable" : id, false)}>
                    <Footprints />
                    {tr(tour ? "去马厩|To stables" : "带路|Guide me")}
                  </button>
                  <button className="hem-red" onClick={() => (tour ? setup(mode) : go(id, true))}>
                    {status.near === id ? <MapPin /> : <ArrowRight />}
                    {tr(tour ? "选马出发|Choose horse" : status.near === id ? "开始体验|Play" : "直达|Go now")}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <small className="hem-footnote">
        {tr(
          "游戏示意图 · 回村木桥、店铺和路线为创作，吉克普林从老村站换乘。|Game map · Return bridge, shops and routes are fictional. Shuttle to Jikepulin from the village.",
        )}
      </small>
    </div>
  );
}
