import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, Camera, Check, ChevronRight, Flower2, Home, MapPinned, RotateCcw,
  Stamp, TreeDeciduous, UsersRound,
} from "lucide-react";
import { defaultItem, nextStop, options, recipes, stamps } from "./story.mjs";
import { Blossom,locations } from "./map";

export function Line({name,children}) {
  return <div className="gz-line"><b>{name}</b><span>{children}</span></div>;
}
export function Choices({label,choices,value,choose,tr,swatches,disabled}) {
  return <div className="gz-pick" role="group" aria-label={tr(label)}>
    <b>{tr(label)}</b>
    <div className="gz-choices">
      {choices.map((v,i)=><button key={v} disabled={disabled} aria-pressed={value===i} onClick={()=>choose(i)}>
        {swatches&&<i style={{background:swatches[i]}}/>}{tr(v)}
      </button>)}
    </div>
  </div>;
}

export function Welcome({game,apply,go,tr,open,team}) {
  function start(id){
    apply({type:"route",id});
    go(id);
  }
  return <div className="gz-controls">
    <Line name={tr("阿穗|Sui")}>{tr("行花街，过好年！想给屋企添一盆桔，还是一束花？|Welcome! A tree or a bouquet for the family?")}</Line>
    <div className="gz-welcome">
      {[["kumquat",TreeDeciduous,"拣年桔|Pick a kumquat tree","看叶、拣果、配盆|Leaves, fruit and pot"],
        ["flower",Flower2,"扎年花|Arrange flowers","桃花、木棉、银柳|Peach, kapok and willow"]].map(([id,Icon,title,hint])=>
        <button key={id} onClick={()=>start(id)}>
          <span><Icon/></span><span>{tr(title)}<small>{tr(hint)}</small></span><ChevronRight/>
        </button>)}
    </div>
    <button className="gz-solid" onClick={()=>open("photo")}><Camera/>{tr(team.room?.partner?.at==="westgate"&&!team.lost?"和同伴在花门合照|Pose together at the gate":"和阿穗在花门合照|Pose with Sui at the gate")}</button>
    {game.carry && <button onClick={()=>go("home")}><Home/>{tr("带年礼回家|Take a gift home")}</button>}
    {team.endpoint&&<button onClick={()=>open("party")}><UsersRound/>{tr("双人同游|Visit together")}</button>}
    <button className="gz-text" onClick={()=>open("guide")}><MapPinned/>{tr("先看花街图|See the market map")}</button>
  </div>;
}

export function Turntable({api,item,tr}) {
  const ref=useRef(null),drag=useRef(null),angle=useRef(.16);
  useEffect(()=>{
    api.turntable(ref.current,item,angle.current);
  },[api,item]);
  function spin(a){
    angle.current=a;
    api.turntable(ref.current,item,a);
  }
  return <div className="gz-display">
    <div className="gz-plinth"/>
    <canvas className="gz-pot" ref={ref} aria-label={tr("拖动旋转年礼|Drag to rotate your gift")}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,angle.current];}}
      onPointerMove={e=>{if(drag.current)spin(drag.current[1]+(e.clientX-drag.current[0])*.017);}}
      onLostPointerCapture={()=>{drag.current=null;}}/>
    <button onClick={()=>spin(angle.current+Math.PI/3)} aria-label={tr("转动年礼|Turn gift")}><RotateCcw/></button>
  </div>;
}

export const colors={
  leaf:["#235c3b","#91a943","#378b75"],fruit:["#f9b919","#ff6924","linear-gradient(120deg,#f9b919 50%,#ff6022 50%)"],
  pot:["#9f2722","#17645c","#e6d9b9"],vase:["#3c9e92","#8f3436","#ecdbbd"],
  stem:["#f6a7af","#df442b","#f5b627","#fffbdf","#c85e87","#d9b488"],
};
export function Kumquat({api,tr,game,finish}) {
  const [item,set]=useState(game.tree??defaultItem.tree);
  return <div className="gz-craft">
    <Line name={tr("桔叔|Uncle Gat")}>{tr("年桔年桔，大吉大利。三样都由你拣，最合眼缘就好。|A kumquat for good luck. Choose the leaves, fruit and pot you love.")}</Line>
    <Turntable {...{api,tr,item}}/>
    <div className="gz-controls">
      {[["leaf","叶色|Leaves"],["fruit","果色|Fruit"],["pot","盆器|Pot"]].map(([k,label])=>
        <Choices key={k} {...{label,tr}} choices={options[k]} value={item[k]}
          choose={v=>set({...item,[k]:v})} swatches={colors[k]}/>)}
      <button className="gz-solid" onClick={()=>finish({type:"craft",item},"年桔入手|A tree for the new year")}>
        <TreeDeciduous/>{tr("提走这盆桔|Take this tree")}</button>
    </div>
  </div>;
}

