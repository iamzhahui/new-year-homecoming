import { Icon, Crystal, Print } from "./Art.jsx";
import { STOPS, toneNames, tones } from "./stops.mjs";
import { canMake, canCelebrate, wishes } from "./journal.mjs";
import { matched, lanePairs, laps, iceWindow } from "./play.mjs";
import { Craft } from "./Craft.jsx";
import { threadIds } from "./quest.mjs";

function Choice({values,chosen,set,tr}) {
  return <div className="hb-row hb-select">{values.map((name,i)=>
    <button key={i} aria-pressed={i===chosen} onClick={()=>set(i)}>{tr(name)}</button>
  )}</div>;
}

function Pigment({tr,tone,doIt}) {
  return <div className="hb-dyes">{toneNames.map((name,i)=><button key={i} style={{"--dye":tones[i]}}
    aria-label={tr(name)} title={tr(name)} onClick={()=>doIt("tone",i)} aria-pressed={tone===i}><i/></button>)}</div>;
}
function Team({s,doIt,tr}) {
  return <button onClick={()=>doIt("duo")}><Icon name={s.duo?"users":"hand"}/>{tr(s.duo?"同屏双人|Two players":"和向导玩|With guide")}</button>;
}

function Assist({s,tr,doIt}) {
  return <button aria-pressed={s.assist} onClick={()=>doIt("assist")}>
    <Icon name={s.assist?"check":"hand"}/>{s.assist ? tr("辅助中|Assisted"):tr("自动辅助|Assist")}
  </button>;
}

function Photo({s,tr,doIt,shot,photos}) {
  if (s.id==="fish") {
    const aligned=Math.abs(s.angle)<=.085;
    return <>
      {!s.ram && <p>{aligned?tr("福字合上了，快拍！|A perfect 福! Take the picture."):tr("左右拖动冰鱼，让两半福字重合。|Drag sideways until the two halves of 福 meet.")}</p>}
      {s.ram && <p>{tr("丁未羊年的冰雕。旋角里的金线能接住冬阳。|The Year of the Ram. Golden horns catch the winter sun.")}</p>}
      <div className="hb-row">
        <button onClick={()=>doIt("ram")}>{s.ram?tr("回到冰鱼|Back to carp"):tr("看小冰羊|Find the ram")}</button>
        <button className="hb-primary" onClick={shot}>
          <Icon name="camera"/>{s.ram?tr(photos.ram?"重拍小羊|Retake ram":"拍小羊|Photograph ram"):tr("拍下福字|Capture 福")}</button>
      </div>
    </>;
  }
  return <>
    <p>{s.height<.62 ? tr("等座舱越过塔肩，或直接到高处。|Ride past the tower or jump to the top.") :
      tr("三处风景，各拍一张。还能和向导合影。|Take all three views, plus an optional portrait with your guide.")}</p>
    <div className="hb-row hb-select">{["主塔|Tower","长廊|Chimes","滑道|Lanes"].map((n,i)=>
      <button key={n} onClick={()=>doIt("focus",i)} aria-pressed={s.focus===i && !s.portrait}>
        {s.captured.includes(i)&&<Icon name="check"/>}{tr(n)}</button>)}</div>
    <div className="hb-row">
      {s.height<1 && <button onClick={()=>doIt("high")}>{tr("直达高处|To the top")}</button>}
      {s.height>=.62 && <><button onClick={()=>doIt("portrait")} aria-pressed={s.portrait}><Icon name="users"/>
        {s.portrait?tr("拍风景|Scenery"):tr("合影|Portrait")}</button>
        <button className="hb-primary" onClick={shot}><Icon name="camera"/>
          {s.portrait?tr("拍合照|Take portrait"):tr("拍照|Shoot")+" "+s.captured.length+"/3"}</button></>}
    </div>
  </>;
}

