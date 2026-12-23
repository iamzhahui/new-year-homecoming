import {ArrowLeft,ArrowRight,Flower2,Pause,Play,RotateCcw,X} from "lucide-react";
import {prize,flowers} from "./river.mjs";
import {FishArt} from "./Lantern";

export function RiverIntro({book,t,start,visit}){
  return <>
    <div className="hc-kicker">{t("月沼 · 水圳 · 南湖|Moon Pond · Canals · South Lake")}</div>
    <h2>{t("鱼灯游水圳|River lights")}</h2>
    {book.lamp&&<div className="hc-artboard hc-night"><FishArt lamp={book.lamp} t={t} lit/></div>}
    <p>{t("入夜，灯上的鱼落进了倒影。跟它穿过石板，游到南湖画桥下。|At night, a fish slips into its reflection. Swim beneath the slabs all the way to the bridge.")}</p>
    <p>{t("点屏幕左右两边，或按方向键，让灯影接住梅花。集满八朵，解锁拍照用的「梅影笺」。|Tap either side or use the arrow keys to catch blossoms. Eight unlock the Plum frame.")}</p>
    <div className="hc-row">
      {book.lamp?<><button className="hc-primary" onClick={()=>start(false)}><Play/>{t("顺流出发|Go with the flow")}</button>
        <button onClick={()=>start(true)}>{t("慢游 · 逐朵停靠|Wait at each flower")}</button>
      </>:<button className="hc-primary" onClick={()=>visit("lantern")}>{t("先去扎一盏鱼灯|Make a lantern first")}</button>}
    </div>
    <p className="hc-dim">{t("水里游的是光，纸灯一直在你手上。|Only the light takes a swim. Your paper lantern stays dry.")}</p>
  </>;
}

export function RiverControls({river:r,t,api}){
  const left=t("左|Left"),right=t("右|Right");
  const hint=r.waiting?"等你选方向|Choose a side":r.approach?"接梅花|Catch":r.next===flowers.length?"过桥啦|Under the bridge":"顺水游|Follow the flow";
  return <div className="hc-current">
    <div className="hc-flow-bar">
      <div><b>{t(r.stretch)}</b><span><Flower2/>{r.score} / {flowers.length}</span></div>
      <progress max="100" value={r.progress} aria-label={t("水程|Route progress")}/>
    </div>
    <button className="hc-pause" onClick={()=>api.current?.pauseRiver()} aria-label={t(r.paused?"继续|Resume":"暂停|Pause")}>{r.paused?<Play/>:<Pause/>}</button>
    <div className="hc-steering">
      <button onClick={()=>api.current?.steer(-1)} aria-pressed={r.aim===-1} aria-label={left} disabled={r.paused}><ArrowLeft/></button>
      <div className={r.approach?"is-close":""} role="status">{t(hint)}
        {r.approach&&<b>{r.turn===-1?<><ArrowLeft/>{left}</>:<>{right}<ArrowRight/></>}</b>}
      </div>
      <button onClick={()=>api.current?.steer(1)} aria-pressed={r.aim===1} aria-label={right} disabled={r.paused}><ArrowRight/></button>
    </div>
    {r.paused&&<div className="hc-veil">
      <div className="hc-sheet" role="dialog" aria-modal="true">
        <h2>{t("歇在水边|A riverside break")}</h2>
        <p>{t("点左或右就能换边，灯影会在石板下穿过去。|Tap left or right to switch sides. The fish glides beneath the stones.")}</p>
        <div className="hc-row">
          <button className="hc-primary" onClick={()=>api.current?.pauseRiver()}><Play/>{t("接着游|Resume swim")}</button>
          <button onClick={()=>api.current?.endRiver()}><X/>{t("结束这趟|End trip")}</button>
        </div>
      </div>
    </div>}
  </div>;
}

export function RiverResult({t,book,crossing,visit,start,close}){
  const won=crossing.score>=prize;
  return <>
    <div className="hc-kicker">{t("南湖画桥 · 灯影归来|South Lake · Back in the light")}</div>
    <h2>{t("接住梅花|Blossoms caught")} {crossing.score} / {flowers.length}</h2>
    <div className="hc-artboard hc-night"><FishArt lamp={book.lamp} t={t} lit/></div>
    <p>{t(won?"八朵成笺，快去相机选「梅影」相框。|Eight make a border. Select Plum in the camera.":
      "想慢慢找花，可以试试逐朵停靠。|Try the slower swim to pause by each flower.")}</p>
    <p>{t("最好成绩|Personal best")} · {book.blossoms} / {flowers.length}</p>
    <div className="hc-row">
      <button className="hc-primary" onClick={()=>visit("bridge",true)}>{t("到桥上拍照|Pose on the bridge")}</button>
      <button onClick={()=>start(!won||crossing.gentle)}><RotateCcw/>{t(won?"再游一次|Swim again":"慢游一次|Swim slowly")}</button>
      <button onClick={close}>{t("回到岸上|Back to my walk")}</button>
    </div>
  </>;
}
