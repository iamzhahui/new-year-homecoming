import { Icon, Crystal, Seal, Snapshot } from "./Art.jsx";
import { STOPS, follows, toneNames, tones } from "./stops.mjs";
import { canMake, canCelebrate, wishes } from "./journal.mjs";
import { matched, lanePairs, laps, iceWindow, views } from "./play.mjs";

function Choice({values,chosen,set,tr}) {
  return <div className="hb-row hb-select">{values.map((name,i)=>
    <button key={i} aria-pressed={i===chosen} onClick={()=>set(i)}>{tr(name)}</button>
  )}</div>;
}

function Pigment({tr,tone,doIt}) {
  return <div className="hb-row hb-select">{toneNames.map((name,i)=><button key={i}
    onClick={()=>doIt("tone",i)} aria-pressed={tone===i}>
    <i className="hb-dot" style={{background:tones[i]}}/>{tr(name)}</button>)}</div>;
}

function Team({s,doIt,tr}) {
  return <div className="hb-row">
    <button aria-pressed={!s.duo} onClick={()=>{if (s.duo) doIt("duo");}}><Icon name="hand"/>{tr("和向导玩|With guide")}</button>
    <button aria-pressed={s.duo} onClick={()=>{if (!s.duo) doIt("duo");}}><Icon name="users"/>{tr("同屏双人|Two players")}</button>
  </div>;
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
      {!s.ram && <>
        <p>{aligned?tr("福字合上了，快拍！|A perfect 福! Take the picture."):tr("左右拖动冰鱼，让两半福字重合。|Drag sideways until the two halves of 福 meet.")}</p>
        <label className="hb-lens"><Icon name="left"/>
          <input type="range" aria-label={tr("冰鱼视角|Carp view")} min="-1.15" max="1.15" step=".005" value={s.angle}
            onChange={e=>doIt("pan",Number(e.target.value))}/><Icon name="right"/></label>
      </>}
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
    <Team {...{s,doIt,tr}}/>
    <div className="hb-row hb-select">{lanePairs.map(([a,b],i)=>
      <button key={a} aria-pressed={i===s.pair} onClick={()=>doIt("pair",i)}>{a+1} + {b+1}</button>)}</div>
    <p>{tr("选两条相邻滑道，穿过金拱门时一起蹬冰。|Pick two lanes. Push together through the gold arches.")}</p>
    <div className="hb-row">
      <button onClick={()=>doIt("long")}>{s.long?tr("全程|Long run"):tr("短程|Short run")}<Icon name="reset" size={15}/></button>
      <Assist {...{s,tr,doIt}}/>
      <button className="hb-primary" onClick={()=>doIt("start")}>{tr("出发|Go")}<Icon name="next"/></button>
    </div>
  </>;
  return <>
    <p>{tr("过金线一起蹬冰。合拍 |Push on gold together. In sync ")}{s.matched}/3</p>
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
    {s.stage==="walk" ? <p>{tr("一步一声。以后走回这里，还能听到你的曲子。|Come back and walk the path to hear your tune again.")}</p> :
      <>
        <div className="hb-row hb-keys">
          {notes.map((name,i)=><button key={i} aria-label={tr("冰铃|Chime ")+(i+1)} disabled={s.notes.length===7}
            onClick={()=>doIt("note",i)}><Icon name="bells" size={16}/>{name}</button>)}
        </div>
        <div className="hb-row">
          <button onClick={()=>doIt("theme",1-s.theme)}><i className="hb-dot" style={{background:s.theme?"#8bdcff":"#ff8443"}}/>
            {tr(s.theme?"冰蓝|Ice":"暖红|Red")}</button>
          <button onClick={()=>doIt("undo")} disabled={!s.notes.length}>{tr("退一音|Undo")}</button>
          {s.notes.length===7?
            <button className="hb-primary" onClick={()=>doIt("listen")}><Icon name="play"/>{tr("走一遍|Walk")}</button>:
            <button onClick={()=>doIt("phrase",[2,4,5,6,4,3,2])}>{tr("试试小葵的曲子|Try Kui’s tune")}</button>}
        </div>
      </>}
  </>;
}

