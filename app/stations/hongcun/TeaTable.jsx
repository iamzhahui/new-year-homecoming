import {useEffect, useRef, useState} from "react";
import { Check, Coffee, Minus, Plus, ShoppingBasket, Soup } from "lucide-react";
import { coffeeNames, hamper, menu, teaNames } from "./pigments.mjs";
import { eat, order, pack } from "./journal.mjs";

function Pour({t,cup,fill,pour,sound}) {
  const timer=useRef(0);
  const change=n=>pour(Math.min(100,Math.max(0,n)));
  function stop(){
    clearInterval(timer.current);
    timer.current=0;
  }
  useEffect(()=>{
    window.addEventListener("blur",stop);
    return ()=>{window.removeEventListener("blur",stop);stop();};
  },[]);
  const hint=cup===0?"一泡 · 闻香|First · Aroma":"二泡 · 回甘|Second · Finish";
  return <>
    <div className="hc-artboard hc-tea">
      <svg viewBox="0 0 370 182" aria-label={t("白瓷杯里的茶汤|Tea in the cup")}>
        <defs><clipPath id="hc-cup"><path d="M95 71Q101 141 149 151H221Q269 141 275 71Z"/></clipPath></defs>
        <ellipse cx="185" cy="158" rx="132" ry="13" fill="#b5a47b" opacity=".55"/>
        <path d="M76 148Q188 193 294 148Z" fill="#fff8da" stroke="#7c8368" strokeWidth="2"/>
        <path d="M95 71Q101 141 149 151H221Q269 141 275 71Z" fill="#fffdf1" stroke="#457165" strokeWidth="3"/>
        <g clipPath="url(#hc-cup)">
          <rect x="90" y={151-fill*.79} width="200" height="89" fill={cup===0?"#debb60":"#af953b"}/>
          {[0,1,2,3,4].map(i=><path key={i} d="M-14 0Q-3-14 14-3Q5 7-14 0Z" fill={cup===0?"#718148":"#526d39"}
            transform={`translate(${130+i*27} ${149-fill*(.26+(i%3)*.19)}) rotate(${i*63+fill*.43})`}/>)}
        </g>
        <ellipse cx="185" cy="71" rx="90" ry="8.6" fill="#f4ebcc" stroke="#437268" strokeWidth="3"/>
        {fill>5&&<ellipse cx="185" cy="71" rx="82" ry="6.2" fill="#dfcc77"/>}
        <g fill="none" stroke="#8c6229" strokeWidth="1.8" strokeDasharray="4 3">
          <path d="M83 102H287M104 119H266"/>
        </g>
        <g fontSize="12" fill="#664c28"><text x="293" y="106">{t("醇|Rich")}</text><text x="275" y="124">{t("淡|Light")}</text></g>
        <text x="185" y="37" textAnchor="middle" fontFamily="Georgia" fontSize="25" fill="#294c3c">{fill}%</text>
      </svg>
    </div>
    <h3>{t(hint)}</h3>
    <p>{t("按住注水，或拖动水位。淡与醇之间都合适。|Hold to pour or slide to adjust. Aim between the lines.")}</p>
    <input className="hc-range" type="range" min="0" max="100" value={fill} aria-label={t("水位|Fill level")} onChange={e=>change(+e.target.value)}/>
    <div className="hc-row">
      <button onPointerDown={e=>{
        stop();e.currentTarget.setPointerCapture(e.pointerId);let n=fill;
        change(n+=3);sound("ink");
        timer.current=setInterval(()=>{change(n+=2);if(n>=100)stop();},53);
      }} onLostPointerCapture={stop} onPointerUp={stop} onPointerCancel={stop}
        onClick={e=>{if(e.detail===0)change(fill+10);}}>{t("按住注水|Hold to pour")}</button>
      <button onClick={()=>change(0)}>{t("倒空|Empty")}</button>
    </div>
  </>;
}

export function Tea({t,sound,finish}) {
  const [servings,set]=useState([]),[fill,pour]=useState(0);
  if(servings.length===2)return <>
    <div className="hc-cups">{servings.map((value,i)=><div key={i}>
      <div className="hc-cup" style={{"--liquid":value<52?"#d1bc68":"#967331"}}/>
      <b>{t(i?"二泡|Second":"头泡|First")}</b>
      <span>{t(value<52?"兰香清浅|Light orchid":"栗香回甘|Chestnut finish")}</span>
    </div>)}</div>
    <p>{t("想把哪一种滋味带回家？|Which flavour will you take home?")}</p>
    <div className="hc-row">{teaNames.map((label,i)=><button key={i} onClick={()=>finish({tea:i})}>{t(label)}</button>)}</div>
  </>;
  return <>
    <Pour key={servings.length} {...{t,fill,pour,sound}} cup={servings.length}/>
    <div className="hc-row">
      <button className="hc-primary" disabled={fill<40||fill>62} onClick={()=>{sound("cup");set([...servings,fill]);pour(0);}}>
        <Coffee/>{t(servings.length?"尝第二泡|Taste the second":"尝第一泡|Taste the first")}
      </button>
      <button onClick={()=>pour(servings.length?58:45)}>{t("请婆婆掌水|Ask for help")}</button>
    </div>
  </>;
}

