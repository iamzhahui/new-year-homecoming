import { useState, useEffect } from 'react';
import Panorama from './Panorama.jsx';
import { StationMapSurface } from '../../station-ui/StationUI.jsx';
import { destination } from './journeys.mjs';
import {
  Check,
  Footprints,
  Navigation,
  ChevronRight,
  Ship,
  Waves,
  MapPin,
  Sun,
  Store,
  Map as Overview,
} from 'lucide-react';
import { STOPS, BY_ID, REGIONS, TAU, mainland, islandEdge } from './atlas.mjs';

const districtIcons = { coast: Ship, island: Sun, park: Waves, cape: MapPin, town: Store };
const toMap = (region, x, z) => {
  const [a, b, c, d] = REGIONS[region].bounds;
  return [((x - a) * 100) / (c - a), ((z - b) * 100) / (d - b)];
};
const coastPath = Array.from({ length: 75 }, (_, i) =>
  toMap('coast', mainland(i - 37), i - 37).join(',')
).join(' ');
function contour(radius) {
  return Array.from({ length: 90 }, (_, i) => {
    const angle = (i * TAU) / 90;
    let r = 1;
    for (let k = 0; k < 4; k++) {
      const drift = islandEdge(32 + 27.8 * r * Math.cos(angle), -2 + 23.7 * r * Math.sin(angle));
      r += (drift + radius) / 24;
    }
    return toMap('island', 32 + 27.8 * r * Math.cos(angle), -2 + 23.7 * r * Math.sin(angle)).join(',');
  }).join(' ');
}
const island = contour(0);
const land = {
  coast: 'M0 0 L' + coastPath + ' L0 100Z',
  island: 'M' + island + 'Z',
  town: 'M0 0H100V100H0Z',
  cape: 'M0 0H100V75Q84 86 69 77T40 78T0 72Z',
  park: 'M50 5A45 45 0 1 0 50.001 5Z',
};
const groves = {
  island: [
    [34, 37],
    [52, 47],
    [62, 37],
    [41, 52],
    [63, 58],
    [44, 60],
    [70, 46],
  ],
  coast: [
    [16, 28],
    [41, 60],
    [11, 77],
    [35, 14],
    [18, 49],
    [24, 68],
  ],
  cape: [
    [11, 11],
    [18, 45],
    [70, 25],
    [82, 42],
    [51, 21],
    [35, 49],
  ],
  park: [
    [32, 38],
    [44, 23],
    [64, 44],
    [30, 67],
    [58, 75],
    [12, 51],
  ],
  town: [
    [17, 18],
    [33, 62],
    [60, 55],
    [72, 81],
    [87, 21],
  ],
};
const seaLines = [contour(1.65), contour(3.45)];
export function Chart({ mini, region, points, which, select, where, tr, current, book, api }) {
  const [line, draw] = useState(null);
  useEffect(() => {
    if (mini || !current || !where) return;
    const frame = requestAnimationFrame(() => {
      const path = api.current.pathTo?.(which);
      if (path)
        draw({ which, points: [where, ...path].map((p) => toMap(region, p.x, p.z).join(',')).join(' ') });
    });
    return () => cancelAnimationFrame(frame);
  }, [current, where, region, which, api]);
  const [px, py] = toMap(region, where?.x || 0, where?.z || 0);
  return (
    <div className="sy-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="sy-ocean" width="12" height="11" patternUnits="userSpaceOnUse">
            <path d="M1 4q1.25 1.2 2.5 0q1.25 1.2 2.5 0" fill="none" stroke="#dbf8e9" strokeWidth=".36" />
          </pattern>
          <pattern id="sy-land" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r=".28" fill="#b19051" opacity=".38" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#sy-ocean)" />
        {region === 'island' &&
          seaLines.map((d) => (
            <polygon key={d} points={d} fill="none" stroke="#e3f5d7" opacity=".58" strokeWidth=".37" />
          ))}
        <path d={land[region]} fill="#f2dc9c" stroke="#f7f3cb" strokeWidth="1.9" />
        <path d={land[region]} fill="url(#sy-land)" />
        {region === 'island' && (
          <>
            <path d="M33 37Q41 21 64 31T74 55L81 67Q63 76 42 68T28 48Z" fill="#9ebb74" />
            <path d="M21 41L6 41M26 59L10 59" strokeWidth="3" stroke="#b07144" />
            <path
              d="M22 40L35 29 52 25 72 29M35 29L34 54 39 72 64 72 77 71M34 54L23 58"
              fill="none"
              stroke="#fff4ce"
              strokeWidth="1.25"
            />
          </>
        )}
        {region === 'coast' && (
          <>
            <path d="M44 9L42 22 48 39 40 56 51 72 35 93" stroke="#fef5cf" strokeWidth="2.2" fill="none" />
            <path d="M44 50H90" stroke="#b07144" strokeWidth="4" />
            <path d="M68 50H100" stroke="#fff5cb" strokeWidth=".72" strokeDasharray="2 1" />
          </>
        )}
        {region === 'park' && (
          <>
            <circle cx="50" cy="50" r="41" fill="none" stroke="#30999e" strokeWidth="4" />
            <path d="M23 23V53M70 19Q78 20 74 56" strokeWidth="5" stroke="#de7944" fill="none" />
            <rect x="39" y="40" width="22" height="25" rx="5" fill="#5dc1c5" />
          </>
        )}
        {region === 'town' && (
          <>
            <path d="M0 66H100M0 59H100" stroke="#935842" strokeWidth="2.5" />
            <path d="M50 4V100M4 42H96" stroke="#fff4ce" strokeWidth="5" />
            {Array.from({ length: 10 }, (_, i) => (
              <rect
                key={i}
                x={i % 2 ? 59 : 26}
                y={6 + Math.floor(i / 2) * 10}
                width="14"
                height="6"
                rx="1"
                fill="#bb684d"
              />
            ))}
          </>
        )}
        {region === 'cape' && <path d="M24 74L29 58 39 60 44 73M76 80L79 72 83 72 89 79" fill="#a7816a" />}
        {groves[region].map(([x, y]) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <path d="M0 3Q-1 -1 0 -3" fill="none" stroke="#804b32" strokeWidth=".7" />
            <path
              d="M0 -2Q-2 -6 -5 -1Q-2 -2 -.6 -1Q-4 0 -3 2Q-1 1 0 -1Q3 1 3 2Q4 -.5 1 -1Q2 -2 4 -1Q3 -4 0 -2"
              fill="#337455"
            />
          </g>
        ))}
        {current && line?.which === which && (
          <>
            <polyline
              points={line.points}
              stroke="#fff7dd"
              strokeWidth="1.9"
              fill="none"
              strokeLinejoin="round"
            />
            <polyline
              points={line.points}
              stroke="#be4424"
              strokeWidth=".9"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="1 1.6"
            />
          </>
        )}
        {mini&&points.map(p=>{const [x,y]=toMap(region,p.x,p.z);return <circle key={p.id} cx={x} cy={y} r="1.75" fill="#754c39"/>;})}
        {mini&&where&&<circle cx={px} cy={py} r="3.5" fill="#cc381a" stroke="white"/>}
      </svg>
      {!mini&&<>
      <b className="sy-north">
        N<Navigation size={15} fill="currentColor" />
      </b>
      {points.map((p, i) => {
        const [x, y] = toMap(region, p.x, p.z);
        return (
          <button
            key={p.id}
            className="sy-pin"
            style={{ left: x + '%', top: y + '%' }}
            aria-pressed={which === p.id}
            aria-label={tr(p.name)}
            title={tr(p.name)}
            onClick={() => select(p.id)}
          >
            <span>{book.done[p.id] ? <Check size={16} /> : i + 1}</span>
          </button>
        );
      })}
      {current && where && (
        <i
          className="sy-you"
          style={{ left: px + '%', top: py + '%', transform: 'rotate(' + where.yaw + 'rad)' }}
        />
      )}
      </>}
    </div>
  );
}