function Slide({s,doIt,tr}) {
  if (s.stage==="choose") return <>
    <p>{tr("向上划出发，过金线时拍打滑道蹬冰。|Swipe up to start. Tap your lane on gold.")}</p>
    <div className="hb-row">
      <Team {...{s,doIt,tr}}/>
      <button onClick={()=>doIt("pair",(s.pair+1)%lanePairs.length)}><Icon name="slide"/>{lanePairs[s.pair].map(n=>n+1).join(" + ")}</button>
      <button onClick={()=>doIt("long")}>{s.long?tr("全程|Long run"):tr("短程|Short run")}<Icon name="reset" size={15}/></button>
      <Assist {...{s,tr,doIt}}/>
      <button className="hb-primary" onClick={()=>doIt("start")}>{tr("出发|Go")}<Icon name="next"/></button>
    </div>
  </>;
  return <>
    <p>{tr("过金线拍滑道 · 合拍 |Tap on gold · In sync ")}{s.matched}/3</p>
    <div className="hb-lanes">{s.riders.map((r,i)=><div className="hb-track" key={i}>
      <b>{lanePairs[s.pair][i]+1}</b>
      <div className="hb-meter">
        {laps.map((d,k)=><i key={k} style={{left:d*100+"%"}} data-hit={r.beats.includes(k)}/>)}
        <span style={{left:r.dist*100+"%"}}/>
      </div>
      <b>{r.end===null?r.beats.length+"/3":r.end.toFixed(2)+"s"}</b>
    </div>)}</div>
    <div className="hb-row">{[0,1].slice(0,s.duo?2:1).map(i=>{
      const r=s.riders[i], target=laps.some((d,k)=>!r.beats.includes(k) && Math.abs(r.dist-d)<.081);
      return <button key={i} onPointerDown={()=>doIt("push",i)}
        onClick={e=>{if(!e.detail)doIt("push",i);}} className={target?"hb-hit":""}>
        {i?"L":"A"} · {tr("蹬冰|Push")}</button>;
    })}
    {!s.duo&&<Assist {...{s,tr,doIt}}/>}</div>
  </>;
}


const notes=["5","6","1̇","2̇","3̇","5̇","6̇"];
export function Score({phrase,index=-1}) {
  return <div className="hb-score" aria-label={phrase.map(v=>notes[v]).join(" ")}>
    {notes.map((_,i)=><span key={i} data-on={i===index}>{notes[phrase[i]] || "·"}</span>)}
  </div>;
}

function Bells({s,tr,doIt}) {
  return <>
    <Score phrase={s.notes} index={s.heard}/>
    {s.stage==="walk" ? <p>{tr("听，拱门在唱你的曲子。|The arches are singing your tune.")}</p> :
      <>
        <p>{tr(s.notes.length===7?"向上划，把旋律送进长廊。|Swipe up to send the tune down the walk.":"拨动空中的冰铃，凑齐七声。|Brush the hanging bells to play seven notes.")}</p>
        <div className="hb-row">
          <button onClick={()=>doIt("theme",1-s.theme)}><i className="hb-dot" style={{background:s.theme?"#8bdcff":"#ff8443"}}/>
            {tr(s.theme?"冰蓝|Ice":"暖红|Red")}</button>
          <button onClick={()=>doIt("undo")} disabled={!s.notes.length}>{tr("退一音|Undo")}</button>
          {s.notes.length===7 && <button className="hb-primary" onClick={()=>doIt("listen")}><Icon name="play"/>{tr("听一遍|Listen")}</button>}
        </div>
      </>}
  </>;
}