export function CoffeeWindow({t,sound,finish}) {
  const [grind,choose]=useState(null);
  const [aroma,sip]=useState(null),[misses,remember]=useState([]);
  function taste(i){
    if(i===aroma){sound("cup");finish({coffee:i});}
    else {sound("tap");remember([...misses,i]);}
  }
  return <>
    <div className="hc-artboard hc-brew"><div className="hc-cup" style={{"--liquid":aroma===null?"#eee4d2":"#5f3921"}}/></div>
    <p>{t("先选研磨粗细，再闻闻采苓端来的这一杯。|Choose the grind and smell what Ling brews.")}</p>
    <div className="hc-row">{["粗磨|Coarse","中磨|Medium","细磨|Fine"].map((v,i)=>
      <button key={i} aria-pressed={grind===i} onClick={()=>{choose(i);sip(null);remember([]);sound("knot");}}>{t(v)}</button>)}
      <button disabled={grind===null} className="hc-primary" onClick={()=>{remember([]);sip((grind+1)%3);sound("cup");}}>{t("冲一杯|Brew")}</button>
    </div>
    {aroma!==null&&<>
      <p>{t(["像剥开一颗新鲜的橘子。|A twist of fresh peel.","像炒栗子摊前的一阵暖风。|Warm air from roasted chestnuts.","像锅里咕嘟冒泡的红糖。|Brown sugar bubbling in a pan."][aroma])}</p>
      <div className="hc-row">{coffeeNames.map((v,i)=><button key={i} disabled={misses.includes(i)} onClick={()=>taste(i)}>{t(v)}</button>)}</div>
      {misses.length>0&&<p role="status">{t(["再闻闻，果皮的酸香里带点清苦。|Try again. A tang of fruit with a bitter rind.","再闻闻，火烤过的果仁很香。|Try again. Think roasted kernels.","再闻闻，糖在锅底熬成了琥珀色。|Try again. Think sugar turning amber."][aroma])}</p>}
    </>}
  </>;
}

export function Market({t,book,save,sound,done}) {
  const [items,set]=useState([]);
  const cost=items.reduce((sum,i)=>sum+hamper[i][1],0);
  return <>
    <div className="hc-balance">
      <ShoppingBasket/>{t("年货券|Tokens")} <strong>{12-cost} / 12</strong>
      <span>{t("篮里|Packed")} {items.length} / 3</span>
    </div>
    <p>{t("摊上挑三样，别超出十二张年货券。|Choose three goods within twelve market tokens.")}</p>
    <div className="hc-stalls">{hamper.map(([v,price],i)=>
      <button key={i} aria-pressed={items.includes(i)} disabled={items.length===3&&!items.includes(i)}
        onClick={()=>{sound("tap");set(items.includes(i)?items.filter(n=>n!==i):[...items,i]);}}>
        <b>{t(v)}</b><span>{price} {t("券|tokens")}</span>{items.includes(i)&&<Check/>}
      </button>)}</div>
    {cost>12&&<p role="alert">{t("券不够，点一下已选年货就能放回。|Over budget. Tap an item again to put it back.")}</p>}
    <div className="hc-row"><button className="hc-primary" disabled={items.length!==3||cost>12}
      onClick={()=>{const next=pack(book,items);if(next!==book){save(next);done();}}}>{t("包好带回家|Wrap the hamper")}</button>
      <button onClick={()=>set([])}>{t("重新挑|Clear basket")}</button></div>
  </>;
}

export function FoodList({t,book,save,sound}) {
  if(!book.food.some(Boolean))return null;
  return <div className="hc-row">{book.food.map((n,i)=>n>0?<button key={i}
    onClick={()=>{save(eat(book,i));sound("cup");}}><Soup/>{t("尝一份|Eat")} {t(menu[i][0])} × {n}</button>:null)}</div>;
}
export function Breakfast(props) {
  const {t,book,save,sound,done}=props;
  const [item,pick]=useState(0),[count,setCount]=useState(1);
  const total=menu[item][1]*count;
  const enough=total<=book.coins;
  return <>
    <div className="hc-balance"><Soup/>{t("早点钱袋|Breakfast purse")} <strong>{book.coins} {t("枚|coins")}</strong></div>
    <div className="hc-stalls">{menu.map(([name,price],i)=>
      <button key={name} aria-pressed={item===i} onClick={()=>{sound("tap");pick(i);setCount(1);}}>
        <b>{t(name)}</b><span>{price} {t("枚|coins")}</span>
      </button>)}</div>
    <div className="hc-row hc-order">
      <button aria-label={t("减少一份|One less")} disabled={count<=1} onClick={()=>setCount(count-1)}><Minus/></button>
      <b>{count}</b>
      <button aria-label={t("增加一份|One more")} disabled={count>=6} onClick={()=>setCount(count+1)}><Plus/></button>
      <span>{t("共|Total")} {total} {t("枚|coins")}</span>
    </div>
    {!enough&&<p role="status">{t("零钱不足，换一样或少买几份吧。|Try fewer portions or another dish.")}</p>}
    <div className="hc-row">
      <button disabled={!enough} className="hc-primary" onClick={()=>{
        const next=order(book,item,count);
        if(next!==book){save(next);done();}
      }}>{t("确认买入|Confirm order")}</button>
      <button onClick={props.close}>{t("取消|Cancel")}</button>
      {book.coins<2&&<button onClick={()=>{save({...book,coins:18});sound("cup");}}>{t("领下一餐零钱|Collect another meal allowance")}</button>}
    </div>
    <FoodList {...props}/>
    <p className="hc-dim">{t("铜钱只用于游戏，吃完可以再领。|These are game coins. A fresh allowance is available when spent.")}</p>
  </>;
}
