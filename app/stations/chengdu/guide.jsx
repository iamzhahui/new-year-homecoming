import React, {useCallback,useEffect,useRef,useState} from "react";
import {ArrowRight,Camera,Check,ChevronRight,Clock,Download,Footprints,
  CloudRain,Moon,Navigation,Sun,Sunrise,Sunset,TramFront,X} from "lucide-react";
import {byId,districts,places,fieldStops,routePoints,suggest,modes,wishes,hasGift} from "./experience.mjs";
import {blooms,cinnabar} from "./blooms.mjs";
import {guidedWalk,lengthOf} from "./navigation.mjs";
import {paintings} from "./activities.mjs";
import {StationMapSurface} from "../../station-ui/StationUI.jsx";
import {silks} from "./brocade.mjs";
import {keepsake,paperCut,savePrint,sugarCanvas,brocade,fieldPrint,fullVisit} from "./art.mjs";

export const skies={local:Clock,morning:Sunrise,noon:Sun,dusk:Sunset,night:Moon,rain:CloudRain};

function Panel({children,label,t,hide,style}){
  const box=useRef(null);
  useEffect(()=>{
    const before=document.activeElement;
    box.current?.querySelector("button")?.focus({preventScroll:true});
    return ()=>before?.focus({preventScroll:true});
  },[]);
  function cycle(e){
    if(e.key!=="Tab")return;
    const buttons=box.current.querySelectorAll("button:not(:disabled)");
    const first=buttons[0],last=buttons[buttons.length-1];
    if(e.shiftKey&&e.target===first){e.preventDefault();last?.focus();}
    if(!e.shiftKey&&e.target===last){e.preventDefault();first?.focus();}
  }
  return <div className="cd-modal" onPointerDown={e=>{if(e.target===e.currentTarget)hide();}}>
    <div className={"cd-paper "+style} role="dialog" aria-modal="true" aria-label={label} ref={box} onKeyDown={cycle}>
      <div className="cd-heading">
        <div><i aria-hidden="true">蜀</i><h2>{label}</h2></div>
        <button aria-label={t("收起|Close")} onClick={hide}><X/></button>
      </div>
      {children}
    </div>
  </div>;
}

