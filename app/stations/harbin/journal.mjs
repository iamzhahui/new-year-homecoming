import { threadIds, ready } from "./quest.mjs";
import { ids } from "./stops.mjs";

export const BOOK_KEY = "nian.harbin.journal.2027.v1";
export const PHOTO_KEY = "nian.harbin.picture.";
export const PHOTO_IDS = ["spire","corridor","slope","fish","ram","walk","portrait","gift","finale","frost","moon"];
export const wishes = ["岁岁平安|Peace every year","年年有余|Abundance","喜乐团圆|Together in joy"];
const valid = (n,len) => Number.isInteger(n) && n>=0 && n<len;
const choice = (n,len) => valid(n,len) ? n : 0;
function list(v,allowed) {
  return Array.isArray(v) ? [...new Set(v.filter(n=>allowed.includes(n)))] : [];
}
function notes(v) {
  return Array.isArray(v) && v.length===7 && v.every(k=>valid(k,7)) ? [...v] : [];
}

export function readBook(value={}) {
  const v = value && typeof value==="object" ? value : {};
  const gift=v.gift;
  const data={
    done:list(v.done,ids), paper:choice(v.paper,2), tone:choice(v.tone,3),
    lamps:list(v.lamps,[0,1,2]), notes:notes(v.notes), bellTone:choice(v.bellTone,2),
    bestSpin:choice(v.bestSpin,1e6), tracks:Array.from({length:2},(_,k)=>
      Number.isFinite(v.tracks?.[k]) && v.tracks[k]>=0 && v.tracks[k]<15 ? v.tracks[k] : null),
    found:list(v.found,threadIds), track:threadIds.includes(v.track)?v.track:"", gift:null,
  };
  if(!data.done.includes("gate"))data.found=[];
  data.reunited=ready(data) && v.reunited===true;
  if (canMake(data) && valid(gift?.shelf,3)) {
    data.gift={shelf:gift.shelf,tone:choice(gift.tone,3),wish:choice(gift.wish,3),cut:choice(gift.cut,3)};
  }
  return data;
}
export const memories = book => book.done.filter(k=>k!=="gate").length;
export function canCelebrate(book) {
  return ids.every(id=>book.done.includes(id));
}
export function canMake(book) {
  return book.done.includes("tree") || memories(book)>=2;
}
export function saveBook(book) {
  try { localStorage.setItem(BOOK_KEY,JSON.stringify(book)); return true; }
  catch {return false;}
}
export function loadBook() {
  try {return readBook(JSON.parse(localStorage.getItem(BOOK_KEY)));}
  catch {return readBook();}
}
export function savePhoto(id,url) {
  if (!PHOTO_IDS.includes(id) || !url?.startsWith("data:image/jpeg;base64,")) return false;
  try {localStorage.setItem(PHOTO_KEY+id,url);return true;}
  catch {return false;}
}
export function loadPhotos() {
  const result={};
  try {
    for (const id of PHOTO_IDS) {
      const url=localStorage.getItem(PHOTO_KEY+id);
      if (url?.startsWith("data:image/jpeg;base64,")) result[id]=url;
    }
  } catch { return result; }
  return result;
}
