import {blooms,bloomById} from "./blooms.mjs";

// Destination ids 0–5 are also the ids in the first Chengdu save.
export const places=[
  ["5","main","川剧变脸|Face changing","锦官戏台","班主|Stage master","扇子一合，你来打板。咱们搭一台戏！|When the rings meet, give the signal. Let’s put on a show!","戏","turn"],
  ["6","main","倒糖饼儿|Sugar painting","糖画铺","梅师傅|Mei","一勺糖，牵出一根不断的金丝。|Turn a spoonful of sugar into a golden thread.","糖","draw"],
  ["1","main","喜神年笺|New Year prints","写笺斋","白先生|Mr Bai","灯街藏了三枚花印。集齐了，给你刻一扇羊年窗花。|Find three lantern prints and we’ll make a paper cutting.","喜","hunt"],
  ["2","main","小院火锅|Reunion hotpot","围炉小院","掌勺嬢嬢|Auntie Yu","汤底滚起咯！挑个蘸碟，喊大家来吃年饭。|Pick a dipping sauce and call everyone to dinner.","宴","cook"],
  ["snack","main","年早点心|Market snacks","年早铺","小舒|Shu","给街坊拼一笼新春点心，听仔细咯。|Remember my order and pack a box for our neighbours.","早","order"],
  ["pitch","main","西院投壶|Pitch-pot","投壶院","游园会主|Fair host","站上金圈，挑一把壶。手一松，竹筹就飞出去咯！|Stand on the gold ring and pick a pot. Release to send the bamboo dart flying.","壶","pitch"],
  ["loom","main","蜀锦拼花|Brocade loom","织锦院","织娘|Weaver","动一根花综，连着上下左右的丝。试试把花纹全提起来。|Lift the squares until the entire brocade shines.","锦","weave"],
  ["parade","main","锦鲤巡灯|Koi parade","花灯坊","掌灯人|Lantern maker","提一盏锦鲤，穿过八团灯花。过拱门，绕梅树，跑回戏台看亮灯。|Carry a koi through eight lights. Loop around the court and finish at the stage.","灯","parade"],
  ["0","garden","长嘴壶茶席|Long-spout tea","听春茶社","茶博士|Tea host","坐竹椅，听江风。学一手悬壶斟茶。|Pull up a bamboo chair. Give the long-spout pot a try.","茶","pour"],
  ["3","garden","梅下飞花令|Plum poetry","梅下","薛姑娘|Ms Xue","风一吹，字都散了。找一找，哪句诗里藏着花令？|The breeze scattered my verses. Can you spot the right word?","梅","verse"],
  ["boat","garden","夜游锦江|River lanterns","锦江舟","摆渡人|Boatman","小船自会顺水行，你来掌舵。穿过水上金花，给两岸送去灯光。|The boat moves downstream. Steer through golden flowers to light up the banks.","舟","river"],
  ["tiles","garden","竹下川麻|Sichuan tiles","竹下茶桌","棋友老李|Mr Li","先选缺哪一门，再找能凑成一手的那张牌。三道川麻小题，试一试？|Pick the suit to avoid. Then complete three hands in this Sichuan tile puzzle.","麻","tiles"],
  ["egret","garden","白鹭飞双桥|Silk egret flight","白鹭灯坊","制灯师|Lantern artist","一行白鹭上青天。借锦江的风，让这只蜀锦白鹭掠过两座桥吧！|Take the wind over the Jinjiang. Guide a silk egret across both bridges!","鹭","flight"],
  ["4","grove","太阳产房|Sun Nursery","太阳产房","竹林向导|Guide","看，圆耳朵动了。轻轻转动镜头，把啃竹的模样留在相册里。|Frame the bear with its bamboo. Quietly, please.","竹","watch"],
  ["tower","grove","熊猫塔|Panda Tower","熊猫塔","瞭望员|Lookout","顺着竹梢往远处望，能看见南门的绿瓦和北廊的竹顶吗？|Look across the bamboo for the tiled gate and the woven pergola.","塔","panorama"],
  ["stars","grove","星星产房|Star Nursery","星星产房","竹林向导|Guide","小家伙打盹呢。隔着栈道，拍一张安静的午后。|Frame the little one dozing on the far platform.","星","watch"],
].map(([id,area,title,sign,npc,line,mark,kind])=>({id,area,title,sign,npc,line,mark,kind}));
export const byId=Object.fromEntries(places.map(p=>[p.id,p]));
export const districts={
  main:"锦里灯街|Jinli fair",garden:"望江楼|Wangjiang",grove:"熊猫基地|Panda Base",
};
export const portals={toGarden:"garden",toGrove:"grove",return:"main"};
export const modes=[
  ["local","北京时间|Beijing time"],["morning","晨雾|Morning"],["noon","晴昼|Noon"],
  ["dusk","落霞|Sunset"],["night","灯夜|Night"],["rain","春夜喜雨|Spring rain"],
];
export const wishes=["阖家欢喜|Joy at home","岁岁安康|Health and peace","万事胜意|All your wishes"];
export const prints=[
  {id:"ink0",mark:"圆",name:"汤圆印|Dumpling print",pos:[-1.73,-16.30],yaw:-154,r:1.33,
    clue:"南门边，找蒸笼旁的小灯。|By the southern gate, near the steamers.",lamp:[-2.47,-17.79]},
  {id:"ink1",mark:"春",name:"梅花印|Plum print",pos:[4.017,4.52],yaw:90,r:1.38,
    clue:"戏台东，白梅下有一盏灯。|Look under the white plum east of the stage.",lamp:[5.586,4.52]},
  {id:"ink2",mark:"乐",name:"好戏印|Opera print",pos:[-6.58,10.17],yaw:-14,r:1.47,
    clue:"绕到戏台西边，看看茶桌后面。|Go around the west side of the stage. Look behind the tea table.",lamp:[-6.78,11.595]},
];
export const storageKey="chengdu-festival-experience-v1";
export const memoryKey="chengdu-lantern-journal-v2";
export const fieldKey="chengdu-panda-observations-v1";
export const fieldStops=[
  {id:"4",name:"竹间早饭|Breakfast",detail:"隔着栈道看爪子抱住竹枝，留意它嚼竹时颤动的耳尖。|Watch the paws hold the stem from the boardwalk. Look for a twitch of the ears."},
  {id:"tower",name:"竹海两望|Over the canopy",detail:"上熊猫塔，先拍南门翘起的绿瓦，再转身找北廊拱起的竹编顶。|On the tower, frame the green tiles to the south, then the arched bamboo roof to the north."},
  {id:"stars",name:"树上打盹|A quiet nap",detail:"轻轻停步，等它在木架上闭眼。拍照时请关掉闪光灯。|Pause by the platform and watch the bear doze. Keep the flash off."},
];
export const photoKey="chengdu-keepsakes-v1";
export const emptyBook=()=>({done:[],prints:[],blooms:[],coat:"red",hairpin:false,lesson:0,encore:0,crown:false,hunt:false,follow:true,dip:0,pattern:0,wish:0,silk:0,bests:{},mode:"local"});
const whitelist=(list,valid)=>Array.isArray(list)?[...new Set(list.filter(s=>typeof s==="string"&&valid(s)))]:[];
const readJSON=(raw,fallback)=>{try{return JSON.parse(raw)??fallback;}catch{return fallback;}};
const validId=id=>Object.hasOwn(byId,id);
export function readProgress(raw){
  return whitelist(readJSON(raw,[]),validId);
}
export function addCompletion(done,id){
  return validId(id)&&!done.includes(id)?[...done,id]:done;
}
export function readBook(legacy,data){
  const raw=readJSON(data,{}),book=emptyBook();
  book.done=readProgress(legacy);
  book.prints=whitelist(raw.prints,id=>prints.some(p=>p.id===id));
  book.hunt=raw.hunt===true;
  book.blooms=whitelist(raw.blooms,id=>Object.hasOwn(bloomById,id));
  book.coat=book.blooms.includes(raw.coat)?raw.coat:"red";
  book.hairpin=raw.hairpin===true&&book.blooms.length===blooms.length;
  const score=n=>Number.isInteger(n)&&n>=40&&n<=100?n:0;
  book.lesson=book.done.includes("5")?score(raw.lesson):0;
  book.encore=book.lesson?score(raw.encore):0;
  book.crown=!!book.lesson&&raw.crown===true;
  if(book.crown)book.hairpin=false;
  if(typeof raw.follow==="boolean")book.follow=raw.follow;
  for(const k of ["pattern","wish","silk","dip"])if([0,1,2].includes(raw[k]))book[k]=raw[k];
  for(const {id} of places){
    const n=raw.bests?.[id];
    if(Number.isInteger(n)&&n>=0&&n<=100)book.bests[id]=n;
  }
  if(modes.some(([m])=>m===raw.mode))book.mode=raw.mode;
  return book;
}
export function loadLocal(){
  try{return readBook(localStorage.getItem(storageKey),localStorage.getItem(memoryKey));}
  catch{return emptyBook();}
}
export function saveLocal(book){
  const {done,...state}=book;
  try{
    localStorage.setItem(storageKey,JSON.stringify(done));
    localStorage.setItem(memoryKey,JSON.stringify(state));
    return true;
  }catch{return false;}
}
export function readPhotos(data){
  const records=readJSON(data,[]);
  return Array.isArray(records)?records.filter(p=>p&&typeof p.image==="string"
    &&p.image.length<620000&&/^data:image\/jpeg;base64,[\w+\/=]+$/.test(p.image)
    &&Number.isSafeInteger(p.time)&&p.time>0&&p.time<8640000000000000
    &&typeof p.id==="string"&&(validId(p.id)||Object.hasOwn(districts,p.id))).slice(0,6):[];
}
export function loadPhotos(){
  try{return readPhotos(localStorage.getItem(photoKey));}catch{return [];}
}
// Keep one photograph per observation even as the six-photo album rolls over.
export function fieldEntries(records){
  return fieldStops.map(s=>records.find(v=>v.id===s.id)).filter(Boolean);
}
export function loadField(){
  try{
    return fieldEntries([...readPhotos(localStorage.getItem(fieldKey)),...loadPhotos()]);
  }catch{return [];}
}
export function savePhotos(key,photos){
  try{localStorage.setItem(key,JSON.stringify(photos));return true;}catch{return false;}
}
export function finish(book,id,score,extra={}){
  if(!validId(id))return book;
  const bests={...book.bests,[id]:Math.max(book.bests[id]||0,Math.round(Math.max(0,Math.min(100,score))))};
  return {...book,...extra,bests,done:addCompletion(book.done,id)};
}
export function hasGift(book){
  return book.done.some(id=>["2","1","4","stars"].includes(id));
}
export function nextPrint(book){
  return book.hunt&&prints.find(p=>!book.prints.includes(p.id));
}
export function routePoints(zone,book=emptyBook()){
  const points=zone.spots.map(s=>({...s,...byId[s.id]}));
  if(zone.id==="main"&&book.hunt)points.push(...prints.filter(p=>!book.prints.includes(p.id)));
  return points;
}
export function suggest(area,book){
  if(area==="main"&&book.hunt)return nextPrint(book)?.id||"1";
  const next=places.find(p=>p.area===area&&!book.done.includes(p.id));
  if(next)return next.id;
  if(area!=="main")return "return";
  for(const portal of ["toGarden","toGrove"]){
    if(places.some(p=>p.area===portals[portal]&&!book.done.includes(p.id)))return portal;
  }
  return "5";
}
export const localize=en=>value=>{
  const [zh,english]=String(value??"").split("|");
  return en&&english?english:zh;
};