const u=v=>v+"%";
function project(area,pos){
  const [l,b,r,t]=area.bounds;
  if(area.id==="garden"){
    // Give the small tea court more paper than the open river. Use the
    // same piecewise projection for the compass, stops and route corners.
    const [x,n]=pos;
    const col=x<=3.265?17+(x+9.7)*13.314:x<24.97?189.62+(x-3.265)*5.304:304.74+(x-24.97)*10.339;
    const row=219-Math.sign(n)*(Math.min(10.32,Math.abs(n))*12.178+Math.max(0,Math.abs(n)-10.32)*6.998);
    return [col/3.6,row/4.38];
  }
  const x=(pos[0]-l)/(r-l);
  return [area.id==="main"?x*85+7.5:x*74+13,90-((pos[1]-b)/(t-b))*80];
}
const mark=p=>p.mark||({toGrove:"熊",toGarden:"江",return:"锦"})[p.id];
function Hibiscus({found}){
  return <svg viewBox="-55 -55 110 110" aria-hidden="true">
    <circle r="52" fill="#743722" stroke="#ffd184" strokeWidth="2"/>
    <circle r="46" fill="#204d44" stroke="#f6c667" strokeWidth="2"/>
    {blooms.map((b,i)=><g key={b.id} transform={`rotate(${72*i})`}>
      <path fill={found.includes(b.id)?"#ffaea0":"#ae5144"} stroke="#f5ca85" strokeWidth="1.5"
        d="M0 1Q-35 -20 -15 -36Q-9 -41 -3 -35Q9 -44 17 -35Q24 -26 11 -10Z"/>
      <path fill="#8b2429" stroke="#df8956" d="M0 0Q-12 -17 2 -25Q13 -19 8 -2Z"/>
      <path fill="none" stroke="#eeac6b" d="M0 0Q0 -8 3 -17"/>
      <circle cy="-49" r="2.5" fill="#ffda84"/>
    </g>)}
    <circle r="6" fill="#ffcd5c"/>
  </svg>;
}
function FlowerBook({t,book,change,hide}){
  const all=book.blooms.length===blooms.length;
  return <div className="cd-flowers">
    <div className="cd-flower-note">
      <Hibiscus found={book.blooms}/>
      <div>
        <h3>{t("寻芙蓉|Hidden hibiscus")}　{book.blooms.length} / 5</h3>
        <p>{t("循着线索自己走，靠近花饰点「寻芙蓉」。转动视角对准花心，按住描金，解锁一色新衣。|Walk to a flower using the clues. Select Hidden hibiscus, centre the bloom, then hold Trace for a new outfit.")}</p>
      </div>
    </div>
    <div className="cd-patterns">{[cinnabar,...blooms].map(b=><button key={b.id} aria-pressed={book.coat===b.id}
      disabled={b!==cinnabar&&!book.blooms.includes(b.id)} onClick={()=>change({...book,coat:b.id})}>
      <i style={{"--cloth":b.cloth,"--hem":b.skirt}}/>{t(b.dye)}
    </button>)}</div>
    {book.lesson>0&&<button className="cd-toggle-pin" aria-pressed={book.crown}
      aria-label={t(book.crown?"摘下双翎小戏冠|Remove stage crown":"戴上双翎小戏冠|Wear stage crown")}
      onClick={()=>change({...book,crown:!book.crown,hairpin:false})}>
      {t(book.crown?"摘下双翎小戏冠|Remove stage crown":"戴上双翎小戏冠|Wear stage crown")}
      <small>{t("接招|Debut")} {book.lesson}{book.encore?" · "+t("加演|Encore")+" "+book.encore:""}</small>
    </button>}
    <div className="cd-riddles">
      {blooms.map(b=><div key={b.id} data-found={book.blooms.includes(b.id)}>
        <i>{book.blooms.includes(b.id)?<Check/>:b.area==="main"?"锦":"江"}</i>
        <div><b>{t(districts[b.area])} · {t(b.dye)}</b><p>{t(b.clue)}</p></div>
      </div>)}
    </div>
    <div className="cd-caption">
      {all?<button className="cd-toggle-pin" aria-pressed={book.hairpin} onClick={()=>change({...book,hairpin:!book.hairpin,crown:false})}>
        {t(book.hairpin?"取下芙蓉簪|Remove hairpins":"戴上芙蓉簪|Wear hairpins")}</button>:
        t("寻齐五朵再得芙蓉簪。|Find all five for a pair of hairpins.")}
      <button className="cd-transfer" onClick={hide}>{t("回去逛逛|Explore")}<ArrowRight/></button>
    </div>
  </div>;
}

