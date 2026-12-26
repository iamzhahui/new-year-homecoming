import { useRef, useState } from "react";
import { Check, ChevronRight, RotateCcw } from "lucide-react";
import { Goods } from "./Goods";
import { ingredients, marks, foodHints, fruitTray, pourCup } from "./errand.mjs";

const fruitNames = { mandarin:"大桔|Mandarin", pear:"梨|Pear", apple:"苹果|Apple" };
export function Exchange({ t, run, sound, finish }) {
  const tray=fruitTray(run.seed);
  const [selected,select]=useState([]);
  const [help,hint]=useState(false);
  const valid=selected.length===2 && selected.every(i=>tray[i]==="mandarin");
  function toggle(i) {
    sound.voice("wood");
    if (selected.includes(i)) select(selected.filter(n=>n!==i));
    else if (selected.length<2) select([...selected,i]);
    else select([selected[1],i]);
  }
  return <div className="cy-deal">
    <div className="cy-fruit" aria-label={t("阿嬷的果盘|Grandma’s fruit tray")}>
      {tray.map((kind,i)=><button key={i} aria-label={t(fruitNames[kind])} aria-pressed={selected.includes(i)} onClick={()=>toggle(i)}>
        <Goods kind={kind}/><span>{t(fruitNames[kind])}</span>
      </button>)}
    </div>
    <div className="cy-hands">
      <div>{[0,1].map(n=><span key={n}>{selected[n]!==undefined && <Goods kind={tray[selected[n]]}/>}</span>)}</div>
      <strong>{t("换|Swap")}</strong>
      <div><span><Goods kind="mandarin"/></span><span><Goods kind="mandarin"/></span></div>
    </div>
    <p className="cy-tip" aria-live="polite">{t(valid ? "一对大桔，一对大吉！|A pair of mandarins for good luck!" :
      help ? "「大桔」谐音「大吉」，都拣橙色带叶的。|Pick two orange ones with leaves. Their name sounds like good luck." :
      "点两样水果给惠姨拜年，再换回她家的一对。|Pick two fruits, then exchange your gifts.")}</p>
    <button className="cy-primary" disabled={selected.length<2} onClick={()=>{
      if (valid) finish(selected.map(n=>tray[n]));
      else { hint(true);select(selected.filter(n=>tray[n]==="mandarin")); }
    }}>{t("拜年换桔|Trade wishes")}<ChevronRight/></button>
  </div>;
}

// Taps, sliding through the targets and native keyboard activation all call
// the same operation. Entering a target twice wastes no tea or folded dough.
function useStroke(pick) {
  const last=useRef(null);
  function touch(e) {
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-touch-point]");
    const key=target && e.currentTarget.contains(target) ? target.dataset.touchPoint : null;
    if (key!==null && key!==last.current) pick(+key);
    last.current=key;
  }
  return {
    onPointerDown(e) {
      if (e.button!==0 || !e.isPrimary) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      last.current=null; touch(e);
    },
    onPointerMove(e) { if (e.currentTarget.hasPointerCapture(e.pointerId)) touch(e); },
    onLostPointerCapture() { last.current=null; },
  };
}