function Waltz({s,tr,doIt}) {
  if (s.stage==="choose") return <>
    <Team {...{s,doIt,tr}}/>
    <p>{tr("两人各滑三段，在冰面上留一个福字。|Skate three strokes each to write 福 on the ice.")}</p>
    <div className="hb-row">
      <Assist {...{s,tr,doIt}}/><button className="hb-primary" onClick={()=>doIt("start")}>{tr("上冰|Start skating")}</button>
    </div>
  </>;
  return <>
    <p>{tr("按住一直滑，点一下滑一段。|Hold to glide or tap for one stroke.")}</p>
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
    <p>{tr("记住阿满敲鼓的顺序，再用三面鼓答他。|Remember the order and play it back on three drums.")}</p>
    <button className="hb-primary" onClick={()=>doIt("listen")}><Icon name="stage"/>{tr("听上联|Hear the call")}</button>
  </>;
  return <>
    <div className="hb-row hb-beats">{s.pattern.map((v,i)=>{
      const heard=playing?i<=s.heard:i<s.step;
      const current=playing ? s.heard===i : s.step===i;
      return <span key={i} data-on={current}>{heard?tr(drums[v]):current && (s.assist || s.feedback) ? tr(drums[v]) : "·"}</span>;
    })}</div>
    {playing?<p>{tr("听鼓点，看灯光…|Watch the lights and listen…")}</p>:<>
      <div className="hb-row">{drums.map((d,i)=>
        <button key={i} onClick={()=>doIt("pad",i)} className={(s.assist||s.feedback) && i===s.pattern[s.step]?"hb-hit":""}>
          {i+1} · {tr(d)}
        </button>)}</div>
      <div className="hb-row"><button onClick={()=>doIt("listen")}><Icon name="reset"/>{tr("再听一次|Replay")}</button>
        <button aria-pressed={s.assist} onClick={()=>doIt("assist")}>{tr("跟灯敲|Show hints")}</button></div>
    </>}
  </>;
}

function Lodge({s,tr,doIt}) {
  if (s.stage==="choose") return <>
    <p>{tr("把冻得硬邦邦的梨放进凉水，看看会发生什么。|See what happens when a frozen pear meets cold water.")}</p>
    <button className="hb-primary" onClick={()=>doIt("dip")}><Icon name="river"/>{tr("凉水缓梨|Dip the pear")}</button>
  </>;
  if (s.stage==="soaking") return <>
    <p>{tr("瞧，水在梨外面结成了冰壳。|Look, a shell of ice is forming.")}</p>
    <progress max="1" value={s.soak}/>
  </>;
  if (s.stage==="shell") return <>
    <p>{tr("在梨上划一划，或逐瓣敲开冰壳。|Swipe the pear or tap each piece of ice.")}</p>
    <div className="hb-row">{[0,1,2,3,4].map(i=><button key={i} aria-label={tr("冰壳|Shell ")+(i+1)}
      disabled={s.cracks.includes(i)} onClick={()=>doIt("knock",i)}><Icon name={s.cracks.includes(i)?"check":"snow"}/></button>)}</div>
  </>;
  return <>
    <p>{tr("缓好啦！配一杯啥，跟兰姨一起吃？|The pear is ready. Pick a drink to share with Lan.")}</p>
    <div className="hb-row"><button onClick={()=>doIt("pour",0)}>{tr("热姜茶|Ginger tea")}</button>
      <button onClick={()=>doIt("pour",1)}>{tr("山楂汁|Hawthorn juice")}</button></div>
  </>;
}

