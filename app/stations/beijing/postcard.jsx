"use client";
import { useEffect,useMemo,useState } from "react";
import { BookOpen,ChevronLeft,Download,Maximize2,Play } from "lucide-react";
import { paperArt } from "./art.mjs";
import { wishes } from "./festival.mjs";
import { CanvasArt,Choice,artPng,saveArt } from "./workbench.jsx";

const ink=["#195450","#20385a","#8f211d"];
const blessings=["福寿安康|Good health","年年有余|Abundance","阖家团圆|Reunion"];
const cream="#ffe9b8",gold="#e9b667";
const circle=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);};
function shape(c,d,fill,stroke,width=1) {
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
}

function winterLake(c) {
  const twilight=c.createLinearGradient(0,41,0,300);
  twilight.addColorStop(0,"#487b93");twilight.addColorStop(.53,"#fed59d");twilight.addColorStop(1,"#7dadae");
  c.fillStyle=twilight;c.fillRect(0,0,400,400);
  circle(c,224,131,36);c.fillStyle="#fff1c4";c.fill();
  shape(c,"M40 181 L110 110 L131 129 L146 120 L202 167 L251 143 L295 162 L353 121 V207 H31Z","#807e93");
  shape(c,"M55 176 L115 143 L159 174 L225 164 L241 173 L278 166 L352 147 V208 H55Z","#405e72");
  shape(c,"M70 201 H320 M110 234 H190 M150 213 H222 M209 250 H288 M211 229 H247",null,cream,1.4);
  for(const [x,y] of [[145,100],[166,107],[132,114]]){
    c.save();c.translate(x,y);shape(c,"M-7 -3 L0 -1 L7 -5 L0 2Z","#23364a");c.restore();
  }
}

// A single arch and a pair of banks frame the player's actual photograph.
function bridge(c,base) {
  shape(c,"M0 223 L69 242 Q200 307 331 242 L400 220 V400 H0Z",base);
  shape(c,"M82 275 Q200 196 318 275 L317 297 H266 C254 227 146 227 134 297 H83Z",cream);
  shape(c,"M79 267 Q200 188 321 267 M79 262 Q200 183 321 262 M133 291 C151 225 249 225 267 291",null,gold,2);
  for(let i=-5;i<=5;i++) {
    const x=200+i*22,y=225+1.31*i*i;
    c.fillStyle=cream;c.fillRect(x-2,y,4,18);
    circle(c,x,y-1,3.5);c.fill();
  }
  shape(c,"M0 272 Q80 302 130 293 L157 289 Q116 315 0 317Z M400 258 Q301 300 245 295 Q295 311 400 307Z",base);
  shape(c,"M153 285 H182 M199 279 H243 M183 294 H229 M168 299 H208",null,gold,1.6);
}
function lantern(c,x,y,r) {
  c.save();c.translate(x,y);c.scale(r/15,r/15);
  shape(c,"M0 -210V-15 M0 13V32 M-2 21V31 M2 21V31",null,gold,1.3);
  c.fillStyle="#df4831";c.beginPath();c.ellipse(0,0,16,13,0,0,Math.PI*2);c.fill();
  shape(c,"M-4 -12 Q-14 0 -4 12 M4 -12 Q14 0 4 12",null,"#ff9260",1);
  shape(c,"M-6 -13H6 M-6 13H6",null,cream,3);c.restore();
}
function seal(paper) {
  // Cut-outs use destination-out, so keep their transparent areas off the photograph.
  const layer=document.createElement("canvas");layer.width=layer.height=400;
  paperArt(layer.getContext("2d"),paper);return layer;
}
export function postcard(c,style,image,flower) {
  const base=ink[style];
  c.fillStyle=base;c.fillRect(0,0,400,400);
  c.fillStyle=gold;
  for(let i=0;i<90;i++) {
    const x=22+(i*101)%354,y=43+(i*i*23+i*5)%250;
    circle(c,x,y,i%6===0?1.45:.65);c.fill();
  }
  circle(c,200,171,132);c.strokeStyle=gold;c.lineWidth=1.5;c.stroke();
  circle(c,200,171,128);c.save();c.clip();
  if(image) {
    const factor=256/Math.min(image.naturalWidth,image.naturalHeight);
    const w=image.naturalWidth*factor,h=image.naturalHeight*factor;
    c.drawImage(image,200-w/2,171-h/2,w,h);
  } else winterLake(c);
  c.restore();bridge(c,base);
  for(const side of [-1,1]){
    c.save();c.translate(200,0);c.scale(side,1);
    shape(c,"M182 183H129 Q134 177 142 177 C129 158 162 151 161 173 Q165 166 174 170 M174 191 H114 Q112 183 118 182 M143 198 H92",null,gold,1.6);
    c.restore();
  }
  lantern(c,42,85,18);lantern(c,79,56,11);lantern(c,351,111,14);
  circle(c,321,243,48);c.fillStyle=cream;c.fill();c.strokeStyle=gold;c.lineWidth=2.5;c.stroke();
  c.drawImage(flower,274,196,94,94);
  c.fillStyle=cream;c.textAlign="center";c.textBaseline="middle";
  const font='"Songti SC","STSong","Songti TC",serif';
  c.font="bold 12px "+font;c.fillText("丁 未 羊 年    ·    北 京 什 刹 海",200,29);
  c.font="bold 36px "+font;
  Array.from(wishes[style][3]).forEach((glyph,i)=>c.fillText(glyph,134+i*44,332));
  c.font="bold 12px "+font;c.fillStyle=gold;
  c.fillText("年 到 万 家     ✦     2 0 2 7",200,368);
  shape(c,"M8 8 H392 V392 H8 Z M14 14H386V386H14Z M20 32V20H32 M368 20H380V32 M380 368V380H368 M32 380H20V368",null,gold,1.15);
}

