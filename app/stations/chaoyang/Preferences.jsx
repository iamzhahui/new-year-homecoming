import { PHASES } from "./day.mjs";
import { Languages, Check } from "lucide-react";

export default function Preferences({ t, mode, setMode, prefs, settings, en, setEn, dismiss }) {
  return <div className="cy-prefs">
    <small>{t("观景时段|Lighting")}</small>
    <div className="cy-pills">
      {PHASES.map((label, i) =>
        <button key={i} onClick={() => { setMode(i); dismiss(); }} aria-pressed={mode === i}>{t(label)}</button>)}
    </div>
    <p>{t("实时光照依据北京时间与潮阳日出日落估算。其余时段均为观景回放。|Live lighting estimates sunrise and sunset in Chaoyang using the device clock. Other views are replays.")}</p>
    <div className="cy-pills">
      <button onClick={() => settings({ silent: !prefs.silent })} aria-pressed={prefs.silent}>
        {prefs.silent && <Check/>}{t("静音|Mute")}</button>
      <button onClick={() => settings({ reduced: !prefs.reduced })} aria-pressed={prefs.reduced}>
        {prefs.reduced && <Check/>}{t("减少动态|Reduce motion")}</button>
      <button onClick={() => setEn(!en)}><Languages/>{en ? "简体中文" : "English"}</button>
    </div>
    {[["ambience","街巷声|Street"],["sound","节拍声|Beats"]].map(([id, label]) =>
      <label key={id}>{t(label)}
        <input type="range" value={Math.round(prefs[id]*100)} min="0" max="100"
          onChange={e => settings({ [id]: Number(e.target.value) / 100 })}/>
        <span>{Math.round(prefs[id]*100)}%</span>
      </label>)}
    <details><summary>{t("怎么走，怎么玩|Controls")}</summary>
      <p>{t("推左下摇杆走动，拖动街景转身。点附近地面可以走过去。地图可带路或直达。|Move with the stick, drag to turn, or tap the ground to walk. Use the map to walk or jump.")}</p>
      <p>{t("键盘用 WASD 行走，左右键转身。E 互动，M 地图，B 手账，C 拍照，Esc 返回。|WASD to walk, arrows to turn. E interact, M map, B journal, C photo, Esc back.")}</p>
    </details>
    <details><summary>{t("街区和英歌的取材|About this walk")}</summary>
      <p>{t("这趟巡游取材于 2026 年正月初五的潮阳英歌嘉年华，从文光塔广场经中华路、新华路到潮阳体育中心。每年的路线与时间以当届公告为准。|This walk draws on the 2026 Spring Festival parade from Wenguang Square to the sports centre, via Zhonghua and Xinhua roads. Routes and dates vary by year.")}</p>
      <p>{t("游戏缩短了距离。双槌剪影、合鼓练习、店铺和灯夜均为创作。|Distances are compressed. The cut-outs, practice beats, shops and lantern night are original game scenes.")}</p>
      <a href="https://static.nfnews.com/content/202602/19/c12180395.html?enterColumnId=53937" target="_blank" rel="noreferrer">{t("南方+ · 巡游路线|Nanfang · Route")}</a>
      <a href="https://www.ihchina.cn/project_details/12901/" target="_blank" rel="noreferrer">{t("中国非遗网 · 潮阳英歌|China ICH · Yingge")}</a>
    </details>
  </div>;
}
