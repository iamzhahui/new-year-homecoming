import { useMemo, useState } from "react";
import { Check, Footprints, LocateFixed, MoveRight } from "lucide-react";
import { MAIN, ORDER, distance } from "./district.mjs";
import {StationMapSurface} from "../../station-ui/StationUI.jsx";

const grove = [[-6,14],[-6,6],[-7,0],[4,19],[12,26],[20,26],[24,16],[22,7],[23,-5],
  [10,-32],[19,-31],[23,-36],[39,-37],[43,-53],[50,-36],[68,-39],[77,-37],[90,-37],
  [104,-37],[2,-53],[20,-53],[70,-54],[79,-60],[104,-54],[15,-27],[21,-27],[-7,-26]];
const pinNumber = Object.fromEntries(ORDER.map((name, i) => [name, i + 1]));

function Plan({ area, t, small }) {
  const parade = area.parade.map(([x, y]) => x + "," + -y).join(" ");
  return <>
    <rect x="-160" y="-110" width="420" height="300" fill="#ead8b6"/>
    <g stroke="#c9af83" strokeWidth=".25" fill="#dcc69d">
      {area.blocks.filter(([x, y, r, b]) => r - x > 4 && b - y > 4 && r - x < 50 && b - y < 36)
        .map(([x, y, r, b], i) => <rect key={i} x={x} y={-b} width={r - x} height={b - y} rx={.6}/>)}
      {[-6, 8, 22, 35, 48, 61, 74, 87, 100].map(x =>
        <path key={x} d={`M${x} -36v64m0 30v40`} fill="none" stroke="#d6bd91" strokeWidth=".6"/>)}
    </g>
    <path d="M-15 -36H24V34H8V54H-12V-36ZM35 27H114V80H68V57H35Z" fill="#f6e8c9"/>
    <path d="M25 -65H36V109H25Z" fill="#7ca9a1"/>
    <path d="M26 -48V98M34 -48V98" stroke="#b7d5c4" strokeWidth=".65"/>
    <path d="M0 -36V38Q0 45 7 45H87Q93 45 93 51V65M-22 4H15M-23 17H22M-22 30H14M57 45V26"
      stroke="#c5a671" strokeWidth="11" fill="none" strokeLinejoin="round"/>
    <path d="M0 -36V38Q0 45 7 45H87Q93 45 93 51V65M-22 4H15M-23 17H22M-22 30H14M57 45V26"
      stroke="#fff4d8" strokeWidth="9" fill="none" strokeLinejoin="round"/>
    <path d="M24 39H37V51H24Z" fill="#f8e8c6" stroke="#98744f" strokeWidth=".8"/>
    {grove.map(([x,y], i) => <g key={i} transform={`translate(${x},${-y})`}>
      <circle cx=".4" cy=".6" r="2.29" fill="#9e9970"/>
      <circle r="2.08" fill={i % 2 ? "#81996e" : "#a2ab70"}/>
      <path d="M-.55 .92L.1 -.29L1 -.6M.1 -.29L-.18 -1.4" fill="none" stroke="#637749" strokeWidth=".34"/>
    </g>)}
    <g transform="translate(14 -13)" stroke="#594833" strokeWidth=".38">
      <path d="M-7 5L-4 -11L0 -16L4 -11L7 5Z" fill="#ead7ab"/>
      {Array.from({length:7},(_,i) => {
        const r = 7.9 - i * .66, y = 3.7 - i * 2.7;
        return <g key={i}>
          <path d={`M${-r} ${y} l${r} -1.45 l${r} 1.45 l${-r} .43Z`} fill="#98634a"/>
          <path d={`M-.63 ${y+1.71}v-.71q.63-1.2 1.26 0v.71Z`} fill="#513e32"/>
        </g>;
      })}
      <circle cy="-16.45" r=".86" fill="#ae3020"/>
    </g>
    {[[-15,-17],[-15,-4],[-15,-30],[57,-31],[19,-24],[-12,16.8]].map(([x,y],i) =>
      <g key={i} transform={`translate(${x} ${-y})`}>
        <rect x="-5" y="-3.9" width="10" height="7.8" fill="#bfa172"/>
        <path d="M-6 -1L-4 -4H4L6 -1L5 1H-5Z" fill="#586e5f" stroke="#43594d" strokeWidth=".43"/>
        <path d="M-4 -3H4M-5 -1H5" stroke="#c5c59d" strokeWidth=".4"/>
      </g>)}
    <rect x="77" y="54" width="32" height="45" rx="16" fill="#b5654b"/>
    <rect x="79" y="56" width="28" height="41" rx="14" fill="none" stroke="#e5b697" strokeWidth=".4"/>
    <rect x="82" y="61" width="22" height="33" fill="#809563" stroke="#efe5b7" strokeWidth=".55"/>
    <circle cx="93" cy="77" r="3.39" fill="none" stroke="#efe5b7" strokeWidth=".55"/>
    <path d="M82 77H104M88 61V67H98V61" fill="none" stroke="#efe5b7" strokeWidth=".55"/>
    <polyline points={parade} fill="none" stroke="#ba4d30" strokeWidth=".9" strokeDasharray="1.8 1.15" strokeLinecap="round"/>
    <path d="M-1.24 23L0 25L1.24 23M15 43.8L17 45L15 46.2M70 43.8L72 45L70 46.2"
      stroke="#af4326" strokeWidth=".9" fill="none"/>
    {!small && <g fill="#564432" fontSize="3.65" fontWeight="700" textAnchor="middle">
      <text x="13" y=".6">{t("文光塔|Pagoda")}</text>
      {t("中|EN") === "中" ?
        <text x="-4.36" y="9.1"><tspan>中</tspan><tspan x="-4.36" dy="4.56">华</tspan><tspan x="-4.36" dy="4.56">路</tspan></text> :
        <text x="-4.37" y="13" fontSize="3.39" transform="rotate(90 -4.37 13)">Zhonghua Rd</text>}
      <text x="52" y="50.6">{t("新 华 路|Xinhua Rd")}</text>
      <text x="90" y="33.6">{t("体育中心|Sports centre")}</text>
      <text x="85" y="-20" fontSize="5.36" fontFamily="var(--song)" fill="#8a3929">{t("潮 阳 棉 城|Chaoyang")}</text>
      <path d="M62 -16H108" stroke="#b58054" strokeWidth=".35"/>
      <text x="85" y="-9.9" fontSize="3.4">{t("二〇二六 · 巡游取景|2026 parade route")}</text>
      <g transform="translate(106 8)"><path d="M0 -6L-2 1L0 0L2 1Z"/><text y="6">N</text></g>
    </g>}
  </>;
}