export function PaintedMap({mini,area,points,t,book,player,choose,highlight,showFlowers,route=[],selected}){
  const grove=area.id==="grove",main=area.id==="main";
  const [px,py]=project(area,player.pos);
  return <StationMapSurface className="cd-map-surface"><div className="cd-plan" data-area={area.id}>
    <svg viewBox="0 0 360 438" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="cd-leaves" patternUnits="userSpaceOnUse" width="45" height="51">
          <path d="M6 26Q4 4 21 5T34 23Q51 49 24 42T6 26" fill="#7b9468" opacity=".35"/>
          <path d="M0 31Q2 13 12 30T16 46T0 31" fill="#577754" opacity=".48"/>
          <path d="M18 0q4 21 18 19M20 4q5 4 16 2" fill="none" stroke="#3b5f50" opacity=".35"/>
        </pattern>
        <g id="cd-house">
          <rect x="-51" y="-38" width="102" height="76" rx="5" fill="#a97254" opacity=".4"/>
          <rect x="-48" y="-36" width="96" height="68" rx="3" fill="#915438"/>
          <path d="M-48 -36H48L36 -3H-36Z" fill="#9e6551"/>
          <path d="M-48 32H48L36 -3H-36Z" fill="#683e35"/>
          <path d="M-47 -35L-35 -3L-47 31M47 -35L35 -3L47 31M-37 -3H37" stroke="#d09c76" fill="none" strokeWidth="2"/>
        </g>
        <g id="cd-plum">
          <circle r="23" fill="#9b3735" opacity=".31"/>
          {[0,72,144,216,288].map(a=><circle key={a} r="10" cy="-12" fill="#b74e49" transform={`rotate(${a})`}/>)}
          <circle r="7" fill="#ecbc67"/>
        </g>
      </defs>
      <path fill="#d8c69d" d="M0 0H360V438H0Z"/>
      <rect x="5" y="5" width="350" height="428" rx="3" fill="url(#cd-leaves)"/>
      {main?<g>
        <rect x="24" y="52" width="143" height="98" rx="3" fill="#f1e1bd"/>
        <path d="M162 212H98Q50 212 50 168V136" stroke="#a43f31" strokeWidth="32" fill="none"/>
        <path d="M165 212H98Q50 212 50 168V135" stroke="#f1e1bd" strokeWidth="23" fill="none"/>
        <path d="M168 212H98Q50 212 50 168V126H90V113H168" stroke="#bd9468" strokeDasharray="4 5" strokeWidth="2.2" fill="none"/>
        <use href="#cd-house" transform="translate(90 58) scale(1.31 .37)"/>
        {[[-1,99],[0,85],[1,99]].map(([i,y])=><g key={i} transform={`translate(${90+i*15} ${y})`}>
          <circle r="6.5" fill="#a47846"/><circle r="4.9" fill="#f3c783"/><circle r="3.4" fill="#624035"/>
        </g>)}
        <path d="M24 73V149H35M67 149H157" fill="none" strokeWidth="4" stroke="#aa3f2b"/>
        {[0,1,2,3,4].map(i=><g key={i} fill="#5d8256">
          <rect x="34" y={73+16*i} width="13" height="6" rx="3"/><rect x="134" y={73+16*i} width="13" height="6" rx="3"/>
        </g>)}
        <g transform="translate(134 0) scale(.63 1)">
        <path d="M34 53H326V232H235V406H125V232H34Z" fill="#f1e1bd"/>
        <path d="M180 401V217H66V111H294V217H180M115 111V81M245 111V81" stroke="#bd9468" strokeDasharray="4 5" strokeWidth="3" fill="none"/>
        {[80,280].map(x=>[255,312,369].map(y=><use key={x+"x"+y} href="#cd-house" transform={`translate(${x} ${y}) scale(.946 .73)`}/>))}
        {[115,245].map(x=><use key={x} href="#cd-house" transform={`translate(${x} 62) scale(1.11 .689)`}/>)}
        <use href="#cd-house" transform="translate(180 168) scale(1.76 .817)"/>
        <use href="#cd-house" transform="translate(180 163) scale(1.04 .554)"/>
        <use href="#cd-plum" transform="translate(91 215) scale(.68)"/>
        <use href="#cd-plum" transform="translate(269 215) scale(.68)"/>
        <use href="#cd-plum" transform="translate(180 79) scale(.775)"/>
        <rect x="107" y="404" width="146" height="16" rx="3" fill="#8f4431"/>
        </g>
      </g>:grove?<g>
        <path d="M95 0H264V438H95Z" fill="#759069" opacity=".38"/>
        <path d="M151 33H209V410H151Z" fill="#eee0bd"/>
        {Array.from({length:32},(_,i)=><path key={i} d={`M151 ${38+11*i}h58`} stroke="#bb9163" strokeWidth="1"/>)}
        <path d="M180 68V382" stroke="#b78259" strokeDasharray="3 4" strokeWidth="4"/>
        <rect x="107" y="401" width="146" height="15" rx="3" fill="#445d49"/>
        {[[65,294],[303,98]].map(([x,y])=><g key={y} transform={`translate(${x} ${y})`}>
          <circle r="44" fill="#babe8f"/>
          <circle cx="-20" cy="-21" r="11" fill="#322f27"/><circle cx="20" cy="-21" r="11" fill="#322f27"/>
          <ellipse rx="31" ry="26" fill="#f4eed9"/>
          {[-1,1].map(i=><ellipse key={i} cx={13*i} cy="-4" rx="7" ry="10" transform={`rotate(${-22*i})`} fill="#3a3a33"/>)}
          <ellipse cy="9" rx="6" ry="4" fill="#3a3a33"/>
        </g>)}
        <circle cx="306" cy="189" r="37" fill="#456352" stroke="#eac57c" strokeWidth="4"/>
        {Array.from({length:8},(_,i)=><ellipse key={i} cx="306" cy="168" rx="7" ry="14" fill="#f0d38e" transform={`rotate(${45*i} 306 189)`}/>)}
      </g>:<g>
        <path d="M22 90H168V350H22Z" fill="#ead7af"/>
        <path d="M182 0H312V438H185L189 313 187 214 191 99Z" fill="#4e827b"/>
        <path d="M200 0Q197 64 207 107T208 260T191 438M293 0Q276 108 294 231T302 438"
          fill="none" stroke="#b2c69e" opacity=".65" strokeWidth="2"/>
        {Array.from({length:9},(_,q)=><path key={q} transform={`translate(${203+(q*67)%59} ${55+38*q})`}
          d="M0 0q7 8 15 0q8 8 19 0M8 6q12 6 23 1" stroke="#f0cf83" strokeWidth="1.83" fill="none" opacity=".67"/>)}
        <path d="M168 93V32H318V406H168V345" fill="none" stroke="#874329" strokeWidth="36" strokeLinejoin="round"/>
        <path d="M168 93V32H318V406H168V345" fill="none" stroke="#f2e3bf" strokeWidth="27" strokeLinejoin="round"/>
        {[-1,1].map(k=><g key={k} transform={`translate(0 219) scale(1 ${k})`}>
          <path d="M154 127H182M154 136H182M154 145H182M154 154H182M154 163H182M305 127H332M305 136H332M305 145H332M305 154H332M305 163H332"
            stroke="#ba9460" strokeWidth="2"/>
          {[193,246,299].map(x=><g key={x} fill="#b64e23">
            <circle cx={x} cy={170} r="5"/><circle cx={x} cy={203} r="5"/>
          </g>)}
        </g>)}
        <path d="M115 330L162 273V198L121 143 168 93M147 212L84 220M161 266L168 347" stroke="#f4e8c7" strokeWidth="36" fill="none"/>
        <use href="#cd-house" transform="translate(62 221) scale(.837 1.55)"/>
        <use href="#cd-plum" transform="translate(105 126) scale(.759)"/>
        <use href="#cd-plum" transform="translate(64 304) scale(.698)"/>
        <use href="#cd-plum" transform="translate(168 277) scale(.521)"/>
        <use href="#cd-house" transform="translate(88 67) scale(.857 .663)"/>
        <use href="#cd-house" transform="translate(88 56) scale(.645 .514)"/>
        <use href="#cd-house" transform="translate(88 44) scale(.477 .44)"/>
        <use href="#cd-house" transform="translate(341 220) rotate(90) scale(.91 .36)"/>
        <g transform="translate(212 194) rotate(7)">
          <path d="M0 -30Q19 -12 0 30Q-19 -8 0 -30Z" fill="#823e23" stroke="#ffe0a2" strokeWidth="1.7"/>
          <rect fill="#d59441" x="-6" y="-9" width="12" height="20" rx="3"/>
        </g>
        <path fill="#fff4ce" d="M222 140 Q232 124 250 139 Q269 123 288 140 Q267 133 250 150 Q235 135 222 140Z"/>
        <path d="M251 324 Q232 306 246 282 Q260 295 251 324 M251 324 Q257 292 280 295 Q276 317 251 324 M251 324 Q225 293 221 300 Q222 321 251 324" fill="#eea27a" stroke="#fccb88" strokeWidth="2"/>
      </g>}
      {route.length>1&&<polyline stroke="#276257" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 6"
        fill="none" points={route.map(p=>{const [x,y]=project(area,p);return [x*3.6,y*4.38].join(",");}).join(" ")}/>}
      <path d="M31 51L38 25 45 51 38 46Z" fill="#233f3a"/>
      <text x="38" y="20" fontSize="14" textAnchor="middle" fill="#29443b">N</text>
      {mini&&routePoints(area,book).map(p=>{const [x,y]=project(area,p.pos);return <circle key={p.id} cx={x*3.6} cy={y*4.38} r="7" fill="#774831"/>;})}
      {mini&&<circle cx={px*3.6} cy={py*4.38} r="13" fill="#c83a1b" stroke="white" strokeWidth="3"/>}
    </svg>
    {!mini&&<>
    {main&&<button className="cd-embroidered" onClick={showFlowers} aria-label={t("寻芙蓉线索|Flower clues")}>
      <Hibiscus found={book.blooms}/>
      <b>{t("寻芙蓉|Blooms")} · {book.blooms.length}/5</b>
    </button>}
    {points.map((p,index)=>{
      const [x,y]=project(area,p.pos);
      return <button key={p.id} className="cd-map-pin" style={{left:u(x),top:u(y)}}
        title={t(p.name)} aria-label={t(p.name)} onClick={()=>choose(p.id)}
        {...highlight(p.id)} data-preview={selected===p.id} data-done={book.done.includes(p.id)}><span>{index+1}</span></button>;
    })}
    {player.area===area.id&&<div className="cd-position" aria-label={t("我的位置|Here")}
      style={{left:u(px),top:u(py),transform:`translate(-50%,-50%) rotate(${player.yaw-45}deg)`}}><Navigation/></div>}
    </>}
  </div></StationMapSurface>;
}

