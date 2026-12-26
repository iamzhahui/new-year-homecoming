import { useState } from "react";
import { STOPS, ids, toneNames, tones } from "./stops.mjs";
import { PHOTO_IDS, canMake, canCelebrate, wishes } from "./journal.mjs";
import { views } from "./play.mjs";
import { Score } from "./Round.jsx";
import { Help } from "./Controls.jsx";
import { awakened, objective, threads, rank, ready, recovered } from "./quest.mjs";
import { Icon, Print, Crystal, Snapshot } from "./Art.jsx";

const titles={
  moon:"月光归位|Moonrise",finale:"冰城贺卡|Harbin postcard",frost:"泼水成冰|Frozen spray",
  walk:"游园随拍|Park walk",spire:"梦想之树|Tower",corridor:"冰灯长廊|Chime walk",
  slope:"冰滑道|Slide",portrait:"雪花里的合影|Together",fish:"冰鱼藏福|Carp blessing",
  ram:"丁未冰羊|Ice ram",gift:"我的冰灯|My lantern",
};
const printName="年到万家-哈尔滨-";

function Album({photos,tr,en,latest}) {
  const ids=PHOTO_IDS.filter(id=>photos[id]);
  const full=views.every(id=>photos[id]);
  const [pick,set]=useState(latest || ids[0]), [error,fail]=useState(false);
  async function triptych() {
    const panel=document.createElement("canvas");
    panel.width=1500;panel.height=876;
    const ctx=panel.getContext("2d");
    ctx.fillStyle="#fffae9";ctx.fillRect(0,0,1500,876);
    ctx.fillStyle="#21435c";ctx.font='bold 54px "Songti SC", Georgia, serif';
    ctx.fillText(tr("雪花摩天轮上的哈尔滨|Harbin from the Snowflake Wheel"),46,92);
    ctx.font='32px "Songti SC", Georgia, serif';
    ctx.textAlign="right";
    ctx.fillText(tr("年到万家  ·  丁未|Lunar New Year  ·  2027"),1454,90);
    ctx.textAlign="center";
    ctx.fillStyle="#972918";
    try {
      const pics=views.map(id=>{const img=new Image();img.src=photos[id];return img;});
      await Promise.all(pics.map(p=>p.decode()));
      pics.forEach((p,i)=>{
        const x=46+i*476, w=456,h=623;
        const scale=Math.max(w/p.width,h/p.height);
        const dw=p.width*scale,dh=p.height*scale;
        ctx.save();
        ctx.beginPath(); ctx.rect(x,136,w,h); ctx.clip();
        ctx.drawImage(p,x+(w-dw)/2,136+(h-dh)/2,dw,dh);
        ctx.restore();
        ctx.fillText(tr(titles[views[i]]),x+w/2,824);
      });
      const tag=document.createElement("a");
      tag.href=panel.toDataURL("image/jpeg",.94);
      tag.download=(en?"Harbin-triptych":printName+"冰城三联照")+".jpg";
      tag.click();
    } catch { fail(true); }
  }
  if (!pick || !photos[pick]) return <div className="hb-empty">
    <Icon name="camera" size={36}/>
    <p>{tr("在园里点相机，或坐摩天轮拍三联照。|Take a picture in the park or shoot a triptych from the wheel.")}</p>
  </div>;
  return <div className="hb-album">
    <Snapshot className="hb-photo" src={photos[pick]} alt={tr(titles[pick])}/>
    <div className="hb-thumbs">{ids.map(id=><button key={id} onClick={()=>set(id)} aria-pressed={id===pick}>
      <Snapshot src={photos[id]} alt={tr(titles[id])}/>
    </button>)}</div>
    <div className="hb-row">
      <a className="hb-button" download={printName+tr(titles[pick])+".jpg"} href={photos[pick]}><Icon name="save"/>{tr(titles[pick])}</a>
      {full && <button className="hb-primary" onClick={triptych}><Icon name="save"/>{tr("保存三联照|Save triptych")}</button>}
    </div>
    {error && <p role="status">{tr("暂时拼不起来，请逐张保存。|Please save the pictures individually.")}</p>}
    <p className="hb-caption">{tr("照片留在这个浏览器里。同一机位只留最新的一张。|This browser keeps the latest picture from each viewpoint.")}</p>
  </div>;
}