function You({ hud, small, companion, path = hud.path }) {
  const [x, y] = hud.pos;
  return <g pointerEvents="none">
    {companion && <circle cx={companion[0]} cy={-companion[1]} r="3.74" fill="#934d86" stroke="#f9e7af" strokeWidth=".72"/>}
    <polyline points={path.map(([px, py]) => px + "," + -py).join(" ")} stroke="#257878"
      fill="none" strokeWidth={small ? 1.58 : 1.21} strokeLinecap="round" strokeLinejoin="round"/>
    <g transform={`translate(${x},${-y}) rotate(${hud.yaw * 180 / Math.PI})`}>
      <path d="M0 -1L-7 -12Q0 -16 7 -12Z" fill="#328785" opacity=".38"/>
      <circle r="2.8" fill="#27696a" stroke="#fff7dc" strokeWidth=".6"/>
      <path d="M0 -2L1.39 1.35L0 .68L-1.39 1.35Z" fill="white"/>
    </g>
  </g>;
}

export function MiniMap({ area, hud, t, open, companion, task }) {
  const background = useMemo(() => <Plan area={area} small t={t}/>, [area, t]);
  return <button className="cy-mini" aria-label={t("街区导览|Open street map")} onClick={open}>
    <svg viewBox={`${hud.pos[0] - 25} ${-hud.pos[1] - 25} 50 50`} aria-hidden="true">
      {background}
      {ORDER.map(id => <circle key={id} cx={area.stops[id].pos[0]} cy={-area.stops[id].pos[1]}
        r={task?.place===id?2.98:1.52} fill={task?.place===id?"#ce2c18":"#8d5441"} stroke={task?.place===id?"#ffcc55":"#fff1c9"} strokeWidth={task?.place===id?1.1:.62}/>)}
      <You hud={hud} companion={companion} small/>
    </svg><i>N</i>
  </button>;
}

