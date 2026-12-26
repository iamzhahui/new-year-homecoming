import { ArrowRight,Volume2,VolumeX } from "lucide-react";
import {currentErrand,delivered} from "./errand.mjs";
import {StationArrival} from "../../station-ui/StationUI.jsx";
export default function Arrival({t,run,ready,failed,retry,begin,roam,close,silent,toggle}){
 const next=currentErrand(run),replay=delivered(run);
 return <StationArrival city="汕头潮阳|Chaoyang" region="广东 · 汕头 · 潮汕年俗|Shantou, Guangdong · Teochew New Year"
   title="一篮好彩头|A basket of luck" subtitle={next?"年篮还在，接着上回的线索走。|Your basket is right here. Pick up the trail.":"阿嬷托你给英歌队的阿姐送年篮。画上脸谱，你还能认出她吗？|Grandma has a basket for your sister. Can you find her behind the Yingge face paint?"}
   art="/places/chaoyang/arrival.webp" ready={ready&&!failed} tr={t} onBack={close}
   error={failed?"街景没能打开，请检查网络和浏览器的 3D 支持。|Check your connection and WebGL support.":null}
   onRetry={retry} className="cy-shared-arrival">
   {next&&<p>{t("第 |Part ")}{run.step+1}{t(" 回 · | · ")}{t(next.title)}</p>}
   <div className="cy-shared-arrival-actions">
    <button className="nyh-arrival-cta" disabled={!ready} onClick={begin}>
     {t(!ready?"正备年篮…|Packing…":next?"继续送年篮|Resume":replay?"再送一篮|Play again":"提篮出门|Take the basket")}{ready&&<ArrowRight/>}
    </button>
    <button disabled={!ready} onClick={()=>roam("square")}>{t("看英歌|Watch Yingge")}</button>
    <button disabled={!ready} onClick={()=>roam("")}>{t("自由逛|Explore")}</button>
    {replay&&<button disabled={!ready} onClick={()=>roam("homecoming")}>{t("看团圆|Reunion")}</button>}
    {ready&&<button onClick={toggle} aria-label={t(silent?"开启声音|Unmute":"静音|Mute")}>{silent?<VolumeX/>:<Volume2/>}</button>}
   </div>
 </StationArrival>
}