function Story({book,tr,follow,canLeave,photos,album}) {
  const current=objective(book);
  const [chosen,select]=useState(threads.find(m=>m.id===current) || threads[book.paper]);
  const found=book.found.includes(chosen.id), solved=awakened(book,chosen.id);
  const done=book.done.includes(chosen.id);
  const active=book.done.includes("gate");
  return <>
    <div className="hb-chapter">
      <div className="hb-title-row"><h3>{tr("找回冰城的月光|The missing moonlight")}</h3>
        <span><Icon name="moon" size={16}/> {recovered(book).length} / 3</span></div>
      <p>{tr(book.reunited?"朵朵送来一串金穗。点手里的灯，放一朵剪纸烟花。|Tap the lantern with its golden tassel to set off a paper-cut firework.":
        ready(book)?"三道光都在灯穗上了。回到主塔，沿着星星把它们送回月亮。|Take the three shards to the tower. Draw them back to the moon.":
        active?"风吹散了月光。点贴画选线索，轻点手里的灯指路。靠近后长按贴画解谜。|Pick any lost light. Get close and hold its glowing charm.":
        "风把月光吹成了三片。在东门给灯笼贴上剪纸，提灯出发。|The wind scattered three shards. Make a lantern at the east gate to begin.")}</p>
      {book.reunited && <p className="hb-epilogue"><Print index={2}/>{tr(book.done.includes("waltz") ?
        "冰刀写的福也能上天了，按住年灯向上划，或按 Shift + L。|Swipe up on your lantern or press Shift + L to launch your skating blessing.":
        "乐乐捎来个谜语，什么字能用冰刀写完，再放上天？去冰舞场找她。|Lele has a riddle. What can you write with skates and send skyward? Find her at the rink.")}</p>}
      {book.reunited && photos.moon && <button onClick={album}><Icon name="picture"/>{tr("看月光留影|Moon photograph")}</button>}
      <div className="hb-charms">
        {threads.map(m=><button key={m.id} aria-pressed={chosen.id===m.id} onClick={()=>select(m)}>
          <Print index={m.print}/><b>{tr(m.name)}</b>
          <small>{tr(awakened(book,m.id)?"已点亮|Lit":book.found.includes(m.id)?"等你解谜|Awake":current===m.id?"追踪中|Tracking":"未发现|Hidden")}</small>
        </button>)}
      </div>
      <div className="hb-letter">
        <h3>{tr(solved?chosen.name:chosen.riddle)}</h3>
        <p>{tr(solved?chosen.memory:found?chosen.task:chosen.hint)}</p>
        {active && !solved && <div className="hb-title-row">
          <span>{tr(done?"谜题解过了，只需照亮贴画。|Puzzle solved. Light the charm.":found?"已照亮 · 等你解谜|Awake · Solve the puzzle":"寻找会发光的贴画|Find a glowing charm")}</span>
          {canLeave && <button className="hb-primary" onClick={()=>follow(chosen.id)}>
            <Icon name="direction" size={16}/>{tr(current===chosen.id?"继续追踪|Resume":"追踪|Track")}</button>}
        </div>}
      </div>
      <p className="hb-caption">{tr("找到贴画 +5　解开月纹 +10　拼月 +35|Find a charm +5 · Restore a shard +10 · Complete the moon +35")}</p>
    </div>
    <Help tr={tr}/>
  </>;
}
export function Journal({data,tr,en,make,play,canLeave,showPhotos,latest,celebrate,follow}) {
  const {book,photos,saved}=data;
  const [tab,open]=useState(showPhotos?2:0);
  const [preferred,pick]=useState(latest);
  const {gift,notes,done}=book;
  const {name,level,xp,min,next}=rank(book);
  return <div className="hb-journal">
    <div className="hb-level">
      <span>Lv. {level}　{tr(name)}</span>
      <progress aria-label={tr("经验|Experience")} value={next===min?1:xp-min} max={next-min||1}/>
      <b>{xp}{next!==min?" / "+next:""} XP</b>
    </div>
    <div className="hb-row hb-sections">
      <button aria-pressed={tab===0} onClick={()=>open(0)}>{tr("寻月线索|Clues")}</button>
      <button aria-pressed={tab===1} onClick={()=>open(1)}>{tr("印记|Stamps")} {done.length}/{ids.length}</button>
      <button aria-pressed={tab===2} onClick={()=>open(2)}>{tr("相册|Photos")} {Object.keys(photos).length}</button>
    </div>
    {!saved && <p role="status">{tr("浏览器存储空间不足或已关闭。离开前请先下载照片。|Storage unavailable. Save your photos before leaving.")}</p>}
    {tab===0?<Story {...{book,tr,follow,canLeave,photos}} album={()=>{pick("moon");open(2);}}/>:
      tab===2?<Album {...{photos,tr,en}} latest={preferred}/>:<>
      <div className="hb-gift">
        {gift?<Print index={gift.cut}/>:<Crystal lit={book.lamps}/>}
        <div><h3>{tr(gift?wishes[gift.wish]:"松江暖屋的冰灯|Lodge lantern")}</h3>
          <p>{gift?<><i className="hb-dot" style={{background:tones[gift.tone]}}/> {tr(toneNames[gift.tone])}
            {" · "}{tr(["暖屋左边|Left shelf","暖屋中间|Centre shelf","暖屋右边|Right shelf"][gift.shelf])}</>:tr(canMake(book)?
            "挑灯色、贴剪纸，留一盏灯在屋里。|Choose a colour, a paper cut and a wish.":
            "点亮主塔，或进园后再玩两处，就能做冰灯。|Light the tower or play two activities to make a lantern.")}</p>
        </div>
        {canMake(book) && canLeave && <button onClick={make} className="hb-primary">{tr(gift?"去改灯|Edit lamp":"做冰灯|Make one")}</button>}
      </div>
      <p className="hb-caption">{tr("首次获得印记或制成冰灯 +10。集齐 11 枚，解锁亮灯礼。|Each new stamp and the first lamp earn 10 XP. Earn 11 stamps for the light show.")}</p>
      <div className="hb-collection">{ids.map(id=><div key={id} data-earned={done.includes(id)}>
        <Icon name={id} size={26}/>
        <span>{tr(done.includes(id)?STOPS[id].keepsake:STOPS[id].name)}</span>
      </div>)}</div>
      {canCelebrate(book) && canLeave && <button className="hb-primary" onClick={celebrate}><Icon name="spark"/>{tr("冰城亮灯礼 · 拍贺卡|Light show and postcard")}</button>}
      {notes.length>0 && <div className="hb-row hb-song">
        <button onClick={()=>play(notes)}><Icon name="note"/>{tr("听冰铃|My tune")}</button>
        <Score phrase={notes}/>
      </div>}
      {book.bestSpin>0 && <p>{tr("冰尜纪录　|Best spin · ")}{book.bestSpin}{tr(" 圈| turns")}</p>}
      {book.tracks.some(x=>x!==null) && <p>{tr("手动三次合拍 · 最小抵达时差|Three manual syncs · Best gap")}
        {book.tracks.map((x,k)=>x!==null && <span key={k}>　{tr(k?"全程|Long":"短程|Short")} {x.toFixed(2)}s</span>)}</p>}
    </>}
  </div>;
}
