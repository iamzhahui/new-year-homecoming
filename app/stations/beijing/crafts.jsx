"use client";
import { useRef, useState } from "react";
import { ChevronDown,ChevronLeft,ChevronRight,ChevronUp,Scissors,Paintbrush } from "lucide-react";
import { CanvasArt,Choice,Next,Undo,Workshop,Drag,padLocation } from "./workbench.jsx";
import { paperArt,foldCut,yearPrint,lordRabbit,pigment,motifs,fruit,fruitInk,candyArt,dumplingArt } from "./art.mjs";
import { clamp } from "./plan.mjs";
import { ingredients } from "./festival.mjs";

function Paints({value,t,set}) {
  return <div className="bj-paints">
    {["朱砂|Vermilion","石绿|Jade","靛青|Indigo","藤黄|Gold","胭脂|Rouge"].map((name,i)=>
      <button key={name} aria-label={t(name)} title={t(name)} aria-pressed={value===i}
        style={{"--swatch":pigment[i]}} onClick={()=>set(i)}/>)}
  </div>;
}
export function Paper({t,book,win,cue}) {
  const [pattern,choose]=useState(0),[color,tint]=useState(0),[cuts,edit]=useState([]);
  const [type,tool]=useState(0),[folded,fold]=useState(true),[hint,tell]=useState("");
  const gift={pattern,color,cuts,trim:!!book.stone};
  function cut(x,y) {
    if(!folded)return;
    const part=foldCut(x,y,pattern,type);
    if(!part){tell("剪外圈的红纸，给中间的花心留点儿地方。|Cut in the red band around the centre.");return;}
    if(cuts.length>=9){tell("九刀齐了，展开瞧瞧吧。|Nine cuts. Unfold to see your work.");return;}
    if(cuts.some(([r,a])=>Math.abs(part[0]-r)<4 && Math.abs(part[1]-a)<.055)){
      tell("这儿已经剪过了，挪一点儿。|There is a cut here already. Try a different spot.");return;
    }
    edit([...cuts,part]);cue("snip");tell("");
  }
  function draw(c) {
    paperArt(c,gift);
    if(folded) {
      c.save();c.translate(200,200);
      const n=[8,6,4][pattern];
      c.strokeStyle="rgba(255,242,205,.76)";c.setLineDash([5,4]);c.lineWidth=1.5;
      for(let i=0;i<n*2;i++){
        c.rotate(Math.PI/n);c.beginPath();c.moveTo(0,-81);c.lineTo(0,-178);c.stroke();
      }
      c.restore();
    }
  }
  const samples=[[237,96],[201,40],[179,69],[244,74],[240,118],[180,106],[171,45],[206,96],[186,65],
    ...Array.from({length:9},(_,i)=>[200,112-i*9])];
  return <Workshop art={<CanvasArt draw={draw} onPress={cut} label={t("窗花剪纸台|Paper cutting board")}/>}
    hint={t(hint || (folded?"点红纸外圈剪一刀，沿折线开出一圈花。|Tap the outer band to cut through every fold.":"展开啦，挑一面窗迎春。|Your flower is open. Put it in the window."))}
    foot={folded?<><Undo t={t} disabled={!cuts.length} onClick={()=>{edit(cuts.slice(0,-1));tell("");}}/>
      <Next disabled={!cuts.length} onClick={()=>{fold(false);tell("");cue("click");}}>{t("展开|Unfold")}</Next></>:
      <><button className="bj-sub" onClick={()=>fold(true)}>{t("再剪几刀|Keep cutting")}</button>
        <Next done onClick={()=>win(gift)}>{t("贴上东厢窗|Hang in the east wing")}</Next></>}>
    <Choice t={t} items={motifs} value={pattern} onChange={v=>{choose(v);fold(true);tell("");}}/>
    <Paints t={t} value={color} set={tint}/>
    {folded && <>
      <Choice t={t} items={["月牙|Petal","菱角|Diamond","小梅|Rosette"]} value={type} onChange={tool}/>
      <button className="bj-sub" disabled={cuts.length===9} onClick={()=>{
        const p=samples.find(a=>{
          const pair=foldCut(a[0],a[1],pattern,type);
          return pair && cuts.every(([r,b])=>Math.abs(pair[0]-r)>=4||Math.abs(pair[1]-b)>=.055);
        });
        if(p)cut(...p);
      }}><Scissors/>{t("剪一刀|Make a cut")} · {cuts.length}/9</button>
    </>}
    {gift.trim && <small>{t("已添上门墩胡同的花边|Gatepost Lane border added")}</small>}
  </Workshop>;
}