function Waltz({s,tr,doIt}) {
  if (s.stage==="choose") return <>
    <p>{tr("划动冰面上冰，两人一起写福。|Swipe the ice to begin a duet.")}</p>
    <div className="hb-row"><Team {...{s,doIt,tr}}/>
      <Assist {...{s,tr,doIt}}/><button className="hb-primary" onClick={()=>doIt("start")}>{tr("上冰|Start skating")}</button>
    </div>
  </>;
  return <>
    <p>{tr("在冰面上划动，带着冰刀滑。|Swipe across the ice to glide.")}</p>
    <div className="hb-row hb-skates">
      {[0,1].map(i=> <button key={i} disabled={s.marks[i]===3 || i===1 && !s.duo}
        style={{"--traced":(s.marks[i]+s.phase[i])*100/3+"%"}}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);doIt("hold",i);doIt("arc",i);}}
        onLostPointerCapture={()=>doIt("release",i)}
        onClick={e=>{if(!e.detail)doIt("arc",i);}}>
        {i===1 && !s.duo?tr("乐乐|Lele"):tr(i?"L · 右|L · Right":"A · 左|A · Left")} {s.marks[i]}/3
      </button>)}
      <Assist {...{s,tr,doIt}}/>
    </div>
  </>;
}

function Stage({s,tr,doIt}) {
  const drums=["咚|Boom","哒|Tak","锵|Clang"];
  const playing=s.stage==="echo";
  if (s.stage==="choose") return <>
    <p>{tr("敲任意一面鼓，请阿满示范一遍。|Tap any drum to hear the call.")}</p>
    <button className="hb-primary" onClick={()=>doIt("listen")}><Icon name="stage"/>{tr("听上联|Hear the call")}</button>
  </>;
  return <>
    <div className="hb-row hb-beats">{s.pattern.map((v,i)=>{
      const heard=playing?i<=s.heard:i<s.step;
      const current=playing ? s.heard===i : s.step===i;
      return <span key={i} data-on={current}>{heard?tr(drums[v]):current && (s.assist || s.feedback) ? tr(drums[v]) : "·"}</span>;
    })}</div>
    {playing?<p>{tr("听鼓点，看灯光…|Watch the lights and listen…")}</p>:<>
      <p>{tr(s.feedback || "直接敲台上三面鼓，接上鼓点。|Tap the drums on stage to echo the rhythm.")}</p>
      <div className="hb-row"><button onClick={()=>doIt("listen")}><Icon name="reset"/>{tr("再听一次|Replay")}</button>
        <button aria-pressed={s.assist} onClick={()=>doIt("assist")}>{tr("跟灯敲|Show hints")}</button></div>
    </>}
  </>;
}

function Lodge({s,tr}) {
  const line={
    choose:"按住冻梨，向下拖入凉水。|Drag the pear down into the bowl.",
    soaking:"看，梨外面结了冰壳。|An ice shell forms around the pear.",
    shell:"在冰壳上来回搓，剥出冻梨。|Rub the ice shell to peel it off.",
    serve:"点杯子配冻梨。左边姜茶，右边山楂汁。|Tap ginger tea on the left or hawthorn on the right."
  };
  return <p>{tr(line[s.stage])} {s.stage==="shell" && s.cracks.length+"/5"}</p>;
}

function River({s,tr,doIt}) {
  const p=iceWindow(s), on=Math.abs(p-.61)<.19;
  return <>
    <p>{tr("金圈亮起时，抓住绳子往下拉。|Drag the ropes down when the ring turns gold.")}</p>
    <div className="hb-row hb-call">
      <b>{p<.21?tr("一|One"):p<.42?tr("二|Two"):on?tr("嘿哟！|Heave!"):tr("收绳|Rest")}</b>
      <div className="hb-meter hb-pulse"><span style={{left:p*100+"%"}}/></div>
      <b>{Math.round(s.gain*100)}%</b>
    </div>
    <Assist {...{s,tr,doIt}}/>
  </>;
}

function Top({s,tr,doIt}) {
  return <>
    <p>{tr("朝同一边连划几下，每四圈点亮一个冰环。|Flick repeatedly in one direction. Four turns light one ring.")}</p>
    <div className="hb-row hb-top">
      {[0,1,2].map(n=><Icon name="top" size={22} key={n} className={s.spin>=(n+1)*4?"hb-gold":""}/>)}
      <b>{Math.floor(s.spin)} / 12</b>
      <progress max="3.44" value={s.speed} aria-label={tr("转速|Speed")}/>
    </div>
    <div className="hb-row"><Assist {...{s,tr,doIt}}/>
      <button className="hb-primary" onClick={()=>doIt("flick",s.sign)}><Icon name="wind"/>{tr("抽一鞭|Flick")}</button>
    </div>
  </>;
}