export function Bouquet({api,tr,game,finish,id,open,team}) {
  const match=id==="bouquet";
  const [slot,focus]=useState(1),[recipe,pick]=useState(game.recipe??0);
  const [stems,set]=useState([null,null,null]);
  const [drag,move]=useState(null);
  const item={kind:"flowers",stems,vase:game.vase,pattern:game.pattern};
  function place(flower,index=slot) {
    const next=stems.slice();next[index]=flower;
    set(next);
    const empty=next.indexOf(null);
    focus(empty<0?(index+1)%3:empty);
  }
  const full=stems.every(s=>s!==null);
  const ready=full&&(!match||recipes[recipe].every(v=>stems.includes(v)));
  return <div className="gz-craft">
    <Line name={match?tr("芳姨|Aunt Fong"):tr("阿棠|Tong")}>
      {match?tr("按花谱各取一枝，左右高低随你摆。|Match the three stems. Arrange them as you like."):
        tr("先挑中间的主花，再配左右两枝。点花材或把它拖到空位。|Choose the centre flower, then two accents. Tap or drag stems into place.")}
    </Line>
    <Turntable {...{api,tr,item}}/>
    <div className="gz-controls">
      {!match&&team.room&&<button onClick={()=>open("together")}><UsersRound/>{tr("一起扎年花|Arrange together")}</button>}
      {match&&<><Choices label="花谱|Palette" tr={tr} choices={options.recipe} value={recipe} choose={pick}/>
        <div className="gz-recipe">{recipes[recipe].map(v=><span key={v} className={stems.includes(v)?"gz-met":""}>
          {stems.includes(v)&&<Check/>}{tr(options.stem[v])}</span>)}</div></>}
      <div className="gz-slots">{["左枝|Left","主花|Centre","右枝|Right"].map((name,i)=>
        <button key={name} data-gz-slot={i} aria-pressed={slot===i} onClick={()=>focus(i)}>
          <small>{tr(name)}</small>{stems[i]===null?"＋":tr(options.stem[stems[i]])}
        </button>)}</div>
      <div className="gz-stems">
        {options.stem.map((v,i)=><button key={v}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move({x:e.clientX,y:e.clientY,i});}}
          onPointerMove={e=>{if(drag?.i===i)move({...drag,x:e.clientX,y:e.clientY});}}
          onPointerCancel={()=>move(null)}
          onPointerUp={e=>{
            const over=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-gz-slot]");
            if(over)place(i,Number(over.dataset.gzSlot));
            move(null);
          }}
          onClick={e=>{
            if(e.detail && document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-gz-slot]"))return;
            place(i);
          }}>
          <Blossom ink={match&&recipe===2&&i===4?"#90b84e":colors.stem[i]}/>{tr(v)}
        </button>)}
      </div>
      {drag&&<div className="gz-drag-stem" style={{left:drag.x,top:drag.y}}><Blossom size={35} ink={colors.stem[drag.i]}/></div>}
      <button className="gz-solid" disabled={!ready} onClick={()=>
        finish({type:"craft",item,from:id,recipe},"年花扎好了|Your bouquet is ready")}>
        <Flower2/>{tr(!full?"挑满三枝|Choose three stems":!ready?"再对照一下花谱|Match the palette":"扎好年花|Tie the bouquet")}</button>
    </div>
  </div>;
}

export function Vase({api,tr,game,finish}) {
  const [vase,color]=useState(game.vase),[pattern,etch]=useState(game.pattern);
  const item={...(game.flowers??defaultItem.flowers),vase,pattern};
  return <div className="gz-craft">
    <Line name={tr("婉姐|Wan")}>{tr("挑个釉色，再给瓶肚描金。转一转，看看花纹合不合衬。|Choose a glaze, add a golden motif and turn the vase to see it.")}</Line>
    <Turntable {...{api,tr,item}}/>
    <div className="gz-controls">
      <Choices tr={tr} label="釉色|Glaze" choices={options.vase} swatches={colors.vase} value={vase} choose={color}/>
      <Choices tr={tr} label="金纹|Motif" choices={options.pattern} value={pattern} choose={etch}/>
      <p>{game.flowers?tr("新花瓶会换到手账里的花束上。|This will update the bouquet in your journal."):
        tr("先借店里的花试色，扎年花时就能用上这只瓶。|Try our sample stems. Use this vase when you arrange flowers.")}</p>
      <button className="gz-solid" onClick={()=>finish({type:"vase",vase,pattern},"描金花瓶已收好|Your vase is ready")}>
        {tr("收下花瓶|Keep vase")}<ArrowRight/></button>
    </div>
  </div>;
}

