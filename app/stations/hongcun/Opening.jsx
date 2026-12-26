import {ArrowRight,Compass,MailOpen,Volume2,VolumeX} from "lucide-react";
import {StationArrival} from "../../station-ui/StationUI.jsx";

export const cover="/places/hongcun/moon-letter.webp";
export function Opening({t,ready=false,error=false,start,choice,transfer,retry,leave,quiet,toggle,quest,invite,english,setEnglish}){
  const continuing=quest?.paths[0].count>0||!!quest?.current&&quest.current.id!=="main";
  const progress=transfer?.total?100*transfer.received/transfer.total:undefined;
  const subtitle=invite?t("有位朋友在村里等你。|A friend is waiting in Hongcun."):
    continuing?quest.goal?t("上回走到|Resume at")+"　"+t(quest.goal.name):t("万家灯火 · 全篇已集齐|All stories complete"):
    t("画桥下漂来一封信，红梅印里藏着鱼灯的秘密。|A letter drifts beneath the bridge. A red blossom holds the key.");
  return <StationArrival className="hc-shared-arrival" city="宏村|Hongcun" region="安徽 · 黄山宏村|Hongcun · Huangshan"
    title="鱼灯寻月|The missing scales" art={cover} subtitle={subtitle} tr={t} ready={ready&&!choice} progress={progress}
    error={error?"村景未能载入，请检查 WebGL 2 或网络，将以轻量模式重试。|Check WebGL 2 or the connection. Retry in light mode.":undefined}
    onRetry={retry} onBack={leave}>
    <div className="hc-arrival-tools">
      {setEnglish&&<button className="nyh-icon" onClick={()=>setEnglish(!english)} aria-label={t("切换语言|Switch language")}>{english?"中":"EN"}</button>}
      {toggle&&<button className="nyh-icon" onClick={toggle} aria-label={t(quiet?"开启声音|Sound on":"静音|Mute")}>{quiet?<VolumeX/>:<Volume2/>}</button>}
    </div>
    <div className="hc-arrival-actions">
      <button className="nyh-arrival-cta" disabled={!start||!!choice} onClick={()=>start("story")}>
        <MailOpen/>{t(invite?"赴约同游|Join friend":continuing?(quest.goal?"继续寻灯|Continue":"重温故事|Replay"):"接下寻灯信|Open the letter")}<ArrowRight/>
      </button>
      {!invite&&<button className="nyh-arrival-cta hc-arrival-secondary" disabled={!start||!!choice} onClick={()=>start("roam")}><Compass/>{t("自由漫游|Explore")}</button>}
    </div>
    <div className="hc-arrival-stage" role="status">{transfer?.preparing?t("正在点亮村景…|Lighting the village…"):choice?t("正在进村…|Entering the village…"):
      ready&&quest?.xp>0?"Lv."+quest.level+"　"+t(quest.title)+"　·　"+quest.xp+" XP":null}
      {!!transfer?.received&&!transfer.total&&!ready&&<span>{(transfer.received/1048576).toFixed(1)} MiB</span>}
    </div>
  </StationArrival>;
}
