import { ArrowLeft, ArrowRight, Volume2, VolumeX } from "lucide-react";
import { currentErrand, delivered } from "./errand.mjs";

function Bloom() {
  return <svg className="cy-plum" viewBox="-17 -17 34 34" fill="currentColor" aria-hidden="true">
    {[0,72,144,216,288].map(a=><g key={a} transform={"rotate("+a+")"}>
      <path d="M0 -1 C-3 -4 -10 -12 -3 -15 Q0 -17 3 -15 C10 -12 3 -4 0 -1"/>
      <path d="M0 -3V-9" stroke="#ffdf9e"/><circle cy="-8" r="1" fill="#ffdf9e"/>
    </g>)}
    <circle r="3" fill="#e6a135"/>
  </svg>;
}

export default function Arrival({ t, run, ready, failed, retry, begin, roam, close, silent, toggle }) {
  const next = currentErrand(run);
  const replay = delivered(run);
  return <div role="region" className="cy-arrival" aria-label={t("潮汕年俗 · 汕头潮阳|A Teochew New Year in Chaoyang")}>
    <div className="cy-door-print" role="img" aria-label={t("文光塔下，英歌队扬槌，篮里装着大桔和红桃粿。|Yingge dancers raise their sticks by Wenguang Pagoda. A basket holds mandarins and peach cakes.")}/>
    <div className="cy-arrival-top">
      {close && <button onClick={close}><ArrowLeft/>{t("返回九站|Back to the atlas")}</button>}
      {ready && <button className="cy-volume" onClick={toggle} aria-label={t(silent ? "开启声音|Unmute" : "静音|Mute")}>
        {silent ? <VolumeX/> : <Volume2/>}</button>}
    </div>
    <div className="cy-sleeve">
      <div className="cy-year"><Bloom/>{t("丁未新春　潮汕年俗|A TEOCHEW NEW YEAR")}<Bloom/></div>
      <h1><span>{t("潮阳|Chaoyang")}</span><b>{t("汕头|Shantou")}</b></h1>
      <h2>{t("一篮好彩头|A basket of luck")}</h2>
      {failed ? <div role="alert">
        <p>{t("街景没能打开，请检查网络和浏览器的 3D 支持。|Check your connection and WebGL support.")}</p>
        <button className="cy-red-door" onClick={retry}>{t("重新加载|Try again")}<ArrowRight/></button>
      </div> : <>
        {next ? <p>{t("年篮还在，接着上回的线索走。|Your basket is right here. Pick up the trail.")}<br/>
          {t("第 |Part ")}{run.step + 1}{t(" 回　| · ")}{t(next.title)}</p> :
          <p>{t("阿嬷托你给英歌队的阿姐送年篮。|Grandma has a basket for your sister.")}<br/>
            {t("画上脸谱，你还能认出她吗？|Can you find her behind the Yingge face paint?")}</p>}
        <button className="cy-red-door" disabled={!ready} onClick={begin}>
          {!ready ? t("正备年篮…|Packing…") : t(next ? "继续送年篮|Resume" : replay ? "再送一篮|Play again" : "提篮出门|Take the basket")}
          {ready && <ArrowRight/>}
        </button>
        <div className="cy-shortcut">
          <button disabled={!ready} onClick={()=>roam("square")}>{t("看英歌|Watch Yingge")}</button>
          <i/><button disabled={!ready} onClick={()=>roam("")}>{t("自由逛|Explore")}</button>
          {replay && <><i/><button onClick={()=>roam("homecoming")}>{t("看团圆|Reunion")}</button></>}
        </div>
      </>}
    </div>
  </div>;
}
