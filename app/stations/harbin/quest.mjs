import { distance, bearing, turn, clamp } from "./paths.mjs";

// Finding a spirit and solving its puzzle are independent facts. The order
// of discovery is the player's, including saves made before the moon quest.
export const threads = [
  {
    id:"fish", print:0, at:[28,10.5,1.97], color:0xffb246,
    name:"金鳞|Gold scale",
    riddle:"谁把半个福藏进了冰里？|Who hid half a blessing in ice?",
    hint:"冰帆往里走，主塔右侧的冰鱼前有一片会游的金光。|Look right of the tower from the gate. Find a gold shimmer by the ice carp.",
    task:"绕着冰鱼找角度，拍下完整的福。|Move around the carp. Photograph the complete 福.",
    memory:"两道冰缝合上时，鱼鳞里亮起了一弯月。|Two cracks met. A crescent shone on a scale."
  },
  {
    id:"river", print:1, at:[-26,-23,1.65], color:0x86ffe0,
    name:"雪角|Snow horn",
    riddle:"羊蹄印到江边就断了。听，谁在喊号子？|Hoofprints stop at the river. Who is calling?",
    hint:"去园子南边的松花江畔，在老葛的采冰绳旁找小羊。|Look south by Ge’s ice ropes on the Songhua.",
    task:"听到嘿哟，抓住冰绳往自己这边拉。|Pull the rope towards you on the heave.",
    memory:"头冰上岸了。羊角上的霜化开，露出一道光纹。|The ice came ashore. Frost melted off a shining horn."
  },
  {
    id:"bells", print:3, at:[-26,15,2.04], color:0xff9b95,
    name:"铃心|Chime heart",
    riddle:"七道冰拱，哪一座丢了声音？|Seven arches of ice. Which one lost its voice?",
    hint:"到摩天轮东边的冰灯长廊，在第一道拱门下找铃铛。|Look beneath the first arch east of the wheel.",
    task:"拨响七声冰铃，再让旋律穿过长廊。|Brush seven chimes and send your notes down the walk.",
    memory:"风穿过七道拱门。铃心记住了我刚才弹的曲子。|The wind carried my tune through seven arches."
  }
];
export const threadIds=threads.map(item=>item.id);
export const awakened=(book,id)=>book.found.includes(id) && book.done.includes(id);
export const recovered=book=>threadIds.filter(id=>awakened(book,id));
export const ready=book=>book.done.includes("gate") && recovered(book).length===threads.length;
export function objective(book) {
  if (!book.done.includes("gate"))return "gate";
  if (book.reunited)return "";
  if (ready(book))return "tree";
  const remaining=id=>!awakened(book,id);
  if (threadIds.includes(book.track) && remaining(book.track))return book.track;
  const first=threadIds[book.paper];
  return book.found.find(remaining) || (remaining(first) ? first : threadIds.find(remaining));
}
export function nearbySpirit(book,pos) {
  if(!book.done.includes("gate"))return null;
  return threads.find(m=>!book.found.includes(m.id) && distance(pos,m.at)<=8.5) || null;
}
export function rank(book) {
  const xp=book.done.length*10+book.found.length*5+recovered(book).length*10+
    (book.gift?10:0)+(book.reunited?35:0);
  const levels=[[0,"提灯客|Lantern guest"],[10,"寻光人|Light seeker"],[45,"拾月人|Moon catcher"],
    [85,"掌灯人|Lamplighter"],[130,"守月人|Moon keeper"],[200,"冰城守夜人|Keeper of Harbin"]];
  const level=levels.findLastIndex(([min])=>xp>=min);
  const [min,name]=levels[level];
  return {xp,level:level+1,min,name,next:levels[level+1]?.[0]??min};
}

// Keep the reward clear of the spire, especially when lighting it right
// after the last stroke at the base of the tower.
export function burstAim(pos,yaw,pitch,tower) {
  const d=distance(pos,tower), delta=turn(bearing(pos,tower),yaw);
  const height=clamp(pitch,.74,1.16);
  const side=Math.atan2(6,d)+.52;
  if(d<42 && Math.atan2(28,d)>height-.34 && Math.abs(delta)<side) {
    yaw+=side*(delta<0?-1:1)-delta;
  }
  return [yaw,height];
}

// Sky chart in a centred square. Travelling each curve requires passing the
// intervening stars, so a click at the destination cannot skip the puzzle.
export const moonPaths=[
  [[-.80,.23],[-.67,-.15],[-.33,-.13],[0,-.36]],
  [[.80,.23],[.67,-.15],[.33,-.13],[0,-.36]],
  [[0,.78],[-.22,.48],[.10,.14],[0,-.36]]
];
export function touchStar(s,point) {
  if (!s || s.id!=="moon" || s.done || !point?.every?.(Number.isFinite))return;
  const hit=p=>distance(point,p)<.151;
  if(s.line<0) {
    s.line=moonPaths.findIndex((path,i)=>!s.joined.includes(i) && hit(path[0]));
    if(s.line<0)return;
    s.node=1;
    s.music.push([s.line,"chime"]);
    return;
  }
  if(!hit(moonPaths[s.line][s.node]))return;
  s.music.push([s.node*2,"chime"]);
  if(++s.node===4) {
    s.joined.push(s.line);
    s.line=-1;
    s.node=0;
  }
}
