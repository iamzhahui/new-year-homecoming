import {clamp,sites,homes,rooms,table} from "./plan.mjs";
import {dishes,fruit,motifs,foldCut} from "./art.mjs";
import {households,ingredients,scenes,sounds} from "./festival.mjs";
import {footlights} from "./playhouse.mjs";
import {courses} from "./ice.mjs";

export const tales=[
  ["门外的半盘饺子|A plate of dumplings",
    "乔奶奶听见了门环响，掀了帘，脚底下一盘饺子还冒着热气。|Granny Qiao heard a knock. By the time she lifted the curtain, only a plate of steaming dumplings was there.",
    "她顺着雪地里的小脚印跟到了鱼院。|She followed tiny footprints in the snow to Carp Court.",
    "一推门，小燕儿正踮脚跟陆师傅扎风车。|There was Yan on tiptoe, making a pinwheel with Lu.",
    "打那以后，每年初一，三家人都把桌子抬到一个院儿里。|Every New Year since, the three families bring their tables into one courtyard."],
  ["一只倒转的风车|The backwards pinwheel",
    "冰场边儿的风车转得欢，偏有一只往反方向转。|On the ice, one pinwheel spun against the others.",
    "石头沿着冰痕追过银锭桥。|Shi followed the tracks across Yinding Bridge.",
    "原来小燕儿把风车插在倒着拉的冰车上。|Yan had fixed it to the back of her sled and was pulling it backwards.",
    "笑声一片，陆师傅又扎了九只，每家窗上都添了一点红。|Lu laughed and made nine more. A little red appeared in every window."]
];
const paints=["朱红|Red","松绿|Jade","靛蓝|Blue","杏黄|Gold","玫红|Rose"];
const order=[2,1,3,0];
const meals=["给姥姥来碗热饺子|Dumplings for Grandma","舅舅要一口冲鼻子的芥末|Uncle loves mustard",
  "小燕儿想尝酸甜山楂|Sweet and sour haw for Yan","小姨等着年年有余|Bring the fish to Auntie"];
const shapes=["柳叶|Leaf","菱花|Diamond","梅花|Blossom"];
const signNames=["年画|Print","糖葫芦|Tanghulu","兔儿爷|Rabbit"];
const marks=["梅花|Plum","鲤鱼|Carp","燕子|Swallow"];
export const yardGifts={
  jian:"三脚接住啦|Three clean passes",pitch:"箭入壶中|In the pot",snow:"雪人留在燕院啦|Snowman in Swallow yard",
  fan:"风车转起来了|Spinning in the wind",cloth:"围巾戴好了|Scarf on",cakes:"京八件装好了|Pastries packed",
  brush:"福印落纸|Blessing stamped",strings:"绒花簪好啦|Flower pinned"
};
export const stoneAt=i=>[53.06,homes[i].at[1]+1.43];
export const meterWidth=(j,still)=>still?.5:Math.min(.42,(j.id==="jian"?.205:.145)+j.misses*.065);
export function meterValue(j,ms,still) {
  if(still)return .5;
  const t=Math.max(0,ms-j.started)/(j.id==="jian"?1850:2180);
  return .5-.5*Math.cos(2*Math.PI*t);
}
export function startJob(id,book={},index=0,now=performance.now()) {
  if(!Object.hasOwn(sites,id)||id==="bridge")return null;
  return {id,index,started:now,step:0,parts:[],cuts:[],misses:0,serial:0,gift:0,beat:null,
    share:households.includes(id)&&!!(book.home||book.sweet),fruit:book.sweet?.fruit,dumplings:!!book.home,
    story:book.tea?.story===0?1:0,trim:!!book.stone};
}