export function Atlas(props){
  const {zones,book,t,player,choose,initial}=props;
  const [areaId,look]=useState(initial||player.area);
  const [selected,see]=useState(player.route||suggest(initial||player.area,book));
  const flowers=areaId==="flowers";
  const change=id=>{see(id==="flowers"?"":suggest(id,book));look(id);};
  const area=zones.find(z=>z.id===areaId)||zones[0];
  const points=routePoints(area,book);
  const ride=areaId!==player.area;
  const preview=points.find(p=>p.id===selected);
  const route=!ride&&preview?[player.pos,...guidedWalk(area,player.pos,preview)]:[];
  const highlight=id=>({"aria-pressed":selected===id});
  return <Panel {...props} label={t("成都游览图|Explore Chengdu")} style="cd-atlas">
    <div className="cd-tabs">
      {zones.map(z=><button key={z.id} aria-pressed={z.id===areaId} onClick={()=>change(z.id)}>
        {t(districts[z.id])}</button>)}
      <button aria-pressed={flowers} onClick={()=>change("flowers")}>{t("寻芙蓉|Blooms")}</button>
    </div>
    {flowers?<FlowerBook {...props}/>:<>
    <div className="cd-atlas-body">
      <PaintedMap {...{area,points,t,book,player,selected,highlight,route}} showFlowers={()=>change("flowers")} choose={id=>see(id)}/>
      <div className="cd-route-list">
        <div className="cd-caption">{ride?<TramFront/>:<Footprints/>}
          {route.length>1?t(preview.name)+" · "+Math.ceil(lengthOf(route))+" m":t(ride?"乘虚拟接驳车，再步行到目的地|Ride, then walk to your stop":"选个目的地，沿灯点步行前往|Choose a stop for a guided walk")}
        </div>
        {ride&&<button className="cd-transfer" onClick={()=>choose(areaId,null)}><TramFront/>{t("在入口下车|Ride to entrance")}<ChevronRight/></button>}
        {points.map((s,index)=><button key={s.id} onClick={()=>see(s.id)} data-stop={s.id} {...highlight(s.id)} data-preview={selected===s.id}>
          <i data-done={book.done.includes(s.id)}>{index+1}</i>
          <span>{t(s.name)}</span>
          {book.done.includes(s.id)?<Check/>:<ChevronRight/>}
        </button>)}
        {preview&&<div className="cd-map-detail"><strong>{t(preview.name||preview.title)}</strong>
          <p>{t(preview.line||preview.clue||"沿地图路线前往|Follow the mapped path")}</p>
          <button className="cd-transfer" onClick={()=>choose(areaId,selected)}><Footprints/>{t(ride?"接驳后步行|Ride then walk":"带我去|Guide me")}<ChevronRight/></button>
        </div>}
      </div>
    </div>
    <p className="cd-footnote">{t(areaId==="grove"?"基地为独立缩景，中间站已省略。仅日间观察，夜晚可回看晨景。|A condensed, separate route. Daytime viewing and a morning replay after dark.":areaId==="main"?"戏台西侧穿红墙竹径，通往武侯庙会外场。游园路线为游戏创作。|The red lane west of the stage leads to the fair. This route is fictional.":"西岸竹椅品茶，东岸放飞白鹭。顺着石阶过双桥，可沿江绕行一圈。|Tea on the west bank, silk egrets on the east. Climb the steps and walk both bridges.")}</p>
    </>}
  </Panel>;
}

