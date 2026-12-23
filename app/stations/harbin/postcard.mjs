import { wishes } from "./journal.mjs";

// A locally rendered print of the actual park frame. The festival photo
// never passes through a server or the shared nine-city album.
export function postcard(photo,round,tr) {
  const out=document.createElement("canvas");
  const w=1120, pad=35, h=Math.min(1500,Math.round((w-2*pad)*photo.height/photo.width));
  out.width=w;out.height=h+232;
  const ctx=out.getContext("2d");
  ctx.fillStyle="#fcf5df";
  ctx.fillRect(0,0,w,out.height);
  ctx.strokeStyle="#b99252";
  ctx.lineWidth=2;
  ctx.strokeRect(16,16,w-32,out.height-32);
  const height=h*photo.width/(w-2*pad);
  ctx.drawImage(photo,0,(photo.height-height)*.5,photo.width,height,pad,pad,w-2*pad,h);
  const type='"Kaiti SC",STKaiti,KaiTi,"Songti SC",Georgia,serif';
  ctx.font="700 65px "+type;
  ctx.textAlign="left";
  ctx.fillStyle="#a43021";
  ctx.fillText(tr(wishes[round.wish]),52,h+123,635);
  ctx.fillStyle="#23415d";
  ctx.font="600 29px "+type;
  ctx.fillText(tr("年到万家  ·  哈尔滨  ·  丁未新春|Harbin  ·  Lunar New Year 2027"),55,h+169);
  ctx.textAlign="center";
  ctx.font="600 30px "+type;
  for (const [i,n] of round.notes.entries()) {
    const x=690+i*43;
    ctx.fillStyle="#295373";
    ctx.fillText(["5","6","1","2","3","5","6"][n],x,h+139);
    if(n>1) {
      ctx.beginPath();ctx.arc(x,h+107,2.8,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.translate(1020,h+123);
  ctx.rotate(-.084);
  ctx.fillStyle="#aa2c1e";
  ctx.fillRect(-44,-44,88,88);
  ctx.strokeStyle="#ffdf9e";
  ctx.strokeRect(-39,-39,78,78);
  ctx.font="700 62px "+type;
  ctx.fillStyle="#fff2cb";
  ctx.fillText(["鱼","羊","福"][round.cut],0,21);
  return out.toDataURL("image/jpeg",.94);
}