// A cue describes the next physical gesture. Taps and keyboard actions share its accessible fallback.
export function cueFor(j,book={}) {
  const {id,index,step:s,parts:a}=j;
  const cue=(hint,verb,choices=[],extra={})=>({hint,verb,choices,...extra});
  const palette=hint=>cue(hint,"",paints,{palette:true});
  if(j.share) {
    const choices=["直接动手|Start",...(book.home?["递饺子|Dumplings"]:[]),...(book.sweet?["递糖葫芦|Tanghulu"]:[])];
    return cue("带来的年货，可以分给街坊尝尝|Share a treat, or start together","",choices);
  }
  switch(id) {
    case "qiao":return s<2?cue(s?"往回拢，再抻一回|Fold back and pull again":"两人各扯一头，横着划开糖丝|Swipe sideways to stretch the malt","抻糖|Pull"):
      s===2?cue("挑一样，和奶奶一起滚进糖里|Choose a coating and roll it in","","芝麻|Sesame,桂花|Osmanthus,花生|Peanut".split(",")):
      cue("往下划，压出一瓣瓣糖瓜|Swipe down to shape the gourd","压糖瓜|Shape");
    case "lu":return s<4?palette(["第一片，挑张彩纸折过来|Fold the first vane","给第二片配色|Fold the second vane",
      "第三片，捏住纸角|Fold the third vane","最后一片，对齐中心|Fit the fourth vane"][s]):
      s===4?cue("陆师傅托住了，按紧轴钉|Lu holds the frame. Fit the pin","按轴钉|Pin"):
      cue("划过风车，看看转得多快|Flick across the wheel to spin it","拨风车|Spin");
    case "yan":return s===0?palette("挑灯纸，和小燕儿一起围住灯架|Wrap the frame with coloured paper"):
      s===1?cue("往下捋，系一绺灯穗|Swipe down to tie the tassel","系灯穗|Tie"):
      s===2?cue("碰一下灯芯，等小燕儿把灯举起来|Touch the wick. Yan will lift the lantern","点灯|Light"):
      cue("向上划，从小燕儿手里接灯|Swipe up to take the lantern","接过来|Take");
    case "jian":return cue("毽子落进金圈时出脚，和小满来回踢三趟|Kick when the shuttle lands in gold","踢回去|Kick",[],{meter:true,goal:3});
    case "pitch":return cue("金线对准壶口时出手，投中两支|Throw in the gold zone twice","投一支|Throw",[],{meter:true,goal:2});
    case "snow":return s<2?cue("在雪地上来回划，跟阿雪一起滚雪球|Roll across the snow together","滚雪球|Roll"):
      s===2?cue("往上托，放好脑袋和鼻子|Lift the head onto the snowball","托上去|Lift"):palette("给雪人挑条暖围巾|Give your snowman a scarf");
    case "drum":return s<3?cue("敲三下鼓面或鼓边，田大爷给你搭拍|Play the skin or rim three times","",["鼓心|Centre","鼓边|Rim"],{goal:3}):
      cue("听听街口的回声，往牌楼走|Hear your rhythm echo down the street","",["循声去牌楼|Follow","重敲|Reset","听一遍|Replay"]);
    case "lane":return cue("抬眼看幌子，认认这家铺子|Match the picture on the banner","",signNames,{goal:3,progress:index});
    case "stone":return cue("辨认刻字，给门墩拓个印|Match the carving on this gate stone","",marks,{goal:3,progress:index});
    case "ice":return cue("选条冰道，沿金色灯门撑冰车|Choose a course. Follow the golden gates","",courses,{pick:book.ice?.course===0?1:0});
    case "sound":return j.mix?cue("挑三声，编一段自己的胡同声景|Mix three local sounds","",sounds,{goal:3}):
      cue("跟着耳朵去找鸽哨、铜铃和冰车|Listen for pigeons, a bell and a sled","",["沿湖采声|Sound walk","自己配三声|Mix sounds"]);
    case "tea":return s===0?cue("白先生拍醒木，想听哪一段|Choose a tale from Bai","",tales.map(x=>x[0]),{pick:j.story}):
      s===1?cue("把茶碗往前推，给先生续一碗|Slide the bowl over for more tea","续茶|Pour"):
      cue(tales[j.story][s-1],s===5?"谢茶|Thank Bai":"跳到下句|Skip ahead",[],{listen:true});
    case "stage":return s===0?cue("和燕儿妈一起挑一幕影戏|Choose the shadow play","",scenes):
      s===1?cue("换盏灯色|Choose a lamp","",["胭脂|Red","月白|Moon","琥珀|Amber"]):
      s===2?cue("往下敲，鸣锣开台|Strike the gong","开场锣|Gong"):
      cue(["牵影偶到左边那盏脚灯，松手|Drag the puppet to the left light and release","走到中间，点亮第二盏|Drag to the centre light","再往右走两步，鞠躬谢幕|Drag to the right light and bow"][s-3],"走台步|Step",[],{goal:3,progress:s-3});
    case "home":return s<2?cue("和姥姥来回擀，擀成圆皮|Roll the dough back and forth","擀皮|Roll"):s===2?
      cue("把馅儿放在皮中央|Choose a filling","",ingredients):
      s<8?cue("沿边捏褶，也能横着划过去一气儿收口|Pinch or swipe across to seal all five pleats","捏一道|Pinch",[],{goal:5,progress:s-3}):
      cue("交给姥姥下锅|Hand it over to Grandma","下锅|Cook");
    case "dinner":return cue(meals[s],"",dishes,{goal:4,disabled:a,person:sites[table[order[s]]?.id]?.npc});
    case "paper":return s===0?cue("和小姨选个花样，对折|Choose a motif and fold the paper","",motifs):
      s===1?palette("选张彩纸|Pick the paper colour"):
      cue("点纸面落剪，划长短换刀口，最多九剪|Tap the paper to cut. Swipe to vary the shape","",
        [...shapes,"展开贴窗|Hang","退一剪|Undo"],{disabled:j.cuts.length?j.cuts.length===9?[0,1,2]:[]:[3,4],progress:j.cuts.length,goal:9});
    case "ink":return cue(["铺红版，照着版角往右抹|Red block · swipe right","对好彩版，往左压|Colour block · swipe left",
      "最后压墨线，向下抹匀|Ink block · swipe down"][s],"压印|Press",[],{goal:3});
    case "rabbit":return palette(["给小靠旗蘸一笔颜色|Paint the flag","把盔甲刷匀|Paint the armour","给底座描一圈|Colour the base"][s]);
    case "sweet":return s<5?cue("挑果子，凑满一串|Choose five pieces of fruit","",fruit,{goal:5}):
      cue(s===5?"往下蘸进糖锅|Dip in hot syrup":"划一下，转一圈挂匀糖衣|Swipe to roll through the syrup",s===5?"蘸糖|Dip":"滚糖|Roll");
    case "cloth":return palette("选条围巾，锦姨帮你围上|Try a scarf from Aunt Jin");
    case "strings":return palette("选朵绒花，别在帽檐上|Pin a velvet flower on your hat");
    case "brush":return s===0?cue("把印章在朱砂里蘸匀|Ink the seal","蘸印泥|Ink"):cue("往下一按，给福字落个款|Press the seal on the paper","印福|Stamp");
    case "fan":return cue("逐扇拨风车，换方向试试|Flick each pinwheel in either direction","拨一下|Spin",[],{goal:3});
    case "cakes":return cue("四样点心，各挑一对装进盒里|Pack four pairs of pastries","",
      ["枣花酥|Date","桃酥|Walnut","牛舌饼|Sesame","萨其马|Sachima"],{goal:4,disabled:a});
  }
}

