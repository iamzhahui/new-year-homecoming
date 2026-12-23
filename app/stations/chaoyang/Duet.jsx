import { useEffect, useRef, useState } from "react";
import { Check, Copy, Drum, Footprints, Repeat2, UsersRound } from "lucide-react";
import { BeatStrip } from "./BeatStrip";
import { CUES, PHRASES } from "./score.mjs";
import { location, nearby } from "./district.mjs";

const problems = {
  offline: "同游服务尚不可用，可以先玩同屏双人或请阿胜补位。|Rooms are unavailable. Play on one screen or with Sheng.",
  full: "两席都有人了，等一位朋友退出再来。|Both seats are taken. Try when one is free.",
  expired: "这间鼓房已散场，重新开一间吧。|This room has expired. Start another.",
  seat: "席位已释放，可以用新链接重新加入。|Your seat has been released. Rejoin with a fresh link.",
  network: "连接中断，正在找回鼓谱…|Reconnecting to your duet…",
  busy: "等一拍再试，鼓谱还在。|Try again in a moment.",
};

function Invitation({ t, link, local }) {
  const field = useRef(null);
  const [copied, status] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText(link); status("ok"); }
    catch { field.current?.select(); status("manual"); }
  }
  return <div className="cy-link">
    <p>{t(local ? "本地试玩，邀请链接仅在这台电脑有效。可另开窗口，一人一席。|Local preview. Open the link in another window on this computer."
      : "把链接交给一位朋友，两人同游、合鼓。|Send this link to one friend to explore and play together.")}</p>
    <div><input ref={field} type="text" readOnly value={link} aria-label={t("邀请链接|Invite link")}
      onClick={e => e.currentTarget.select()}/>
      <button onClick={copy}>{copied === "ok" ? <Check/> : <Copy/>}
        {t(copied === "ok" ? "已复制|Copied" : copied === "manual" ? "请手动复制|Select & copy" : "复制|Copy")}</button></div>
    {local && <a href={link} target="_blank" rel="noopener noreferrer">{t("打开第二席|Open second seat")}</a>}
  </div>;
}

export default function Duet({ duet, initial, t, practice, dismiss, openBook, solo, area, meetUp }) {
  const { snapshot: game, invitation, enter, leave, act, problem, busy } = duet;
  const [phrase, choose] = useState(initial);
  const inRoom = Boolean(game?.partner && game.index < 8);
  const part = game?.role;
  const notes = PHRASES[game?.phrase ?? phrase].notes;
  const ready = inRoom && !problem && Boolean(notes[game.index] & part & ~game.hits[game.index]);
  useEffect(() => {
    if (!inRoom) return;
    practice("drum");
    return () => practice(null);
  }, [inRoom, practice]);
  const failed = ["seat","expired"].includes(problem);
  return <>
    {problem && <div role="status" className="cy-host">{t(problems[problem] ?? problems.offline)}</div>}
    {!game ? <>
      <p>{t(invitation ? "朋友邀你来潮阳。一起走街、合鼓，年礼各自收好。|You’re invited to Chaoyang. Explore and make a duet. Each of you keeps a copy."
        : "一人击鼓，一人踏步。轮到“合”时，两人都接上再往下走。不计时。|One plays the drum, one steps. On a double beat both play before moving on. No timer.")}</p>
      {!invitation && !failed && <div className="cy-pills">
        {PHRASES.map((p,i) => <button key={i} aria-pressed={i === phrase} onClick={() => choose(i)}>{t(p.title)}</button>)}
      </div>}
      <div className="cy-storage">{t("同游同步游戏位置和鼓谱。可以分享机位、纹样和祝语，照片保留在本机。退出释放席位，闲置半小时后散场。|Rooms share game positions and beats. Share views or print choices. Photos stay on your device. Idle rooms expire after 30 minutes.")}</div>
      <div className="cy-actions">
        <button disabled={busy} onClick={() => { leave(); solo(); }}>{t("本机合鼓|Play here")}</button>
        {failed ? <button onClick={leave}>{t("重新开房|New room")}</button> :
          <button className="cy-primary" disabled={busy} onClick={() => enter(phrase)}><UsersRound/>
            {t(busy ? "入座中…|Joining…" : invitation ? "加入同游|Join duet" : "创建鼓房|Start a room")}</button>}
      </div>
    </> : <>
      <div className="cy-host"><b>{t(PHRASES[game.phrase].title)}</b>
        {t(part === 1 ? "你击鼓，朋友踏步|You drum, your friend steps" : "你踏步，朋友击鼓|You step, your friend drums")}</div>
      {game.partner ? <p>{t("朋友在|Friend at")} {t(area.stops[nearby(area.stops, game.partner)]?.name ?? location(game.partner))}</p> :
        <Invitation t={t} link={duet.link} local={duet.local}/>}
      {game.partner && (game.wanted ? <div className="cy-coop">
        <button onClick={meetUp}>{t("朋友相邀 · |Join at ") + t(area.stops[game.wanted].label)}</button>
        <button disabled={busy} onClick={() => act("dismiss", { scene: game.wanted })}>{t("稍后|Later")}</button>
      </div> : <small>{t("也可一起逛街，在年礼坊合做年笺，在终场和歇脚台拼合双机位照片。|Explore to share a print, or make a two-view portrait at the field or terrace.")}</small>)}
      <BeatStrip t={t} part={part} notes={notes} active={game.index} hits={game.hits}/>
      {game.index === 8 ? <div className="cy-actions">
        <button disabled={game.again[game.seat] || busy} onClick={() => act("again")}><Repeat2/>
          {t(game.again[game.seat] ? "等朋友同意|Waiting" : game.again[1-game.seat] ?
            "接受换岗|Accept swap" : "换岗再来|Swap & replay")}</button>
        <button className="cy-primary" onClick={openBook}>{t("年礼已收下 · 播放|Play your duet")}</button>
      </div> : <>
        <div className="cy-rhythm-read" aria-live="polite">
          <h3>{t(!game.partner ? game.reserved ? "等朋友回来|Reconnecting" : "等朋友入座|Waiting for a friend"
            : ready ? "轮到你了|Your turn" : "等朋友接一拍|Friend’s turn")}</h3>
          <small>{game.index + 1} / 8 · {t(CUES[notes[game.index]])}</small>
        </div>
        <div className="cy-pads"><button data-lit={ready} disabled={busy || !ready} onClick={() => act("tap")}>
          {part === 1 ? <Drum/> : <Footprints/>}{t(CUES[part])}</button></div>
      </>}
      <div className="cy-actions">
        <button onClick={() => { leave(); dismiss(); }}>{t("退出同游|Leave room")}</button>
        {!game.hits[0] && <button disabled={busy} onClick={() => act("swap")}><Repeat2/>{t("换岗|Swap")}</button>}
        <button onClick={dismiss}>{t("一起逛街|Explore")}</button>
      </div>
    </>}
  </>;
}
