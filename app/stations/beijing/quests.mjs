import {places,stops,sites} from "./plan.mjs";

// An itinerary through already-playable, saved activities. Suggestions never
// lock an activity, alter its reward, or manufacture a new completion flag.
export const mainItinerary=["drum","lane","bridge","paper","home","dinner"];
export const sideItinerary=stops.map(s=>s.id).filter(id=>!mainItinerary.includes(id));
export function nextArrivalQuest(book={},mission,target) {
  const made=ids=>ids.filter(id=>!!book[id]).length;
  const active=sites[mission]?mission:sites[target]&&!book[target]?target:null;
  // Eight neighbourhood invitations use their own local visit records, not the 17 keepsake stamps.
  if(active&&!places[active]){
    const invitations=Object.keys(sites).filter(id=>!places[id]);
    return {id:active,kind:"side",title:sites[active].activity,progress:made(invitations)+"/"+invitations.length};
  }
  const next=active||mainItinerary.find(id=>!book[id])||sideItinerary.find(id=>!book[id]);
  const kind=next&&!mainItinerary.includes(next)?"side":"main";
  const list=kind==="side"?sideItinerary:mainItinerary;
  return {id:next||null,kind,title:next?places[next].activity:"年味已集齐 · 重温故事|All keepsakes collected · Replay",
    progress:next?made(list)+"/"+list.length:stops.length+"/"+stops.length};
}