function PrintCard({canvas,title,label,action}){
  const ref=useRef(null);
  useEffect(()=>{
    const target=ref.current;if(!target)return;
    target.width=canvas.width;target.height=canvas.height;
    target.getContext("2d").drawImage(canvas,0,0);
  },[canvas]);
  return <button className="cd-print" onClick={action} aria-label={label+" "+title}><canvas ref={ref}/>
    <span>{title}<Download/></span>
  </button>;
}

function PhotoCard({image,label,name,print,onError}){
  const ref=useRef(null);
  useEffect(()=>{
    const node=ref.current,photo=new Image();
    node.disabled=true;
    photo.onload=()=>{
      const canvas=node.querySelector("canvas");
      canvas.width=photo.naturalWidth;canvas.height=photo.naturalHeight;
      canvas.getContext("2d").drawImage(photo,0,0);
      node.disabled=false;
    };
    photo.onerror=onError;photo.src=image;
    return ()=>{photo.onload=photo.onerror=null;};
  },[image,onError]);
  return <button ref={ref} className="cd-print" aria-label={label+" "+name}
    onClick={e=>{try{print(name,null,e.currentTarget.querySelector("canvas"));}catch{onError();}}}>
    <canvas className="cd-photo-thumb"/><span>{name}<Download/></span></button>;
}

