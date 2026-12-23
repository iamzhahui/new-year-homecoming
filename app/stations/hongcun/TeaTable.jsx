import {useState} from "react";
import {Minus, Plus, Soup} from "lucide-react";
import {coffeeNames,menu} from "./pigments.mjs";
import {eat,order} from "./journal.mjs";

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