export default function Map({ state, book, tr, go, api, journey, chooseJourney, visit }) {
  const [all, overview] = useState(!state.route);
  const [which, point] = useState(
    state.route || destination(journey) || state.near || REGIONS[state.region].home
  );
  function select(id) {
    point(id);
    overview(false);
  }
  const stop = BY_ID[which],
    region = stop.region;
  const points = STOPS.filter((p) => p.region === region);
  const current = region === state.region;
  return (
    <>
      <nav className="sy-tabs" aria-label={tr('目的地|Destinations')}>
        <button aria-pressed={all} onClick={() => overview(true)}>
          <Overview size={16} />
          {tr('全图|All')}
        </button>
        {Object.entries(REGIONS).map(([k, r]) => {
          const Icon = districtIcons[k];
          return (
            <button key={k} aria-pressed={!all && region === k} onClick={() => select(r.home)}>
              <Icon size={16} />
              {tr(k === 'park' ? '水世界|Aquaventure' : r.name)}
            </button>
          );
        })}
      </nav>
      {all ? (
        <Panorama {...{ state, tr, select, journey, chooseJourney, visit }} />
      ) : (
        <>
          <div className="sy-map-main">
            <StationMapSurface><Chart {...{ region, points, which, select, current, tr, book, api }} where={state.where} /></StationMapSurface>
            <div className="sy-waypoints">
              {points.map((p, i) => (
                <button key={p.id} aria-pressed={p.id === which} onClick={() => select(p.id)}>
                  <span>{i + 1}</span>
                  {tr(p.name)}
                  {book.done[p.id] && <Check size={15} />}
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          </div>
          <div className="sy-map-go">
            <div>
              <b>{tr(stop.name)}</b>
              <small>{tr(stop.verb)}</small>
            </div>
            {current && (
              <button onClick={() => go(which, true)}>
                <Footprints size={18} />
                {tr('带路|Guide')}
              </button>
            )}
            <button className="sy-primary" onClick={() => go(which, false)}>
              <Navigation size={17} />
              {tr('直达|Go')}
            </button>
          </div>
          <small>
            {tr(
              current
                ? '蓝色箭头是你，虚线是步行路线。移动摇杆就能停止带路。|The arrow marks you. Use the stick to leave the dotted route.'
                : '直达会带你到选中的地点。|Go takes you directly to the selected place.'
            )}
          </small>
        </>
      )}
    </>
  );
}