function FieldGuide({entries,t,choose,print,onError}){
  const page=useRef(null);
  function publish(){
    const canvases=[...page.current.querySelectorAll("canvas")];
    if(canvases.length!==fieldStops.length||page.current.querySelector(".cd-print:disabled"))return onError();
    try{savePrint(fieldPrint(canvases,fieldStops,t),"年到万家-成都竹林图鉴");}catch{onError();}
  }
  return <>
    <div className="cd-field" ref={page}>
      {fieldStops.map((s,i)=>{
        const photo=entries.find(p=>p.id===s.id),name=t(byId[s.id].title);
        const visit=()=>choose("grove",s.id);
        return <div className="cd-observation" key={s.id} data-observation={s.id}>
          {photo?<PhotoCard {...{print,onError}} image={photo.image} name={name} label={t("保存|Save")}/>:
            <button onClick={visit} className="cd-empty-photo"><Camera/>{name}</button>}
          <div>
            <b><i>{"壹贰叁"[i]}</i>{t(s.name)}</b>
            <p>{t(s.detail)}</p>
            <button className="cd-revisit" onClick={visit}>{t(photo?"再去看看|Revisit":"去拍照|Go there")}<ArrowRight/></button>
          </div>
        </div>;
      })}
    </div>
    {entries.length===fieldStops.length&&<button className="cd-transfer" onClick={publish}>
      <Download/>{t("保存整本图鉴|Save full diary")}</button>}
    <p className="cd-footnote">{t("每处保留最近一次观察，独立于随拍相册。请勿触摸、投喂或使用闪光灯。|One observation per stop stays separate from your album. No touching, feeding or flash.")}</p>
  </>;
}