// Apply one deliberate input. The scene acknowledges the end of each paired gesture before any save.
export function perform(j,input={},book={},now=performance.now(),still=false) {
  if(!j || j.beat)return j;
  const {id,index,step:s,parts:a}=j;
  const {choices,disabled=[],pick=0}=cueFor(j,book);
  const {dx=0,dy=0,uv}=input;
  const move=Math.hypot(dx,dy),flick=move>20;
  // Blank canvas taps must never pick a material, share a gift or solve a clue.
  if(input.canvas && (choices.length||id==="fan") && input.choice==null && input.stroke==null && !uv)return j;
  const fallback=id==="paper" && j.cuts.length===9?3:pick;
  const choice=input.choice??input.stroke??(disabled.includes(fallback)?choices.findIndex((_,k)=>!disabled.includes(k)):fallback);
  if(choices.length && (!Number.isInteger(choice)||!choices[choice]||disabled.includes(choice)))return j;
  const next={...j,step:s+1,message:null,serial:j.serial+1,started:now,misses:0};
  const push=()=>{next.parts=[...a,choice];};
  const finish=data=>{next.result=data;};
  function beat(action,reply,fx="click",duration=.72,extra={}) {
    return {...next,beat:{action,reply,fx,duration,dx,dy,...extra}};
  }
  function repeat(message,action="nod",extra={}) {
    next.step=s;next.message=message;next.misses=j.misses+1;
    return beat(action,"wave","foot",action==="throw"?1.12:.54,{miss:true,...extra});
  }
  if(j.share){
    next.share=false;next.step=0;
    next.gift=choice===0?0:book.home&&choice===1?1:2;
    if(!choice)return next;
    return beat("offer","take","bell",1.18,{gift:next.gift});
  }
  const keep=(parts=a)=>finish({couplet:households.indexOf(id),gift:j.gift,parts});
  const extra=(color=0)=>finish({done:true,color});
  switch(id) {
    case "qiao":
      if(s<2){
        if(flick&&Math.abs(dx)<Math.abs(dy)*.62)return repeat("横着抻，两头分开些|Pull the sugar sideways");
        return beat("pull","pull","push",1.15);
      }
      if(s===2){push();return beat("stir","take","chop",.87);}
      if(flick&&dy<0)return repeat("轻轻往下压|Press down gently");
      keep();return beat("hammer","offer","knock",1.23);
    case "lu":
      if(s<4){push();return beat("cut",s%2?"take":"offer","snip",.55);}
      if(s===4)return beat("hammer","take","knock",.84);
      keep();return beat("paint","clap","wind",1.54,{spin:clamp(move/62,1,5)*(dx<0?-1:1)});
    case "yan":
      if(s===0){push();return beat("pull","offer","snip",1);}
      if(s===1){
        if(flick&&dy<0)return repeat("往下捋一捋流苏|Smooth the silk down");
        return beat("cut","take","push",.87);
      }
      if(s===2)return beat("paint","offer","bell",1.14);
      if(flick&&dy>0)return repeat("把灯提起来|Lift the lantern up");
      keep();return beat("catch","offer","bell",1.2);
    case "jian":case "pitch":{
      const kick=id==="jian", power=meterValue(j,now,still);
      if(Math.abs(power-.5)>meterWidth(j,still))return repeat(kick?"等毽子落到鞋尖再踢|Wait until it reaches your toe":
        power<.5?"近了，等金线到中间|Short. Throw when the marker reaches gold":"远了，往回收收劲儿|Too far. Aim for the gold",
        kick?"kick":"throw",{power});
      if(s===(kick?2:1))extra();
      return kick?beat("kick","kick","foot",1.49,{power}):beat("throw","clap","knock",1.18,{power});
    }
    case "snow":
      if(s<2)return beat("roll","roll","foot",1.04);
      if(s===2&&flick&&dy>0)return repeat("两只手往上托|Lift with both hands");
      if(s===2)return beat("catch","offer","chop",1.29);
      push();extra(choice);return beat("offer","offer","bell",1.28);
    case "drum":
      if(s===3){
        if(choice===1)return startJob("drum",book,0,now);
        if(choice===2)return {...j,serial:j.serial+1,beat:{action:"nod",reply:"clap",duration:1.21,replay:a}};
        next.route={task:"drum",value:a};return beat("wave","wave",null,.61);
      }
      push();return beat("drum","clap",choice?"rim":"drum",.52,{rim:choice,side:s%2});
    case "lane":case "stone":
      if(choice!==index)return repeat(id==="lane"?"再看幌子上的轮廓|Look at the banner again":"看看门墩正面的刻字|Read the carved character");
      if(index===2)finish({done:true});
      else next.route={task:id,value:index+1};
      return beat(id==="lane"?"wave":"paint","nod",id==="lane"?"bell":"push",.88);
    case "ice":
      next.launch=choice;return beat("wave","wave","push",.57);
    case "sound":
      if(!j.mix){
        if(choice)return {...next,step:0,mix:true};
        next.walk=true;return beat("wave","wave","wind",.6);
      }
      push();if(s===2)finish({notes:next.parts});
      return beat("clap","nod",["foot","wind","push","whistle","bell","drum"][choice],.67);
    case "tea":
      if(!s){next.story=choice;return beat("nod","hammer","knock",.77);}
      if(s===5){finish({story:j.story});return beat("bow","bow","bell",1.12);}
      return beat(s===1?"offer":"nod",s===1?"take":s===3?"hammer":"offer",
        (j.story?["wind","push","push","bell"]:["knock","foot","knock","bell"])[s-1],.81);
    case "stage":
      if(s<2){push();return beat("paint","offer","click",.57);}
      if(s===2)return beat("hammer","clap","gong",.97);
      if(input.stageX!=null && Math.abs(input.stageX-footlights[s-3])>49)
        return repeat("让影偶站在金圈上方，再松手|Release above the gold ring","pull",{stageX:input.stageX});
      if(input.canvas && input.stageX==null)return j;
      if(s===5)finish({scene:a[0],tint:a[1]});
      return beat("pull",s===5?"bow":"paint","chop",.8,{stageX:input.stageX});
    case "home":
      if(s<2)return beat("pull","stir","push",.84);
      if(s===2){push();return beat("stir","offer","chop",.69);}
      if(s<8){
        const folds=Math.min(8-s,Math.max(1,Math.round(Math.abs(dx)/24)));
        next.step=s+folds;
        return beat("cut","take","click",.29+.205*folds,{folds});
      }
      finish({stuffing:a[0],cooked:true});return beat("offer","take","push",1.31);
    case "dinner":
      if(choice!==order[s])return repeat("换道菜，留意这位家人的口味|Try another dish for this guest");
      push();if(s===3)finish({dishes:next.parts,garment:book.cloth?.color??0});
      return beat("offer","take","chop",s===3?2.43:1.66);
    case "paper":{
      if(s<2){push();return beat("pull","take","snip",.64);}
      next.step=s;
      if(choice===4){next.cuts=j.cuts.slice(0,-1);return beat("paint","nod","click",.35);}
      if(choice===3){
        finish({pattern:a[0],color:a[1],cuts:j.cuts,trim:j.trim});
        return beat("pull","clap","wind",1.38);
      }
      const type=flick?(move>78?2:1):choice;
      const hit=uv&&foldCut(uv[0]*400,(1-uv[1])*400,a[0],type);
      const n=j.cuts.length;
      const cut=hit||[94+(n*37+type*21)%69,.046+((n*11+type*7)%31)/100,type];
      next.cuts=[...j.cuts,cut];return beat("cut","offer","snip",.5);
    }
    case "ink":{
      if(flick && [dx,-dx,dy][s]<move*.42)return repeat("换个方向，顺着版角压|Press in the direction shown");
      next.parts=[...a,[clamp(Math.round(dy*.028),-4,4),clamp(Math.round(dx*.028),-4,4)]];
      if(s===2)finish({plates:next.parts});
      return beat("paint","take","push",.93);
    }
    case "rabbit":
      push();if(s===2)finish({paints:next.parts});
      return beat("paint","offer","push",.79);
    case "sweet":
      if(s<5){push();return beat("take","offer","chop",.46);}
      if(s===5&&flick&&dy<0)return repeat("往糖锅里蘸，轻轻往下划|Dip the skewer downwards");
      if(s===6)finish({fruit:a,spin:100});
      return beat("stir","take","push",s===5?.83:1.15);
    case "brush":if(s===1)extra();return beat("hammer","nod",s?"knock":"click",s?1.51:.94);
    case "fan":{
      const wheel=input.choice??[0,1,2].find(n=>!a.includes(n));
      if(!Number.isInteger(wheel)||wheel<0||wheel>2)return j;
      if(a.includes(wheel))return repeat("这扇已经转了，再拨另一扇|Try one that is still");
      next.parts=[...a,wheel];
      if(s===2)extra();
      return beat("paint","clap","wind",.95,{spin:clamp(move/66,1.25,4)*(dx<0?-1:1),wheel});
    }
    case "cakes":push();if(s===3)extra();return beat("take","offer","click",.67);
    case "strings":case "cloth":push();extra(choice);return beat("take","offer","bell",1.23);
    default:return j;
  }
}