export function Postcard({t,book,photo,audio,openBook}) {
  const [style,pick]=useState(2),[loaded,setImage]=useState(null);
  const [preview,show]=useState(null);
  const flower=useMemo(()=>seal(book.paper),[book.paper]);
  useEffect(()=>{
    if(!photo)return;
    const im=new Image();
    im.onload=()=>setImage({photo,im});im.onerror=()=>setImage({photo,im:null});
    im.src=photo;
    return ()=>{im.onload=null;im.onerror=null;};
  },[photo]);
  const image=loaded?.photo===photo?loaded?.im:null;
  const waiting=!!photo && loaded?.photo!==photo;
  function draw(c) {postcard(c,style,image,flower);}
  function download() {saveArt(wishes[style][3],draw,preview);}
  if(preview)return <div className="bj-fullcard">
    {/* eslint-disable-next-line @next/next/no-img-element -- Local canvas PNG, kept at native resolution for long-press saving. */}
    <img width="1200" height="1200" alt={t(blessings[style])} src={preview}/>
    <small>1200 × 1200 · PNG　{t("手机可尝试长按图片保存|On mobile, try holding the image to save")}</small>
    <div className="bj-actions">
      <button className="bj-sub" onClick={()=>show(null)}><ChevronLeft/>{t("换祝福|Edit")}</button>
      <button className="bj-primary" onClick={download}><Download/>{t("保存年帖|Save card")}</button>
    </div>
  </div>;
  return <div className="bj-work">
    <div className="bj-card-preview">
      <CanvasArt label={t("什刹海年帖|Shichahai greeting card")} draw={draw}/>
    </div>
    <div className="bj-how">
      <small>{t("十七件年礼已集齐|All 17 keepsakes collected")}</small>
      <h3>{t("把北京的年味带回家|A little of Beijing to take home")}</h3>
      <p>{t(image?"把你在银锭桥拍的西山装进月亮门，再盖上亲手剪的窗花，给惦记的人送一句祝福。|Your photo in a moon gate, sealed with your own paper cut. Pick a wish for someone dear.":
        "把你剪的窗花印在银锭桥边，选一句街坊寄来的祝福吧。|Your paper cut by Yinding Bridge. Pick a wish from the neighbours.")}</p>
      <Choice items={blessings} t={t} value={style} onChange={value=>{pick(value);audio.hit("bell");}}/>
      <div className="bj-actions bj-card-actions">
        <button disabled={waiting} className="bj-primary" onClick={download}><Download/>{t("保存年帖|Save card")} · PNG</button>
        <button disabled={waiting} className="bj-sub" onClick={()=>show(artPng(draw))}><Maximize2/>{t("查看大图|Full size")}</button>
      </div>
      <div className="bj-actions">
        <button className="bj-sub" onClick={()=>audio.replay(book.sound.notes)}><Play/>{t("听我的后海三声|My soundscape")}</button>
        <button className="bj-link" onClick={()=>openBook("bridge")}><BookOpen/>{t("翻手账|Journal")}</button>
      </div>
    </div>
  </div>;
}
