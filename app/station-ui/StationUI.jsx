"use client";
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Camera,Clock3,Compass,Eye,PersonStanding,Flag,Map as MapIcon,MapPin,Moon,Settings2,Sun,Sunrise,Sunset,Volume2,VolumeX,X} from 'lucide-react';
import {LanternTrail} from './LanternTrail.jsx';
import {beijingClock} from './beijing-clock.mjs';
export const STATION_ACTIONS={map:[MapIcon,'地图|Map'],book:[BookOpen,'手账|Journal'],photo:[Camera,'拍照|Photo'],settings:[Settings2,'设置|Settings'],sound:[Volume2,'静音|Mute'],mute:[VolumeX,'开启声音|Unmute'],task:[Flag,'任务|Quest']};
const actionOrder=id=>({map:0,book:1,photo:2,task:3,view:4,sound:5,mute:5,settings:6}[id]??4);
const phaseLabels={dawn:'日出|Dawn',day:'白昼|Day',dusk:'夕照|Sunset',night:'夜晚|Night'};
const phaseIcons={dawn:Sunrise,day:Sun,dusk:Sunset,night:Moon};
export const translateStation=(s,en=false)=>String(s??'').split('|')[en?1:0]||String(s??'').split('|')[0];
// Parent-controlled language is canonical in the nine-city atlas. Standalone previews still work.
export function useStationLanguage(en,onLanguage,initial=false){
 const [local,setLocal]=useState(!!initial);const value=typeof en==='boolean'&&onLanguage?en:local;
 return [value,next=>{const v=!!next;setLocal(v);onLanguage?.(v)}];
}
export function useBeijingClock(offset=0){
 const [clock,setClock]=useState(()=>beijingClock());
 useEffect(()=>{const update=()=>setClock(beijingClock(Date.now()+(Number.isFinite(offset)?offset:0)));update();const id=setInterval(update,1000);return()=>clearInterval(id)},[offset]);return clock;
}
// Owns common visual position and controls, never gameplay state. Pass actual live place/task/callbacks.
export function StationHeader({city,place,tr=t=>translateStation(t),en=false,onLanguage,onBack,backLabel="返回九站|Back to China",onTime,replay=false,replayTime,clockOffset=0,task,mapPreview,lanterns,actions=[],className=''}){
 const map=actions.find(a=>a?.id==="map"&&a.run);
 const clock=useBeijingClock(clockOffset);const Phase=replay?Clock3:phaseIcons[clock.phase]||Clock3;
 return <div className={'nyh-hud '+className} data-station-hud="unified">
  <div className="nyh-hud-left"><div className="nyh-location">
   {onBack&&<button type="button" className="nyh-icon nyh-back" title={tr(backLabel)} aria-label={tr(backLabel)} onClick={onBack}><ArrowLeft/></button>}
   <button className="nyh-visit" type="button" onClick={onTime} disabled={!onTime} title={tr('时间与设置|Time and settings')}>
    <MapPin className="nyh-map-pin" aria-hidden="true"/><span className="nyh-loc-text"><strong><span>{tr(city)}</span>{place&&<><i>·</i><span className="nyh-place-name">{tr(place)}</span></>}</strong>
    <span className="nyh-clock"><Phase size={14}/><span>{clock.time} {tr('北京时间|Beijing')}</span>{!replay&&<span className="nyh-phase">{tr(phaseLabels[clock.phase])}</span>}{replay&&<em>{tr('观景回放|Replay')}{replayTime?' '+replayTime:''}</em>}{onTime&&<Settings2 size={13}/>}</span></span>
   </button>
  </div><div className="nyh-quests">{task?.title&&<button type="button" className="nyh-task" title={tr(task.title)} onClick={task.onClick} disabled={!task.onClick}><Flag size={15}/><span><small>{tr(task.kind==='side'?'支线任务|Side quest':'主线任务|Main quest')}{task.progress?' · '+task.progress:''}</small><b>{tr(task.title)}</b></span>{task.onClick&&<ArrowRight size={14}/>}</button>}
   {lanterns?.stops?.length>0&&<LanternTrail key={lanterns.city} trail={lanterns} en={en}/>}
  </div></div>
  <div className="nyh-toolbar" role="group" aria-label={tr('旅行工具|Travel tools')}>
  {onLanguage&&<button type="button" className="nyh-icon nyh-language" title={tr('切换语言|Switch language')} aria-label={tr('切换语言|Switch language')} onClick={()=>onLanguage(!en)}>{en?'中':'EN'}</button>}
  {actions.filter(a=>a&&a.run&&a!==map&&a.id!=="settings").sort((a,b)=>actionOrder(a.id)-actionOrder(b.id)).map(a=>{
    const [Icon,label]=a.id==='view'
      ? (a.active?[PersonStanding,'切换到第三人称|Third person']:[Eye,'切换到第一人称|First person'])
      : STATION_ACTIONS[a.id]||[a.icon,a.label];
    const labelText=tr(a.label||label||a.id);
    const key={map:'M',book:'J',photo:'P',view:'V'}[a.id];
    return <button className={'nyh-icon'+(a.active?' is-active':'')} type="button" key={a.id}
      data-action={a.id} title={labelText+(key?' ('+key+')':'')} aria-label={labelText} aria-keyshortcuts={key}
      aria-pressed={a.active} disabled={a.disabled} onClick={a.run}>
      {Icon&&<Icon/>}{a.badge&&<i/>}
    </button>;
  })}
  {map&&<button className="nyh-radar" type="button" aria-label={tr('地图|Map')} title={tr('地图|Map')+' (M)'}
    aria-keyshortcuts="M" data-action="map" onClick={map.run} disabled={map.disabled}>
    <span className="nyh-dial" aria-hidden="true">{mapPreview||<Compass/>}</span><b aria-hidden="true">N</b>
  </button>}
  </div>
 </div>;
}
// Reuse a real station's existing artwork. No generic stock scene, no fictional route.
export function StationArrival({city,region,title,subtitle,art,artMobile,progress,ready=false,error,onRetry,onBack,backLabel="返回九站|Back to China",tr=t=>translateStation(t),children,className=''}){
 return <section className={'nyh-arrival '+className} data-station-arrival="unified" style={art?{'--nyh-arrival-art':`url(${JSON.stringify(art)})`,...(artMobile?{'--nyh-arrival-art-mobile':`url(${JSON.stringify(artMobile)})`}:{})}:undefined} aria-busy={!ready&&!error}>
  {onBack&&<button type="button" className="nyh-icon nyh-arrival-back" aria-label={tr(backLabel)} onClick={onBack}><ArrowLeft/></button>}
  <div className="nyh-arrival-copy"><div className="nyh-arrival-region"><Compass size={16}/>{tr(region||city)}</div><h1>{tr(title||city)}</h1>{subtitle&&<p>{tr(subtitle)}</p>}
  {error?<><p role="alert">{tr(error)}</p>{onRetry&&<button type="button" className="nyh-arrival-cta" onClick={onRetry}>{tr('重新进入|Retry')}</button>}</>:<>
   {children}{!ready&&<div className="nyh-arrival-road" role="progressbar" aria-label={tr('正在进入|Entering')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Number.isFinite(progress)?Math.max(0,Math.min(100,progress)):undefined}><i style={Number.isFinite(progress)?{width:Math.max(0,Math.min(100,progress))+'%'}:undefined} className={!Number.isFinite(progress)?'indeterminate':''}/><span>{tr('正在加载城市场景|Loading city scene')}{Number.isFinite(progress)?' · '+Math.round(progress)+'%':''}</span></div>}</>}
  </div>
 </section>;
}
// Wrap the genuine per-city map canvas/SVG plus its existing destination selection/route actions.
export function StationMapSurface({children,className=''}){return <div className={'nyh-map-surface '+className} data-station-map="unified">{children}</div>}