export function Rabbit({t,win,cue}) {
  const [paints,set]=useState([-1,-1,-1]),[brush,tint]=useState(0);
  const labels=["令旗|Banner","战袍|Robe","底座|Base"];
  function apply(i) {
    const next=paints.slice();next[i]=brush;set(next);cue("click");
    tint((brush+1)%pigment.length);
  }
  return <Workshop art={<CanvasArt draw={c=>lordRabbit(c,{paints})} label={t("彩绘泥偶|Clay figure")}
    onPress={(x,y)=>{if(x>285 && y<171)apply(0);else if(y>319)apply(2);else if(y>176)apply(1);}}/>}
    hint={t("先选颜料，再点令旗、战袍和底座。|Pick a paint, then touch the banner, robe and base.")}
    foot={<Next done disabled={paints.includes(-1)} onClick={()=>win({paints})}>{t("请回家|Take home")}</Next>}>
    <Paints t={t} value={brush} set={tint}/>
    <div className="bj-select">{labels.map((s,i)=><button key={s} onClick={()=>apply(i)}>
      <Paintbrush style={{color:pigment[paints[i]]||"#938978"}}/>{t(s)}{paints[i]!==-1?" ✓":""}</button>)}</div>
    <small>{t("兔儿爷是北京的中秋泥彩塑。这间春节小铺是街坊们开的新春工坊。|Lord Rabbit is a Beijing Mid-Autumn figure. This New Year workshop is part of our story.")}</small>
  </Workshop>;
}

const offsets=[[-22,13],[19,-21],[-15,-26]];
export function Print({t,win,cue}) {
  const [plates,print]=useState([]),[shift,set]=useState(offsets[0]);
  const start=useRef(null);
  const ok=shift.every(x=>Math.abs(x)<=5);
  function move(dx,dz) {set(([x,z])=>[clamp(x+dx,-34,34),clamp(z+dz,-34,34)]);}
  function align(e) {
    if(!e.currentTarget.hasPointerCapture(e.pointerId) || !start.current)return;
    const [x,y]=padLocation(e,e.currentTarget.getBoundingClientRect(),400);
    const [ox,oy,dx,dy]=start.current;
    set([clamp(Math.round(x-ox+dx),-34,34),clamp(Math.round(y-oy+dy),-34,34)]);
  }
  function draw(c) {
    yearPrint(c,{plates});
    if(plates.length===3)return;
    c.globalAlpha=.76;yearPrint(c,{plates:[...Array(plates.length).fill(null),shift]});c.globalAlpha=1;
    for(const x of [42,358])for(const y of [42,358]){
      c.strokeStyle="#34635e";c.lineWidth=4;c.strokeRect(x-10,y-10,20,20);
      c.fillStyle=ok?"#267357":pigment[plates.length];c.fillRect(x+shift[0]-5,y+shift[1]-5,10,10);
    }
  }
  function press() {
    const next=[...plates,shift];print(next);cue("chop");set(offsets[next.length]||[0,0]);
  }
  return <Workshop art={<CanvasArt draw={draw} label={t("年画套版|Woodblock registration")}
    onPress={(x,y,e)=>{if(plates.length<3){start.current=[x,y,...shift];e.currentTarget.setPointerCapture(e.pointerId);}}}
    action={align}/>}
    hint={t(plates.length===3?"三版合一，抱鱼娃娃来拜年。|All three plates make a lucky fish print.":"拖动印版，把四个色点都移进方框。|Drag the block until each dot sits in its square.")}
    foot={plates.length===3?<Next done onClick={()=>win({plates})}>{t("贴到院门|Hang at home")}</Next>:
      <Next disabled={!ok} onClick={press}>{t("压印|Press")} · {t(["朱红|Red","青金|Jade","墨线|Ink"][plates.length])}</Next>}>
    <div className="bj-progress">{[0,1,2].map(i=><i key={i} className={i<plates.length?"bj-filled":""}/>)}</div>
    {plates.length<3 && <>
      <div className="bj-arrows">{[[0,-4],[0,4],[-4,0],[4,0]].map(([x,y],i)=>{
        const Icon=[ChevronUp,ChevronDown,ChevronLeft,ChevronRight][i];
        return <button key={i} aria-label={t(["上移|Up","下移|Down","左移|Left","右移|Right"][i])} onClick={()=>move(x,y)}><Icon/></button>;
      })}</div>
      <button className="bj-sub" onClick={()=>set([0,0])}>{t("请掌柜扶正|Help me align")}</button>
    </>}
  </Workshop>;
}