function Tree({s,tr,doIt}) {
  const aligned=matched(s);
  return <>
    <div className="hb-row hb-crystal">
      <Crystal lit={s.active}/><b>{s.active.length} / 3</b>
      {s.stage==="radiate"?tr("冰花开了！|The ice blooms!"):aligned?tr("对准了！|Aligned!"):tr("转动蓝尖，对准金点。|Turn the blue tip to gold.")}</div>
    {s.stage==="align" && <>
      <Pigment {...{tr,doIt}} tone={s.tone}/>
      <div className="hb-row">
        <p>{tr(aligned?"轻触冰芯，点亮它。|Tap the crystal to light it.":"左右拖动冰芯。|Drag the crystal sideways.")}</p>
      </div>
    </>}
  </>;
}
function Moon({s,tr,shot,leave,read}){
  return s.done?<><p>{tr("月圆了！回到园里，点年灯放剪纸烟花。|The moon is whole. Tap your lantern in the park for fireworks.")}</p>
    <div className="hb-row">
      <button onClick={shot}><Icon name="camera"/>{tr("拍下月光|Capture moon")}</button>
      <button onClick={read}><Icon name="book"/>{tr("看手账|Journal")}</button>
      <button onClick={leave}>{tr("继续逛|Explore")}</button>
    </div></>:<>
    <p>{tr(s.line<0?"从任意贴画出发，沿星光划向月亮。|Trace any charm along the stars to the moon.":"沿着亮星连下去，松手也能接着画。|Connect the lit stars. Lift and resume anytime.")}　{s.joined.length}/3</p>
  </>;
}

function Finale({s,tr,doIt,shot,read,leave,again}) {
  return <>
    {s.stage==="choose" && <>
      <p>{tr("十一枚印记齐了，用你谱的冰铃曲点亮哈尔滨吧。|All eleven stamps! Light up Harbin with your own chime tune.")}</p>
      <Score phrase={s.notes}/>
      <button className="hb-primary" onClick={()=>doIt("start")}><Icon name="spark"/>{tr("奏响冰城|Start the show")}</button>
    </>}
    {s.stage==="show" && <>
      <Score phrase={s.notes} index={s.heard}/>
      <button className="hb-link" onClick={()=>doIt("skip")}>{tr("直接看盛放|Skip to the bloom")}<Icon name="right"/></button>
    </>}
    {s.done && <>
      <div className="hb-result">
        <Print index={s.cut}/>
        <div><h3>{tr(wishes[s.wish])}</h3><p>{tr("七声冰铃，把冰城的年味带回家。|Seven chimes. A little of Harbin to take home.")}</p></div>
      </div>
      <div className="hb-row">
        <button onClick={again}>{tr("重看|Replay")}</button>
        <button onClick={shot} className="hb-primary"><Icon name="camera"/>{tr("拍张贺卡|Postcard")}</button>
        <button onClick={leave}>{tr("继续逛|Explore")}</button>
      </div>
      <button className="hb-link" onClick={read}><Icon name="book" size={17}/>{tr("查看相册|View photos")}</button>
    </>}
  </>;
}