export function Journal(props){
  const {t,book,photos,choose,local,field}=props;
  const [section,show]=useState(props.album?"album":"stamps");
  const [err,error]=useState(false);
  const onError=useCallback(()=>error(true),[]);
  const stamps=section==="stamps",gift=hasGift(book);
  const title=t("成都 · 锦官城里过新年|Chengdu · Happy New Year");
  const label=t("保存|Save");
  function print(subheading,art,image){savePrint(keepsake({heading:title,subheading,art,image}));}
  const art=[];
  const complete=book.done.length===places.length;
  if(book.done.includes("1")||book.done.includes("2"))art.push([t(wishes[book.wish]),paperCut(book)]);
  if(book.done.includes("6"))art.push([t(paintings[book.pattern].name),sugarCanvas(book.pattern)]);
  if(book.done.includes("loom"))art.push([t(silks[book.silk].name),brocade(book.silk)]);
  return <Panel {...props} label={t("成都手记|Chengdu journal")} style="cd-journal">
    <div className="cd-tabs">
      <button aria-pressed={stamps} onClick={()=>show("stamps")}>{t("印记|Stamps")}　{book.done.length} / {places.length}</button>
      <button aria-pressed={section==="album"} onClick={()=>show("album")}>{t("年礼与相册|Gifts & album")}　{photos.length+art.length}</button>
      <button aria-pressed={section==="field"} onClick={()=>show("field")}>{t("竹林图鉴|Panda diary")}　{field.length} / 3</button>
    </div>
    {stamps&&complete&&<button className="cd-transfer cd-graduate" onClick={()=>savePrint(fullVisit(book,t),"年到万家-成都十六印")}>
      <Download/>{t("保存锦官城十六印|Save all sixteen seals")}</button>}
    {stamps?<div className="cd-stamps">
      {places.map(p=>{
        const done=book.done.includes(p.id);
        return <button key={p.id} onClick={()=>choose(p.area,p.id)} data-done={done}>
          <i>{p.mark}</i><span>{t(p.title)}</span><small>{done?t("已留印|Stamped")+(book.bests[p.id]?" · "+book.bests[p.id]:""):t(districts[p.area])}</small>
        </button>;
      })}
    </div>:section==="field"?<FieldGuide entries={field} {...{t,choose,print,onError}}/>:<>
      <div className="cd-prints">
        {art.map(([heading,canvas])=><PrintCard key={heading} title={heading} label={label} canvas={canvas}
          action={()=>print(heading,canvas)}/>)}
        {photos.map(photo=>{
          const name=t(byId[photo.id]?.title||districts[photo.id]);
          return <PhotoCard key={photo.time} {...{name,label,print,onError}} image={photo.image}/>;
        })}
        {!photos.length&&!art.length&&<p>{t("用相机留下蓉城一景，也可以到糖画铺做一件小礼。|Take a photo or make a sugar painting.")}</p>}
      </div>
      <p className="cd-footnote">{t("点击作品保存贺卡。相册只留本机最近六张照片。|Select a print to save it. Six recent photos stay on this device.")}</p>
    </>}
    {err&&<p role="alert" className="cd-footnote">{t("照片暂时无法读取|Photo unavailable")}</p>}
    <div className="cd-caption">{gift?<Check/>:<Camera/>}
      {t(!local?"存储空间不足，本次更新可能只保留到离开。|Storage unavailable. Changes may be temporary.":gift?"已获得成都年礼，可在相册保存作品。|Chengdu gift earned. Save a print from your album.":"来一桌年饭、做窗花或拍到熊猫，都能收下成都年礼。|Earn a gift with hotpot, a paper cutting, or a panda portrait.")}
    </div>
  </Panel>;
}