function useRub(update,axis) {
  const last=useRef(null);
  return {
    onPress(x,y,e) {
      e.currentTarget.setPointerCapture(e.pointerId);
      last.current=axis==="x"?x:y;
    },
    action(e) {
      if(!e.currentTarget.hasPointerCapture(e.pointerId)||last.current===null)return;
      const [x,y]=padLocation(e,e.currentTarget.getBoundingClientRect(),400);
      const p=axis==="x"?x:y;
      update(Math.abs(p-last.current)*.24);
      last.current=p;
    }
  };
}

export function Sweets({t,cue,win}) {
  const [selection,pick]=useState([]),[spin,turn]=useState(0);
  const full=selection.length===5;
  const rub=useRub(n=>{if(full)turn(k=>Math.min(100,k+n));},"x");
  const result={fruit:selection,spin};
  return <Workshop art={<CanvasArt draw={c=>candyArt(c,result)} label={t("糖葫芦|Tanghulu")} {...rub}/>}
    hint={t(full?spin===100?"糖壳亮啦，咬一口嘎嘣脆！|Your glossy sugar shell is ready.":"在竹签上左右搓动，转一圈挂匀糖。|Rub sideways to turn the skewer in syrup.":"选五颗果子，酸甜自己搭。|Pick five fruits. Mix sweet and tart.")}
    foot={<><Undo t={t} disabled={!selection.length} onClick={()=>{pick(selection.slice(0,-1));turn(0);}}/>
      <Next done disabled={!full || spin<100} onClick={()=>win(result)}>{t("包起来|Wrap it")}</Next></>}>
    {!full?<div className="bj-fruit">{fruit.map((s,i)=><button key={s} onClick={()=>{pick([...selection,i]);cue("click");}}>
      <i style={{"--fruit":fruitInk[i]}}/>{t(s)}</button>)}</div>:<>
      <Drag value={spin} change={turn} t={t} title="挂糖|Sugar coating"/>
      <button className="bj-sub" disabled={spin===100} onClick={()=>turn(Math.min(100,spin+25))}>{t("转竹签|Turn skewer")}</button>
    </>}
    {!selection.length && <button className="bj-sub" onClick={()=>{pick([0,0,0,0,0]);turn(100);cue("bell");}}>
      {t("来串现成的山楂|Choose a ready-made haw skewer")}</button>}
  </Workshop>;
}

export function Dumplings({t,cue,win}) {
  const [rolled,roll]=useState(0),[stuffing,fill]=useState(null),[folds,pleat]=useState([]);
  const [cooked,cook]=useState(false);
  const rub=useRub(n=>roll(v=>Math.min(100,v+n)),"y");
  const flat=rolled===100, sealed=folds.length===5;
  const pinch=i=>{
    if(folds.includes(i))return;
    cue("click");pleat([...folds,i]);
  };
  const board=stuffing===null?rub:{onPress:(x,y)=>{
    for(let i=0;i<5;i++){
      const a=(i-2)*.465;
      if(Math.hypot(x-200-144*Math.sin(a),y-252+123*Math.cos(a))<39){pinch(i);break;}
    }
  }};
  const art={rolled,stuffing,folds,cooked};
  const instruction=!flat?"上下推擀面杖，擀出一张圆皮儿。|Roll the pin up and down to flatten the dough.":
    stuffing===null?"这回想吃什么馅儿？|Choose a filling.":!sealed?"点饺子边上的五个红点捏褶。|Pinch the five red dots to seal the edge.":
    cooked?"装好两盘，给邻里也送一份。|One plate for us, one for the neighbours.":"封好口了，该下锅啦。|All sealed. Bring the water to a boil.";
  return <Workshop hint={t(instruction)} art={<CanvasArt draw={c=>dumplingArt(c,art)} label={t("包饺子|Fold dumplings")} {...board}/>}
    foot={cooked?<Next done onClick={()=>win({stuffing,cooked})}>{t("端两盘出锅|Plate the dumplings")}</Next>:
      sealed?<Next onClick={()=>{cook(true);cue("gate");}}>{t("下锅煮熟|Boil")}</Next>:
        stuffing!==null?<Next onClick={()=>pinch([0,1,2,3,4].find(i=>!folds.includes(i)))}>{t("捏一道褶|Pinch a pleat")} · {folds.length}/5</Next>:
          !flat?<Next onClick={()=>roll(Math.min(100,rolled+25))}>{t("擀一回|Roll")}</Next>:null}>
    {stuffing===null && !flat && <Drag t={t} title="擀皮|Wrapper" value={rolled} change={roll}/>}
    {flat && !cooked && <Choice items={ingredients} t={t} value={stuffing} onChange={i=>{fill(i);pleat([]);cue("chop");}}/>}
    {cooked && <b className="bj-calligraphy">{t(ingredients[stuffing])}</b>}
  </Workshop>;
}
