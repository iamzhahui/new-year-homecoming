import { cleanItem } from "./story.mjs";

// Transfer only indices into the fixed design palette. A recipient can
// preview a gift without changing any save, settings, account or inventory.
export function giftCode(input) {
  const item=cleanItem(input);
  if(!item)return "";
  switch(item.kind){
    case "tree":return "GZ1T"+item.leaf+item.fruit+item.pot;
    case "flowers":return "GZ1F"+item.stems.join("")+item.vase+item.pattern;
    case "paper":return "GZ1P"+item.words+item.seal+item.side;
  }
}
export function unpackGift(code) {
  if(typeof code!=="string"||!/^GZ1([TP]\d{3}|F\d{5})$/.test(code))return null;
  const [a,b,c,d,e]=Array.from(code.slice(4),Number);
  if(code[3]==="T")return cleanItem({kind:"tree",leaf:a,fruit:b,pot:c});
  if(code[3]==="F")return cleanItem({kind:"flowers",stems:[a,b,c],vase:d,pattern:e});
  return cleanItem({kind:"paper",words:a,seal:b,side:c});
}
