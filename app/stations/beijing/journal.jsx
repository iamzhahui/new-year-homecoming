"use client";
import { useState } from "react";
import { ArrowRight,Camera,Check,Download,Ear,Footprints,Gift,MapPin,Play,RefreshCw,Scissors } from "lucide-react";
import { stops,places } from "./plan.mjs";
import { labels,stampCount,litHouses,households,sounds,wishes } from "./festival.mjs";
import { paperArt,lordRabbit,candyArt,dumplingArt,groupPicture,yearPrint } from "./art.mjs";
import { courses } from "./ice.mjs";
import { CanvasArt,saveArt,DrumBeats } from "./workbench.jsx";
import { downloadPhoto } from "./album.mjs";
import { Door } from "./courtyard.jsx";
import { stagePicture } from "./playhouse.mjs";

const trail=["drum","lane","ink","sweet","rabbit","bridge","sound","tea","ice","stage","stone","home","paper","qiao","lu","yan","dinner"];
function suggest(id,book) {
  const i=trail.indexOf(id);
  if(id==="home" && !book.qiao)return "qiao";
  if(id==="paper" && !book.dinner)return "dinner";
  if(id==="sweet" && !book.yan)return "yan";
  if(id==="ice" && !book.bridge)return "bridge";
  const rest=trail.slice(i+1).concat(trail.slice(0,i));
  return rest.find(k=>!book[k])||rest[0]||"paper";
}
const memories={
  drum:"鼓音拐进斜街，挂着红灯的老牌楼就在眼前。|The drum led you to the lanterns under the arch.",
  lane:"木版、红果、长耳朵。下回再走这条街，认得路了。|Block, berries, big ears. Now you know the shopfronts.",
  rabbit:"彩塑已摆上团圆院正房的柜子。|Your painted figure is in the reunion hall.",
  ink:"两张抱鱼娃娃已贴在团圆院门上。|Two lucky prints frame the family gate.",
  sweet:"收在年货袋里了。给小燕儿带一串吧。|Packed for the neighbours. Take one to Yan.",
  bridge:"桥上留住了西山、后海和今天的天色。|A view of the lake and the Western Hills.",
  sound:"三拍年声，封在一张可以再听的湖边声景卡里。|A lakeside keepsake you can play again.",
  tea:"听完一段年书，改天再来换一段。|A tea tale to remember. Come back for another.",
  stage:"你掌灯、换景、敲响了第一声锣。|You chose the set, lit the stage and struck the gong.",
  ice:"绕过灯门，冰面上留下一道弯弯的车印。|You left a curling trail between the lantern gates.",
  stone:"梅、鱼、燕都配上了。下次剪纸，窗花会多一圈花边。|You matched all three stones. Your next paper cut gets a border.",
  home:"两盘热饺子，一盘留着开席，一盘端去拜年。|A plate for dinner and one to share.",
  paper:"窗花已经贴上东厢的窗纸，团圆院的门灯也亮了。|The flower hangs in the east wing. Your gate is lit.",
  dinner:"桌上热气正足，正房里添了一张全家福。|A reunion portrait now hangs in the hall."
};
const replies=[
  ["好孩子，拿块糖瓜甜甜嘴儿。|Take a piece of malt candy, dear.",
    "这么薄的皮儿，赶明儿教教我！糖瓜拿上。|Teach me those thin wrappers! Take some malt candy.",
    "给我留那颗山楂吧。回你一块糖瓜。|Save me a haw. Have some malt candy."],
  ["这只风车带上，顺风顺水。|Take this pinwheel for good luck.",
    "饺子正热乎，您拿只风车回去逗孩子。|Still warm! Take a pinwheel for the little ones.",
    "一串红果换一只风车，多喜兴！|One fruit skewer for one pinwheel!"],
  ["窗户亮了，送你一盏小灯笼！|The window is bright. Have a lantern!",
    "给爸爸留两个！灯笼送你啦。|I’ll save two for Dad! Here’s a lantern.",
    "咔嚓！这糖真脆。我的小灯笼送给你！|Crunch! Brittle sugar. My lantern is yours!"]
];
const art={paper:paperArt,ink:yearPrint,rabbit:lordRabbit,sweet:candyArt,home:dumplingArt,dinner:groupPicture,stage:stagePicture};
function description(id,data) {
  if(id==="sound" && data.trail?.every((n,i)=>n===data.notes[i])) {
    const where={2:"湖边冰车",3:"桥上鸽哨",4:"西窗铜铃"};
    return data.trail.map(n=>where[n]).join("、")+"。顺着这三声，再走一遍刚才的路。|Three sounds to replay the walk, in the order you found them.";
  }
  if(id==="bridge" && data.birds)return "鸽哨过海。你把掠过后海的鸽群和远处的西山留在了同一张相片里。|Pigeon whistles over Houhai. You caught the flock and the Western Hills together.";
  const index=households.indexOf(id);
  return index>=0?replies[index][data.gift]:memories[id];
}
export function Artwork({id,data,t,photo,audio,save=false}) {
  const [version,pick]=useState(0);
  const versions=id==="paper"?[data,...(data.gallery||[])]:[data];
  const record=versions[version]||data;
  const image=art[id];
  function draw(c) {
    if(id==="ink"){c.fillStyle="#fae4b7";c.fillRect(0,0,400,400);}
    image(c,id==="home"?{...record,rolled:100,folds:[0,1,2,3,4]}:record);
  }
  if(image)return <div className="bj-keepsake">
    <CanvasArt label={t(labels[id])} draw={draw}/>
    {save && versions.length>1 && <div className="bj-select">{versions.map((_,i)=>
      <button key={i} aria-pressed={version===i} onClick={()=>pick(i)}>{i+1}</button>)}</div>}
    {save && <button className="bj-sub" onClick={()=>saveArt(labels[id].split("|")[0],draw)}><Download/>{t("存为图片|Save art")}</button>}
  </div>;
  if(id==="bridge" && photo)return <div className="bj-keepsake">
    <div role="img" aria-label={t(labels.bridge)} className="bj-shot" style={{backgroundImage:"url("+photo+")"}}/>
    <small>{data.time} · {t(data.birds?"鸽哨过海|Pigeons over Houhai":"银锭观山|Western Hills")}</small>
    {data.birds && <button className="bj-link" onClick={()=>audio.replay([3,1,3])}><Play/>{t("再听一声鸽哨|Hear the whistle")}</button>}
    <button className="bj-sub" onClick={()=>downloadPhoto(photo)}><Download/>{t("保存照片|Save photo")}</button>
  </div>;
  if(households.includes(id))return <Door tone={data.tone} lines={wishes[data.couplet].slice(1)}/>;
  if(id==="drum" && data.taps)return <div className="bj-keepsake">
    <DrumBeats t={t} taps={data.taps}/>
    <button className="bj-sub" onClick={()=>audio.drum(data.taps)}><Play/>{t("重听我的鼓点|Replay my beats")}</button>
  </div>;
  if(id==="sound")return <div className="bj-keepsake"><div className="bj-notes">
    {data.notes.map((n,i)=><div className="recorded" key={i}><b>{["初","承","合"][i]}</b>{t(sounds[n])}</div>)}
  </div><button className="bj-sub" onClick={()=>audio.replay(data.notes)}><Play/>{t("重听三拍|Play again")}</button>
    {data.trail && <button className="bj-link" onClick={()=>audio.replay(data.trail)}><Ear/>
      {t("沿湖采声|Sound walk")} · {data.trail.map(n=>t(sounds[n])).join(" / ")}
    </button>}
  </div>;
  return <div className="bj-keepsake"><div className="bj-stamp">{t(labels[id])}</div>
    {id==="ice" && <p>{t(courses[data.course])} · {data.strokes} {t("杆|pushes")} {data.assisted && t("· 领滑|· Guided")}</p>}
    {id==="tea" && <p>{t(data.story?"一只倒转的风车|The backwards pinwheel":"门外的半盘饺子|A plate of dumplings")}</p>}
  </div>;
}
export function Reward({id,book,t,photo,audio,visit,close,again,openBook,openCard}) {
  const next=suggest(id,book);
  return <div className="bj-work bj-reward">
    <div className="bj-artboard"><Artwork key={id} id={id} data={book[id]} t={t} photo={photo} audio={audio} save/></div>
    <div className="bj-how">
      <div className="bj-earned"><Check/>{t("已收入年礼手账|Saved in your journal")}</div>
      <h3>{t(labels[id])}</h3><p>{t(description(id,book[id]))}</p>
      {households.includes(id) && <small>{t(["糖瓜系在小包上啦。|Candy on your bag. ","背上插好了小风车。|Your pinwheel is spinning. ","提着小灯笼走夜路吧。|Carry a lantern at night. "][households.indexOf(id)])}
        {t("已点亮邻家门灯 |Neighbour gates lit ")}{litHouses(book)} / 3</small>}
      {stampCount(book)===stops.length?
        <button className="bj-primary" onClick={openCard}><Gift/>{t("年礼集齐，做一张年帖|All collected! Make a card")}<ArrowRight/></button>:
        <button className="bj-primary" onClick={()=>visit(next,false)}><Footprints/>{t("去|Visit ")}{t(places[next].name)}<ArrowRight/></button>}
      <div className="bj-actions">
        <button className="bj-sub" onClick={again}><RefreshCw/>{t("再玩|Replay")}</button>
        <button className="bj-sub" onClick={()=>openBook(id)}><Gift/>{t("手账|Journal")}</button>
        <button className="bj-link" onClick={close}>{t("继续逛|Keep walking")}</button>
      </div>
    </div>
  </div>;
}