export function TimePanel(props){
  const {t,book,change,hide}=props;
  return <Panel {...props} label={t("光景|Light & time")} style="cd-settings">
    <button className="cd-transfer" onClick={props.help}>{t("怎么玩|How to play")}</button>
    <div className="cd-time-list">{modes.map(([id,name])=>{
      const Icon=skies[id];
      return <button key={id} aria-pressed={book.mode===id} onClick={()=>{change({...book,mode:id});hide();}}>
        <Icon/><span>{t(name)}</span>{book.mode===id&&<Check/>}</button>;
    })}</div>
    <p className="cd-footnote">{t("「北京时间」跟随九站统一日照。「春夜喜雨」可在锦里和望江楼撑伞夜游。熊猫基地夜间只回看晨景。|Live lighting follows the nine-city Beijing solar clock. Walk under a parasol in Spring rain at Jinli and Wangjiang. The panda walk replays morning after dark.")}</p>
  </Panel>;
}

const help=[
  ["走动|Walk","点地面或拖摇杆，W/↑ 前进、S/↓ 后退、A/D 平移，Shift 快走。|Tap the ground or use the stick. W/↑ forward, S/↓ back, A/D strafe, Shift to walk faster."],
  ["看四周|Look","拖动画面或按左右方向键转身，滚轮拉近拉远。|Drag or use left/right arrows to turn. Scroll to zoom."],
  ["视角|View","按 V 或点右上角的视角按钮，切换第一人称和跟随。跟随时停下脚步，拖动就能绕到正面拍照。|V or the view button toggles first person. Stand still and drag to orbit for a portrait."],
  ["找路|Directions","点地图选地点，或按 G 去下一站。自己走动即可停下引导。|Choose a map stop, or press G for the next one. Steer to cancel."],
  ["体验|Play","走近后按 E 或点金色按钮。按 Esc 退出当前互动。|Get close and press E or the gold button. Esc leaves an activity."],
  ["川剧|Opera","打完四次板，选「跟师傅接招」。记住展扇、拂袖、亮相的顺序。过三轮拿戏冠，去地图里的「寻芙蓉」换戴。|After four cues, mirror the master. Remember Fan, Sweep and Pose. Three rounds unlock a crown in Map → Blooms."],
  ["寻芙蓉|Blooms","地图里翻开「寻芙蓉」。五朵花都要自己找，每朵藏一色新衣，找齐再得花簪。|Open Blooms on the map. Five hidden flowers unlock five outfits and a pair of hairpins."],
  ["手记|Journal","M 看图，J 翻手记，P 留影。照片和印记保存在本机。|M for map, J for journal, P for photo. Progress stays on this device."],
];
export function Help(props){
  const {t}=props;
  return <Panel {...props} label={t("怎么玩|How to play")} style="cd-settings">
    {help.map(([a,b])=><div className="cd-help-row" key={a}><b>{t(a)}</b><p>{t(b)}</p></div>)}
    <button className="cd-transfer" onClick={props.hide}>{t("回去逛逛|Back to the street")}<ArrowRight/></button>
  </Panel>;
}
