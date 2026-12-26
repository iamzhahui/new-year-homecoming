import {bullLine} from "./ox.mjs";
import {PHOTO_KEY} from "./journal.mjs";

// Both rack positions and the outer tail fin must fit between the
// neighbouring houses. A portrait phone needs a wider vertical angle.
export function innView(aspect) {
  const lens=aspect<1.46?[-9.98,-16.13,1.9]:[-9.66,-15.31,1.9];
  const angle=Math.max(55,2*Math.atan(.73/aspect)*180/Math.PI);
  return [lens,[-9.14,-9.86,1.92],angle];
}

export const frames=["素面|Plain","朱印|Red seal","青墨|Jade ink","梅影|Plum","金鳞|Gold scales"];
export const vantage={
  stars:"星河入湖|River of stars",awaken:"月沼点睛|Lantern awakening",
  trees:"古树相约|Old trees",parade:"鱼灯过画桥|Lantern procession",bridge:"南湖画桥|Painted Bridge",moon:"月沼灯影|Moon Pond",home:"天井人家|Homecoming",
  window:"小楼望月|A view upstairs",rain:"四水归堂|Skywell rain",free:"黄山宏村|Hongcun",
};

export async function postcard(source,id,frame,caption,seal=false) {
  const images=await Promise.all(source.map(async url=>{
    const image=new Image();image.src=url;await image.decode();return image;
  }));
  const [day,night]=images;
  const c=document.createElement("canvas");
  const wide=day.naturalWidth>=day.naturalHeight;
  const w=c.width=day.naturalWidth*(night&&!wide?2:1);
  const h=c.height=day.naturalHeight*(night&&wide?2:1);
  const ctx=c.getContext("2d");
  ctx.drawImage(day,0,0);
  if(night){
    ctx.drawImage(night,wide?0:w/2,wide?h/2:0);
    ctx.fillStyle="#fff3da";
    const gap=Math.max(3,Math.round(Math.min(w,h)*.004));
    if(wide)ctx.fillRect(0,h/2-gap/2,w,gap);
    else ctx.fillRect(w/2-gap/2,0,gap,h);
  }
  if(frame!==0){
    const color=frame===1?"#a63321":frame===3?"#772735":frame===4?"#723c15":"#174f47";
    const size=Math.min(w,h), line=size*.007;
    ctx.lineWidth=line*2;
    ctx.strokeStyle="#fff5d8";ctx.strokeRect(0,0,w,h);
    ctx.lineWidth=line*.36;ctx.strokeRect(line*2,line*2,w-4*line,h-4*line);
    if(frame===4){
      ctx.strokeStyle="#ffcf6c";ctx.lineWidth=line*1.4;
      ctx.strokeRect(line*1.5,line*1.5,w-3*line,h-3*line);
      for(const dx of [-1,1])for(const dy of [-1,1]){
        ctx.save();ctx.translate(dx===1?0:w,dy===1?0:h);ctx.scale(dx*line,dy*line);
        ctx.fillStyle="#8e2d18da";ctx.lineWidth=.45;
        for(let i=3;i>=0;i--)for(let j=0;j<=i;j++){
          ctx.beginPath();ctx.arc(3+4*j,3+4*(i-j),2.8,-Math.PI/2,Math.PI);
          ctx.fill();ctx.stroke();
        }
        ctx.restore();
      }
    }
    if(frame===3){
      for(const direction of [0,1]){
        ctx.save();
        ctx.translate(direction?0:w,direction?h:0);
        ctx.rotate(direction?Math.PI:0);
        ctx.scale(size/600,size/600);
        ctx.beginPath();ctx.moveTo(-10,4);ctx.bezierCurveTo(-63,80,-69,13,-143,70);
        ctx.moveTo(-42,35);ctx.quadraticCurveTo(-72,50,-65,109);
        ctx.moveTo(-87,46);ctx.lineTo(-117,21);
        ctx.strokeStyle="#532b2c";ctx.lineWidth=3.2;ctx.stroke();
        for(const [x,y,s] of [[-22,16,.74],[-42,31,1],[-74,47,.89],[-68,76,1.2],[-67,107,.64],[-113,25,.87],[-102,51,.64],[-142,71,.94]]){
          ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(x);
          for(let k=0;k<5;k++){
            ctx.rotate(2*Math.PI/5);
            ctx.fillStyle=k%2?"#ec7467":"#c3393b";
            ctx.beginPath();ctx.ellipse(0,6.5,5,6.5,0,0,2*Math.PI);ctx.fill();
          }
          ctx.fillStyle="#ffdc73";ctx.beginPath();ctx.arc(0,0,3,0,2*Math.PI);ctx.fill();ctx.restore();
        }
        ctx.restore();
      }
    }
    if(seal){
      const stamp=size*.12;
      ctx.save();ctx.translate(w-stamp-line*5,h-stamp-line*5);
      ctx.scale(stamp/100,stamp/100);
      ctx.fillStyle="#a92f23";ctx.fillRect(0,0,100,100);
      ctx.lineWidth=2;ctx.strokeStyle="#ffe7be";ctx.strokeRect(5,5,90,90);
      ctx.lineJoin="round";ctx.lineCap="round";ctx.lineWidth=5;
      ctx.stroke(new Path2D(bullLine));ctx.restore();
    }
    const fontSize=Math.max(14,size*.033);
    ctx.font=`600 ${fontSize}px "Songti SC",serif`;
    const labelWidth=ctx.measureText(caption).width+fontSize*1.38;
    ctx.fillStyle=color;
    const left=frame===3?(w-labelWidth)/2:line*5;
    ctx.fillRect(left,h-line*5-fontSize*1.96,labelWidth,fontSize*1.96);
    ctx.fillStyle="#fff2d1";
    ctx.fillText(caption,left+fontSize*.69,h-line*5-fontSize*.63);
  }
  const url=c.toDataURL("image/jpeg",.91);
  const shrink=Math.min(1,340/Math.max(w,h));
  const mini=document.createElement("canvas");
  mini.width=Math.round(w*shrink);mini.height=Math.round(h*shrink);
  mini.getContext("2d").drawImage(c,0,0,mini.width,mini.height);
  return {id:crypto.randomUUID(),place:id,frame,pair:!!night,time:Date.now(),url,thumb:mini.toDataURL("image/jpeg",.75)};
}

// Separate image storage from the tiny JSON journal. A full/private browser
// storage never prevents the player from saving the current shot as a file.
function album(mode,run) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(PHOTO_KEY,1);
    request.onupgradeneeded=()=>request.result.createObjectStore("photos",{keyPath:"id"});
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error("Album is busy"));
    request.onsuccess=()=>{
      const db=request.result;
      try {
        const tx=db.transaction("photos",mode);
        const q=run(tx.objectStore("photos"));
        tx.oncomplete=()=>resolve(q.result);
        tx.onabort=()=>reject(tx.error);
      }catch(error){reject(error);}
      finally{db.close();}
    };
  });
}
export const savePhoto=(card,temporary)=>temporary?Promise.resolve(temporary.unshift(card)):album("readwrite",store=>store.put(card));
export const recentPhotos=temporary=>temporary?Promise.resolve([...temporary]):album("readonly",store=>store.getAll()).then(list=>list.sort((a,b)=>b.time-a.time));