export function Journal({t,book,photo,openMap,visit,audio,selected,openCard}) {
  const [id,pick]=useState(selected || (book.paper?"paper":trail.find(k=>book[k])||"paper"));
  return <div className="bj-journal">
    <div className="bj-journalview">
      <small>{t("什刹海年礼 |Keepsakes ")} {stampCount(book)} / {stops.length} · {t("邻家灯 |Gates ")}{litHouses(book)} / 3</small>
      {stampCount(book)===stops.length && <button className="bj-primary" onClick={openCard}><Gift/>{t("做一张什刹海年帖|Make a greeting card")}</button>}
      <h3>{t(labels[id])}</h3>
      {book[id]?<Artwork key={id} id={id} data={book[id]} t={t} audio={audio} save photo={photo}/>:
        <div className="bj-blank">{id==="paper"?<Scissors/>:id==="bridge"?<Camera/>:<Gift/>}
          <span>{t(places[id].activity)}</span></div>}
      <p>{book[id]?t(description(id,book[id])):t(places[id].line)}</p>
      <button className="bj-primary" onClick={()=>visit(id,false)}><Footprints/>{t(places[id].name)}</button>
      <button className="bj-link" onClick={()=>openMap(id)}><MapPin/>{t("在游图中看|On the map")}</button>
    </div>
    <div className="bj-collection">{trail.map(k=>
      <button key={k} aria-pressed={id===k} className={book[k]?"found":""} onClick={()=>pick(k)}>
        <span>{labels[k][0]}</span>{t(labels[k])}{book[k] && <Check/>}
      </button>)}</div>
  </div>;
}
