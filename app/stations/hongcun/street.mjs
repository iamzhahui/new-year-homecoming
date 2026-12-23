import {stands} from "./village.mjs";
import {hamper} from "./pigments.mjs";

export const merchants=[
  ["阿糯|Nuo","桂花年糕|Osmanthus cakes","愿你年年高！|A sweet start!"],
  ["桂婶|Gui","山里蜜桔|Hill mandarins","大吉大利！|Good fortune!"],
  ["小棠|Tang","彩纸春糖|Ribbon sweets","日子甜甜蜜蜜！|A sweet year!"],
  ["炉叔|Lu","炭炉烧饼|Hearth cakes","日子红红火火！|Warm wishes!"],
  ["竹婆婆|Zhu","山晒笋干|Sun-dried shoots","新春节节高！|May you flourish!"],
];
export function stallStop(i){
  const [x,y]=stands[i],side=x<32?1:-1;
  return [x+side*2.38,y+.05,-90*side];
}
export const inStreet=([x,y])=>x>27&&x<38.3&&y>20&&y<33.8;
export function stallAt([x,y]){
  return stands.findIndex(([a,b])=>{
    const d=(x-a)*(a<32?1:-1);
    return d>1&&d<3.58&&Math.abs(y-b)<1.69;
  });
}
export const remaining=items=>items.reduce((n,i)=>n-hamper[i][1],12);
export function canBuy(items,i){
  if(!Number.isInteger(i)||!hamper[i]||items.length>=3||items.includes(i))return false;
  const left=remaining(items)-hamper[i][1];
  const spare=hamper.filter((_,j)=>j!==i&&!items.includes(j)).map(a=>a[1]).sort((a,b)=>a-b);
  return left>=spare.slice(0,2-items.length).reduce((sum,v)=>sum+v,0);
}
