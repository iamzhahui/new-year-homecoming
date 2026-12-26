import { options } from "./story.mjs";

const tau=Math.PI*2;

export function ramSeal(ctx,x,y,r,variant,ink="#ffe4a4",paper="#a1261c") {
  ctx.save();ctx.translate(x,y);ctx.scale(r/50,r/50);
  ctx.rotate(variant===0?-.06:.055);
  ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-50,-50,100,100,12);ctx.fill();
  ctx.strokeStyle=paper;ctx.lineWidth=3;ctx.strokeRect(-44,-44,88,88);
  function ram(){
    ctx.beginPath();ctx.moveTo(-18,-13);ctx.bezierCurveTo(-20,28,-4,34,0,34);
    ctx.bezierCurveTo(4,34,20,28,18,-13);ctx.quadraticCurveTo(0,-32,-18,-13);ctx.stroke();
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      ctx.beginPath();ctx.moveTo(9,-17);ctx.bezierCurveTo(21,-50,51,-18,31,-7);
      ctx.bezierCurveTo(23,-2,17,-20,28,-19);ctx.stroke();
      ctx.beginPath();ctx.moveTo(18,-4);ctx.quadraticCurveTo(48,-4,20,9);ctx.stroke();
      ctx.beginPath();ctx.arc(8,5,2.8,0,tau);ctx.fillStyle=paper;ctx.fill();ctx.restore();
    }
    ctx.beginPath();ctx.moveTo(-5,17);ctx.lineTo(0,21);ctx.lineTo(5,17);ctx.stroke();
  }
  if(variant===2) {
    for(const s of [-1,1]){ctx.save();ctx.translate(s*19,s*12);ctx.scale(.55,.55);ram();ctx.restore();}
  } else {
    ram();
    if(variant===1){
      ctx.fillStyle=paper;ctx.translate(26,23);
      for(let i=0;i<5;i++){ctx.rotate(tau/5);ctx.beginPath();ctx.ellipse(0,8,4,7,0,0,tau);ctx.fill();}
    }
  }
  ctx.restore();
}
export function drawScroll(canvas,item,count=4,seal=true) {
  canvas.width=384; canvas.height=1000;
  const c=canvas.getContext("2d");
  const bg=c.createLinearGradient(0,0,384,1000);
  bg.addColorStop(0,"#ce3b21");bg.addColorStop(.6,"#ab2518");bg.addColorStop(1,"#8f1c10");
  c.fillStyle=bg;c.fillRect(0,0,384,1000);
  c.strokeStyle="#ffc16c";c.lineWidth=3;c.strokeRect(12,12,360,976);c.lineWidth=1;c.strokeRect(19,19,346,962);
  for(let i=0;i<430;i++){
    const x=(i*673.71)%382,y=(i*i*118.27)%990;
    c.fillStyle="rgba(255,222,141,.45)";
    c.fillRect(x,y,1+i%5,1+i%3);
  }
  c.font='bold 178px "STKaiti","Kaiti SC","Songti SC",serif';
  c.textAlign="center";c.textBaseline="middle";
  Array.from(options.words[item.words].split("|")[0]).forEach((ch,i)=>{
    c.fillStyle=i<count?"#ffe1a0":"#f8d69844";
    c.fillText(ch,192,154+214*i);
  });
  if(seal==="guide")c.globalAlpha=.44;
  if(seal)ramSeal(c,item.side?306:78,918,43,item.seal);
}
