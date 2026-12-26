import {places,stops} from "./plan.mjs";

// An itinerary through already-playable, saved activities. Suggestions never
// lock an activity, alter its reward, or manufacture a new completion flag.
export const mainItinerary=["drum","lane","bridge","paper","home","dinner"];
export const sideItinerary=stops.map(s=>s.id).filter(id=>!mainItinerary.includes(id));
export function nextArrivalQuest(book={},mission,target) {
  const made=ids=>ids.filter(id=>!!book[id]).length;
  const active=places[mission]?mission:places[target]&&!book[target]?target:null;
  const next=active||mainItinerary.find(id=>!book[id])||sideItinerary.find(id=>!book[id]);
  const kind=next&&!mainItinerary.includes(next)?"side":"main";
  const list=kind==="side"?sideItinerary:mainItinerary;
  return {id:next||null,kind,title:next?places[next].activity:"年味已集齐 · 重温故事|All keepsakes collected · Replay",
    progress:next?made(list)+"/"+list.length:stops.length+"/"+stops.length};
}