export function Guide({ area, hud, t, visit, done, next, companion, meet, findPath, task }) {
  const [chosen, select] = useState(hud.guiding && hud.guiding !== "point" ? hud.guiding : next);
  const stop = area.stops[chosen];
  const quest = chosen===task?.place;
  const path = useMemo(() => {
    if (hud.near === chosen) return [];
    const steps = findPath(hud.pos, stop.pos);
    return steps ? [hud.pos, ...steps] : [];
  }, [chosen, findPath, hud.near, hud.pos, stop.pos]);
  const metres = Math.ceil(path.reduce((sum, p, i) => i ? sum + distance(path[i - 1], p) : sum, 0));
  return <div className="cy-guide">
    <div className="cy-plan">
      <StationMapSurface><svg viewBox="-27 -33 140 118" role="group" aria-label={t("潮阳街区示意图|Chaoyang game map")}>
        <Plan area={area} t={t}/>
        <You hud={hud} companion={companion} path={path}/>
        {ORDER.map(id => {
          const [x, y] = area.stops[id].pos;
          const picked = chosen === id;
          return <g key={id} role="button" tabIndex={0} aria-pressed={picked}
            aria-label={t(area.stops[id].name)} className="cy-pin"
            onClick={() => select(id)}
            onKeyDown={e => { if (["Enter"," "].includes(e.key)) { e.preventDefault(); select(id); } }}
            transform={`translate(${x} ${-y - 5.54})`}>
            <circle r="6.35" fill="transparent"/>
            {id===task?.place && <circle r="6.04" cy="-.66" fill="#ffcd5c" stroke="#a6301b" strokeWidth=".65"/>}
            <path d="M0 5.43Q-4.21 2 -4.21 -.8A4.21 4.21 0 1 1 4.21 -.8Q4.21 2 0 5.43Z"
              stroke={picked ? "#fadc87" : "#faf0d0"} strokeWidth={picked ? 1.12 : .5}
              fill={picked ? "#a12e1d" : done.includes(id) ? "#27696a" : "#614335"}/>
            <text x="0" y="1.01" fontSize="4.83" fontWeight="700" textAnchor="middle" fill="#fff7dc">
              {pinNumber[id]}</text>
          </g>;
        })}
      </svg></StationMapSurface>
      <div className="cy-legend"><span>{t("巡游取景|Parade")}</span><span>{t("你的位置|You")}</span>
        {companion && <button className="cy-meet" onClick={meet}>{t("走向朋友|Meet friend")}</button>}
        <small>{t("游戏示意 · 距离已压缩|Game map · Not to scale")}</small></div>
    </div>
    <div className="cy-itinerary">
      <div className="cy-options">
        {ORDER.map((id, i) => <button type="button" key={id} onClick={() => select(id)}
          aria-pressed={chosen === id} data-task={task?.place===id}>
          <span>{done.includes(id) ? <Check/> : i + 1}</span>{t(area.stops[id].label)}
        </button>)}
      </div>
      <div className="cy-stop">
        <small>{t(quest ? "年篮线索|Basket clue" : MAIN.includes(chosen) ? (["square","turn","finale"].includes(chosen)
          ? "往年展演取景|2026 setting" : "游戏布景|Game scenery") : "街坊支线|Side trip")}
          {metres > 0 && <span className="cy-length">{t("步行|Walk")} {metres} m</span>}
        </small>
        <h3>{t(quest ? task.title : stop.action)}</h3>
        <div>{t(stop.host)}　{t(quest ? task.line : stop.line)}</div>
      </div>
      <div className="cy-actions">
        {hud.near === chosen ? <span><LocateFixed/>{t("已在附近|Here")}</span>
          : <button disabled={!metres} onClick={() => visit(chosen,true)}><Footprints/>{t("带我走|Walk")}</button>}
        <button className="cy-primary" onClick={() => visit(chosen,false)}>
          {t(hud.near === chosen ? "开始体验|Play" : "直达|Jump")}<MoveRight/></button>
      </div>
    </div>
  </div>;
}