export function afterBeat(job,now=performance.now()) {
  if(!job.beat)return job;
  if(job.result||job.route||job.walk||job.launch!=null)return null;
  return {...job,beat:null,started:now};
}

// Leave time to listen or read even when the device has no local storyteller.
export function taleTime(job,en){
  const words=tales[job.story][job.step-1].split("|")[en?1:0];
  return Math.max(4.5,1.25+(en?words.split(" ").length/2.5:words.length/4.6));
}
// A serving has three shared landmarks: step over, slide the plate, step back.
// The actor rig and the plate use the same clock, even on a slow frame.
export const dishX=[-.872,-.298,.276,.85];
export function serving(job,phase,still=false){
  const pass=job.beat&&!job.beat.miss;
  const index=pass?job.parts.at(-1):order[job.step];
  const t=pass?(still?.58:clamp(phase*(job.result?2.43/1.66:1),0,1)):0;
  const step=clamp(Math.min(t/.29,(1-t)/.29),0,1);
  const give=clamp((t-.37)/.31,0,1);
  return {index,t,step:step*step*(3-2*step),give:give*give*(3-2*give)};
}
function serveFamily(job,phase,still,elapsed){
  const {index,t,step}=serving(job,phase,still);
  const miss=job.beat?.miss;
  const nod=job.result?clamp((phase-.69)/.31,0,1):0;
  const family=table.map((_,i)=>{
    const raised=i===index&&!t;
    if(raised){
      const wave=still?.45:miss?phase:clamp((elapsed%2.17)/1.51,0,1);
      return {action:"wave",phase:wave,counter:true,rest:true};
    }
    if(i===index && t<.864)return {action:"take",counter:true,rest:true,plate:t>=.597,phase:clamp((t-.244)/.62,0,1),lean:.208};
    const held=job.parts.includes(i);
    return {action:nod?"nod":"",phase:nod,counter:true,rest:true,plate:held};
  });
  const player=nod?{action:"bow",phase:nod,counter:true}:miss?{action:"nod",phase,counter:true}:
    {action:"offer",counter:true,phase:clamp((t-.235)/.5,0,1),lean:.398};
  player.rest=true;
  return {id:"dinner",player,reply:family[index],family,step:still?0:step,
    servingX:Math.max(-.704,dishX[index]-.078),stride:Math.sin(step*Math.PI)*.73};
}
export function poses(job,phase,still,elapsed=0) {
  if(!job)return null;
  if(job.id==="dinner")return serveFamily(job,phase,still,elapsed);
  const b=job.beat,counter=!!rooms[job.id] && !rooms[job.id].through;
  if(!b&&job.id==="tea"&&job.step>=2&&!still){
    const u=elapsed%3.25;
    return {id:job.id,player:{action:"nod",phase:clamp(u-1.8,0,1)},
      reply:{action:job.step%2?"wave":"offer",phase:clamp(u/1.8,0,1)}};
  }
  if(!b)return {id:job.id,player:{action:"take",phase:.5,weight:.61,counter},reply:{action:"offer",phase:.5,weight:.67,counter}};
  if(b.action==="roll" && !still){
    const slide=Math.sin(phase*2*Math.PI)*(b.dx<0?-1:1);
    const childLimit=job.step===2&&b.dx<0?.633:.762;
    const crouch=side=>({action:"roll",phase,weight:clamp(.72*Math.sin(phase*Math.PI)+side*slide*.56,0,side>0?childLimit:.858)});
    return {id:job.id,player:crouch(-1),reply:crouch(1)};
  }
  if(job.id==="snow" && !b.miss && job.step>=3){
    const lifting=b.action==="catch";
    const weight=(a,b,c,d)=>still?.86:clamp(Math.min((phase-a)/(b-a),(d-phase)/(d-c)),0,1);
    return {id:"snow",player:{action:"offer",phase,lean:lifting?.589:.515,weight:weight(.1,.56,.74,.99)},
      reply:{action:"take",phase,lean:.148,weight:weight(0,.29,.59,.94)}};
  }
  const sync=b.action==="pull"||b.action==="stir"||b.action==="roll";
  const delay=sync?0:b.action==="kick"?.47:.17;
  const playerPhase=clamp(phase/(b.action==="kick"?.48:.88),0,1);
  const replyPhase=clamp((phase-delay)/(1-delay),0,1);
  const lean=["home","lu","fan","qiao","cakes","sweet","cloth","strings","paper"].includes(job.id)?.428:.21;
  const pose=(action,u,side)=>({action,counter,lean,phase:still?.5:u,side,weight:still?.88:undefined});
  return {id:job.id,player:pose(b.action,playerPhase,b.side),reply:pose(b.reply,replyPhase)};
}
