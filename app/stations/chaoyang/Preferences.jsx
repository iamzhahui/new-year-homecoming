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
      <p>{t("提篮出门，听口信、认粿印，一路找到英歌队里的阿姐。点年篮可翻线索、带路或直达，照相随意。|Take the basket and follow the clues to your sister. Open the basket for hints, directions or a jump. Photos are optional.")}</p>
      <p>{t("推左下摇杆走动，拖动街景转身。点附近地面可以走过去。地图可带路或直达。|Move with the stick, drag to turn, or tap the ground to walk. Use the map to walk or jump.")}</p>
      <p>{t("键盘用 WASD 行走，左右键转身。E 互动，Q 年篮，M 地图，B 手账，C 拍照，Esc 返回。|WASD to walk, arrows to turn. E interact, Q basket, M map, B journal, C photo, Esc back.")}</p>
    </details>
    <details><summary>{t("街区和英歌的取材|About this walk")}</summary>
      <p>{t("这趟巡游取材于 2026 年正月初五的潮阳英歌嘉年华，从文光塔广场经中华路、新华路到潮阳体育中心。每年的路线与时间以当届公告为准。|This walk draws on the 2026 Spring Festival parade from Wenguang Square to the sports centre, via Zhonghua and Xinhua roads. Routes and dates vary by year.")}</p>
      <p>{t("街区缩短了距离。送年篮的故事、人物脸谱、灯谜、鼓谱和接槌动作都是游戏创作。|Distances are compressed. The family story, face designs, riddles, beats and stick moves were created for the game.")}</p>
      <a href="https://static.nfnews.com/content/202602/19/c12180395.html?enterColumnId=53937" target="_blank" rel="noreferrer">{t("南方+ · 巡游路线|Nanfang · Route")}</a>
      <a href="https://www.ihchina.cn/project_details/12901/" target="_blank" rel="noreferrer">{t("中国非遗网 · 潮阳英歌|China ICH · Yingge")}</a>
      <a href="https://www.shantou.gov.cn/cnst/ywdt/styw/content/post_2313074.html" target="_blank" rel="noreferrer">{t("汕头市政府 · 女子英歌|Shantou · Women in Yingge")}</a>
    </details>
  </div>;
}