export function ScrollPreview({api,tr,words,side,seal,length,sealed}) {
  const ref=useRef(null);
  useEffect(()=>{
    api.drawScroll(ref.current,{words,side,seal},length,sealed);
  },[api,words,side,seal,length,sealed]);
  return <div className="gz-display gz-paper-display">
    <canvas ref={ref} role="img" aria-label={tr(options.words[words])}/>
  </div>;
}

export function Scroll({api,tr,finish,game,team,open}) {
  const [words,set]=useState(game.paper?.words??0),[side,choose]=useState(game.paper?.side??1);
  const [seal,stamp]=useState(game.paper?.seal??0),[placed,write]=useState([]),[error,hint]=useState(false);
  const [sealed,press]=useState(false);
  const chars=[...options.words[words].split("|")[0]];
  const item={kind:"paper",words,side,seal};
  const ready=placed.length===4;
  function add(i){
    if(chars[i]!==chars[placed.length]){hint(true);return;}
    hint(false);write([...placed,i]);
  }
  return <div className="gz-craft">
    <Line name={tr("梁伯|Uncle Leung")}>{tr("揀句好意头，照着底稿从上往下排好字，留个位置盖羊印。|Follow the faint brushwork from top to bottom. Leave space for the ram seal.")}</Line>
    <ScrollPreview {...{api,tr,words,side,seal,sealed}} length={placed.length}/>
    <div className="gz-controls">
      {team.room&&<button onClick={()=>open("compose")}><UsersRound/>{tr("和同伴合写|Write together")}</button>}
      <div className="gz-words">
        {options.words.map((v,i)=><button key={v} aria-pressed={words===i} onClick={()=>{
          set(i);write([]);press(false);hint(false);
        }}>{v.split("|")[0]}</button>)}
      </div>
      {!ready?<><p>{error?tr("再看看纸上最上方的浅色字。|Try the topmost unfilled character."):tr(options.words[words])+" · "+placed.length+"/4"}</p>
        <div className="gz-glyphs">{[2,0,3,1].map(i=>
          <button key={i} disabled={placed.includes(i)} onClick={()=>add(i)}>{chars[i]}</button>)}</div></>:
        <><Choices label="羊印|Seal" choices={options.seal} value={seal} tr={tr} choose={v=>{stamp(v);press(false);}}/>
          <Choices label="位置|Place" choices={["左下|Left","右下|Right"]} value={side} tr={tr} choose={v=>{choose(v);press(false);}}/></>}
      <div className="gz-actions"><button aria-label={tr("重排|Reset")} onClick={()=>{write([]);press(false);hint(false);}}><RotateCcw/></button>
        <button className="gz-solid" disabled={!ready} onClick={()=>{
          if(sealed)finish({type:"craft",item},"挥春已落印|Your scroll is sealed");
          else{press(true);api.sound?.("stamp");}
        }}><Stamp/>{tr(sealed?"收好挥春|Keep scroll":"按下羊印|Press ram seal")}</button></div>
    </div>
  </div>;
}

export function Result({result,tr,go,open,dismiss,replay,game}) {
  const [title,id]=result;
  const complete=game.seals.length===stamps.length;
  const decorate=["kumquat","flower","scroll","bouquet","print","orchid"].includes(id);
  const route=id==="orchid"&&!game.flowers?"flower":decorate?"home":nextStop(game);
  const photo=id==="home"&&complete;
  const caption=photo?"在客厅留影|Take a room photo":complete&&!game.home.glass?
    "回家装十二花印彩窗|Fit stained glass at home":route==="home"?"去客厅布置|Decorate home":null;
  return <div className="gz-result gz-controls">
    <div className="gz-result-medal"><Blossom ink="#ba3629" size={62}/></div>
    <h3>{tr(title)}</h3>
    <p>{tr("花街手账|Journal")} · {game.seals.length}/12 {tr("枚花印|seals")}</p>
    <button className="gz-solid" onClick={()=>photo?open("photo"):go(route)}>
      {caption?tr(caption):tr("下一站 · |Next · ")+tr(locations[route].join("|"))}<ArrowRight/>
    </button>
    <div className="gz-choices">
      <button onClick={replay}><RotateCcw/>{tr("再玩一次|Again")}</button>
      <button onClick={()=>open("book")}>{tr("看手账|Journal")}</button>
      <button onClick={dismiss}>{tr("逛逛|Walk")}</button>
    </div>
  </div>;
}