function River({s,tr,doIt}) {
  const p=iceWindow(s), on=Math.abs(p-.61)<.19;
  return <>
    <div className="hb-row hb-call">
      <b>{p<.21?tr("一|One"):p<.42?tr("二|Two"):on?tr("嘿哟！|Heave!"):tr("收绳|Rest")}</b>
      <div className="hb-meter hb-pulse"><span style={{left:p*100+"%"}}/></div>
      <b>{Math.round(s.gain*100)}%</b>
    </div>
    <div className="hb-row"><Assist {...{s,tr,doIt}}/>
      <button className={on?"hb-hit":"hb-primary"} onPointerDown={()=>doIt("haul")}
        onClick={e=>{if(!e.detail)doIt("haul");}}><Icon name="hand"/>{tr("赶上金线，拉！|Pull on gold!")}</button>
    </div>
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


function Gate({s,tr,doIt}) {
  if (s.stage==="walking") return <p>{tr("提稳年灯，穿过冰帆。|Carry your light through the sails.")}</p>;
  return <>
    <p>{tr("挑一张剪纸贴在年灯上，提着它逛冰城。|Choose a paper cut for the lantern you’ll carry.")}</p>
    <div className="hb-row">
      {["鱼灯|Carp","羊灯|Ram"].map((label,i)=>
        <button key={i} aria-pressed={s.paper===i} onClick={()=>doIt("paper",i)}>
          <span className="hb-cut">{i?"羊":"鱼"}</span>{tr(label)}</button>)}
      <button className="hb-primary" onClick={()=>doIt("take")}>{tr("进园|Enter")}<Icon name="next"/></button>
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
        <button aria-label={tr("向左转|Rotate left")} onClick={()=>doIt("turn",-1)}><Icon name="left"/></button>
        <button aria-label={tr("向右转|Rotate right")} onClick={()=>doIt("turn",1)}><Icon name="right"/></button>
        <button onClick={()=>doIt("aim")} disabled={aligned}>{tr("帮我对准|Align")}</button>
        <button className={aligned?"hb-hit":"hb-primary"} onClick={()=>doIt("ignite")}>{tr("点灯|Light")}</button>
      </div>
    </>}
  </>;
}
const cuts=["鱼纹|Carp","羊纹|Ram","福字|Blessing"], shelves=["左边|Left","中间|Centre","右边|Right"];
function Lantern({s,tr,doIt}) {
  return <>
    <Pigment {...{tr,doIt}} tone={s.tone}/>
    <Choice values={cuts} chosen={s.cut} set={i=>doIt("cut",i)} tr={tr}/>
    <Choice values={wishes} chosen={s.wish} set={i=>doIt("wish",i)} tr={tr}/>
    <div className="hb-row">
      <button onClick={()=>doIt("shelf",(s.shelf+1)%3)}><Icon name="reset" size={16}/>{tr(shelves[s.shelf])}</button>
      <button className="hb-primary" onClick={()=>doIt("place")}>{tr("摆在暖屋里|Place in lodge")}</button>
    </div>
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
        <Seal>{["鱼","羊","福"][s.cut]}</Seal>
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
    <div className="hb-result"><Seal>冰</Seal><h3>{tr("江畔冰花已收入相册|Frozen spray saved")}</h3></div>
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

function Completed({s,tr,book,photos,again,leave,next,make,read,shot,celebrate,spray}) {
  const id=s.id, hasGift=id==="gift";
  const route=follows[id];
  const line={
    gate:"冰塔在前，提着灯往里走吧。|Your lantern will light the way to the tower.",
    tree:"三道光沿冰砖爬上塔尖，雪花开了。|Three ribbons of light bloom into a snowflake.",
    slide:s.matched!==3?"抵达时差 |Finish gap ":s.gap<.18?"齐头并进，落地只差 |Almost together! Gap ":"两只雪橇抵达相差 |The two sleds finished apart by ",
    house:s.drink?"山楂汁配冻梨，酸甜又解腻。|Hawthorn and pear, a sweet and tart treat.":"一口冻梨一口热姜茶，暖和了。|An icy pear and a sip of hot ginger tea.",
    gift:"这盏灯会留在松江暖屋里。|Your lantern will be waiting at the lodge.",
    fish:"年年有余，福到冰城。|A carp for abundance, a blessing for the new year.",
    bells:"再走一次长廊，就能听见你的旋律。|Walk the chimes again to hear your melody.",
    river:"江冰上岸了，给冰灯添一块好料。|A new block of river ice for the lanterns.",
    stage:"鼓声一停，满天冰花都开了。|The last beat sends sparks into the sky.",
    waltz:"两道冰痕，合成一个福。|Two sets of blades, one shared blessing.",
    top:"三道冰环都亮了！|All three rings are glowing!",
    wheel:"风景已收进手账，可以带走三联照了。|Find your triptych in the journal.",
  };
  return <>
    <div className="hb-result">
      <Seal>{hasGift?"灯":"福"}</Seal>
      <div><h3>{tr(hasGift?wishes[s.wish]:STOPS[id].keepsake)}</h3>
        <p>{tr(line[id])}{id==="slide" && s.gap.toFixed(2)+tr(" 秒| s")+" · "+tr("合拍 |In sync ")+s.matched+"/3"+(s.assisted?tr("（辅助）| (assisted)"):"")}</p>
      </div>
    </div>
    {id==="wheel" && <button className="hb-triptych" onClick={read} aria-label={tr("看三联照|See triptych")}>
      {views.map(i=><Snapshot key={i} src={photos[i]} alt=""/>)}</button>}
    <div className="hb-row">
      <button onClick={again}><Icon name="reset" size={16}/>{tr(hasGift?"改灯|Edit":"再玩|Replay")}</button>
      {hasGift ? <button onClick={shot}><Icon name="camera"/>{tr("留影|Photo")}</button> :
        (canMake(book) && !book.gift ?
          <button onClick={make}><Icon name="gift"/>{tr("做冰灯|Make a lamp")}</button> :
          <button onClick={read}><Icon name="book"/>{tr("手账|Journal")}</button>)}
      <button className="hb-primary" onClick={leave}>{tr("继续逛|Explore")}</button>
    </div>
    {route && !book.done.includes(route) && <button className="hb-link" onClick={()=>next(route)}>
      <Icon name="walk" size={16}/>{tr("带我去|Walk to ")}{tr(STOPS[route].name)}<Icon name="right" size={15}/></button>}
    {id==="river" && <button className="hb-link" onClick={spray}><Icon name="camera"/>{tr("江畔彩蛋 · 泼水成冰|Bonus · Frozen spray")}</button>}
    {canCelebrate(book) && <button className="hb-link" onClick={celebrate}>
      <Icon name="spark" size={16}/>{tr("看冰城亮灯礼|Play the light show")}</button>}
  </>;
}

const rounds={gate:Gate,tree:Tree,slide:Slide,fish:Photo,bells:Bells,wheel:Photo,waltz:Waltz,
  stage:Stage,house:Lodge,top:Top,river:River,gift:Lantern};

export function Round(props) {
  const {s,tr}=props;
  const Play=rounds[s.id];
  return <div className="hb-play" data-kind={s.id} data-stage={s.stage}>
    {s.feedback && <div className="hb-feedback" role="status">{tr(s.feedback)}</div>}
    <div className="hb-paper">
      {s.id==="finale"?<Finale {...props}/>:s.id==="frost"?<Frost {...props}/>:s.done ? <Completed {...props}/> : <Play {...props}/>}
    </div>
  </div>;
}
