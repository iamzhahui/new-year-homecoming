import { ALBUM } from "./story.mjs";
import { ramSeal } from "./paper.mjs";

export const frames=["朱砂羊印|Ram seal","青玉花角|Jade flower","金线春笺|Gold filigree"];
const ink=["#9b2719","#16574d","#775320"];

export function renderPostcard(canvas,picture,frame,label) {
  const w=picture.width,h=picture.height;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext("2d");
  c.drawImage(picture,0,0);
  const size=Math.min(w,h),margin=Math.round(size*.022);
  c.lineWidth=margin*1.34;
  c.strokeStyle=ink[frame];
  c.strokeRect(0,0,w,h);
  for(const m of [.44,.91]){
    c.strokeStyle="#ffe5a6";
    c.lineWidth=size*.003;
    c.strokeRect(margin*m,margin*m,w-2*margin*m,h-2*margin*m);
  }
  c.save();
  c.translate(size*.035,h-size*.075);
  const font=Math.round(size*.039);
  c.font='700 '+font+'px "Songti SC",serif';
  c.textBaseline="middle";
  const length=Math.min(c.measureText(label).width+size*.063,w-size*.23);
  c.fillStyle=ink[frame]+"eb";c.beginPath();c.roundRect(0,-font*.95,length,font*1.9,font*.16);c.fill();
  c.fillStyle="#ffedbe";
  c.fillText(label,size*.03,0,length-size*.06);
  c.restore();
  ramSeal(c,w-size*.093,h-size*.096,size*.055,frame,"#ffe49c",ink[frame]);
  for(const side of [-1,1]){
    c.save();
    c.translate(side<0?size*.064:w-size*.064,size*.064);
    c.strokeStyle="#ffd78b";c.lineWidth=size*.0038;
    c.beginPath();c.moveTo(side*size*.021,size*.058);c.lineTo(side*size*.021,-size*.021);
    c.lineTo(-side*size*.061,-size*.021);c.stroke();
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*.4);
      c.beginPath();c.ellipse(0,size*.017,size*.007,size*.014,0,0,Math.PI*2);
      c.fillStyle=frame===1?"#ffddb1":"#ce6040";
      c.fill();c.lineWidth=size*.0017;c.stroke();
    }
    c.restore();
  }
}

// Keep the latest postcard per viewpoint; replacing one does not evict
// the other scenes. A private browser may deny IndexedDB.
async function access(mode,action,visitor) {
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(visitor?ALBUM+"-visitor":ALBUM,1);
    req.onupgradeneeded=()=>req.result.createObjectStore("cards",{keyPath:"id"});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error("Album unavailable"));
  });
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction("cards",mode);
      const req=action(tx.objectStore("cards"));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}
export async function storeCard(card,visitor=false) {
  try{await access("readwrite",s=>s.put(card),visitor);return true;}catch{return false;}
}
export async function readCards(visitor=false) {
  try{return await access("readonly",s=>s.getAll(),visitor);}catch{return [];}
}

export function photoSpot(near) {
  if(near==="westgate"||near==="portrait"||near==="home")return near;
  return "street";
}
export function photoCamera(id,preset,portrait) {
  const side=[0,-1.08,1.08][preset]??0;
  if(id==="westgate") {
    return {
      eye:[portrait?34.7:31,1.63+Math.abs(side)*.2,side], target:[17,portrait?4.34:4.22,0],
      pair:[portrait?29.13:25.31,0],fov:portrait?66:61,
    };
  }
  if(id==="portrait")return {eye:[-6.5+side*.62,1.46,13.91],target:[-6.5,1.53,11.49],
    fov:portrait?83:79,pair:[-6.5,-11.54]};
  if(id==="home") {
    if(preset===1)return {...roomCamera("whole"),interior:true};
    return {eye:[-40.94,1.48,0],target:[-46.61,1.66,0],pair:[-44.91,0],interior:true,
      fov:portrait?75:54};
  }
  return null;
}
export function roomCamera(slot,portrait=false) {
  if(slot==="glass")return {eye:[-46.76,3.05,2.93],target:[-48.215,3.18,2.93],fov:71};
  if(slot==="paper")return {eye:[-46.48,2.32,0],target:[-48.31,2.77,0],fov:74};
  if(slot==="window"||slot==="left"){
    const z=slot==="left"?2.88:-2.88;
    return {eye:[-45.26,1.68,z*.81],target:[-47.35,1.53,z],fov:55};
  }
  if(slot==="table")return {eye:[-44.63,1.55,.43],target:[-46.35,1.19,0],fov:53};
  return {eye:[-41.16,1.57,0],target:[-47.01,1.65,0],fov:portrait?92:61};
}