export function TeaTable({ t, sound, finish }) {
  const [cups,set]=useState([0,0,0]);
  const [spot,point]=useState(-1);
  const [warn,help]=useState(false);
  const round=Math.min(...cups);
  const done=round===3;
  const drops=round===2;
  const count = cups.reduce((s,n)=>s+n,0);
  const pick=i=>{
    if (done) return;
    const next=pourCup(cups,i);
    help(next===cups);
    if (next===cups) return;
    sound.voice("tea",0,drops ? .48 : .84);point(i);set(next);
  };
  const stroke=useStroke(pick);
  return <div className="cy-tea-task">
    <h3>{t(done ? "三杯同色|Three equal cups" : drops ? "韩信点兵|Han Xin counts his troops" : "关公巡城|Guan Yu circles the city")}
      <span>{Math.min(round+1,3)} / 3</span></h3>
    <div className="cy-tea-tray" {...stroke}>
      <div className="cy-pot" data-last={spot===2} style={{left: [19,50,81][spot<0 ? 1 : spot]+"%"}}>
        <svg key={count} viewBox="0 0 132 108" aria-hidden="true">
          {count>0 && <path className="cy-stream" d="M10 35Q0 48 1 98" fill="none" stroke="#efae41" strokeWidth="4"/>}
          <g transform="rotate(-12,56,46)" stroke="#65291d" strokeWidth="2">
            <path d="M88 41C134 -3 136 71 93 64" fill="none" strokeWidth="8"/>
            <path fill="#a14127" d="M46 32C22 43 22 28 13 23L5 23Q18 29 23 51L42 63C54 91 117 79 108 45Q98 20 84 22Z"/>
            <ellipse cx="71" cy="27" rx="27" ry="7" fill="#d5723c"/>
            <circle cx="71" cy="15" r="7" fill="#a44223"/>
            <path d="M42 55Q64 64 101 51M56 36Q48 38 44 44" stroke="#f5ae61" fill="none"/>
          </g>
        </svg>
      </div>
      {[0,1,2].map(i=><button key={i} data-touch-point={i}
        aria-label={t("给第|Pour into cup ")+(i+1)+t("杯斟茶|")+" · "+cups[i]+"/3"}
        data-wait={cups[i]>round} onClick={e=>{if (!e.detail) pick(i);}}>
        <Goods kind="cup" id={cups[i]}/>
        <span>{[0,1,2].map(n=><i key={n} data-filled={cups[i]>n}/>)}</span>
      </button>)}
    </div>
    <p className="cy-tip" role="status">{t(done ? "连壶底几滴也分匀了，给惠姨递杯茶。|Even the last drops are shared. Offer Hui a cup." :
      warn ? "这杯刚斟过，先照顾还没斟的那杯。|This cup is full for this round. Try a lighter one." :
      drops ? "最后一圈，每杯只点一滴浓茶。|One last rich drop for each cup." :
      "点杯子或划过三杯，每圈各斟一次，共两圈。|Tap or slide across all three. One pour each, for two rounds.")}</p>
    {done ? <button className="cy-primary" onClick={()=>finish(cups)}>{t("请惠姨食茶|Offer the tea")}<ChevronRight/></button> :
      <div className="cy-tea-count">{t("已斟|Pours")}　{count} / 9</div>}
  </div>;
}

export function Recipe({ t, clue, reveal=false }) {
  return <div className="cy-recipe">
    <Goods kind="mark" id={clue.mark}/>
    <div><strong>{t("桔叶下的粿笺|The cake note")} · {t(marks[clue.mark])}{t("印| stamp")}</strong>
      <p>{clue.filling.map(n=>t((reveal?ingredients:foodHints)[n])).join("　·　")}</p></div>
  </div>;
}

function Dough({ t, sound, done, filling }) {
  const [folds,set]=useState([]);
  function pinch(i) {
    if (folds.includes(i)) return;
    sound.voice("wood",0,.55);
    const next=[...folds,i];set(next);
    if (next.length===6) done();
  }
  const stroke=useStroke(pinch);
  return <>
    <div className="cy-dough" {...stroke}>
      <div style={{transform:"scale("+(1-folds.length*.119)+")"}}>
        <Goods kind="rice" id={filling[0]*4+filling[1]}/>
      </div>
      {folds.map(n=><i key={n} style={{transform:"rotate("+n*60+"deg)"}}/>)}
      <strong>{folds.length} / 6</strong>
      {Array.from({length:6},(_,i)=>{
        const a=i*Math.PI/3;
        return <button key={i} aria-pressed={folds.includes(i)} data-touch-point={i}
          style={{left:50+39*Math.sin(a)+"%",top:50-39*Math.cos(a)+"%"}}
          aria-label={t("捏合第|Pinch fold ")+(i+1)+t("处|")} onClick={e=>{if (!e.detail) pinch(i);}}>
          {folds.includes(i)?<Check/>:i+1}
        </button>;
      })}
    </div>
    <p className="cy-tip">{t("沿着粿皮捏一圈，点或划过六处收口。|Tap or slide over all six folds to seal the dough.")}</p>
  </>;
}

