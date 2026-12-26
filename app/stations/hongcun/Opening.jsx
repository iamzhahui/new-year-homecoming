import {ArrowLeft,ArrowRight,Compass,MailOpen,Volume2,VolumeX} from "lucide-react";

export const cover="/places/hongcun/moon-letter.webp";
export function Opening({t,ready=false,error=false,start,choice,transfer,retry,leave,quiet,toggle,quest,invite}){
  const continuing=quest?.paths[0].count>0||!!quest?.current&&quest.current.id!=="main";
  return <section className="hc-opening" aria-busy={!ready&&!error} aria-label={t("黄山宏村|Hongcun, Huangshan")}>
    <picture><img src={cover} alt="" fetchPriority="high" draggable="false" onError={e=>{e.currentTarget.hidden=true;}}/></picture>
    <div className="hc-sparks" aria-hidden="true">{Array.from({length:15},(_,i)=>
      <i key={i} style={{left:(36+i*17%62)+"%",bottom:(5+i*9%47)+"%",animationDelay:(i*-.83)+"s"}}/>)}</div>
    <div className="hc-gate-top">
      {leave?<button onClick={leave} aria-label={t("返回九站|Leave village")}><ArrowLeft/></button>:<span/>}
      {toggle&&<button onClick={toggle} aria-label={t(quiet?"开启声音|Sound on":"静音|Mute")}>{quiet?<VolumeX/>:<Volume2/>}</button>}
    </div>
    <div className="hc-inscription">
      <div className="hc-place"><span>{t("年到万家|NEW YEAR HOMECOMING")}</span><i/>{t("安徽 · 黄山|HUANGSHAN")}</div>
      <h1>{t("宏村|Hongcun")}<i aria-hidden="true">黄山</i></h1>
      <h2><svg aria-hidden="true" viewBox="0 0 70 25"><path d="M0 16h16l7-9 6 6 9-12 10 15h16M11 20h59M28 24h25M25 16h6l4-5 4 5h4"/></svg>{t("鱼灯寻月|The missing scales")}</h2>
      <p>{error?t("村景未能载入，请检查 WebGL 2 或网络。|Check WebGL 2 or the connection."):
        invite?t("有位朋友在村里等你。|A friend is waiting in Hongcun."):
        continuing?quest.goal?t("上回走到|Resume at ")+"　"+t(quest.goal.name):t("万家灯火 · 全篇已集齐|All stories complete"):
        t("画桥下漂来一封信，红梅印里藏着鱼灯的秘密。|A letter drifts beneath the bridge. A red blossom holds the key.")}</p>
      <div className="hc-gate-actions">
        {error?<button onClick={retry}>{t("轻量模式重试|Retry in light mode")}</button>:<>
          <button disabled={!start||!!choice} onClick={()=>start("story")}>
            <MailOpen/>{t(invite?"赴约同游|Join friend":continuing?(quest.goal?"继续寻灯|Continue":"重温故事|Replay"):"接下寻灯信|Open the letter")}<ArrowRight/>
          </button>
          {!invite&&<button disabled={!start||!!choice} onClick={()=>start("roam")}><Compass/>{t("自由漫游|Explore")}</button>}
        </>}
      </div>
      <div className="hc-gate-foot" role="status">{!error&&(!ready||choice?
        <><i/>{t(transfer?.preparing?"正在点亮村景…|Lighting the village…":choice?"正在进村…|Entering the village…":start?"载入村景，可先选玩法|Loading. Pick a path…":"正在铺开宏村画卷…|Preparing Hongcun…")}
          {!!transfer?.received&&(transfer.total?
            <progress aria-label={t("村景加载|Village download")} value={transfer.received} max={transfer.total}/>:
            <span>{(transfer.received/1048576).toFixed(1)} MiB</span>)}</>:
        quest?.xp>0?"Lv."+quest.level+"　"+t(quest.title)+"　·　"+quest.xp+" XP":null)}</div>
    </div>
  </section>;
}