function Frost({s,tr,doIt,shot,read,again,leave}) {
  if(s.done)return <>
    <div className="hb-result"><Icon name="snow"/><h3>{tr("江畔冰花已收入相册|Frozen spray saved")}</h3></div>
    <div className="hb-row">
      <button onClick={again}>{tr("再来一次|Again")}</button>
      <button onClick={read}>{tr("看照片|Photos")}</button>
      <button className="hb-primary" onClick={leave}>{tr("继续逛|Explore")}</button>
    </div>
  </>;
  return <>
    {s.stage==="choose"?<>
      <p>{tr("在画面上向上划出一道弧，给江上的冰雾造个型。|Swipe upward in an arc to shape the ice mist.")}</p>
      <Choice values={["月牙|Crescent","羽扇|Fan","星芒|Sparkles"]} chosen={s.fan} set={n=>doIt("fan",n)} tr={tr}/>
      <button className="hb-primary" onClick={()=>doIt("throw")}><Icon name="wind"/>{tr("扬起冰雾|Cast mist")}</button>
    </>:<>
      <label className="hb-lens"><Icon name="time"/>
        <input type="range" min="0" max="1.56" step=".002" value={s.mist} aria-label={tr("挑选瞬间|Choose a frame")}
          onChange={e=>doIt("seek",Number(e.target.value))}/>
        <span>{s.mist.toFixed(2)}s</span>
      </label>
      <div className="hb-row">
        <button onClick={again}>{tr("换造型|Reset")}</button>
        <button onClick={()=>s.stage==="paused"?doIt("resume"):doIt("seek",s.mist)}>
          <Icon name={s.stage==="paused"?"play":"pause"} size={16}/>{tr(s.stage==="paused"?"慢放|Play":"定格|Pause")}</button>
        <button className="hb-primary" disabled={s.mist<.15} onClick={shot}><Icon name="camera" size={16}/>{tr("抓拍|Shoot")}</button>
      </div>
    </>}
  </>;
}

function Completed({s,tr,book,again,leave,make,read,shot,celebrate,spray}) {
  const id=s.id, gift=id==="gift";
  if(s.returnToPark)return null;
  const clue=threadIds.includes(id) && book.done.includes("gate") && !book.found.includes(id) ?
    "还有一片光藏在这里，回去照一照。|Return to find a missing shard nearby.":"";
  return <>
    <p>{tr(gift?wishes[s.wish]:STOPS[id].keepsake)}
      {clue && " · "+tr(clue)}
      {id==="slide" && " · "+s.gap.toFixed(2)+"s · "+tr("合拍 |In sync ")+s.matched+"/3"}
      {id==="waltz" && book.reunited && tr(" · 回园后向上划年灯放福花| · Swipe up on the lantern to launch 福")}
      {id==="top" && " · "+Math.floor(s.spin)+tr(" 圈| turns")}
      {id==="house" && tr(s.drink?" · 山楂汁| · Hawthorn juice":" · 姜茶| · Ginger tea")}
    </p>
    <div className="hb-row">
      <button onClick={again}><Icon name="reset" size={16}/>{tr(gift?"改灯|Edit":"再玩|Replay")}</button>
      {gift?<button onClick={shot}><Icon name="camera"/>{tr("留影|Photo")}</button>:
        id==="river"?<button onClick={spray}>{tr("泼水成冰|Frozen spray")}</button>:
        id==="wheel"?<button onClick={read}>{tr("看三联照|See triptych")}</button>:
        canCelebrate(book)?<button onClick={celebrate}>{tr("亮灯礼|Light show")}</button>:
        canMake(book) && !book.gift && id==="tree"?<button onClick={make}>{tr("做冰灯|Make a lamp")}</button>:null}
      <button className="hb-primary" onClick={leave}>{tr("继续逛|Explore")}</button>
    </div>
  </>;
}

const rounds={gate:Craft,tree:Tree,slide:Slide,fish:Photo,bells:Bells,wheel:Photo,waltz:Waltz,
  stage:Stage,house:Lodge,top:Top,river:River,gift:Craft};

export function Round(props) {
  const {s,tr}=props;
  const Play=rounds[s.id];
  return <div className="hb-play" data-kind={s.id} data-stage={s.stage}>
    {s.feedback && s.id!=="stage" && <div className="hb-feedback" role="status">{tr(s.feedback)}</div>}
    <div className="hb-live">
      {s.id==="moon"?<Moon {...props}/>:s.id==="finale"?<Finale {...props}/>:s.id==="frost"?<Frost {...props}/>:s.done ? <Completed {...props}/> : <Play {...props}/>}
    </div>
  </div>;
}