export function CakeTable({ t, clue, sound, finish, slip }) {
  const [lifted,lift]=useState(false);
  const [selected,select]=useState([]);
  const [phase,set]=useState(0);
  const [help,hint]=useState(false);
  const [reveal,show]=useState(false);
  function fill(i) {
    sound.voice("wood");
    if (selected.includes(i)) select(selected.filter(n=>n!==i));
    else if (selected.length<2) select([...selected,i]);
    else select([selected[1],i]);
  }
  function wrap() {
    const good=selected.filter(n=>clue.filling.includes(n));
    if (good.length!==2) { select(good);hint(true);show(true);return; }
    set(1);hint(false);sound.voice("wood");
  }
  function press(i) {
    if (i!==clue.mark) { hint(true);sound.voice("wood"); return; }
    sound.voice("stamp");set(3);
  }
  return <div className="cy-cook">
    <div className="cy-steps">
      {["拌馅|Mix","收口|Fold","压印|Press","出笼|Steam"].map((s,i)=><span key={i} data-now={phase===i}>
        {phase>i ? <Check/> : i+1}　{t(s)}</span>)}
    </div>
    {phase!==1 && phase!==3 && <Recipe t={t} clue={clue} reveal={reveal}/>}
    {phase===0 && <>
      <div className="cy-fill">
        {ingredients.map((name,i)=><button aria-label={t(name)} aria-pressed={selected.includes(i)} key={i} onClick={()=>fill(i)}>
          <Goods kind="ingredient" id={i}/><span>{t(name)}</span></button>)}
      </div>
      <p role="status" className="cy-tip">{t(help ? "对的留下啦，照着笺上写的再拣。|Keep the right ones. Check the note and try again." :
        "糯米饭蒸好了，照粿笺拣两样料。|Steamed sticky rice is ready. Pick two fillings.")}</p>
      <button onClick={()=>show(!reveal)}>{t(reveal ? "看原笺|Read the clues" : "问粿婶|Ask Lin")}</button>
      <button className="cy-primary" disabled={selected.length!==2} onClick={wrap}>{t("拌进糯米饭|Mix into the rice")}</button>
    </>}
    {phase===1 && <Dough t={t} sound={sound} filling={selected} done={()=>set(2)}/>}
    {phase===2 && <>
      <div className="cy-fill cy-moulds">
        {marks.map((name,i)=><button key={i} onClick={()=>press(i)}><Goods kind="mould" id={i}/>
          <span>{t(name)}{t("印| stamp")}</span></button>)}
      </div>
      <p role="status" className="cy-tip">{t(help ? "这块花纹不同，看粿笺左边的朱印。|Try the same mark as the red seal on the note." :
        "找出阿姐那块木印，按下去。|Press the mould with your sister’s mark.")}</p>
    </>}
    {phase===3 && <>
      {slip ? <button className="cy-steamer cy-find-slip" aria-pressed={lifted}
        aria-label={t(lifted ? "看看粿印|Look at the cake" : "揭开红桃粿|Lift the cake")}
        onClick={()=>{ sound.voice("wood");lift(!lifted); }}>
        <span className="cy-secret" aria-hidden={!lifted}>{slip}</span>
        <i/><i/><i/><Goods kind="cake" id={clue.mark}/>
      </button> : <div className="cy-steamer"><i/><i/><i/><Goods kind="cake" id={clue.mark}/></div>}
      <p className="cy-tip" role="status">{t(!slip ? "红桃粿蒸好啦，桃形寄着长寿的祝愿。|The peach shape carries a wish for long life." :
        lifted ? "四个圆点，有大有小。带去给锣鼓铺的阿胜看看。|Four dots! Take the paper to Sheng at the gong shop." :
        "粿婶朝笼底努努嘴。揭开红桃粿，看看底下藏着什么。|Lin nods at the steamer. Lift the cake and look underneath.")}</p>
      {(!slip || lifted) && <button className="cy-primary" onClick={()=>finish({mark:clue.mark,filling:selected,folded:6,slip:clue.gongs})}>
        {t("装进年篮|Pack the cake")}<ChevronRight/></button>}
    </>}
  </div>;
}

export function FreeCake(props) {
  const [finished,set]=useState(false);
  return finished ? <div className="cy-cook">
    <Goods kind="cake" id={props.clue.mark}/>
    <p>{props.t("笼里还有，带一枚回去给阿嬷！|Take another for Grandma!")}</p>
    <button onClick={()=>set(false)}><RotateCcw/>{props.t("再做一枚|Make another")}</button>
  </div> : <CakeTable {...props} finish={()=>{props.earn("kueh");set(true);}}/>;
}
