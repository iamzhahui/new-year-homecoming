import {freshJourney,readJourney} from "./quests.mjs";
import {canBuy} from "./street.mjs";
import { byId } from "./village.mjs";
import { couplets, hamper, menu, pigments, shapes, ribbons, teaNames, coffeeNames } from "./pigments.mjs";

export const BOOK_KEY="nian.hongcun.2027.v1";
export const PHOTO_KEY="nian.hongcun.album.v1";
export function newBook() {
  return {
    journey:freshJourney(),done:[],lamp:null,collection:[],carry:false,reflected:false,blossoms:0,ox:0,couplet:null,market:[],shopping:[],tea:null,coffee:null,
    coins:18,food:menu.map(()=>0),orders:0,meet:null,bookplate:null,
    parade:false,water:false,rain:false,home:{lamp:null,side:1,couplet:null,basket:[]},
  };
}
const validIndex=(i,items)=>Number.isInteger(i)&&i>=0&&i<items.length;
export const validLamp=p=>!!p&&validIndex(p.tone,pigments)&&validIndex(p.shape,shapes)&&
  validIndex(p.ribbon,ribbons)&&Array.isArray(p.scales)&&p.scales.length===4&&p.scales.every(i=>validIndex(i,pigments));
const validBasket=b=>Array.isArray(b)&&b.length===3&&new Set(b).size===3&&
  b.every(i=>validIndex(i,hamper))&&b.reduce((sum,i)=>sum+hamper[i][1],0)<=12;
export const earnedSeal=s=>s.tea!==null||!!s.home.lamp||s.parade||s.reflected;
export const lampId=p=>[p.shape,p.tone,p.ribbon,...p.scales].join("");
export function cleanLamp(p){
  if(!validLamp(p))return null;
  return {shape:p.shape,tone:p.tone,ribbon:p.ribbon,scales:[...p.scales]};
}
function collection(list){
  const found=new Map();
  for(const lamp of list)if(validLamp(lamp))found.set(lampId(lamp),cleanLamp(lamp));
  return [...found.values()];
}
export function readBook(raw) {
  const base=newBook();
  try{
    const s=JSON.parse(raw);
    if(!s||typeof s!=="object")return base;
    const cash=n=>Number.isSafeInteger(n)&&n>=0&&n<=9999;
    if(Array.isArray(s.done))base.done=[...new Set(s.done.filter(id=>typeof id==="string"&&Object.hasOwn(byId,id)))];
    base.lamp=cleanLamp(s.lamp);
    base.carry=!!base.lamp&&s.carry===true;
    base.home.lamp=cleanLamp(s.home?.lamp);
    base.collection=collection([...(Array.isArray(s.collection)?s.collection:[]),base.lamp]);
    base.reflected=s.reflected===true&&!!base.lamp&&base.done.includes("moon");
    if(cash(s.ox)&&s.ox<=4)base.ox=s.ox;
    if(cash(s.blossoms))base.blossoms=Math.min(16,s.blossoms);
    if(s.home?.side===-1)base.home.side=-1;
    if(validIndex(s.couplet,couplets))base.couplet=s.couplet;
    if(validIndex(s.home?.couplet,couplets))base.home.couplet=s.home.couplet;
    if(validBasket(s.market))base.market=s.market;
    if(Array.isArray(s.shopping)&&s.shopping.length<=3&&s.shopping.every((v,i,a)=>canBuy(a.slice(0,i),v)))base.shopping=s.shopping;
    else base.shopping=base.market.slice();
    if(validBasket(s.home?.basket))base.home.basket=s.home.basket;
    if(validIndex(s.tea,teaNames))base.tea=s.tea;
    if(validIndex(s.coffee,coffeeNames))base.coffee=s.coffee;
    if(cash(s.coins))base.coins=s.coins;
    if(cash(s.orders))base.orders=s.orders;
    if(Array.isArray(s.food)&&s.food.length===menu.length&&s.food.every(cash))base.food=s.food;
    if(["moon","shore","trees"].includes(s.meet))base.meet=s.meet;
    if(["春","福","安","灯"].includes(s.bookplate))base.bookplate=s.bookplate;
    base.rain=s.rain===true;
    base.water=s.water===true;
    base.parade=s.parade===true;
    base.journey=readJourney(base,s.journey);
  }catch{/* An unreadable browser entry must not block the walk. */}
  return base;
}

export function mark(book,id,patch={}) {
  const done=book.done.includes(id)?book.done:[...book.done,id];
  return {...book,...patch,done};
}
export function order(book,item,qty) {
  if(!validIndex(item,menu)||!Number.isInteger(qty)||qty<1||qty>6)return book;
  const total=menu[item][1]*qty;
  if(total>book.coins)return book;
  const food=book.food.slice();
  food[item]+=qty;
  return mark(book,"breakfast",{coins:book.coins-total,food,orders:book.orders+1});
}
export function eat(book,i) {
  if(!validIndex(i,menu)||!book.food[i])return book;
  const food=book.food.slice();
  food[i]--;
  return {...book,food};
}
export function trade(book,i){
  const a=book.shopping;
  if(a.includes(i))return {...book,market:[],shopping:a.filter(j=>j!==i)};
  if(!canBuy(a,i))return book;
  const shopping=[...a,i];
  const next={...book,shopping};
  return shopping.length===3?pack(next,shopping):next;
}
export function pack(book,items) {
  return validBasket(items)?mark(book,"market",{market:[...items]}):book;
}
export function craft(book,lamp) {
  return validLamp(lamp)?mark(book,"lantern",{
    lamp:cleanLamp(lamp),carry:true,collection:collection([...book.collection,lamp]),
  }):book;
}
export function furnish(book,choice) {
  const home={...book.home};
  if(choice==="basket"&&validBasket(book.market))home.basket=book.market;
  else if(choice==="couplet"&&validIndex(book.couplet,couplets))home.couplet=book.couplet;
  else if((choice===1||choice===-1)&&book.lamp) {
    home.side=choice;
    home.lamp=book.lamp;
    return mark(book,"inn",{home,carry:false});
  }else return book;
  return mark(book,"inn",{home,journey:{...book.journey,[choice==="basket"?"served":"posted"]:true}});
}

export function recordPhoto(book,id) {
  if(id==="moon")return mark(book,id,{reflected:book.reflected||!!(book.lamp&&book.carry)});
  if(id==="bridge")return mark(book,id);
  return book;
}

// Keep a damaged record intact. An in-memory visit still has all the controls.
export function journalStore(storage) {
  let book=newBook(),persistent=!!storage;
  if(storage)try{
    const raw=storage.getItem(BOOK_KEY);
    if(raw!==null){
      const data=JSON.parse(raw);
      if(!data||typeof data!=="object"||Array.isArray(data))persistent=false;
      else book=readBook(raw);
    }
  }catch{persistent=false;}
  let value={book,persistent};
  const listeners=new Set();
  return {
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    snapshot:()=>value,
    save(update){
      const next=typeof update==="function"?update(book):update;
      if(next===book)return;
      book=next;
      if(persistent)try{storage.setItem(BOOK_KEY,JSON.stringify(book));}catch{persistent=false;}
      value={book,persistent};
      listeners.forEach(fn=>fn());
    },
  };
}
